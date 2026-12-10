import {PDFArray,PDFDict,PDFDocument,PDFName,PDFNumber} from 'pdf-lib';

type Box=[number,number,number,number];
const limits={maxBytes:8*1024*1024,maxPages:300,maxTreeNodes:900,maxTreeLevels:32} as const;
const entry=(key:string)=>PDFName.of(key);
const amount=(n:number)=>Number(n.toFixed(3));
const mmPerPoint=25.4/72;
const toleranceMm=1e-7;
const cornerNames=['left','bottom','right','top'] as const;
const outside=(inner:Box,outer:Box,tolerance:number)=>inner[0]<outer[0]-tolerance||inner[1]<outer[1]-tolerance||inner[2]>outer[2]+tolerance||inner[3]>outer[3]+tolerance;
type BoxName='MediaBox'|'CropBox'|'TrimBox'|'BleedBox';

export async function auditPdfPrintBleed(file:File,minimumMm:number){
 if(!Number.isInteger(minimumMm)||minimumMm<0||minimumMm>50)throw Error('Choose a minimum bleed from 0 to 50 whole mm.');
 if(file.size>limits.maxBytes)throw Error('Choose a PDF up to 8 MiB.');
 const data=new Uint8Array(await file.arrayBuffer());
 if(data.length<32||!new TextDecoder().decode(data.subarray(0,8)).startsWith('%PDF-'))throw Error('Choose a file with a valid PDF header.');
 let doc:PDFDocument;
 try{doc=await PDFDocument.load(data,{updateMetadata:false,throwOnInvalidObject:true});}
 catch{throw Error('Could not read this PDF. Choose an unlocked, undamaged PDF.');}
 const context=doc.context;
 const readBox=(input:unknown,name:string,page:number):Box=>{
  if(!(input instanceof PDFArray)||input.size()!==4)throw Error('Page '+page+': invalid '+name+'.');
  const values=input.asArray().map(value=>{
   const n=context.lookup(value);
   if(!(n instanceof PDFNumber))throw Error('Page '+page+': invalid '+name+'.');
   return n.asNumber();
  });
  if(values.some(n=>!Number.isFinite(n)||Math.abs(n)>1e8)||values[0]===values[2]||values[1]===values[3])throw Error('Page '+page+': invalid '+name+' dimensions.');
  return [Math.min(values[0],values[2]),Math.min(values[1],values[3]),Math.max(values[0],values[2]),Math.max(values[1],values[3])];
 };
 type ParseState={node:unknown;level:number;media?:unknown;crop?:unknown};
 const readOptional=(node:PDFDict,key:string)=>{
  const raw=node.get(entry(key));
  if(raw===undefined)return undefined;
  const value=context.lookup(raw);
  if(value===undefined)throw Error('The PDF contains an unreadable '+key+' entry.');
  return value;
 };
 if(!(doc.catalog instanceof PDFDict))throw Error('The PDF has no valid page tree.');
 const root=doc.catalog.lookup(entry('Pages'));
 if(!(root instanceof PDFDict)||root.lookup(entry('Type'))!==entry('Pages'))throw Error('The PDF has no valid page tree.');
 const stack:ParseState[]=[{node:root,level:0}];
 const seen=new Set<PDFDict>();
 const pages:{page:number;userUnit:number;boxesMm:Record<BoxName,Box|null>;bleedMm:Record<(typeof cornerNames)[number],number>|null;findings:string[];notes:string[]}[]=[];
 while(stack.length){
  const {node,level,media,crop}=stack.pop()!;
  if(!(node instanceof PDFDict)||seen.has(node))throw Error('The PDF page tree is malformed.');
  seen.add(node);
  if(seen.size>limits.maxTreeNodes||level>limits.maxTreeLevels)throw Error('The PDF page tree is too large or deeply nested.');
  const mediaObject=readOptional(node,'MediaBox')??media;
  const cropObject=readOptional(node,'CropBox')??crop;
  const type=node.lookup(entry('Type'));
  if(type===entry('Pages')){
   const children=node.lookup(entry('Kids'));
   if(!(children instanceof PDFArray)||children.size()+seen.size+stack.length>limits.maxTreeNodes)throw Error('The PDF page tree is too large or invalid.');
   for(let i=children.size()-1;i>=0;i--)stack.push({node:children.lookup(i),level:level+1,media:mediaObject,crop:cropObject});
   continue;
  }
  if(type!==entry('Page'))throw Error('The PDF page tree contains an invalid page.');
  const page=pages.length+1;
  if(page>limits.maxPages)throw Error('Choose a PDF with at most 300 pages.');
  const unitObject=readOptional(node,'UserUnit');
  if(unitObject!==undefined&&(!(unitObject instanceof PDFNumber)||!(unitObject.asNumber()>0)||unitObject.asNumber()>75000))throw Error('Page '+page+': invalid UserUnit.');
  const userUnit=unitObject instanceof PDFNumber?unitObject.asNumber():1;
  const scale=mmPerPoint*userUnit;
  const mediaBox=readBox(mediaObject,'MediaBox',page);
  const cropBox=cropObject===undefined?null:readBox(cropObject,'CropBox',page);
  const trimObject=readOptional(node,'TrimBox');
  const bleedObject=readOptional(node,'BleedBox');
  const trim=trimObject===undefined?null:readBox(trimObject,'TrimBox',page);
  const bleed=bleedObject===undefined?null:readBox(bleedObject,'BleedBox',page);
  const findings:string[]=[],notes:string[]=[];
  if(!trim)findings.push('No explicit TrimBox');
  if(!bleed)findings.push('No explicit BleedBox');
  if(trim&&outside(trim,mediaBox,toleranceMm/scale))findings.push('TrimBox extends outside MediaBox');
  if(bleed&&outside(bleed,mediaBox,toleranceMm/scale))findings.push('BleedBox extends outside MediaBox');
  if(cropBox&&bleed&&outside(bleed,cropBox,toleranceMm/scale))notes.push('CropBox hides parts of the BleedBox in ordinary page view');
  let bleedMm:(typeof pages)[number]['bleedMm']=null;
  if(trim&&bleed){
   const deltas=[trim[0]-bleed[0],trim[1]-bleed[1],bleed[2]-trim[2],bleed[3]-trim[3]].map(n=>n*scale);
   bleedMm={left:amount(deltas[0]),bottom:amount(deltas[1]),right:amount(deltas[2]),top:amount(deltas[3])};
   for(let i=0;i<4;i++)if(deltas[i]+toleranceMm<minimumMm)findings.push('Below target on '+cornerNames[i]);
  }
  const inMm=(box:Box|null):Box|null=>box===null?null:[amount(box[0]*scale),amount(box[1]*scale),amount(box[2]*scale),amount(box[3]*scale)];
  pages.push({page,userUnit,boxesMm:{MediaBox:inMm(mediaBox),CropBox:inMm(cropBox),TrimBox:inMm(trim),BleedBox:inMm(bleed)},bleedMm,findings,notes});
 }
 if(!pages.length)throw Error('The PDF contains no readable pages.');
 return {minimumMm,pageCount:pages.length,needsReview:pages.filter(p=>p.findings.length).length,pages};
}
