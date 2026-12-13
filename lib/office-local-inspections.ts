import JSZip from 'jszip';
import {readConventionalDocx} from './docx-page-setup.ts';

const MiB=1024*1024;
const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const pkg='http://schemas.openxmlformats.org/package/2006/relationships';
const ct='http://schemas.openxmlformats.org/package/2006/content-types';
const p='http://schemas.openxmlformats.org/presentationml/2006/main';
const a='http://schemas.openxmlformats.org/drawingml/2006/main';
const x='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const w='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const mc='http://schemas.openxmlformats.org/markup-compatibility/2006';
const children=(el:Element,ns:string,name:string)=>Array.from(el.children).filter(e=>e.namespaceURI===ns&&e.localName===name);
function exactlyOne(el:Element,ns:string,name:string){
 const options=children(el,ns,name);
 if(options.length!==1)throw Error('Office XML is missing a required element, or defines it more than once.');
 return options[0];
}

function directory(input:Uint8Array){
 const view=new DataView(input.buffer,input.byteOffset,input.byteLength);
 for(let end=input.length-22;end>=Math.max(0,input.length-65557);end--){
  if(view.getUint32(end,true)!==0x06054b50||end+22+view.getUint16(end+20,true)!==input.length)continue;
  const count=view.getUint16(end+10,true),start=view.getUint32(end+16,true);
  if(!count||count>500||view.getUint16(end+4,true)||view.getUint16(end+6,true)||view.getUint16(end+8,true)!==count||start+view.getUint32(end+12,true)!==end)break;
  let pos=start;
  for(let i=0;i<count;i++){
   if(pos+46>end||view.getUint32(pos,true)!==0x02014b50)throw Error('Invalid Office ZIP directory.');
   if((view.getUint16(pos+8,true)&0x2041)||![0,8].includes(view.getUint16(pos+10,true))
    ||[20,24,42].some(off=>view.getUint32(pos+off,true)===0xffffffff)||view.getUint16(pos+34,true)!==0)
    throw Error('Encrypted or nonstandard Office ZIP packages are not supported.');
   pos+=46+view.getUint16(pos+28,true)+view.getUint16(pos+30,true)+view.getUint16(pos+32,true);
  }
  if(pos===end)return count;
  break;
 }
 throw Error('Choose a standard, unencrypted Office ZIP package with at most 500 entries.');
}
type Stream={
 on(event:'data',listener:(data:Uint8Array)=>void):Stream;
 on(event:'error',listener:(error:unknown)=>void):Stream;
 on(event:'end',listener:()=>void):Stream;
 pause():void;resume():void;
};
async function packageReader(input:Uint8Array){
 if(input.length>8*MiB)throw Error('Choose an Office file up to 8 MiB.');
 const count=directory(input),zip=await JSZip.loadAsync(input,{createFolders:false});
 const entries=Object.values(zip.files);
 if(count!==entries.length||entries.some(e=>(e.unsafeOriginalName!==undefined&&e.unsafeOriginalName!==e.name)||e.name.startsWith('/')||e.name.includes('\\')||e.name.split('/').includes('..')))
  throw Error('Ambiguous or nonstandard Office component paths.');
 let total=0;
 function read(path:string,ns:string,root:string):Promise<Element>;
 function read(path:string,ns:string,root:string,optional:true):Promise<Element|undefined>;
 async function read(path:string,ns:string,root:string,optional:boolean=false):Promise<Element|undefined>{
  const entry=zip.file(path);
  if(!entry){if(optional)return undefined;throw Error('A required Office XML part is missing.');}
  const text=await new Promise<string>((resolve,reject)=>{
   const stream=(entry as typeof entry&{internalStream(type:'uint8array'):Stream}).internalStream('uint8array');
   const decoder=new TextDecoder('utf-8',{fatal:true}),parts:string[]=[];
   let size=0;
   stream.on('data',part=>{
    size+=part.length;total+=part.length;
    if(size>MiB||total>8*MiB){stream.pause();reject(Error('Office XML exceeds the 1 MiB per-part or 8 MiB total expansion limit.'));return;}
    try{parts.push(decoder.decode(part,{stream:true}));}catch(e){stream.pause();reject(e);}
   }).on('error',reject).on('end',()=>{try{parts.push(decoder.decode());resolve(parts.join(''));}catch(e){reject(e);}}).resume();
  });
  if(/<!DOCTYPE|<!ENTITY/i.test(text))throw Error('DTD and entity declarations are not supported.');
  const parsed=new DOMParser().parseFromString(text,'application/xml'),element=parsed.documentElement;
  if(parsed.getElementsByTagNameNS('*','parsererror').length||element.namespaceURI!==ns||element.localName!==root)
   throw Error('The package contains malformed or unsupported Office XML.');
  return element;
 }
 let binaryTotal=0;
 async function readBinary(path:string){
  const entry=zip.file(path);
  if(!entry)throw Error('An embedded picture is missing from the Office package.');
  return await new Promise<Uint8Array<ArrayBuffer>>((resolve,reject)=>{
   const stream=(entry as typeof entry&{internalStream(type:'uint8array'):Stream}).internalStream('uint8array');
   const parts:Uint8Array[]=[];
   let size=0;
   stream.on('data',part=>{
    size+=part.length;binaryTotal+=part.length;
    if(size>4*MiB||binaryTotal>8*MiB){stream.pause();reject(Error('Embedded picture data exceeds the 4 MiB per-file or 8 MiB total expansion limit.'));return;}
    parts.push(part);
   }).on('error',reject).on('end',()=>{
    const output=new Uint8Array(size);
    let offset=0;
    for(const part of parts){output.set(part,offset);offset+=part.length;}
    resolve(output);
   }).resume();
  });
 }
 return Object.assign(read,{readBinary});
}
type Read=Awaited<ReturnType<typeof packageReader>>;
async function mainPart(read:Read,path:string,type:string){
 const types=await read('[Content_Types].xml',ct,'Types');
 const overrides=children(types,ct,'Override').filter(e=>e.getAttribute('PartName')==='/'+path);
 if(overrides.length!==1||overrides[0].getAttribute('ContentType')!=='application/vnd.openxmlformats-officedocument.'+type+'+xml')
  throw Error('The package is not the expected non-macro Office document type.');
 const root=await read('_rels/.rels',pkg,'Relationships');
 const roots=children(root,pkg,'Relationship').filter(e=>e.getAttribute('Type')===rel+'/officeDocument');
 if(roots.length!==1||!['', 'Internal'].includes(roots[0].getAttribute('TargetMode')??'')||(roots[0].getAttribute('Target')??'').replace(/^\//,'')!==path)
  throw Error('The main Office part uses a nonstandard package path.');
}
async function ordered(read:Read,mainPath:string,mainNs:string,root:string,list:string,item:string,kind:string,partPattern:RegExp){
 const doc=await read(mainPath,mainNs,root),parts=children(exactlyOne(doc,mainNs,list),mainNs,item);
 if(!parts.length||parts.length>80)throw Error('Use an Office document with between 1 and 80 parts.');
 const split=mainPath.lastIndexOf('/')+1,folder=mainPath.slice(0,split);
 const relationships=await read(folder+'_rels/'+mainPath.slice(split)+'.rels',pkg,'Relationships');
 const lookup=new Map<string,Element>();
 for(const relation of children(relationships,pkg,'Relationship')){
  const id=relation.getAttribute('Id');
  if(!id||lookup.has(id))throw Error('Invalid or repeated Office relationship ID.');
  lookup.set(id,relation);
 }
 const seen=new Set<string>();
 return parts.map(node=>{
  const relation=lookup.get(node.getAttributeNS(rel,'id')??'');
  if(!relation||relation.getAttribute('Type')!==rel+'/'+kind||!['','Internal'].includes(relation.getAttribute('TargetMode')??''))
   throw Error('Unsupported or missing '+kind+' relationship.');
  const target=relation.getAttribute('Target')??'';
  const full=target.startsWith('/')?target.slice(1):folder+target;
  if(!partPattern.test(full)||seen.has(full))throw Error('Unsupported or repeated '+kind+' part path.');
  seen.add(full);
  return {node,full};
 });
}

const lineSafe=(s:string)=>s.replace(/[\r\n\t]+/g,' ').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim();
function shapeText(shape:Element){
 const body=children(shape,p,'txBody')[0];
 if(!body)return [];
 return children(body,a,'p').flatMap(par=>{
  const text=Array.from(par.children).map(el=>{
   if(el.namespaceURI!==a)return '';
   if(el.localName==='br')return ' ';
   if(!['r','fld'].includes(el.localName))return '';
   return children(el,a,'t')[0]?.textContent??'';
  }).join('');
  const value=lineSafe(text);
  return value?[value]:[];
 });
}
export async function powerpointOutline(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'ppt/presentation.xml','presentationml.presentation.main');
 const parts=await ordered(read,'ppt/presentation.xml',p,'presentation','sldIdLst','sldId','slide',/^ppt\/slides\/slide\d+\.xml$/);
 let output='';
 for(let i=0;i<parts.length;i++){
  const slide=await read(parts[i].full,p,'sld'),tree=exactlyOne(exactlyOne(slide,p,'cSld'),p,'spTree');
  const hidden=['0','false'].includes(slide.getAttribute('show')??'');
  const headings:string[]=[],body:string[]=[];
  const pending=[...Array.from(tree.children)].reverse();
  while(pending.length){
   const node=pending.pop()!;
   if(node.namespaceURI!==p)continue;
   if(node.localName==='grpSp'){for(let j=node.children.length-1;j>=0;j--)pending.push(node.children[j]);continue;}
   if(node.localName!=='sp')continue;
   const ph=children(node,p,'nvSpPr').flatMap(e=>children(e,p,'nvPr')).flatMap(e=>children(e,p,'ph'))[0]?.getAttribute('type');
   const target=ph==='title'||ph==='ctrTitle'?headings:body;
   for(const line of shapeText(node))target.push(line);
  }
  const section=[`Slide ${i+1}${hidden?' [hidden]':''}${headings.length?': '+headings.join(' / '):''}`,...(body.length?body.map(t=>'• '+t):headings.length?[]:['[No supported shape text]'])].join('\n');
  output+=(output?'\n\n':'')+section;
  if(output.length>128000)throw Error('The editable outline exceeds 128,000 characters.');
 }
 return output+'\n';
}

export async function spreadsheetFormulaInventory(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const parts=await ordered(read,'xl/workbook.xml',x,'workbook','sheets','sheet','worksheet',/^xl\/worksheets\/sheet\d+\.xml$/);
 const sheets=[];
 let total=0;
 for(const {node,full} of parts){
  const sheet=await read(full,x,'worksheet'),formulas:Record<string,number>={normal:0,shared:0,array:0,dataTable:0,other:0},locations:string[]=[];
  let count=0;
  for(const row of children(exactlyOne(sheet,x,'sheetData'),x,'row')){
   for(const cell of children(row,x,'c')){
    const f=children(cell,x,'f');
    if(!f.length)continue;
    const addr=cell.getAttribute('r')??'';
    if(f.length!==1||!/^[A-Z]{1,3}[1-9][0-9]{0,6}$/.test(addr))throw Error('A formula cell is missing its conventional Excel address or has duplicate formula records.');
    const kind=f[0].getAttribute('t')??'normal';
    const key=Object.hasOwn(formulas,kind)?kind:'other';
    formulas[key]++;
    if(locations.length<40)locations.push(addr);
    count++;
   }
  }
  total+=count;
  const name=node.getAttribute('name')??'';
  const state=node.getAttribute('state')??'visible';
  if(!name||name.length>31||!['visible','hidden','veryHidden'].includes(state))throw Error('A worksheet has an unsupported name or visibility state.');
  sheets.push({name,state,formulaRecords:count,kinds:formulas,firstLocations:locations,omittedLocations:count-locations.length});
 }
 return JSON.stringify({formulaRecords:total,sheets},null,2)+'\n';
}

const revisionKind=new Map([
 ['ins','insertions'],['del','deletions'],['moveFrom','moveFrom'],['moveTo','moveTo'],
 ['rPrChange','propertyChanges'],['pPrChange','propertyChanges'],['tblPrChange','propertyChanges'],
 ['tblPrExChange','propertyChanges'],['tblGridChange','propertyChanges'],['trPrChange','propertyChanges'],
 ['tcPrChange','propertyChanges'],['sectPrChange','propertyChanges'],['numberingChange','propertyChanges'],
 ['cellIns','cellChanges'],['cellDel','cellChanges'],['cellMerge','cellChanges'],
]);
export async function wordRevisionAudit(input:Uint8Array){
 const {body}=await readConventionalDocx(input);
 const counts:Record<string,number>={insertions:0,deletions:0,moveFrom:0,moveTo:0,propertyChanges:0,cellChanges:0};
 const firstLocations: {bodyBlock:number;marker:string}[]=[];
 let total=0;
 for(let index=0;index<body.children.length;index++){
  const pending=[body.children[index]];
  while(pending.length){
   const node=pending.pop()!;
   if(node.namespaceURI===mc&&node.localName==='AlternateContent')throw Error('Alternate-content Word markup cannot be audited reliably.');
   if(node.namespaceURI===w&&['txbxContent','altChunk'].includes(node.localName))continue;
   const key=node.namespaceURI===w?revisionKind.get(node.localName):undefined;
   if(key){
    counts[key]++;total++;
    if(firstLocations.length<60)firstLocations.push({bodyBlock:index+1,marker:node.localName});
   }
   for(let j=node.children.length-1;j>=0;j--)pending.push(node.children[j]);
  }
 }
 return JSON.stringify({scope:'Main document body only',markerCount:total,counts,firstLocations,omittedLocations:total-firstLocations.length},null,2)+'\n';
}

type Relation = {id:string; type:string; mode:string; target:string};
function relationships(element:Element):Relation[]{
 const ids=new Set<string>();
 return children(element,pkg,'Relationship').map(child=>{
  const id=child.getAttribute('Id')??'',type=child.getAttribute('Type')??'';
  const target=child.getAttribute('Target')??'',mode=child.getAttribute('TargetMode')??'Internal';
  if(!id||ids.has(id)||target.length>2048)throw Error('An Office relationship is missing, repeated or too long.');
  ids.add(id);
  return {id,type,mode,target};
 });
}

export async function powerpointSpeakerNotes(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'ppt/presentation.xml','presentationml.presentation.main');
 const parts=await ordered(read,'ppt/presentation.xml',p,'presentation','sldIdLst','sldId','slide',/^ppt\/slides\/slide\d+\.xml$/);
 let output='';
 const used=new Set<string>();
 for(let i=0;i<parts.length;i++){
  const path=parts[i].full;
  const slide=await read(path,p,'sld');
  const linked=await read('ppt/slides/_rels/'+path.split('/').pop()+'.rels',pkg,'Relationships',true);
  const notes=linked?relationships(linked).filter(item=>item.type===rel+'/notesSlide'):[];
  if(notes.length>1)throw Error('More than one notes part is linked to a slide.');
  let lines:string[]=[];
  if(notes.length){
   const {mode,target}=notes[0];
   if(mode!=='Internal'||! /^(?:\.\.\/notesSlides\/|\/ppt\/notesSlides\/)notesSlide\d+\.xml$/.test(target))throw Error('Nonstandard PowerPoint notes relationships are not supported.');
   const item='ppt/notesSlides/'+target.split('/').pop();
   if(used.has(item))throw Error('The same notes component is linked from more than one slide.');
   used.add(item);
   const doc=await read(item,p,'notes');
   const tree=exactlyOne(exactlyOne(doc,p,'cSld'),p,'spTree');
   const noteShapes=children(tree,p,'sp').filter(shape=>children(shape,p,'nvSpPr').flatMap(e=>children(e,p,'nvPr')).flatMap(e=>children(e,p,'ph')).some(e=>e.getAttribute('type')==='body'));
   lines=noteShapes.flatMap(shapeText);
  }
  const state=['0','false'].includes(slide.getAttribute('show')??'')?' [hidden]':'';
  output+=(i?'\n\n':'')+['Slide '+(i+1)+state,...(lines.length?lines:['[No supported speaker notes]'])].join('\n');
  if(output.length>128000)throw Error('The exported speaker notes exceed 128,000 characters.');
 }
 return output+'\n';
}

export async function wordHyperlinkInventory(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'word/document.xml','wordprocessingml.document.main');
 const doc=await read('word/document.xml',w,'document');
 const body=exactlyOne(doc,w,'body');
 const relationshipPart=await read('word/_rels/document.xml.rels',pkg,'Relationships',true);
 const links=new Map((relationshipPart?relationships(relationshipPart):[]).filter(r=>r.type===rel+'/hyperlink').map(r=>[r.id,r]));
 const results:{bodyBlock:number;kind:'external'|'bookmark'|'unresolved';target?:string;anchor?:string}[]=[];
 for(let index=0;index<body.children.length;index++){
  const pending=[body.children[index]];
  while(pending.length){
   const node=pending.pop()!;
   if(node.namespaceURI===mc&&node.localName==='AlternateContent')throw Error('Alternate Word markup is outside this audit’s scope.');
   if(node.namespaceURI===w){
    if(['txbxContent','altChunk','del','moveFrom'].includes(node.localName))continue;
    if(node.localName==='hyperlink'){
     const id=node.getAttributeNS(rel,'id'),anchor=node.getAttributeNS(w,'anchor')??'';
     if(anchor.length>512||results.length===500)throw Error('Use at most 500 explicit links with bookmark names up to 512 characters.');
     const match=id?links.get(id):undefined;
     if(match?.mode==='External'&&match.target)results.push({bodyBlock:index+1,kind:'external',target:match.target,...(anchor?{anchor}:{})});
     else if(!id&&anchor)results.push({bodyBlock:index+1,kind:'bookmark',anchor});
     else results.push({bodyBlock:index+1,kind:'unresolved'});
    }
   }
   for(let j=node.children.length-1;j>=0;j--)pending.push(node.children[j]);
  }
 }
 const report=JSON.stringify({scope:'Main document body: explicit hyperlink elements only',count:results.length,links:results},null,2)+'\n';
 if(report.length>180000)throw Error('The destination report exceeds 180,000 characters.');
 return report;
}

const scalarNumber=/^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
const dangerText=/^[\s\u0000-\u001f\u007f\ufeff\u200b-\u200f\u202a-\u202e\u2060-\u206f]*[=+\-@＝＋－＠]/u;
function csvCell(value:string,text:boolean){
 if(text&&dangerText.test(value))throw Error('A text cell looks like a spreadsheet formula. Change it to safe plain text before exporting.');
 return /[",\r\n]/.test(value)?'"'+value.replace(/"/g,'""')+'"':value;
}
function officeString(node:Element){
 const direct=children(node,x,'t');
 const runs=children(node,x,'r');
 if(direct.length>1||(direct.length&&runs.length))throw Error('Mixed or repeated string nodes are not supported.');
 return direct.length?(direct[0].textContent??''):runs.map(run=>exactlyOne(run,x,'t').textContent??'').join('');
}
export async function spreadsheetStoredValues(input:Uint8Array,sheetNumber:number){
 const read=await packageReader(input);
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const parts=await ordered(read,'xl/workbook.xml',x,'workbook','sheets','sheet','worksheet',/^xl\/worksheets\/sheet\d+\.xml$/);
 if(!Number.isInteger(sheetNumber)||sheetNumber<1||sheetNumber>parts.length)throw Error('Choose a worksheet number from 1 to '+parts.length+' in workbook order.');
 const selection=parts[sheetNumber-1];
 if(!['','visible'].includes(selection.node.getAttribute('state')??''))throw Error('This worksheet is hidden. Unhide it in Excel before exporting it.');
 return storedSheetCsv(read,selection.full,true);
}

async function storedSheetCsv(read:Read,path:string,requireData:boolean){
 const sheet=await read(path,x,'worksheet');
 const rows=children(exactlyOne(sheet,x,'sheetData'),x,'row');
 const grid=new Map<number,Map<number,string>>();let height=0,width=0,budget=0;
 let strings:string[]|undefined;
 for(const row of rows){
  const r=Number(row.getAttribute('r'));
  if(!Number.isSafeInteger(r)||r<1||r>2000||grid.has(r))throw Error('Use 1–2,000 explicitly numbered worksheet rows without duplicates.');
  const dest=new Map<number,string>();
  grid.set(r,dest);
  for(const cell of children(row,x,'c')){
   const addr=/^([A-Z]{1,3})([1-9][0-9]{0,4})$/.exec(cell.getAttribute('r')??'');
   const c=addr?[...addr[1]].reduce((n,b)=>n*26+b.charCodeAt(0)-64,0):0;
   if(!addr||Number(addr[2])!==r||c<1||c>128||dest.has(c))throw Error('Use simple worksheet addresses in up to 128 columns without duplicates.');
   const type=cell.getAttribute('t')??'n';
   const stored=children(cell,x,'v'), inline=children(cell,x,'is'), formulas=children(cell,x,'f');
   if(stored.length>1||inline.length>1||formulas.length>1)throw Error('Repeated cell data elements are not supported.');
   let value=stored[0]?.textContent??'';
   if(formulas.length&&!value)throw Error('A worksheet formula has no cached value. Recalculate and save the file in Excel, then try again.');
   if(!stored.length&&!inline.length){dest.set(c,'');continue;}
   let asText=false;
   if(type==='s'){
    if(!strings){
     const rels=await read('xl/_rels/workbook.xml.rels',pkg,'Relationships');
     const matches=relationships(rels).filter(link=>link.type===rel+'/sharedStrings');
     if(matches.length!==1||matches[0].mode!=='Internal'||!['sharedStrings.xml','/xl/sharedStrings.xml'].includes(matches[0].target))throw Error('A standard shared-string part is required.');
     const table=await read('xl/sharedStrings.xml',x,'sst');
     const entries=children(table,x,'si');
     if(entries.length>50000)throw Error('This shared-string table contains too many items.');
     strings=entries.map(officeString);
    }
    if(!/^\d{1,6}$/.test(value)||Number(value)>=strings.length)throw Error('A shared-string index is outside the stored table.');
    value=strings[Number(value)];asText=true;
   }else if(type==='inlineStr'){
    value=officeString(exactlyOne(cell,x,'is'));asText=true;
   }else if(type==='str'||type==='e'||type==='d'){asText=true;}
   else if(type==='b'){
    if(!['0','1'].includes(value))throw Error('A stored Boolean has an invalid form.');
    value=value==='1'?'TRUE':'FALSE';
   }else if(type==='n'){
    if(value&&!scalarNumber.test(value))throw Error('A stored number has an unsupported form.');
   }else throw Error('Unsupported worksheet cell type.');
   if(value.length>16000||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value))throw Error('A worksheet cell has too much text or unsupported control characters.');
   const encoded=csvCell(value,asText);
   budget+=encoded.length;
   if(budget>200000)throw Error('The CSV would exceed 200,000 characters.');
   dest.set(c,encoded);
   height=Math.max(height,r);width=Math.max(width,c);
  }
 }
 if(!width||!height){if(requireData)throw Error('No stored data cells were found.');return '';}
 let csv='';
 for(let row=1;row<=height;row++){
  const cells=grid.get(row);
  csv+=Array.from({length:width},(_,i)=>cells?.get(i+1)??'').join(',')+'\r\n';
  if(csv.length>200000)throw Error('The CSV would exceed 200,000 characters.');
 }
 return csv;
}

// Deck geometry is stored once in the presentation, not inferred from its first slide.
export async function deckCanvasInspector(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'ppt/presentation.xml','presentationml.presentation.main');
 const root=await read('ppt/presentation.xml',p,'presentation');
 const size=exactlyOne(root,p,'sldSz');
 const dimension=(name:string)=>{
  const value=size.getAttribute(name)??'';
  if(!/^[1-9][0-9]{0,7}$/.test(value)||Number(value)<914400||Number(value)>51206400)
   throw Error('Slide dimensions must be explicit conventional PowerPoint EMUs (1 to 56 inches).');
  return Number(value);
 };
 const width=dimension('cx'),height=dimension('cy');
 let a=width,b=height;
 while(b){[a,b]=[b,a%b];}
 const rounded=(n:number)=>Math.round(n/360)/100;
 return JSON.stringify({widthEmu:width,heightEmu:height,widthMm:rounded(width),heightMm:rounded(height),
  exactRatio:width/a+':'+height/a,orientation:width===height?'square':width>height?'landscape':'portrait'},null,2)+'\n';
}

function worksheetAddress(value:string){
 const match=/^([A-Z]{1,3})([1-9][0-9]{0,6})$/.exec(value);
 if(!match)throw Error('Merged ranges must use plain A1 addresses.');
 const col=[...match[1]].reduce((n,ch)=>n*26+ch.charCodeAt(0)-64,0),row=Number(match[2]);
 if(col>16384||row>1048576)throw Error('A merged range is outside the worksheet grid.');
 return {col,row};
}

export async function spreadsheetMergedRanges(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const parts=await ordered(read,'xl/workbook.xml',x,'workbook','sheets','sheet','worksheet',/^xl\/worksheets\/sheet\d+\.xml$/);
 let total=0;
 const worksheets=[];
 for(const {node,full} of parts){
  const name=node.getAttribute('name')??'',visibility=node.getAttribute('state')??'visible';
  if(!name||name.length>31||!['visible','hidden','veryHidden'].includes(visibility))throw Error('Unsupported worksheet name or visibility.');
  const sheet=await read(full,x,'worksheet');
  if(sheet.getElementsByTagNameNS(mc,'AlternateContent').length)throw Error('Alternate worksheet markup is not supported.');
  const groups=children(sheet,x,'mergeCells');
  if(groups.length>1)throw Error('A worksheet has repeated merged-range sections.');
  const seen=new Set<string>();
  const ranges=(groups.length?children(groups[0],x,'mergeCell'):[]).map(item=>{
   if(++total>2000)throw Error('Use a workbook with no more than 2,000 merged-range records.');
   const ref=item.getAttribute('ref')??'',sub=ref.split(':');
   if(sub.length!==2||seen.has(ref))throw Error('Invalid or repeated merged range.');
   const start=worksheetAddress(sub[0]),end=worksheetAddress(sub[1]);
   if(start.col>end.col||start.row>end.row||(start.col===end.col&&start.row===end.row))throw Error('Invalid merged-range dimensions.');
   seen.add(ref);
   return {range:ref,rows:end.row-start.row+1,columns:end.col-start.col+1};
  });
  worksheets.push({name,visibility,ranges});
 }
 return JSON.stringify({mergedRangeRecords:total,worksheets},null,2)+'\n';
}

export async function documentBookmarkMap(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'word/document.xml','wordprocessingml.document.main');
 const body=exactlyOne(await read('word/document.xml',w,'document'),w,'body');
 const starts=new Map<string,{name:string;startBlock:number;endBlock:number|null}>();
 const ends=new Set<string>();
 for(let index=0;index<body.children.length;index++){
  const pending=[body.children[index]];
  while(pending.length){
   const el=pending.pop()!;
   if(el.namespaceURI===mc&&el.localName==='AlternateContent')throw Error('Alternate Word markup cannot be inventoried.');
   if(el.namespaceURI===w){
    if(['txbxContent','altChunk','del','moveFrom'].includes(el.localName))continue;
    if(el.localName==='bookmarkStart'||el.localName==='bookmarkEnd'){
     const id=el.getAttributeNS(w,'id')??'';
     if(!/^[0-9]{1,10}$/.test(id))throw Error('A bookmark marker has an invalid numeric ID.');
     const key=String(Number(id));
     if(el.localName==='bookmarkStart'){
      const name=el.getAttributeNS(w,'name')??'';
      if(!name||name.length>256||starts.has(key)||starts.size>=1000)throw Error('Invalid, repeated or excessive bookmark starts (limit 1,000).');
      starts.set(key,{name,startBlock:index+1,endBlock:null});
     }else{
      if(ends.has(key)||ends.size>=1000)throw Error('Invalid, repeated or excessive bookmark ends (limit 1,000).');
      ends.add(key);
      const start=starts.get(key);
      if(start)start.endBlock=index+1;
     }
    }
   }
   for(let j=el.children.length-1;j>=0;j--)pending.push(el.children[j]);
  }
 }
 const bookmarks=[...starts.values()];
 return JSON.stringify({scope:'Main body only; block numbers are not page numbers',bookmarkStarts:bookmarks.length,
  unpairedStarts:bookmarks.filter(b=>b.endBlock===null).length,
  unmatchedEndMarkers:[...ends].filter(id=>!starts.has(id)||starts.get(id)?.endBlock===null).length,bookmarks},null,2)+'\n';
}

// Inspect declared descriptions, without reading picture pixels or exposing their text.
export async function powerpointPictureAltAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'ppt/presentation.xml','presentationml.presentation.main');
 const parts=await ordered(read,'ppt/presentation.xml',p,'presentation','sldIdLst','sldId','slide',/^ppt\/slides\/slide\d+\.xml$/);
 let pictures=0,missing=0;
 const slides=[];
 for(let i=0;i<parts.length;i++){
  const slide=await read(parts[i].full,p,'sld');
  const tree=exactlyOne(exactlyOne(slide,p,'cSld'),p,'spTree');
  if(tree.getElementsByTagNameNS(mc,'AlternateContent').length)throw Error('Alternate picture markup cannot be audited reliably.');
  const items=Array.from(tree.getElementsByTagNameNS(p,'pic'));
  const withoutDescription:number[]=[];
  for(let j=0;j<items.length;j++){
   if(++pictures>1500)throw Error('Use a deck with no more than 1,500 picture elements.');
   const props=exactlyOne(exactlyOne(items[j],p,'nvPicPr'),p,'cNvPr');
   if(!(props.getAttribute('descr')??'').trim()){withoutDescription.push(j+1);missing++;}
  }
  slides.push({slide:i+1,hidden:['0','false'].includes(slide.getAttribute('show')??''),pictures:items.length,withoutDescription});
 }
 return JSON.stringify({scope:'Stored picture descriptions only; not accessibility certification',pictures,missingDescriptions:missing,slides},null,2)+'\n';
}

export async function excelNameScopeAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const main=await read('xl/workbook.xml',x,'workbook');
 const sheets=children(exactlyOne(main,x,'sheets'),x,'sheet');
 if(!sheets.length||sheets.length>80)throw Error('Use a workbook with 1 to 80 sheets.');
 const groups=children(main,x,'definedNames');
 if(groups.length>1)throw Error('Workbook has more than one defined-name section.');
 const entries=groups.length?children(groups[0],x,'definedName'):[];
 if(entries.length>1200)throw Error('Use a workbook with at most 1,200 defined names.');
 const names=entries.map(el=>{
  const name=el.getAttribute('name')??'',visibility=el.getAttribute('hidden')??'0',sheetID=el.getAttribute('localSheetId');
  if(!name.trim()||name.length>255||!['0','1','false','true'].includes(visibility))throw Error('A name has invalid text or visibility.');
  let sheet:number|null=null;
  if(sheetID!==null){
   if(!/^(?:0|[1-9]\d?)$/.test(sheetID)||Number(sheetID)>=sheets.length)throw Error('A defined name points outside the workbook sheet order.');
   sheet=Number(sheetID)+1;
  }
  return {name,scope:sheet===null?'workbook':'worksheet',sheet,hidden:visibility==='1'||visibility==='true'};
 });
 return JSON.stringify({scope:'Declared names only; targets, cell values and expressions omitted',nameCount:names.length,names},null,2)+'\n';
}

const recognizedFields=new Set(['AUTHOR','DATE','DOCPROPERTY','FILENAME','HYPERLINK','INCLUDEPICTURE','INCLUDETEXT','LINK','MERGEFIELD','NUMPAGES','PAGE','PAGEREF','REF','SEQ','TOC']);
const fieldType=(s:string)=>{
 const token=/^\s*([A-Za-z]+)(?=\s|$)/.exec(s)?.[1]?.toUpperCase();
 return token&&recognizedFields.has(token)?token:'OTHER';
};
export async function wordFieldTypeMap(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'word/document.xml','wordprocessingml.document.main');
 const body=exactlyOne(await read('word/document.xml',w,'document'),w,'body');
 const fields:{block:number;kind:string;encoding:string}[]=[],open:{block:number;parts:string;startedResult:boolean}[]=[];
 const record=(block:number,parts:string,encoding:string)=>{
  if(fields.length>=1000)throw Error('The main body exceeds the 1,000 supported field marker limit.');
  fields.push({block,kind:fieldType(parts),encoding});
 };
 let unmatchedBoundaryMarkers=0;
 for(let i=0;i<body.children.length;i++){
  const stack=[body.children[i]];
  while(stack.length){
   const el=stack.pop()!;
   if(el.namespaceURI===mc&&el.localName==='AlternateContent')throw Error('Alternate field markup is outside the supported scope.');
   if(el.namespaceURI===w){
    if(['txbxContent','altChunk','del','moveFrom'].includes(el.localName))continue;
    if(el.localName==='fldSimple')record(i+1,el.getAttributeNS(w,'instr')??'','simple');
    if(el.localName==='fldChar'){
     const type=el.getAttributeNS(w,'fldCharType'),current=open.at(-1);
     if(type==='begin'){
      if(open.length>=40)throw Error('Too many nested field boundaries.');
      open.push({block:i+1,parts:'',startedResult:false});
     }else if(type==='separate'&&current&&!current.startedResult){current.startedResult=true;}
     else if(type==='end'&&current){open.pop();record(current.block,current.parts,'complex');}
     else unmatchedBoundaryMarkers++;
    }
    if(el.localName==='instrText'){
     const current=open.at(-1);
     if(current&&!current.startedResult)current.parts=(current.parts+(el.textContent??'').slice(0,128)).slice(0,128);
    }
   }
   for(let j=el.children.length-1;j>=0;j--)stack.push(el.children[j]);
  }
 }
 fields.sort((a,b)=>a.block-b.block);
 return JSON.stringify({scope:'Main body field types only; instructions, arguments and displayed values omitted',
  completeFields:fields.length,unfinishedFields:open.length,unmatchedBoundaryMarkers,fields},null,2)+'\n';
}

// Report stored transition declarations; do not render or execute slide effects.
export async function pptxTransitionMap(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'ppt/presentation.xml','presentationml.presentation.main');
 const parts=await ordered(read,'ppt/presentation.xml',p,'presentation','sldIdLst','sldId','slide',/^ppt\/slides\/slide\d+\.xml$/);
 const recognized=new Set(['blinds','checker','circle','comb','cover','cut','diamond','dissolve','fade','newsflash','plus','pull','push','random','randomBar','split','strips','wedge','wheel','wipe','zoom']);
 const slides=[];
 for(let i=0;i<parts.length;i++){
  const slide=await read(parts[i].full,p,'sld');
  if(children(slide,mc,'AlternateContent').length)throw Error('Alternate slide transition markup is outside this report’s scope.');
  const items=children(slide,p,'transition');
  if(items.length>1)throw Error('A slide contains multiple transition declarations.');
  const hidden=['false','0'].includes(slide.getAttribute('show')??'');
  if(!items.length){slides.push({slide:i+1,hidden,transition:null});continue;}
  const item=items[0],speed=item.getAttribute('spd'),time=item.getAttribute('advTm'),click=item.getAttribute('advClick')??'true';
  if((speed!==null&&!['slow','med','fast'].includes(speed))||(time!==null&&(!/^\d{1,10}$/.test(time)||Number(time)>4294967295))||!['0','1','false','true'].includes(click))
   throw Error('A slide declares unsupported transition timing.');
  const effects=Array.from(item.children).filter(e=>!(e.namespaceURI===p&&['sndAc','extLst'].includes(e.localName)));
  if(effects.length>1)throw Error('Multiple transition effects are not supported.');
  const effect=effects.length?effects[0].namespaceURI===p&&recognized.has(effects[0].localName)?effects[0].localName:'other':null;
  slides.push({slide:i+1,hidden,transition:{effect,speed,advanceAfterMs:time===null?null:Number(time),advanceOnClick:click==='true'||click==='1'}});
 }
 return JSON.stringify({scope:'Stored per-slide transition declarations; not playback timing',slides},null,2)+'\n';
}

export async function xlsxViewPaneAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const parts=await ordered(read,'xl/workbook.xml',x,'workbook','sheets','sheet','worksheet',/^xl\/worksheets\/sheet\d+\.xml$/);
 const sheets=[];
 let viewCount=0;
 for(const {full} of parts){
  const sheet=await read(full,x,'worksheet'),views=children(sheet,x,'sheetViews');
  if(views.length>1)throw Error('A worksheet defines multiple view sections.');
  const options=views.length?children(views[0],x,'sheetView'):[];
  const panes=[];
  for(let v=0;v<options.length;v++){
   if(++viewCount>240)throw Error('Use a workbook with no more than 240 stored worksheet views.');
   const candidates=children(options[v],x,'pane');
   if(candidates.length>1)throw Error('A worksheet view contains more than one pane.');
   if(!candidates.length){panes.push({view:v+1,pane:null});continue;}
   const node=candidates[0],state=node.getAttribute('state')??'split',topLeftCell=node.getAttribute('topLeftCell');
   const activePane=node.getAttribute('activePane')??'topLeft';
   if(!['frozen','frozenSplit','split'].includes(state)||!['bottomRight','topRight','bottomLeft','topLeft'].includes(activePane))throw Error('Unsupported worksheet pane mode or active pane.');
   if(topLeftCell!==null)worksheetAddress(topLeftCell);
   const value=(axis:string,max:number)=>{
    const src=node.getAttribute(axis)??'0';
    if(!/^\d{1,10}(?:\.\d{1,8})?$/.test(src)||(state!=='split'&&(!Number.isInteger(Number(src))||Number(src)>max)))throw Error('Unsupported stored worksheet split amount.');
    return Number(src);
   };
   panes.push({view:v+1,pane:{state,horizontalSplit:value('xSplit',16384),verticalSplit:value('ySplit',1048576),unit:state==='split'?'twips':'cells',topLeftCell,activePane}});
  }
  sheets.push({sheet:sheets.length+1,views:panes});
 }
 return JSON.stringify({scope:'Stored worksheet pane settings; no cell contents or sheet names',sheets},null,2)+'\n';
}

export async function docxListInstanceAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'word/document.xml','wordprocessingml.document.main');
 const body=exactlyOne(await read('word/document.xml',w,'document'),w,'body');
 const rels=await read('word/_rels/document.xml.rels',pkg,'Relationships',true);
 const numberingRelations=rels?relationships(rels).filter(x=>x.type===rel+'/numbering'):[];
 if(numberingRelations.length>1||numberingRelations.some(x=>!['','Internal'].includes(x.mode)||!['numbering.xml','/word/numbering.xml'].includes(x.target)))
  throw Error('Unsupported Word numbering part relationship.');
 const numbering=numberingRelations.length?await read('word/numbering.xml',w,'numbering'):undefined;
 const declared=new Set<string>(),instances=new Map<string,Map<number,number>>();
 const id=(src:string|null)=>{
  if(!src||!/^\d{1,10}$/.test(src))throw Error('Invalid numbering ID.');
  return String(Number(src));
 };
 for(const e of numbering?children(numbering,w,'num'):[]){
  const k=id(e.getAttributeNS(w,'numId'));
  if(declared.has(k)||declared.size===4000)throw Error('Duplicate or excessive declared numbering instances.');
  declared.add(k);
 }
 let covered=0,disabled=0;
 const pending=Array.from(body.children).reverse();
 while(pending.length){
  const el=pending.pop()!;
  if(el.namespaceURI===mc&&el.localName==='AlternateContent')throw Error('Alternate Word markup is outside this audit’s scope.');
  if(el.namespaceURI===w){
   if(['txbxContent','altChunk','del','moveFrom'].includes(el.localName))continue;
   if(el.localName==='p'){
    const props=children(el,w,'pPr');
    if(props.length>1)throw Error('A paragraph has repeated properties.');
    const group=props.length?children(props[0],w,'numPr'):[];
    if(group.length>1)throw Error('A paragraph has repeated numbering properties.');
    if(group.length){
     const nums=children(group[0],w,'numId'),levels=children(group[0],w,'ilvl');
     if(nums.length>1||levels.length>1)throw Error('A paragraph has repeated numbering identifiers.');
     if(nums.length){
      const k=id(nums[0].getAttributeNS(w,'val'));
      if(k==='0'){disabled++;}
      else{
       const level=levels.length?(levels[0].getAttributeNS(w,'val')??''):'0';
       if(!/^[0-8]$/.test(level)||++covered>8000)throw Error('Unsupported list level or too many numbered paragraphs.');
       const record=instances.get(k)??new Map<number,number>();
       record.set(Number(level),(record.get(Number(level))??0)+1);
       instances.set(k,record);
      }
     }
    }
   }
  }
  for(let j=el.children.length-1;j>=0;j--)pending.push(el.children[j]);
 }
 return JSON.stringify({scope:'Direct main-body numbered paragraphs only; no text, inherited styles or displayed numbers',numberedParagraphs:covered,
  disabledParagraphs:disabled,instances:[...instances].map(([id,v])=>({id:Number(id),declared:declared.has(id),levels:[...v].sort((a,b)=>a[0]-b[0]).map(([level,paragraphs])=>({level,paragraphs}))}))},null,2)+'\n';
}

// Inspect declarations only. Do not open media targets or follow any external URL.
export async function pptxMediaRelationshipAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'ppt/presentation.xml','presentationml.presentation.main');
 const parts=await ordered(read,'ppt/presentation.xml',p,'presentation','sldIdLst','sldId','slide',/^ppt\/slides\/slide\d+\.xml$/);
 const kinds=new Map([[rel+'/image','image'],[rel+'/audio','audio'],[rel+'/video','video'],['http://schemas.microsoft.com/office/2007/relationships/media','office-media']]);
 const slides=[];
 for(const {full} of parts){
  const slide=await read(full,p,'sld'),hidden=['false','0'].includes(slide.getAttribute('show')??'');
  const part=await read(full.replace('/slides/','/slides/_rels/')+'.rels',pkg,'Relationships',true);
  const media=new Map<string,{kind:string;internal:number;external:number}>();
  for(const r of part?relationships(part):[]){
   const kind=kinds.get(r.type);
   if(!kind)continue;
   if(!r.target||!['Internal','External',''].includes(r.mode))throw Error('A media relationship has a missing target or unsupported mode.');
   const bucket=media.get(kind)??{kind,internal:0,external:0};
   if(r.mode==='External')bucket.external++;
   else bucket.internal++;
   media.set(kind,bucket);
  }
  slides.push({slide:slides.length+1,hidden,relationships:[...media.values()].sort((a,b)=>a.kind<b.kind?-1:a.kind>b.kind?1:0)});
 }
 return JSON.stringify({scope:'Direct slide media relationships only; targets and contents omitted. Counts are not distinct assets.',slides},null,2)+'\n';
}

export async function xlsxConditionScopeAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const parts=await ordered(read,'xl/workbook.xml',x,'workbook','sheets','sheet','worksheet',/^xl\/worksheets\/sheet\d+\.xml$/);
 const x14='http://schemas.microsoft.com/office/spreadsheetml/2009/9/main';
 const ruleKinds=new Set('expression cellIs colorScale dataBar iconSet top10 uniqueValues duplicateValues containsText notContainsText beginsWith endsWith containsBlanks notContainsBlanks containsErrors notContainsErrors timePeriod aboveAverage'.split(' '));
 const sheets=[];
 let groupCount=0,ruleCount=0,rangeCount=0;
 for(const {node,full} of parts){
  const sheet=await read(full,x,'worksheet'),visibility=node.getAttribute('state')??'visible';
  if(!['visible','hidden','veryHidden'].includes(visibility))throw Error('Unsupported worksheet visibility.');
  if(children(sheet,mc,'AlternateContent').length)throw Error('Alternate worksheet markup is outside this audit’s scope.');
  const groups=children(sheet,x,'conditionalFormatting').map(group=>{
   if(++groupCount>500)throw Error('Use a workbook with at most 500 conditional formatting groups.');
   const raw=(group.getAttribute('sqref')??'').trim();
   if(!raw||raw.length>2400)throw Error('Missing or excessive conditional formatting ranges.');
   const ranges=raw.split(/[ \t\n\r]+/).map(ref=>{
    if(++rangeCount>1500)throw Error('Use a workbook with at most 1,500 conditional formatting range records.');
    const cells=ref.split(':');
    if(cells.length>2)throw Error('Invalid conditional formatting range.');
    try{
     const first=worksheetAddress(cells[0]),last=worksheetAddress(cells[1]??cells[0]);
     if(first.row>last.row||first.col>last.col)throw Error();
    }catch{throw Error('Use conditional formatting ranges in forward worksheet A1 notation.');}
    return ref;
   });
   const rules=children(group,x,'cfRule').map(rule=>{
    if(++ruleCount>1500)throw Error('Use a workbook with at most 1,500 conditional formatting rule records.');
    const kind=rule.getAttribute('type')??'',priority=rule.getAttribute('priority')??'',stop=rule.getAttribute('stopIfTrue')??'0';
    if(!kind||!/^\d{1,10}$/.test(priority)||Number(priority)<1||Number(priority)>2147483647||!['0','1','true','false'].includes(stop))
     throw Error('A conditional formatting rule has unsupported priority, type or stop condition.');
    return {kind:ruleKinds.has(kind)?kind:'other',priority:Number(priority),stopIfTrue:stop==='1'||stop==='true'};
   });
   if(!rules.length)throw Error('A conditional formatting group contains no supported rule record.');
   return {ranges,rules};
  });
  const extendedRulesPresent=sheet.getElementsByTagNameNS(x14,'conditionalFormatting').length>0;
  sheets.push({sheet:sheets.length+1,visibility,extendedRulesPresent,groups});
 }
 return JSON.stringify({scope:'Standard conditional formatting declarations only; rules are not evaluated. Formulas, names and cell values omitted.',sheets},null,2)+'\n';
}

export async function docxTableHeaderAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'word/document.xml','wordprocessingml.document.main');
 const body=exactlyOne(await read('word/document.xml',w,'document'),w,'body');
 const candidates=children(body,w,'tbl');
 if(candidates.length>300)throw Error('Use a document with at most 300 direct body tables.');
 if(children(body,mc,'AlternateContent').length)throw Error('Alternate table markup is outside this audit’s scope.');
 const tables=[];
 let rows=0;
 for(const table of candidates){
  if(Array.from(table.children).some(el=>(el.namespaceURI===w&&['sdt','customXml','ins','del','moveFrom','moveTo'].includes(el.localName))||(el.namespaceURI===mc&&el.localName==='AlternateContent')))
   throw Error('Wrapped or alternate table rows are outside this audit’s scope.');
  const declaredRows=children(table,w,'tr'),markedRows:number[]=[],explicitlyOffRows:number[]=[];
  let leadingHeaderRows=0;
  for(let i=0;i<declaredRows.length;i++){
   if(++rows>8000)throw Error('Use a document with at most 8,000 direct table rows.');
   const props=children(declaredRows[i],w,'trPr');
   if(props.length>1)throw Error('A table row has repeated properties.');
   const flags=props.length?children(props[0],w,'tblHeader'):[];
   if(flags.length>1)throw Error('A table row has repeated header declarations.');
   if(!flags.length)continue;
   const value=flags[0].getAttributeNS(w,'val')??'true';
   if(['1','true','on'].includes(value)){
    markedRows.push(i+1);
    if(leadingHeaderRows===i)leadingHeaderRows++;
   }else if(['0','false','off'].includes(value))explicitlyOffRows.push(i+1);
   else throw Error('A table row has an invalid repeating header setting.');
  }
  tables.push({table:tables.length+1,rows:declaredRows.length,leadingHeaderRows,nonLeadingMarkedRows:markedRows.filter(row=>row>leadingHeaderRows),explicitlyOffRows});
 }
 return JSON.stringify({scope:'Direct main-body tables and row declarations only; no pagination, nested tables or cell contents.',tables},null,2)+'\n';
}

export async function pptxSectionInventory(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'ppt/presentation.xml','presentationml.presentation.main');
 const main=await read('ppt/presentation.xml',p,'presentation');
 const list=children(exactlyOne(main,p,'sldIdLst'),p,'sldId');
 if(!list.length||list.length>80)throw Error('Use a deck with between 1 and 80 slides.');
 const numbers=new Map<string,number>();
 const slideID=(s:string|null)=>{
  if(!s||!/^\d{1,10}$/.test(s)||Number(s)<256||Number(s)>2147483647)throw Error('Invalid PowerPoint slide ID.');
  return String(Number(s));
 };
 for(const item of list){
  const id=slideID(item.getAttribute('id'));
  if(numbers.has(id))throw Error('The deck declares duplicate slide IDs.');
  numbers.set(id,numbers.size+1);
 }
 const p14='http://schemas.microsoft.com/office/powerpoint/2010/main';
 const lists=children(main,p,'extLst').flatMap(e=>children(e,p,'ext')).flatMap(e=>children(e,p14,'sectionLst'));
 if(lists.length>1)throw Error('The deck has conflicting PowerPoint section lists.');
 const ranges=lists.length?children(lists[0],p14,'section'):[];
 if(ranges.length>120)throw Error('Use no more than 120 stored sections.');
 const used=new Set<number>();
 const sections=ranges.map((node,i)=>{
  const ids=children(exactlyOne(node,p14,'sldIdLst'),p14,'sldId');
  const slides=ids.map(node=>{
   const index=numbers.get(slideID(node.getAttribute('id')));
   if(index===undefined||used.has(index))throw Error('A section repeats or refers to an unknown slide.');
   used.add(index);
   return index;
  });
  return {section:i+1,slides};
 });
 const unassignedSlides=[...numbers.values()].filter(n=>!used.has(n));
 return JSON.stringify({scope:'Stored PowerPoint 2010 section list only; titles, content and section names omitted.',slideCount:numbers.size,sections,unassignedSlides},null,2)+'\n';
}

export async function xlsxPrintBreakInventory(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const parts=await ordered(read,'xl/workbook.xml',x,'workbook','sheets','sheet','worksheet',/^xl\/worksheets\/sheet\d+\.xml$/);
 const sheets=[];
 let total=0;
 const integer=(raw:string,min:number,max:number)=>{
  if(!/^\d{1,7}$/.test(raw)||Number(raw)<min||Number(raw)>max)throw Error('A page break lies outside the supported worksheet grid.');
  return Number(raw);
 };
 for(const {full} of parts){
  const worksheet=await read(full,x,'worksheet');
  if(children(worksheet,mc,'AlternateContent').length)throw Error('Alternate worksheet markup is outside this audit’s scope.');
  const breaks=(tag:string,axisLimit:number,spanLimit:number)=>{
   const containers=children(worksheet,x,tag);
   if(containers.length>1)throw Error('The worksheet has repeated page break groups.');
   if(!containers.length)return [];
   return children(containers[0],x,'brk').map(el=>{
    if(++total>1500)throw Error('Use a workbook with no more than 1,500 stored page break records.');
    const after=integer(el.getAttribute('id')??'',0,axisLimit-1);
    const start=integer(el.getAttribute('min')??'0',0,spanLimit-1);
    const end=integer(el.getAttribute('max')??'0',0,spanLimit-1);
    const manual=el.getAttribute('man')??'0',pivot=el.getAttribute('pt')??'0';
    if(start>end||!['0','1','true','false'].includes(manual)||!['0','1','true','false'].includes(pivot))throw Error('A stored page break has invalid flags or span.');
    return {after,spanStart:start+1,spanEnd:end+1,manual:manual==='1'||manual==='true',pivot:pivot==='1'||pivot==='true'};
   });
  };
  sheets.push({sheet:sheets.length+1,rowBreaks:breaks('rowBreaks',1048576,16384),columnBreaks:breaks('colBreaks',16384,1048576)});
 }
 return JSON.stringify({scope:'Stored worksheet page break records only. No print area, computed pagination, sheet names or cell values.',sheets},null,2)+'\n';
}

export async function docxSectionStories(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'word/document.xml','wordprocessingml.document.main');
 const body=exactlyOne(await read('word/document.xml',w,'document'),w,'body');
 // Section properties are on paragraph properties for intermediate sections and directly on body for the final section.
 const ends=children(body,w,'sectPr');
 if(ends.length>1||(ends.length&&body.lastElementChild!==ends[0]))throw Error('Invalid final Word section properties.');
 if(children(body,mc,'AlternateContent').length)throw Error('Alternate Word markup is outside this audit’s scope.');
 const sections:Element[]=[];
 for(const paragraph of children(body,w,'p')){
  const props=children(paragraph,w,'pPr');
  if(props.length>1)throw Error('A paragraph has repeated properties.');
  if(!props.length)continue;
  const item=children(props[0],w,'sectPr');
  if(item.length>1)throw Error('A paragraph has repeated section properties.');
  sections.push(...item);
 }
 if(sections.length>299)throw Error('Use a document with no more than 300 main-body sections.');
 const r=await read('word/_rels/document.xml.rels',pkg,'Relationships',true);
 const refs=new Map((r?relationships(r):[]).map(v=>[v.id,v]));
 const variants=['default','first','even'] as const;
 type Variant=typeof variants[number];
 const previous={header:new Map<Variant,number>(),footer:new Map<Variant,number>()};
 const rows=[...sections,ends[0]??null].map((node,i)=>{
  const seq=i+1;
  const story=(kind:'header'|'footer')=>{
   const direct=new Map<Variant,string>();
   for(const entry of node?children(node,w,kind+'Reference'):[]){
    const variant=entry.getAttributeNS(w,'type');
    if(!variant||!variants.includes(variant as Variant)||direct.has(variant as Variant))throw Error('A section has an unsupported or duplicate header/footer variant.');
    const id=entry.getAttributeNS(rel,'id')??'';
    direct.set(variant as Variant,id);
   }
   return variants.map(variant=>{
    if(direct.has(variant)){
     const relation=refs.get(direct.get(variant)!);
     const valid=!!relation&&relation.type===rel+'/'+kind&&['Internal',''].includes(relation.mode)&&RegExp('^(?:/word/)?'+kind+'[0-9]+[.]xml$').test(relation.target);
     if(valid)previous[kind].set(variant,seq);
     else previous[kind].delete(variant);
     return {variant,state:valid?'direct-reference':'unresolved-reference',sourceSection:valid?seq:null};
    }
    const source=previous[kind].get(variant)??null;
    return {variant,state:source===null?'no-prior-reference':'candidate-inherited-reference',sourceSection:source};
   });
  };
  return {section:seq,headers:story('header'),footers:story('footer')};
 });
 return JSON.stringify({scope:'Direct main-body section references and candidate previous-section lineage. Does not determine rendered pages, settings or target contents.',sections:rows},null,2)+'\n';
}

export async function pptxShowSetupAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'ppt/presentation.xml','presentationml.presentation.main');
 const deck=await read('ppt/presentation.xml',p,'presentation');
 const ids=children(deck,p,'sldIdLst');
 if(ids.length>1)throw Error('Duplicate presentation slide lists.');
 const slideCount=ids[0]?children(ids[0],p,'sldId').length:0;
 const relationships=await read('ppt/_rels/presentation.xml.rels',pkg,'Relationships',true);
 const matches=relationships?children(relationships,pkg,'Relationship').filter(e=>e.getAttribute('Type')===rel+'/presProps'):[];
 if(matches.length>1)throw Error('Duplicate presentation properties relationships.');
 const scope='Stored slide-show setup only; does not play slides, apply defaults or inspect transition timing.';
 if(!matches.length)return {scope,slideCount,settings:null};
 const link=matches[0];
 if(!['','Internal'].includes(link.getAttribute('TargetMode')??'')||!['presProps.xml','/ppt/presProps.xml'].includes(link.getAttribute('Target')??''))
  throw Error('The presentation properties use an unsupported path.');
 const contentTypes=await read('[Content_Types].xml',ct,'Types');
 const overrides=children(contentTypes,ct,'Override').filter(e=>e.getAttribute('PartName')==='/ppt/presProps.xml');
 if(overrides.length!==1||overrides[0].getAttribute('ContentType')!=='application/vnd.openxmlformats-officedocument.presentationml.presProps+xml')
  throw Error('The presentation properties have an unsupported content type.');
 const props=await read('ppt/presProps.xml',p,'presentationPr');
 const shows=children(props,p,'showPr');
 if(shows.length>1)throw Error('Duplicate slide-show settings.');
 if(!shows.length)return {scope,slideCount,settings:null};
 const show=shows[0];
 const choose=(names:string[])=>{
  const chosen=Array.from(show.children).filter(e=>e.namespaceURI===p&&names.includes(e.localName));
  if(chosen.length>1)throw Error('Conflicting slide-show settings.');
  return chosen[0];
 };
 const flag=(name:string)=>{
  const value=show.getAttribute(name);
  if(value===null)return null;
  if(value==='true'||value==='1')return true;
  if(value==='false'||value==='0')return false;
  throw Error('Invalid stored slide-show switch.');
 };
 const mode=choose(['present','browse','kiosk'])?.localName??null;
 const selected=choose(['sldAll','sldRg','custShow']);
 let selection:null|{kind:'all'|'custom-show'}|{kind:'range';first:number;last:number}=null;
 if(selected?.localName==='sldAll')selection={kind:'all'};
 if(selected?.localName==='custShow')selection={kind:'custom-show'};
 if(selected?.localName==='sldRg'){
  const index=(attr:string)=>{
   const val=selected.getAttribute(attr)??'';
   if(!/^\d{1,10}$/.test(val)||Number(val)<1||Number(val)>slideCount)throw Error('The stored slide range is outside the deck.');
   return Number(val);
  };
  const first=index('st'),last=index('end');
  if(first>last)throw Error('The stored slide range ends before it starts.');
  selection={kind:'range',first,last};
 }
 return {scope,slideCount,settings:{mode,selection,loop:flag('loop'),useTimings:flag('useTimings'),showAnimation:flag('showAnimation'),showNarration:flag('showNarration')}};
}


export async function xlsxCustomViewAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const book=await read('xl/workbook.xml',x,'workbook');
 const containers=children(book,x,'customWorkbookViews');
 if(containers.length>1)throw Error('Duplicate workbook custom view containers.');
 const views=containers[0]?children(containers[0],x,'customWorkbookView'):[];
 if(views.length>250)throw Error('This workbook has more than 250 stored custom views.');
 const bool=(node:Element,key:string)=>{
  const val=node.getAttribute(key);
  if(val===null)return null;
  if(val==='true'||val==='1')return true;
  if(val==='false'||val==='0')return false;
  throw Error('A stored custom-view switch is malformed.');
 };
 const audit=views.map((node,i)=>({view:i+1,includesPrintSettings:bool(node,'includePrintSettings'),includesHiddenRowsColumnsAndFilters:bool(node,'includeHiddenRowCol'),showsSheetTabs:bool(node,'showSheetTabs')}));
 return {scope:'Stored workbook custom-view switches only; null means undeclared. Omits view names, IDs, sheet data and worksheet-level settings.',views:audit};
}
export async function docxContentControlAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'word/document.xml','wordprocessingml.document.main');
 const body=exactlyOne(await read('word/document.xml',w,'document'),w,'body');
 const controls=Array.from(body.getElementsByTagNameNS(w,'sdt'));
 if(controls.length>1000)throw Error('This main document contains more than 1,000 content control declarations.');
 const types=new Set(['richText','text','picture','comboBox','dropDownList','date','group','docPartObj','docPartList','citation','equation','bibliography']);
 const w14='http://schemas.microsoft.com/office/word/2010/wordml';
 const w15='http://schemas.microsoft.com/office/word/2012/wordml';
 const audit=[];
 for(const node of controls){
  // Do not interpret unselected compatibility alternatives or revision deletions.
  let parent=node.parentElement, nested=false, outsideScope=false, depth=0;
  while(parent&&parent!==body){
   if(++depth>256)throw Error('A content control exceeds the supported nesting depth.');
   if(parent.namespaceURI===mc||(parent.namespaceURI===w&&['del','moveFrom','txbxContent'].includes(parent.localName))){outsideScope=true;break;}
   if(parent.namespaceURI===w&&parent.localName==='sdt')nested=true;
   parent=parent.parentElement;
  }
  if(outsideScope)continue;
  const props=children(node,w,'sdtPr');
  if(props.length>1)throw Error('A control has duplicate property declarations.');
  const properties=props[0]?Array.from(props[0].children):[];
  const typed=properties.filter(el=>(el.namespaceURI===w&&types.has(el.localName))||(el.namespaceURI===w14&&el.localName==='checkbox')||(el.namespaceURI===w15&&['repeatingSection','repeatingSectionItem'].includes(el.localName)));
  if(typed.length>1)throw Error('A control declares multiple recognized control types.');
  const locks=properties.filter(el=>el.namespaceURI===w&&el.localName==='lock');
  if(locks.length>1)throw Error('A control has multiple stored lock declarations.');
  const lock=locks[0]?.getAttributeNS(w,'val')??null;
  if(locks.length&&(!lock||!['sdtLocked','contentLocked','unlocked','sdtContentLocked'].includes(lock)))throw Error('A stored content control lock is invalid.');
  audit.push({control:audit.length+1,type:typed[0]?.localName??'unspecified',nested,lock,hasDataBinding:properties.some(el=>el.namespaceURI===w&&el.localName==='dataBinding')});
 }
 return {scope:'Recognized controls in the main body only; text, aliases, IDs, bindings and other parts are not exported.',controls:audit};
}

export async function pptxLegacyCommentCount(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'ppt/presentation.xml','presentationml.presentation.main');
 const slides=await ordered(read,'ppt/presentation.xml',p,'presentation','sldIdLst','sldId','slide',/^ppt\/slides\/slide\d+\.xml$/);
 const seen=new Set<string>(), audit=[];
 for(const {full} of slides){
  await read(full,p,'sld');
  const defs=await read(full.replace('/slides/','/slides/_rels/')+'.rels',pkg,'Relationships',true);
  const matches=defs?children(defs,pkg,'Relationship').filter(el=>el.getAttribute('Type')===rel+'/comments'):[];
  if(matches.length>1)throw Error('A slide has multiple legacy comment relationships.');
  const link=matches[0];
  let storedComments=0;
  if(link){
   const raw=link.getAttribute('Target')??'';
   if(!['','Internal'].includes(link.getAttribute('TargetMode')??'')||!/^([.][.]\/|\/ppt\/)comments\/comment\d+\.xml$/.test(raw))throw Error('Unsupported legacy PowerPoint comment target.');
   const part=raw.replace(/^([.][.]\/|\/ppt\/)/,'ppt/');
   if(seen.has(part))throw Error('Two slides reference the same legacy comment part.');
   seen.add(part);
   storedComments=children(await read(part,p,'cmLst'),p,'cm').length;
   if(storedComments>2500)throw Error('At most 2,500 legacy entries per slide are supported.');
  }
  audit.push({slide:audit.length+1,legacyPartPresent:!!link,storedComments});
 }
 return {scope:'Legacy slide comment parts only; excludes modern threads, author names, dates and comment text.',slides:audit};
}

export async function xlsxPrintMarginsAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const sheets=await ordered(read,'xl/workbook.xml',x,'workbook','sheets','sheet','worksheet',/^xl\/worksheets\/sheet\d+\.xml$/);
 const audit=[];
 for(const {full} of sheets){
  const ws=await read(full,x,'worksheet');
  if(children(ws,mc,'AlternateContent').length)throw Error('Alternate worksheet markup is outside this audit’s scope.');
  const declarations=children(ws,x,'pageMargins');
  if(declarations.length>1)throw Error('A worksheet has multiple page margin declarations.');
  const node=declarations[0];
  const margin=(attr:string)=>{
   if(!node)return null;
   const raw=node.getAttribute(attr)?.trim()??'';
   if(!/^(?:\+?(?:\d{1,3}(?:\.\d{0,12})?|\.\d{1,12})(?:[eE][+-]?\d{1,2})?)$/.test(raw))throw Error('A worksheet has a malformed stored margin.');
   const val=Number(raw);
   if(!Number.isFinite(val)||val<0||val>100||(val!==0&&val<1e-12))throw Error('A worksheet margin lies outside the supported 0–100 inch range.');
   return val;
  };
  audit.push({sheet:audit.length+1,marginsInches:node?{left:margin('left'),right:margin('right'),top:margin('top'),bottom:margin('bottom'),header:margin('header'),footer:margin('footer')}:null});
 }
 return {scope:'Stored worksheet margins only; inches, no inferred defaults, page layout or sheet data.',sheets:audit};
}

export async function docxProofingLanguageAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'word/document.xml','wordprocessingml.document.main');
 const body=exactlyOne(await read('word/document.xml',w,'document'),w,'body');
 const runs=Array.from(body.getElementsByTagNameNS(w,'r'));
 if(runs.length>12000)throw Error('Use a document with at most 12,000 stored main-body runs.');
 const tally=()=>new Map<string,number>();
 const groups={latin:tally(),eastAsia:tally(),bidi:tally()};
 let checkedRuns=0,directLanguageRuns=0,noProofOn=0,noProofOff=0;
 for(const run of runs){
  let par=run.parentElement,skip=false,depth=0;
  while(par&&par!==body){
   if(++depth>256)throw Error('A run exceeds the supported nesting depth.');
   if(par.namespaceURI===mc||(par.namespaceURI===w&&['del','moveFrom','txbxContent'].includes(par.localName))){skip=true;break;}
   par=par.parentElement;
  }
  if(skip)continue;
  checkedRuns++;
  const props=children(run,w,'rPr');
  if(props.length>1)throw Error('A run has multiple property declarations.');
  if(!props[0])continue;
  const langs=children(props[0],w,'lang'),proof=children(props[0],w,'noProof');
  if(langs.length>1||proof.length>1)throw Error('A run repeats a language or proofing declaration.');
  if(langs[0]){
   directLanguageRuns++;
   for(const [key,attr] of [['latin','val'],['eastAsia','eastAsia'],['bidi','bidi']] as const){
    const tag=langs[0].getAttributeNS(w,attr);
    if(tag===null)continue;
    if(!/^[a-z]{2,8}(?:-[a-z0-9]{1,8}){0,7}$/i.test(tag)||tag.length>32)throw Error('Unsupported language tag in direct run properties.');
    const normalized=tag.toLowerCase(), map=groups[key];
    map.set(normalized,(map.get(normalized)??0)+1);
    if(map.size>120)throw Error('At most 120 language tags per script group are supported.');
   }
  }
  if(proof[0]){
   const val=proof[0].getAttributeNS(w,'val')??'true';
   if(['true','1','on'].includes(val))noProofOn++;
   else if(['false','0','off'].includes(val))noProofOff++;
   else throw Error('A stored proofing switch is malformed.');
  }
 }
 const sorted=(map:Map<string,number>)=>[...map.keys()].sort().map(tag=>({tag,runs:map.get(tag)!}));
 return {scope:'Direct retained main-body run declarations only; no text, inherited styles, headers or effective proofing.',checkedRuns,directLanguageRuns,noProofOn,noProofOff,languages:{latin:sorted(groups.latin),eastAsia:sorted(groups.eastAsia),bidi:sorted(groups.bidi)}};
}
export async function pptxPictureCropAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'ppt/presentation.xml','presentationml.presentation.main');
 const slides=await ordered(read,'ppt/presentation.xml',p,'presentation','sldIdLst','sldId','slide',/^ppt\/slides\/slide\d+\.xml$/);
 const audit=[];
 for(const {full} of slides){
  const tree=exactlyOne(exactlyOne(await read(full,p,'sld'),p,'cSld'),p,'spTree');
  const pending=[...tree.children].reverse(),pictures=[];
  let visited=0;
  while(pending.length){
   const node=pending.pop()!;
   if(++visited>3000)throw Error('At most 3,000 picture and shape nodes per slide are supported.');
   if(node.namespaceURI!==p)continue;
   if(node.localName==='grpSp'){pending.push(...Array.from(node.children).reverse());continue;}
   if(node.localName!=='pic')continue;
   const rects=children(exactlyOne(node,p,'blipFill'),a,'srcRect');
   if(rects.length>1)throw Error('A picture repeats its source crop rectangle.');
   const rect=rects[0];
   const edge=(side:string)=>{
    const raw=rect.getAttribute(side)??'0';
    if(!/^[+-]?\d{1,6}$/.test(raw)||Math.abs(Number(raw))>100000)throw Error('A source crop edge is outside the supported signed ±100% range.');
    return Number(raw)/1000||0;
   };
   pictures.push({picture:pictures.length+1,cropPercent:rect?{left:edge('l'),right:edge('r'),top:edge('t'),bottom:edge('b')}:null});
  }
  audit.push({slide:audit.length+1,pictures});
 }
 return {scope:'Direct slide pictures and pictures in groups only; stored source rectangle percentages, not the rendered crop. No images, names or links are exported.',slides:audit};
}

export async function xlsxHiddenDimensionAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const sheets=await ordered(read,'xl/workbook.xml',x,'workbook','sheets','sheet','worksheet',/^xl\/worksheets\/sheet\d+\.xml$/);
 const audit=[];
 const hidden=(node:Element)=>{
  const raw=node.getAttribute('hidden')??'0';
  if(!['0','1','false','true'].includes(raw))throw Error('A stored visibility flag is malformed.');
  return raw==='1'||raw==='true';
 };
 const index=(raw:string|null,max:number)=>{
  if(!raw||!/^\d{1,7}$/.test(raw)||Number(raw)<1||Number(raw)>max)throw Error('A stored row or column index is out of range.');
  return Number(raw);
 };
 for(const {full} of sheets){
  const ws=await read(full,x,'worksheet'),data=exactlyOne(ws,x,'sheetData');
  const rows=children(data,x,'row'),defs=children(ws,x,'cols').flatMap(group=>children(group,x,'col'));
  if(rows.length>10000||defs.length>5000)throw Error('Choose a workbook with at most 10,000 stored rows and 5,000 column declarations per sheet.');
  const hiddenRows=rows.filter(hidden).map(row=>index(row.getAttribute('r'),1048576));
  if(new Set(hiddenRows).size!==hiddenRows.length)throw Error('A worksheet repeats a hidden row index.');
  const hiddenColumnRanges=defs.filter(hidden).map(col=>{
   const from=index(col.getAttribute('min'),16384),through=index(col.getAttribute('max'),16384);
   if(through<from)throw Error('A stored column range runs backwards.');
   return {from,through};
  });
  audit.push({sheet:audit.length+1,hiddenRows,hiddenColumnRanges});
 }
 return {scope:'Explicit hidden row flags and column ranges in stored worksheet declarations; no cell values, sheet names or inferred effective visibility.',sheets:audit};
}

export async function docxExplicitPageBreakAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'word/document.xml','wordprocessingml.document.main');
 const body=exactlyOne(await read('word/document.xml',w,'document'),w,'body');
 const isRetained=(el:Element)=>{
  for(let par=el.parentElement,depth=0;par&&par!==body;par=par.parentElement){
   if(++depth>256)throw Error('The document exceeds the supported nesting depth.');
   if(par.namespaceURI===mc||(par.namespaceURI===w&&['del','moveFrom','txbxContent'].includes(par.localName)))return false;
  }
  return true;
 };
 const pars=Array.from(body.getElementsByTagNameNS(w,'p')).filter(isRetained);
 if(pars.length>6000)throw Error('Choose a document with at most 6,000 retained main-body paragraphs.');
 const paragraphIndex=new Map(pars.map((par,i)=>[par,{paragraph:i+1,pageBreakBefore:null as boolean|null,manualPageBreaks:0}]));
 for(const [par,row] of paragraphIndex){
  const props=children(par,w,'pPr');
  if(props.length>1)throw Error('A paragraph repeats its property declaration.');
  const flags=props[0]?children(props[0],w,'pageBreakBefore'):[];
  if(flags.length>1)throw Error('A paragraph repeats its page-break-before switch.');
  if(flags[0]){
   const raw=flags[0].getAttributeNS(w,'val')??'true';
   if(!['on','off','true','false','1','0'].includes(raw))throw Error('A stored page-break-before switch is malformed.');
   row.pageBreakBefore=['on','true','1'].includes(raw);
  }
 }
 for(const br of Array.from(body.getElementsByTagNameNS(w,'br'))){
  if(br.getAttributeNS(w,'type')!=='page'||!isRetained(br))continue;
  let par=br.parentElement;
  while(par&&par!==body&&!paragraphIndex.has(par))par=par.parentElement;
  const row=par&&paragraphIndex.get(par);
  if(row)row.manualPageBreaks++;
 }
 return {scope:'Explicit retained main-body page breaks and paragraph switches only; excludes automatic pagination, inherited styles, rendered break markers and text.',checkedParagraphs:pars.length,paragraphs:[...paragraphIndex.values()].filter(row=>row.pageBreakBefore!==null||row.manualPageBreaks!==0)};
}

export async function pptxSlideVisibilityAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'ppt/presentation.xml','presentationml.presentation.main');
 const slides=await ordered(read,'ppt/presentation.xml',p,'presentation','sldIdLst','sldId','slide',/^ppt\/slides\/slide\d+\.xml$/);
 const result=[];
 for(const {full} of slides){
  const slide=await read(full,p,'sld'),raw=slide.getAttribute('show');
  if(raw!==null&&!['0','1','true','false'].includes(raw))throw Error('A slide has a malformed show flag.');
  result.push({slide:result.length+1,show:raw===null?null:raw==='1'||raw==='true'});
 }
 return {scope:'Stored slide show flags in presentation order. Null means not explicitly declared; excludes custom shows, slide content and names.',slides:result};
}

export async function xlsxValidationScopeAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const sheets=await ordered(read,'xl/workbook.xml',x,'workbook','sheets','sheet','worksheet',/^xl\/worksheets\/sheet\d+\.xml$/);
 const result=[];
 const types=['none','whole','decimal','list','date','time','textLength','custom'];
 for(const {full} of sheets){
  const ws=await read(full,x,'worksheet'),groups=children(ws,x,'dataValidations');
  if(groups.length>1)throw Error('A worksheet repeats its standard validation group.');
  const rules=groups[0]?children(groups[0],x,'dataValidation'):[];
  if(rules.length>1000)throw Error('At most 1,000 validation rules per sheet are supported.');
  const parsed=rules.map(rule=>{
   const type=rule.getAttribute('type')??'none';
   if(!types.includes(type))throw Error('A stored validation type is not supported.');
   const raw=rule.getAttribute('sqref')??'';
   if(raw.length>4096)throw Error('A validation range list is too long.');
   const ranges=raw.trim().split(/\s+/);
   const cell=(address:string)=>{
    const match=/^([A-Z]{1,3})([1-9]\d{0,6})$/.exec(address);
    return !!match&&Number(match[2])<=1048576&&[...match[1]].reduce((n,c)=>26*n+c.charCodeAt(0)-64,0)<=16384;
   };
   if(ranges.some(range=>{const edges=range.split(':');return edges.length>2||edges.some(edge=>!cell(edge));}))throw Error('A stored validation range is malformed or out of bounds.');
   return {type,ranges};
  });
  result.push({sheet:result.length+1,rules:parsed});
 }
 return {scope:'Standard worksheet data validation types and stored A1 ranges only. No formula, allowed value, prompt, sheet name or cell value is exported.',sheets:result};
}

export async function docxDirectTabStopAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'word/document.xml','wordprocessingml.document.main');
 const body=exactlyOne(await read('word/document.xml',w,'document'),w,'body');
 const paras=children(body,w,'p');
 if(paras.length>6000)throw Error('At most 6,000 direct body paragraphs are supported.');
 const paragraphs=[];
 const alignments=['clear','left','center','right','decimal','bar','num','start','end'];
 const leaders=['none','dot','hyphen','underscore','heavy','middleDot'];
 for(const [index,par] of paras.entries()){
  const props=children(par,w,'pPr');
  if(props.length>1)throw Error('A paragraph repeats its direct properties.');
  const groups=props[0]?children(props[0],w,'tabs'):[];
  if(groups.length>1)throw Error('A paragraph repeats its direct tab list.');
  if(!groups.length)continue;
  const tabs=children(groups[0],w,'tab');
  if(tabs.length>128)throw Error('At most 128 direct stops per paragraph are supported.');
  const stops=tabs.map(tab=>{
   const position=tab.getAttributeNS(w,'pos')??'',alignment=tab.getAttributeNS(w,'val')??'',leader=tab.getAttributeNS(w,'leader');
   if(!/^-?\d{1,7}$/.test(position)||!alignments.includes(alignment)||(leader!==null&&!leaders.includes(leader)))throw Error('A direct tab stop has an unsupported position, alignment or leader.');
   return {positionTwips:Number(position)||0,alignment,leader};
  });
  paragraphs.push({paragraph:index+1,stops});
 }
 return {scope:'Direct tab declarations on top-level Word body paragraphs, in saved order. No text, style inheritance, default tabs or rendered positions.',checkedParagraphs:paras.length,paragraphs};
}

const chartNs='http://schemas.openxmlformats.org/drawingml/2006/chart';
export async function pptxEmbeddedChartMap(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'ppt/presentation.xml','presentationml.presentation.main');
 const slides=await ordered(read,'ppt/presentation.xml',p,'presentation','sldIdLst','sldId','slide',/^ppt\/slides\/slide\d+\.xml$/);
 const result=[];
 for(const [i,{full}] of slides.entries()){
  const tree=exactlyOne(exactlyOne(await read(full,p,'sld'),p,'cSld'),p,'spTree');
  const frames=Array.from(tree.getElementsByTagNameNS(p,'graphicFrame'));
  if(frames.length>1000)throw Error('At most 1,000 graphic frames per slide are supported.');
  const refs=frames.flatMap(frame=>children(frame,a,'graphic').flatMap(graphic=>children(graphic,a,'graphicData').filter(data=>data.getAttribute('uri')===chartNs).flatMap(data=>children(data,chartNs,'chart'))));
  if(refs.length>1000)throw Error('At most 1,000 chart references per slide are supported.');
  const map=new Map<string,Element>();
  const rels=refs.length?await read(full.replace(/([^/]+)$/,'_rels/$1.rels'),pkg,'Relationships',true):undefined;
  for(const el of rels?children(rels,pkg,'Relationship'):[]){
   const id=el.getAttribute('Id');
   if(!id||map.has(id))throw Error('Invalid or repeated slide relationship ID.');
   map.set(id,el);
  }
  let internalReferences=0,externalReferences=0,unresolvedReferences=0;
  for(const ref of refs){
   const el=map.get(ref.getAttributeNS(rel,'id')??''),mode=el?.getAttribute('TargetMode')??'',target=el?.getAttribute('Target')??'';
   if(el?.getAttribute('Type')!==rel+'/chart'||!target){unresolvedReferences++;continue;}
   if(mode==='External')externalReferences++;
   else if(['','Internal'].includes(mode)&&/^(?:\.\.\/charts\/|\/ppt\/charts\/)chart[1-9]\d*\.xml$/.test(target))internalReferences++;
   else unresolvedReferences++;
  }
  result.push({slide:i+1,internalReferences,externalReferences,unresolvedReferences});
 }
 return {scope:'Conventional chart references on slide graphic frames only. Counts declarations, not chart parts, linked workbook contents or target validity. No relationship target is opened or exported.',slides:result};
}
const protectionSwitches=['sheet','objects','scenarios','formatCells','formatColumns','formatRows','insertColumns','insertRows','insertHyperlinks','deleteColumns','deleteRows','selectLockedCells','sort','autoFilter','pivotTables','selectUnlockedCells'] as const;
export async function xlsxSheetProtectionAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const sheets=await ordered(read,'xl/workbook.xml',x,'workbook','sheets','sheet','worksheet',/^xl\/worksheets\/sheet\d+\.xml$/);
 const rows=[];
 for(const [i,{full}] of sheets.entries()){
  const nodes=children(await read(full,x,'worksheet'),x,'sheetProtection');
  if(nodes.length>1)throw Error('A worksheet repeats its protection declaration.');
  const node=nodes[0],switches:Record<string,boolean>={};
  if(node)for(const key of protectionSwitches){
   const val=node.getAttribute(key);
   if(val===null)continue;
   if(!['true','false','0','1'].includes(val))throw Error('A stored worksheet protection switch is malformed.');
   switches[key]=['true','1'].includes(val);
  }
  rows.push({sheet:i+1,storedProtection:!!node,switches});
 }
 return {scope:'Explicit worksheet protection switches only. No inferred defaults, effective permissions, encryption, passwords, hashes, cell data or sheet names.',sheets:rows};
}
export async function docxTableGridAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'word/document.xml','wordprocessingml.document.main');
 const body=exactlyOne(await read('word/document.xml',w,'document'),w,'body'),tables=children(body,w,'tbl');
 if(tables.length>300)throw Error('At most 300 top-level tables are supported.');
 function integer(raw:string|null,min:number,max:number){
  if(raw===null||!/^\d{1,7}$/.test(raw)||Number(raw)<min||Number(raw)>max)throw Error('A direct table-grid width or span is out of bounds.');
  return Number(raw);
 }
 function directValue(node:Element|undefined,name:string,fallback:number,min:number){
  const list=node?children(node,w,name):[];
  if(list.length>1)throw Error('A direct table-grid span is declared more than once.');
  return list.length?integer(list[0].getAttributeNS(w,'val'),min,1024):fallback;
 }
 const rows=[];
 let totalRows=0,totalCells=0;
 for(const [i,tbl] of tables.entries()){
  const grids=children(tbl,w,'tblGrid');
  if(grids.length>1)throw Error('A table repeats its grid declaration.');
  const cols=grids[0]?children(grids[0],w,'gridCol'):[];
  if(cols.length>1024)throw Error('At most 1,024 grid columns per table are supported.');
  const columnWidthsTwips=grids.length?cols.map(col=>{const v=col.getAttributeNS(w,'w');return v===null?null:integer(v,0,1000000);}):null;
  const rowNodes=children(tbl,w,'tr'),coverage=[];
  if((totalRows+=rowNodes.length)>4000)throw Error('At most 4,000 table rows are supported.');
  for(const [j,row] of rowNodes.entries()){
   const props=children(row,w,'trPr'),cells=children(row,w,'tc');
   if(props.length>1)throw Error('A row repeats its direct properties.');
   if((totalCells+=cells.length)>20000)throw Error('At most 20,000 table cells are supported.');
   const gridBefore=directValue(props[0],'gridBefore',0,0),gridAfter=directValue(props[0],'gridAfter',0,0);
   const cellsSpan=cells.reduce((span,cell)=>{
    const prop=children(cell,w,'tcPr');
    if(prop.length>1)throw Error('A cell repeats its direct properties.');
    return span+directValue(prop[0],'gridSpan',1,1);
   },0);
   coverage.push({row:j+1,gridBefore,cellsSpan,gridAfter,coveredGridUnits:gridBefore+cellsSpan+gridAfter});
  }
  rows.push({table:i+1,columnWidthsTwips,rows:coverage});
 }
 return {scope:'Declared grid widths and direct row/grid span values on top-level Word tables only. No layout inference, nested tables or cell text.',tables:rows};
}

export async function pptxLayoutUsageAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'ppt/presentation.xml','presentationml.presentation.main');
 const slides=await ordered(read,'ppt/presentation.xml',p,'presentation','sldIdLst','sldId','slide',/^ppt\/slides\/slide\d+\.xml$/);
 const ids=new Map<string,number>(),result=[];
 for(const [i,{full}] of slides.entries()){
  await read(full,p,'sld');
  const part=await read(full.replace(/([^/]+)$/,'_rels/$1.rels'),pkg,'Relationships',true);
  const declarations=part?children(part,pkg,'Relationship').filter(el=>el.getAttribute('Type')===rel+'/slideLayout'):[];
  if(declarations.length>1)throw Error('A slide declares more than one slide layout relationship.');
  const entry=declarations[0],raw=entry?.getAttribute('Target')??'',mode=entry?.getAttribute('TargetMode')??'';
  const match=['','Internal'].includes(mode)?/^(?:\.\.\/slideLayouts\/|\/ppt\/slideLayouts\/)(slideLayout[1-9]\d{0,6}\.xml)$/.exec(raw):null;
  if(match&&!ids.has(match[1]))ids.set(match[1],ids.size+1);
  result.push({slide:i+1,layoutGroup:match?ids.get(match[1])!:null,relationship:match?'internal-declared':entry?'unsupported':'absent'});
 }
 return {scope:'Stored conventional slide layout relationships, grouped by first use. No layout files, names, paths, masters or slide contents are opened or exported.',layoutGroups:ids.size,slides:result};
}

export async function xlsxSheetTabColorAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const sheets=await ordered(read,'xl/workbook.xml',x,'workbook','sheets','sheet','worksheet',/^xl\/worksheets\/sheet\d+\.xml$/),rows=[];
 for(const [i,{full}] of sheets.entries()){
  const ws=await read(full,x,'worksheet'),props=children(ws,x,'sheetPr');
  if(props.length>1)throw Error('A worksheet repeats its property declaration.');
  const options=props[0]?children(props[0],x,'tabColor'):[];
  if(options.length>1)throw Error('A worksheet repeats its tab color declaration.');
  const node=options[0];
  if(!node){rows.push({sheet:i+1,color:null});continue;}
  const tags=['rgb','indexed','theme','auto'].filter(k=>node.getAttribute(k)!==null);
  if(tags.length!==1)throw Error('A stored tab color must declare exactly one supported source.');
  const source=tags[0],value=node.getAttribute(source)!,rawTint=node.getAttribute('tint');
  if((source==='rgb'&&!/^[0-9a-fA-F]{8}$/.test(value))||
     ((source==='theme'||source==='indexed')&&(!/^\d{1,3}$/.test(value)||Number(value)>(source==='theme'?11:255)))||
     (source==='auto'&&!['0','1','false','true'].includes(value)))
   throw Error('A stored tab color value is malformed or unsupported.');
  if(rawTint!==null&&(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(rawTint)||Math.abs(Number(rawTint))>1))throw Error('A stored tab tint is outside the supported range.');
  rows.push({sheet:i+1,color:{source,value:source==='rgb'?value.toUpperCase():source==='auto'?['1','true'].includes(value):Number(value),tint:rawTint===null?null:Number(rawTint)||0}});
 }
 return {scope:'Stored worksheet tab-color source and tint only. No color theme resolution, custom indexed palette, sheet names or cell values.',sheets:rows};
}

const paraBorderSides=['top','left','bottom','right','between','bar'] as const;
export async function docxParagraphBorderAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'word/document.xml','wordprocessingml.document.main');
 const body=exactlyOne(await read('word/document.xml',w,'document'),w,'body'),paragraphs=children(body,w,'p'),rows=[];
 if(paragraphs.length>6000)throw Error('At most 6,000 top-level paragraphs are supported.');
 function int(value:string|null,max:number){
  if(value===null)return null;
  if(!/^\d{1,5}$/.test(value)||Number(value)>max)throw Error('A stored paragraph border size or spacing is out of bounds.');
  return Number(value);
 }
 for(const [i,par] of paragraphs.entries()){
  const props=children(par,w,'pPr');
  if(props.length>1)throw Error('A paragraph repeats its properties.');
  const groups=props[0]?children(props[0],w,'pBdr'):[];
  if(groups.length>1)throw Error('A paragraph repeats its border declaration.');
  if(!groups.length)continue;
  const borders=[];
  for(const side of paraBorderSides){
   const list=children(groups[0],w,side);
   if(list.length>1)throw Error('A paragraph repeats a declared border side.');
   if(!list.length)continue;
   const item=list[0],style=item.getAttributeNS(w,'val');
   if(!style||!/^[A-Za-z]{1,48}$/.test(style))throw Error('A stored paragraph border style is unsupported.');
   borders.push({side,style,sizeEighthPoints:int(item.getAttributeNS(w,'sz'),255),spacePoints:int(item.getAttributeNS(w,'space'),255)});
  }
  rows.push({paragraph:i+1,borders});
 }
 return {scope:'Direct border declarations on top-level Word paragraphs only. Styles are stored names, sizes are eighth-points and spacing is points. No colors, inherited styles, rendering or paragraph text.',checkedParagraphs:paragraphs.length,paragraphs:rows};
}

export async function pptxSlidePlaceholderAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'ppt/presentation.xml','presentationml.presentation.main');
 const slides=await ordered(read,'ppt/presentation.xml',p,'presentation','sldIdLst','sldId','slide',/^ppt\/slides\/slide\d+\.xml$/);
 const supported=['title','body','ctrTitle','subTitle','dt','sldNum','ftr','hdr','obj','chart','tbl','clipArt','dgm','media','sldImg','pic'];
 const rows=[];
 for(const [i,{full}] of slides.entries()){
  const root=exactlyOne(exactlyOne(await read(full,p,'sld'),p,'cSld'),p,'spTree');
  const nodes=Array.from(root.getElementsByTagNameNS(p,'ph')).filter(n=>n.parentElement?.namespaceURI===p&&n.parentElement.localName==='nvPr');
  if(nodes.length>2000)throw Error('At most 2,000 placeholders per slide are supported.');
  const placeholders=nodes.map(node=>{
   const type=node.getAttribute('type'),raw=node.getAttribute('idx');
   if((type!==null&&!supported.includes(type))||(raw!==null&&(!/^\d{1,10}$/.test(raw)||Number(raw)>4294967295)))throw Error('A stored placeholder type or index is unsupported.');
   return {type,index:raw===null?null:Number(raw)};
  });
  rows.push({slide:i+1,placeholders});
 }
 return {scope:'Explicit slide placeholder type and index declarations only. Null means the attribute was not written. No layout inheritance, slide text or names.',slides:rows};
}

export async function xlsxRowHeightAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const sheets=await ordered(read,'xl/workbook.xml',x,'workbook','sheets','sheet','worksheet',/^xl\/worksheets\/sheet\d+\.xml$/);
 const result=[];
 let examined=0;
 function height(raw:string|null){
  if(raw===null)return null;
  if(!/^(?:\d{1,4}(?:\.\d+)?|\.\d+)$/.test(raw)||Number(raw)>4096)throw Error('A stored row height is malformed or exceeds the supported limit.');
  return Number(raw);
 }
 for(const [i,{full}] of sheets.entries()){
  const ws=await read(full,x,'worksheet'),formats=children(ws,x,'sheetFormatPr'),rows=children(exactlyOne(ws,x,'sheetData'),x,'row'),overrides=[];
  if(formats.length>1)throw Error('A worksheet repeats its default row-height declaration.');
  if((examined+=rows.length)>100000)throw Error('At most 100,000 stored rows are supported.');
  for(const row of rows){
   const h=row.getAttribute('ht'),flag=row.getAttribute('customHeight');
   if(h===null&&flag===null)continue;
   const n=row.getAttribute('r')??'';
   if(!/^[1-9]\d{0,6}$/.test(n)||Number(n)>1048576)throw Error('A height-bearing row needs an explicit supported row number.');
   if(flag!==null&&!['0','1','true','false'].includes(flag))throw Error('A custom-height flag is malformed.');
   overrides.push({row:Number(n),heightPoints:height(h),customHeight:flag===null?null:flag==='1'||flag==='true'});
  }
  result.push({sheet:i+1,defaultHeightPoints:height(formats[0]?.getAttribute('defaultRowHeight')??null),rows:overrides});
 }
 return {scope:'Explicit worksheet default height and height-related row declarations, in points. No hidden status, effective rendering, sheet names or cell values.',sheets:result};
}

export async function docxDirectHiddenRunAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'word/document.xml','wordprocessingml.document.main');
 const paras=children(exactlyOne(await read('word/document.xml',w,'document'),w,'body'),w,'p'),result=[];
 if(paras.length>6000)throw Error('At most 6,000 top-level paragraphs are supported.');
 let examined=0;
 for(const [i,par] of paras.entries()){
  const runs=children(par,w,'r');
  if((examined+=runs.length)>30000)throw Error('At most 30,000 direct runs are supported.');
  let directVisibilityOn=0,directVisibilityOff=0;
  for(const run of runs){
   const props=children(run,w,'rPr');
   if(props.length>1)throw Error('A run repeats its properties.');
   const hidden=props[0]?children(props[0],w,'vanish'):[];
   if(hidden.length>1)throw Error('A run repeats its hidden-text declaration.');
   if(!hidden.length)continue;
   const v=hidden[0].getAttributeNS(w,'val')??'true';
   if(!['true','false','0','1','on','off'].includes(v))throw Error('A direct hidden-text value is malformed.');
   if(['true','1','on'].includes(v))directVisibilityOn++;else directVisibilityOff++;
  }
  if(directVisibilityOn||directVisibilityOff)result.push({paragraph:i+1,directHiddenOn:directVisibilityOn,directHiddenOff:directVisibilityOff});
 }
 return {scope:'Explicit hidden-text switches on direct runs of top-level Word paragraphs only. Switch on means hidden is declared. No text, styles, nested content or inherited visibility.',checkedParagraphs:paras.length,paragraphs:result};
}

// Batch 21: stored presentation and worksheet view switches and Word line numbering.
function optionalOfficeBoolean(raw:string|null){
 if(raw===null)return null;
 if(!['0','1','false','true'].includes(raw))throw Error('A stored Office view switch is malformed.');
 return raw==='1'||raw==='true';
}

export async function pptxMasterArtworkAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'ppt/presentation.xml','presentationml.presentation.main');
 const slides=await ordered(read,'ppt/presentation.xml',p,'presentation','sldIdLst','sldId','slide',/^ppt\/slides\/slide\d+\.xml$/);
 const result=[];
 for(const [i,{full}] of slides.entries()){
  const node=await read(full,p,'sld');
  result.push({slide:i+1,showMasterShapes:optionalOfficeBoolean(node.getAttribute('showMasterSp'))});
 }
 return {scope:'Explicit slide-level master-shape visibility switches only. Null means undeclared. No layout inheritance, artwork, slide names or text.',slides:result};
}

export async function xlsxGridlineViewAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const sheets=await ordered(read,'xl/workbook.xml',x,'workbook','sheets','sheet','worksheet',/^xl\/worksheets\/sheet\d+\.xml$/);
 const result=[];
 for(const [i,{full}] of sheets.entries()){
  const node=await read(full,x,'worksheet'),groups=children(node,x,'sheetViews');
  if(groups.length>1)throw Error('A worksheet repeats its view container.');
  const views=groups[0]?children(groups[0],x,'sheetView'):[];
  if(views.length>64)throw Error('At most 64 views per worksheet are supported.');
  result.push({sheet:i+1,views:views.map((v,j)=>({view:j+1,showGridlines:optionalOfficeBoolean(v.getAttribute('showGridLines')),showRowColumnHeaders:optionalOfficeBoolean(v.getAttribute('showRowColHeaders'))}))});
 }
 return {scope:'Explicit worksheet screen-view gridline and row/column header switches only. Null means undeclared. No print settings, cell values or worksheet names.',sheets:result};
}

export async function docxLineNumberingAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'word/document.xml','wordprocessingml.document.main');
 const body=exactlyOne(await read('word/document.xml',w,'document'),w,'body');
 if(children(body,mc,'AlternateContent').length)throw Error('Alternate Word markup is outside this audit’s scope.');
 const final=children(body,w,'sectPr'),sections:Element[]=[];
 if(final.length>1||(final.length&&Array.from(body.children).at(-1)!==final[0]))throw Error('Invalid final Word section properties.');
 for(const paragraph of children(body,w,'p')){
  const props=children(paragraph,w,'pPr');
  if(props.length>1)throw Error('A paragraph repeats its properties.');
  const section=props[0]?children(props[0],w,'sectPr'):[];
  if(section.length>1)throw Error('A paragraph repeats its section properties.');
  sections.push(...section);
 }
 if(sections.length>=300)throw Error('At most 300 main-body sections are supported.');
 const rows=[...sections,final[0]??null].map((sec,i)=>{
  const entries=sec?children(sec,w,'lnNumType'):[];
  if(entries.length>1)throw Error('A Word section repeats its line-numbering declaration.');
  const node=entries[0];
  if(!node)return {section:i+1,numbering:null};
  const bounded=(name:string,limit:number)=>{
   const raw=node.getAttributeNS(w,name);
   if(raw===null)return null;
   if(!/^\d{1,10}$/.test(raw)||Number(raw)>limit)throw Error('A Word line-numbering value is outside the supported range.');
   return Number(raw);
  };
  const restart=node.getAttributeNS(w,'restart');
  if(restart!==null&&!['newPage','newSection','continuous'].includes(restart))throw Error('A stored line-number restart rule is malformed.');
  return {section:i+1,numbering:{countBy:bounded('countBy',65535),start:bounded('start',2147483647),distanceTwips:bounded('distance',2147483647),restart}};
 });
 return {scope:'Explicit Word main-body section line-numbering settings only. Null means undeclared. No rendered line count, paragraph text or inherited settings.',sections:rows};
}

// Batch 22: structural review without exporting document content.
export async function pptxTableMergeAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'ppt/presentation.xml','presentationml.presentation.main');
 const slides=await ordered(read,'ppt/presentation.xml',p,'presentation','sldIdLst','sldId','slide',/^ppt\/slides\/slide\d+\.xml$/);
 let examined=0,cellCount=0;
 const result=[];
 for(const [s,{full}] of slides.entries()){
  const slide=await read(full,p,'sld'),tree=exactlyOne(exactlyOne(slide,p,'cSld'),p,'spTree');
  const pending=Array.from(tree.children).reverse(),tables=[];
  while(pending.length){
   if(++examined>12000)throw Error('At most 12,000 slide shape records are supported.');
   const node=pending.pop()!;
   if(node.namespaceURI!==p)continue;
   if(node.localName==='grpSp'){
    for(let j=node.children.length-1;j>=0;j--)pending.push(node.children[j]);
    continue;
   }
   if(node.localName!=='graphicFrame')continue;
   const graphic=children(node,a,'graphic');
   if(graphic.length!==1)throw Error('A slide graphic frame has invalid markup.');
   const data=exactlyOne(graphic[0],a,'graphicData');
   if(data.getAttribute('uri')!=='http://schemas.openxmlformats.org/drawingml/2006/table')continue;
   const table=exactlyOne(data,a,'tbl'),grid=exactlyOne(table,a,'tblGrid');
   const columns=children(grid,a,'gridCol').length,rows=children(table,a,'tr');
   if(!columns||columns>128||!rows.length||rows.length>256)throw Error('Use nonempty tables with at most 128 columns and 256 rows.');
   const spanRecords=[];
   let horizontalContinuations=0,verticalContinuations=0;
   for(const [r,row] of rows.entries()){
    const cells=children(row,a,'tc');
    if(cells.length!==columns)throw Error('A table row does not match its declared grid.');
    if((cellCount+=cells.length)>20000)throw Error('At most 20,000 table cells are supported.');
    for(const [c,cell] of cells.entries()){
     const span=(attr:string,remaining:number)=>{
      const raw=cell.getAttribute(attr)??'1';
      if(!/^[1-9]\d{0,2}$/.test(raw)||Number(raw)>remaining)throw Error('A table span does not fit its declared grid.');
      return Number(raw);
     };
     const rowSpan=span('rowSpan',rows.length-r),columnSpan=span('gridSpan',columns-c);
     const horizontal=optionalOfficeBoolean(cell.getAttribute('hMerge')),vertical=optionalOfficeBoolean(cell.getAttribute('vMerge'));
     if(horizontal)horizontalContinuations++;
     if(vertical)verticalContinuations++;
     if(rowSpan>1||columnSpan>1)spanRecords.push({row:r+1,column:c+1,rowSpan,columnSpan,continuation:Boolean(horizontal||vertical)});
    }
   }
   tables.push({table:tables.length+1,rows:rows.length,columns,spanRecords,horizontalContinuations,verticalContinuations});
  }
  result.push({slide:s+1,tables});
 }
 return {scope:'Stored PowerPoint table grid dimensions, span declarations and merge continuation flags in slide order. No cell text or rendered layout.',slides:result};
}

export async function xlsxErrorCellAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const sheets=await ordered(read,'xl/workbook.xml',x,'workbook','sheets','sheet','worksheet',/^xl\/worksheets\/sheet\d+\.xml$/);
 let scanned=0,errors=0;
 const result=[];
 for(const [s,{full,node}] of sheets.entries()){
  const state=node.getAttribute('state')??'visible';
  if(!['visible','hidden','veryHidden'].includes(state))throw Error('A worksheet has an unsupported visibility state.');
  const data=exactlyOne(await read(full,x,'worksheet'),x,'sheetData');
  const locations=[],addresses=new Set<string>();
  let formulaRecords=0,errorCells=0;
  for(const row of children(data,x,'row')){
   const cells=children(row,x,'c');
   if((scanned+=cells.length)>100000)throw Error('At most 100,000 stored cells are supported.');
   for(const cell of cells){
    if(cell.getAttribute('t')!=='e')continue;
    const addr=cell.getAttribute('r')??'',m=/^([A-Z]{1,3})([1-9]\d{0,6})$/.exec(addr);
    const column=m?[...m[1]].reduce((sum,c)=>sum*26+c.charCodeAt(0)-64,0):0;
    if(!m||column>16384||Number(m[2])>1048576||addresses.has(addr))throw Error('An error cell has an unsupported or repeated Excel address.');
    addresses.add(addr);
    const formulas=children(cell,x,'f');
    if(formulas.length>1)throw Error('An error cell repeats its formula record.');
    const hasFormula=formulas.length===1;
    if(hasFormula)formulaRecords++;
    errors++;errorCells++;
    if(locations.length<80)locations.push({address:addr,hasFormula});
   }
  }
  result.push({sheet:s+1,state,errorCells,withFormulaRecords:formulaRecords,firstLocations:locations,omittedLocations:errorCells-locations.length});
 }
 return {scope:'Cells explicitly typed as errors in stored worksheet XML. No error values, sheet names, formula text or recalculation.',storedErrorCells:errors,sheets:result};
}

export async function docxCommentAnchorAudit(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'word/document.xml','wordprocessingml.document.main');
 const body=exactlyOne(await read('word/document.xml',w,'document'),w,'body');
 const paragraphs=children(body,w,'p'),lookup=new Map<string,{starts:number[];ends:number[];references:number[]}>();
 if(paragraphs.length>6000)throw Error('At most 6,000 top-level paragraphs are supported.');
 let inspected=0,markers=0;
 function record(el:Element,key:'starts'|'ends'|'references',paragraph:number){
  const id=el.getAttributeNS(w,'id')??'';
  if(!/^-?\d{1,10}$/.test(id)||Math.abs(Number(id))>2147483647)throw Error('A Word comment marker uses an invalid ID.');
  if(++markers>6000)throw Error('At most 6,000 Word comment markers are supported.');
  const canonical=String(Number(id));
  let group=lookup.get(canonical);
  if(!group){group={starts:[],ends:[],references:[]};lookup.set(canonical,group);}
  group[key].push(paragraph);
 }
 for(const [i,paragraph] of paragraphs.entries()){
  for(const child of Array.from(paragraph.children)){
   if(++inspected>30000)throw Error('At most 30,000 paragraph child records are supported.');
   if(child.namespaceURI!==w)continue;
   if(child.localName==='commentRangeStart')record(child,'starts',i+1);
   if(child.localName==='commentRangeEnd')record(child,'ends',i+1);
   if(child.localName==='r')for(const mark of children(child,w,'commentReference'))record(mark,'references',i+1);
  }
 }
 const groups=Array.from(lookup.values(),(marks,i)=>({anchor:i+1,startParagraphs:marks.starts,endParagraphs:marks.ends,referenceParagraphs:marks.references}));
 return {scope:'Stored range starts, ends and run references in top-level Word body paragraphs only. Marker IDs, authors, comments and text are omitted; comment records are not checked.',checkedParagraphs:paragraphs.length,anchors:groups};
}

// Batch 26: export narrowly scoped, intentionally selected Office source text.
function b26Choose(total:number,selected:number,label:string){
 if(!Number.isInteger(selected)||selected<1||selected>total)throw Error('Choose a '+label+' number from 1 to '+total+'.');
 return selected-1;
}
function b26Walk(parent:Element,action:(node:Element)=>boolean|void){
 const pending=Array.from(parent.children).reverse();
 let visited=0;
 while(pending.length){
  const node=pending.pop()!;
  if(++visited>25000)throw Error('This Office part has too many markup records.');
  if(node.namespaceURI===mc&&node.localName==='AlternateContent')throw Error('Alternate Office markup is not supported.');
  if(action(node)===false)continue;
  for(let j=node.children.length-1;j>=0;j--)pending.push(node.children[j]);
 }
}
const b26WordOmit=new Set(['txbxContent','altChunk','del','moveFrom']);
const b26TextLine=(value:string)=>value.replace(/[\r\n\t ]+/g,' ').trim();
export async function wordReferencedFootnotes(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'word/document.xml','wordprocessingml.document.main');
 const body=exactlyOne(await read('word/document.xml',w,'document'),w,'body');
 const ids=new Set<string>();
 const noteId=(raw:string|null)=>{
  if(!raw||!/^\d{1,9}$/.test(raw))throw Error('A footnote ID does not use a supported nonnegative integer.');
  return String(Number(raw));
 };
 b26Walk(body,node=>{
  if(node.namespaceURI!==w)return;
  if(b26WordOmit.has(node.localName))return false;
  if(node.localName==='footnoteReference'){
   ids.add(noteId(node.getAttributeNS(w,'id')));
   if(ids.size>300)throw Error('Choose a document with at most 300 distinct body footnotes.');
  }
 });
 if(!ids.size)throw Error('No footnotes were referenced in the supported Word main body.');
 const relPart=await read('word/_rels/document.xml.rels',pkg,'Relationships');
 const noteLinks=relationships(relPart).filter(r=>r.type===rel+'/footnotes');
 if(noteLinks.length!==1||noteLinks[0].mode!=='Internal'||!['footnotes.xml','/word/footnotes.xml'].includes(noteLinks[0].target))
  throw Error('A single conventional internal footnotes part is required.');
 const notes=await read('word/footnotes.xml',w,'footnotes'),selected=new Map<string,Element>();
 for(const note of children(notes,w,'footnote')){
  const kind=note.getAttributeNS(w,'type')??'normal';
  if(kind!=='normal')continue;
  const id=noteId(note.getAttributeNS(w,'id'));
  if(!ids.has(id))continue;
  if(selected.has(id))throw Error('A referenced footnote ID is declared more than once.');
  selected.set(id,note);
 }
 let output='';
 for(const [index,id] of Array.from(ids).entries()){
  const note=selected.get(id);
  if(!note)throw Error('A referenced footnote has no normal definition.');
  const paragraphs:string[]=[];
  b26Walk(note,node=>{
   if(node.namespaceURI!==w)return;
   if(b26WordOmit.has(node.localName))return false;
   if(node.localName!=='p')return;
   let paragraph='';
   b26Walk(node,part=>{
    if(part.namespaceURI!==w)return;
    if(b26WordOmit.has(part.localName))return false;
    if(part.localName==='t')paragraph+=part.textContent??'';
    else if(['tab','br','cr'].includes(part.localName))paragraph+=' ';
   });
   paragraphs.push(b26TextLine(paragraph));
   return false;
  });
  const content=paragraphs.join('\n').trim();
  output+=(index?'\n\n':'')+'Note '+(index+1)+' (stored ID '+id+')\n'+(content||'[No supported note text]');
  if(output.length>128000)throw Error('The exported notes exceed 128,000 characters.');
 }
 return output+'\n';
}

function b26MarkdownCell(value:string){
 return value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'')
  .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
  .replace(/[\\`*_~\[\]|!]/g,'\\$&');
}
export async function powerpointTableMarkdown(input:Uint8Array,slideNumber:number,tableNumber:number){
 const read=await packageReader(input);
 await mainPart(read,'ppt/presentation.xml','presentationml.presentation.main');
 const slides=await ordered(read,'ppt/presentation.xml',p,'presentation','sldIdLst','sldId','slide',/^ppt\/slides\/slide\d+\.xml$/);
 const slide=await read(slides[b26Choose(slides.length,slideNumber,'slide')].full,p,'sld');
 if(optionalOfficeBoolean(slide.getAttribute('show'))===false)throw Error('This slide is hidden. Show it in PowerPoint before exporting.');
 const tree=exactlyOne(exactlyOne(slide,p,'cSld'),p,'spTree'),tables:Element[]=[];
 b26Walk(tree,node=>{
  if(node.namespaceURI!==p)return false;
  if(node.localName==='grpSp')return;
  if(node.localName!=='graphicFrame')return false;
  const data=exactlyOne(exactlyOne(node,a,'graphic'),a,'graphicData');
  if(data.getAttribute('uri')==='http://schemas.openxmlformats.org/drawingml/2006/table')tables.push(exactlyOne(data,a,'tbl'));
  return false;
 });
 if(!tables.length)throw Error('There are no native PowerPoint tables on this slide.');
 const table=tables[b26Choose(tables.length,tableNumber,'table')];
 const columns=children(exactlyOne(table,a,'tblGrid'),a,'gridCol').length,rows=children(table,a,'tr');
 if(!columns||!rows.length||columns>40||rows.length>120)throw Error('Use a table with 1–40 columns and 1–120 rows.');
 const output:string[]=[];
 let budget=0;
 for(const [index,row] of rows.entries()){
  const cells=children(row,a,'tc');
  if(cells.length!==columns)throw Error('A table row does not match the declared grid.');
  const values=cells.map(cell=>{
   if(['rowSpan','gridSpan'].some(name=>(cell.getAttribute(name)??'1')!=='1')||
    ['hMerge','vMerge'].some(name=>optionalOfficeBoolean(cell.getAttribute(name))))
    throw Error('Merged PowerPoint cells cannot be represented in a Markdown pipe table.');
   const body=exactlyOne(cell,a,'txBody');
   const original=children(body,a,'p').map(par=>Array.from(par.children).map(node=>{
    if(node.namespaceURI!==a)return '';
    if(node.localName==='br')return ' ';
    if(!['r','fld'].includes(node.localName))return '';
    return children(node,a,'t').map(text=>text.textContent??'').join('');
   }).join('')).join(' ');
   if((budget+=original.length)>64000)throw Error('The selected table exceeds 64,000 text characters.');
   return b26MarkdownCell(b26TextLine(original));
  });
  output.push('| '+values.join(' | ')+' |');
  if(index===0)output.push('| '+Array.from({length:columns},()=>'---').join(' | ')+' |');
 }
 return output.join('\n')+'\n';
}

export async function spreadsheetFormulaText(input:Uint8Array,sheetNumber:number){
 const read=await packageReader(input);
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const parts=await ordered(read,'xl/workbook.xml',x,'workbook','sheets','sheet','worksheet',/^xl\/worksheets\/sheet\d+\.xml$/);
 const selected=parts[b26Choose(parts.length,sheetNumber,'worksheet')];
 if((selected.node.getAttribute('state')??'visible')!=='visible')throw Error('This worksheet is hidden. Unhide it in Excel before exporting.');
 const root=await read(selected.full,x,'worksheet');
 const used=new Set<string>(),formulas: {cell:string;formula:string}[]=[],skipped:{cell:string;type:string}[]=[];
 let budget=0,processed=0;
 for(const row of children(exactlyOne(root,x,'sheetData'),x,'row')){
  for(const c of children(row,x,'c')){
   if(++processed>25000)throw Error('Choose a worksheet with at most 25,000 stored cells.');
   const records=children(c,x,'f');
   if(!records.length)continue;
   const cell=c.getAttribute('r')??'',m=/^([A-Z]{1,3})([1-9]\d{0,6})$/.exec(cell);
   const col=m?[...m[1]].reduce((sum,letter)=>26*sum+letter.charCodeAt(0)-64,0):0;
   if(records.length!==1||!m||col>16384||Number(m[2])>1048576||Number(m[2])!==Number(row.getAttribute('r'))||used.has(cell))
    throw Error('A formula cell has an unsupported or repeated worksheet address or formula record.');
   used.add(cell);
   if(used.size>3000)throw Error('Choose a worksheet with at most 3,000 formula records.');
   const record=records[0],type=record.getAttribute('t')??'normal';
   if(type!=='normal'){
    if(!['array','shared','dataTable'].includes(type))throw Error('A formula uses an unsupported storage type.');
    skipped.push({cell,type});
    continue;
   }
   const expression=record.textContent??'';
   if(!expression.trim()||expression.length>8192||record.children.length||expression.startsWith('='))
    throw Error('An ordinary formula has a malformed or overlong expression.');
   if((budget+=expression.length)>128000)throw Error('Stored formula text exceeds 128,000 characters.');
   formulas.push({cell,formula:'='+expression});
  }
 }
 return JSON.stringify({worksheet:sheetNumber,formulas,skipped},null,2)+'\n';
}

// Batch 27: intentional, bounded Office handoffs.
export async function wordTableCsv(input:Uint8Array,tableNumber:number){
 const read=await packageReader(input);
 await mainPart(read,'word/document.xml','wordprocessingml.document.main');
 const body=exactlyOne(await read('word/document.xml',w,'document'),w,'body');
 const tables=children(body,w,'tbl');
 if(!tables.length)throw Error('No top-level Word tables were found.');
 const table=tables[b26Choose(tables.length,tableNumber,'table')];
 const columns=children(exactlyOne(table,w,'tblGrid'),w,'gridCol').length,rows=children(table,w,'tr');
 if(columns<1||columns>40||rows.length<1||rows.length>160)throw Error('Use a table with 1–40 columns and 1–160 rows.');
 let budget=0;
 return rows.map(row=>{
  const props=children(row,w,'trPr');
  if(props.some(e=>['gridBefore','gridAfter'].some(k=>children(e,w,k).length)))throw Error('Rows with omitted grid cells are not supported.');
  if(Array.from(row.children).some(e=>e.namespaceURI!==w||!['tc','trPr','tblPrEx'].includes(e.localName)))throw Error('Use a table without wrapped or revised cells.');
  const cells=children(row,w,'tc');
  if(cells.length!==columns)throw Error('The selected table is not rectangular.');
  return cells.map(cell=>{
   const props=children(cell,w,'tcPr');
   if(props.some(e=>['gridSpan','vMerge','hMerge'].some(k=>children(e,w,k).length)))throw Error('Merged Word cells are not supported.');
   if(Array.from(cell.children).some(e=>e.namespaceURI!==w||!['p','tcPr'].includes(e.localName)))throw Error('Nested tables and non-paragraph cells are not supported.');
   const value=children(cell,w,'p').map(par=>{
    const pieces:string[]=[];
    b26Walk(par,node=>{
     if(node.namespaceURI!==w||b26WordOmit.has(node.localName))return false;
     if(node.localName==='t'){pieces.push(node.textContent??'');return false;}
     if(node.localName==='tab')pieces.push('\t');
     if(node.localName==='br'||node.localName==='cr')pieces.push('\n');
    });
    return pieces.join('');
   }).join('\n');
   if((budget+=value.length)>64000||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value))throw Error('The table exceeds 64,000 characters or contains unsupported controls.');
   return csvCell(value,true);
  }).join(',');
 }).join('\r\n')+'\r\n';
}

export async function spreadsheetHyperlinkAudit(input:Uint8Array,sheetNumber:number){
 const read=await packageReader(input);
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const parts=await ordered(read,'xl/workbook.xml',x,'workbook','sheets','sheet','worksheet',/^xl\/worksheets\/sheet\d+\.xml$/);
 const selection=parts[b26Choose(parts.length,sheetNumber,'worksheet')];
 if(!['','visible'].includes(selection.node.getAttribute('state')??''))throw Error('This worksheet is hidden. Unhide it before exporting.');
 const sheet=await read(selection.full,x,'worksheet');
 const groups=children(sheet,x,'hyperlinks');
 if(groups.length>1)throw Error('The worksheet has multiple hyperlink lists.');
 const links=groups.length?children(groups[0],x,'hyperlink'):[];
 if(links.length>300)throw Error('Use a sheet with at most 300 stored hyperlinks.');
 const filename=selection.full.split('/').at(-1);
 const rels=await read('xl/worksheets/_rels/'+filename+'.rels',pkg,'Relationships',true);
 const lookup=new Map((rels?relationships(rels):[]).map(e=>[e.id,e]));
 const report=links.map(node=>{
  const cells=node.getAttribute('ref')??'',location=node.getAttribute('location')??'',id=node.getAttributeNS(rel,'id')??'';
  const addresses=cells.split(':');
  if(addresses.length>2||location.length>2048)throw Error('A stored link has an invalid range or overlong location.');
  const [first,last]=addresses.map(worksheetAddress);
  if(last&&(last.row<first.row||last.col<first.col))throw Error('A stored hyperlink range is reversed.');
  if(id){
   const relation=lookup.get(id);
   if(!relation||relation.type!==rel+'/hyperlink'||relation.mode!=='External'||!relation.target)
    return {cells,kind:'unresolved',target:null,location:location||null};
   return {cells,kind:'external',target:relation.target,location:location||null};
  }
  return {cells,kind:location?'internal':'unresolved',target:null,location:location||null};
 });
 return {worksheet:sheetNumber,links:report};
}

export async function powerpointSlidePictures(input:Uint8Array,slideNumber:number){
 const read=await packageReader(input);
 await mainPart(read,'ppt/presentation.xml','presentationml.presentation.main');
 const parts=await ordered(read,'ppt/presentation.xml',p,'presentation','sldIdLst','sldId','slide',/^ppt\/slides\/slide\d+\.xml$/);
 const selection=parts[b26Choose(parts.length,slideNumber,'slide')];
 const slide=await read(selection.full,p,'sld');
 if(optionalOfficeBoolean(slide.getAttribute('show'))===false)throw Error('This slide is hidden. Show it before exporting.');
 const tree=exactlyOne(exactlyOne(slide,p,'cSld'),p,'spTree');
 const filename=selection.full.split('/').at(-1),rels=await read('ppt/slides/_rels/'+filename+'.rels',pkg,'Relationships',true);
 const byId=new Map((rels?relationships(rels):[]).map(e=>[e.id,e]));
 const sources=new Map<string,'png'|'jpg'>();
 let skipped=0,reused=0,total=0;
 b26Walk(tree,node=>{
  if(node.namespaceURI!==p)return false;
  if(node.localName==='grpSp')return;
  if(node.localName!=='pic')return false;
  if(++total>160)throw Error('Use a slide with at most 160 picture placements.');
  const blip=exactlyOne(exactlyOne(node,p,'blipFill'),a,'blip');
  const link=byId.get(blip.getAttributeNS(rel,'embed')??'');
  if(!link||link.type!==rel+'/image'||link.mode!=='Internal'){skipped++;return false;}
  const path=/^(?:\.\.\/|\/ppt\/)media\/([a-zA-Z0-9_.-]+)\.(png|jpe?g)$/i.exec(link.target);
  if(!path){skipped++;return false;}
  const resolved='ppt/media/'+path[1]+'.'+path[2];
  if(sources.has(resolved)){reused++;return false;}
  if(sources.size>=32)throw Error('Use a slide with at most 32 distinct embedded pictures.');
  sources.set(resolved,path[2].toLowerCase()==='png'?'png':'jpg');
  return false;
 });
 if(!sources.size)throw Error('No supported embedded PNG or JPEG pictures were found on this slide.');
 const zip=new JSZip();
 const files:string[]=[];
 for(const [source,format] of sources){
  const bytes=await read.readBinary(source);
  const png=[137,80,78,71,13,10,26,10].every((b,i)=>bytes[i]===b);
  const jpeg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255&&bytes.at(-2)===255&&bytes.at(-1)===217;
  if(!(format==='png'?png:jpeg))throw Error('An embedded picture does not match its declared file extension.');
  const name='picture-'+String(files.length+1).padStart(2,'0')+'.'+format;
  zip.file(name,bytes,{date:new Date('2000-01-01T00:00:00Z')});files.push(name);
 }
 const report={slide:slideNumber,files,reusedPlacements:reused,skippedPlacements:skipped};
 return {report,zip:await zip.generateAsync({type:'arraybuffer',compression:'STORE'})};
}

// Batch 28: bounded local review of Office format declarations and text boxes.
const wp='http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing';
const wps='http://schemas.microsoft.com/office/word/2010/wordprocessingShape';
export async function wordTextBoxes(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'word/document.xml','wordprocessingml.document.main');
 const body=exactlyOne(await read('word/document.xml',w,'document'),w,'body');
 const boxes:string[]=[];
 let budget=0;
 const boxContent=(shape:Element)=>{
  const box=children(shape,wps,'txbx');
  if(!box.length)return;
  if(box.length!==1||boxes.length>=100)throw Error('Use a document with at most 100 supported text boxes.');
  const paragraphs=Array.from(exactlyOne(box[0],w,'txbxContent').children);
  if(paragraphs.some(e=>e.namespaceURI!==w||e.localName!=='p'))throw Error('Use text boxes containing only plain Word paragraphs.');
  const value=paragraphs.map(par=>{
   const pieces:string[]=[];
   for(const run of Array.from(par.children)){
    if(run.namespaceURI===w&&run.localName==='pPr')continue;
    if(run.namespaceURI!==w||run.localName!=='r')throw Error('Links, fields and tracked changes in text boxes are not supported.');
    if(children(run,w,'rPr').some(pr=>children(pr,w,'vanish').length||children(pr,w,'webHidden').length))throw Error('Explicit hidden text switches are not supported.');
    for(const el of Array.from(run.children)){
     if(el.namespaceURI!==w)throw Error('Unsupported text box run.');
     if(el.localName==='rPr')continue;
     if(el.localName==='t'&&!el.children.length)pieces.push(el.textContent??'');
     else if(el.localName==='tab')pieces.push('\t');
     else if(el.localName==='br'||el.localName==='cr')pieces.push('\n');
     else throw Error('Use plain text boxes without fields or embedded content.');
    }
   }
   return pieces.join('');
  }).join('\n');
  if((budget+=value.length)>64000)throw Error('Text boxes exceed 64,000 characters.');
  boxes.push(value);
 };
 const drawing=(d:Element)=>{
  for(const pos of Array.from(d.children).filter(e=>e.namespaceURI===wp&&['anchor','inline'].includes(e.localName))){
   for(const graphic of children(pos,a,'graphic'))for(const data of children(graphic,a,'graphicData')){
    if(data.getAttribute('uri')===wps)children(data,wps,'wsp').forEach(boxContent);
   }
  }
 };
 for(const par of children(body,w,'p'))for(const run of children(par,w,'r')){
  children(run,w,'drawing').forEach(drawing);
  for(const alt of children(run,mc,'AlternateContent')){
   const choice=children(alt,mc,'Choice')[0];
   if(choice)children(choice,w,'drawing').forEach(drawing);
  }
 }
 if(!boxes.length)throw Error('No supported DrawingML text boxes were found in top-level Word body paragraphs.');
 return boxes.map((s,i)=>'Text box '+(i+1)+'\n'+s).join('\n\n')+'\n';
}

export async function excelNumberFormatProfile(input:Uint8Array,sheetNumber:number){
 const read=await packageReader(input);
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const orderedSheets=await ordered(read,'xl/workbook.xml',x,'workbook','sheets','sheet','worksheet',/^xl\/worksheets\/sheet\d+\.xml$/);
 const selection=orderedSheets[b26Choose(orderedSheets.length,sheetNumber,'worksheet')];
 if((selection.node.getAttribute('state')??'visible')!=='visible')throw Error('This worksheet is hidden. Unhide it before profiling.');
 const rels=await read('xl/_rels/workbook.xml.rels',pkg,'Relationships');
 const links=children(rels,pkg,'Relationship').filter(e=>e.getAttribute('Type')===rel+'/styles');
 if(links.length>1||links.some(e=>!['','Internal'].includes(e.getAttribute('TargetMode')??'')||!['styles.xml','/xl/styles.xml'].includes(e.getAttribute('Target')??'')))throw Error('The workbook uses an unsupported styles relationship.');
 const styles=links.length?await read('xl/styles.xml',x,'styleSheet'):null;
 const numeric=(value:string|null)=>{if(value===null||!/^\d{1,8}$/.test(value))throw Error('A cell references an unsupported style or number format ID.');return Number(value);};
 const formats=styles?children(exactlyOne(styles,x,'cellXfs'),x,'xf').map(e=>numeric(e.getAttribute('numFmtId')??'0')):[];
 const defined=new Set<number>();
 const custom=styles?children(styles,x,'numFmts'):[];
 if(custom.length>1)throw Error('The workbook defines more than one custom number format section.');
 for(const record of custom.length?children(custom[0],x,'numFmt'):[]){
  const id=numeric(record.getAttribute('numFmtId'));
  if(id<164||defined.has(id)||record.getAttribute('formatCode')===null)throw Error('The workbook contains an invalid custom format definition.');
  defined.add(id);
 }
 const sheet=await read(selection.full,x,'worksheet');
 const counts=new Map<number,number>();
 let storedCells=0,withoutExplicitStyle=0;
 for(const row of children(exactlyOne(sheet,x,'sheetData'),x,'row'))for(const cell of children(row,x,'c')){
  if(++storedCells>25000)throw Error('Choose a worksheet with at most 25,000 stored cells.');
  const ref=cell.getAttribute('s');
  if(ref===null){withoutExplicitStyle++;continue;}
  const id=formats[numeric(ref)];
  if(id===undefined)throw Error('A stored cell refers to an undefined workbook style.');
  counts.set(id,(counts.get(id)??0)+1);
 }
 const identifiers=[...counts].sort(([a],[b])=>a-b).map(([id,count])=>{
  if(id>=164&&!defined.has(id))throw Error('A stored style refers to an undefined custom number format.');
  return {id,source:id<164?'built-in ID':'custom definition',count};
 });
 return {worksheet:sheetNumber,storedCells,withoutExplicitStyle,formats:identifiers};
}

const animationKinds=new Set(['anim','animClr','animEffect','animMotion','animRot','animScale','set']);
const timingKinds=new Set(['par','seq','excl','cTn','childTnLst','subTnLst','tnLst']);
export async function powerpointAnimationFinder(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'ppt/presentation.xml','presentationml.presentation.main');
 const parts=await ordered(read,'ppt/presentation.xml',p,'presentation','sldIdLst','sldId','slide',/^ppt\/slides\/slide\d+\.xml$/);
 const slides=[];
 for(const [i,part] of parts.entries()){
  const slide=await read(part.full,p,'sld'),timing=children(slide,p,'timing');
  if(timing.length>1)throw Error('A slide has more than one timing section.');
  if(!timing.length)continue;
  const queue=children(timing[0],p,'tnLst').map(node=>({node,trigger:''}));
  const starts={clickEffect:0,withEffect:0,afterEffect:0,notClassified:0};
  let visited=0,behaviorCount=0;
  while(queue.length){
   const {node,trigger}=queue.pop()!;
   if(++visited>25000)throw Error('A slide has too many timing nodes.');
   if(node.namespaceURI!==p)continue;
   if(animationKinds.has(node.localName)){
    if(children(node,p,'cBhvr').length!==1)throw Error('An animation record has no unique common behavior.');
    behaviorCount++;
    if(trigger==='clickEffect'||trigger==='withEffect'||trigger==='afterEffect')starts[trigger]++;
    else starts.notClassified++;
    continue;
   }
   if(!timingKinds.has(node.localName))continue;
   const declared=node.localName==='cTn'?node.getAttribute('nodeType')??'':'';
   const next=declared==='clickEffect'||declared==='withEffect'||declared==='afterEffect'?declared:trigger;
   for(const child of Array.from(node.children))queue.push({node:child,trigger:next});
  }
  const show=slide.getAttribute('show');
  if(show!==null&&!['0','1','true','false'].includes(show))throw Error('A timed slide has an invalid visibility flag.');
  if(behaviorCount)slides.push({slide:i+1,hidden:show==='0'||show==='false',behaviorCount,starts});
 }
 return {slidesReviewed:parts.length,slides};
}

// Compare normalized decimal spellings to avoid silently changing a stored number
// when a malformed or overly precise package cannot round-trip through a JS double.
function storedDecimalKey(raw:string){
 const [mantissa,exp]=raw.toLowerCase().split('e');
 const neg=mantissa.startsWith('-');
 const [whole,fraction='']=mantissa.replace(/^-/,'').split('.');
 const coefficient=(whole+fraction).replace(/^0+/,'');
 if(!coefficient)return '0';
 const trimmed=coefficient.replace(/0+$/,'');
 return (neg?'-':'')+trimmed+'e'+(Number(exp??0)-fraction.length+coefficient.length-trimmed.length);
}
/** Build a fresh standard workbook with no copied relationships, formulas, styles or private metadata. */
async function buildExcelValuesCopy(input:Uint8Array,selection?:{index:number;firstRow:number;lastRow:number;firstCol:number;lastCol:number;expandMerged?:boolean;compareLiterals?:boolean}){
 const read=await packageReader(input);
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const parts=await ordered(read,'xl/workbook.xml',x,'workbook','sheets','sheet','worksheet',/^xl\/worksheets\/sheet\d+\.xml$/);
 const api=await import('xlsx');
 const book=api.utils.book_new();
 let total=0,textBudget=0,hidden=0,formulas=0;
 let strings:string[]|undefined;
 for(const [index,{node,full}] of parts.entries()){
  if(selection&&selection.index!==index+1)continue;
  const state=node.getAttribute('state')??'';
  if(['hidden','veryHidden'].includes(state)){
   if(selection)throw Error('Choose a visible sheet. Hidden worksheets count in the source numbering.');
   hidden++;continue;
  }
  if(!['','visible'].includes(state))throw Error('Unsupported worksheet visibility setting.');
  const name=node.getAttribute('name')??'';
  if(!name||name.length>31||/[\\/\[\]*?:\x00-\x1f]/.test(name)||name.startsWith("'")||name.endsWith("'")||book.SheetNames.some(n=>n.toLowerCase()===name.toLowerCase()))
   throw Error('Use unique, standard worksheet names.');
  const worksheet=await read(full,x,'worksheet');
  if(selection){
   if(children(worksheet,x,'sheetFormatPr').some(e=>optionalOfficeBoolean(e.getAttribute('zeroHeight'))))throw Error('Hidden default worksheet rows are not supported.');
   for(const group of children(worksheet,x,'cols'))for(const col of children(group,x,'col')){
    const min=Number(col.getAttribute('min')),max=Number(col.getAttribute('max'));
    if(!Number.isInteger(min)||!Number.isInteger(max)||min<1||max<min||max>16384)throw Error('Invalid worksheet column declaration.');
    if((optionalOfficeBoolean(col.getAttribute('hidden'))||col.hasAttribute('width')&&Number(col.getAttribute('width'))===0)&&min<=selection.lastCol&&max>=selection.firstCol)throw Error('The selected rectangle crosses hidden columns. Unhide them before selecting the range.');
   }
  }
  const sheet:import('xlsx').WorkSheet={};
  const seenRows=new Set<number>(),seenCells=new Set<string>();
  let maxRow=0,maxCol=0;
  for(const row of children(exactlyOne(worksheet,x,'sheetData'),x,'row')){
   const index=Number(row.getAttribute('r'));
   if(!Number.isInteger(index)||index<1||index>2000||seenRows.has(index))throw Error('Use unique, explicit worksheet rows from 1 to 2,000.');
   seenRows.add(index);
   if(selection&&(index<selection.firstRow||index>selection.lastRow))continue;
   if(selection&&(optionalOfficeBoolean(row.getAttribute('hidden'))||row.hasAttribute('ht')&&Number(row.getAttribute('ht'))===0))throw Error('The selected rectangle crosses a hidden row. Unhide it before selecting the range.');
   for(const cell of children(row,x,'c')){
    if(++total>30000)throw Error('Choose a workbook with at most 30,000 visible stored cells.');
    const address=cell.getAttribute('r')??'',match=/^([A-Z]{1,3})([1-9]\d{0,3})$/.exec(address);
    const col=match?[...match[1]].reduce((n,b)=>n*26+b.charCodeAt(0)-64,0):0;
    if(!match||Number(match[2])!==index||col<1||col>128||seenCells.has(address))throw Error('Use unique cell addresses within 128 columns.');
    seenCells.add(address);
    if(selection&&(col<selection.firstCol||col>selection.lastCol))continue;
    const kind=cell.getAttribute('t')??'n',f=children(cell,x,'f'),v=children(cell,x,'v'),inline=children(cell,x,'is');
    if(f.length>1||v.length>1||inline.length>1||(inline.length>0&&v.length>0))throw Error('A worksheet cell has conflicting stored data.');
    const raw=v[0]?.textContent??'';
    if(f.length){
     if(selection?.expandMerged||selection?.compareLiterals)throw Error('Choose a range containing only stored literal values, not formulas.');
     if(!v.length||(!raw&&kind!=='str'))throw Error('A formula has no cached value. Save a copy with the results present and try again.');
     formulas++;
    }
    if(!v.length&&!inline.length)continue;
    let result:import('xlsx').CellObject;
    if(kind==='s'&&!f.length){
     if(!strings){
      const rels=await read('xl/_rels/workbook.xml.rels',pkg,'Relationships');
      const matches=relationships(rels).filter(link=>link.type===rel+'/sharedStrings');
      if(matches.length!==1||matches[0].mode!=='Internal'||!['sharedStrings.xml','/xl/sharedStrings.xml'].includes(matches[0].target))throw Error('A standard shared-string part is required.');
      const list=children(await read('xl/sharedStrings.xml',x,'sst'),x,'si');
      if(list.length>30000)throw Error('The shared-string table exceeds 30,000 entries.');
      strings=list.map(officeString);
     }
     if(!/^\d{1,5}$/.test(raw)||Number(raw)>=strings.length)throw Error('Invalid shared-string index.');
     result={t:'s',v:strings[Number(raw)]};
    }else if(kind==='inlineStr'&&!f.length&&inline.length)result={t:'s',v:officeString(inline[0])};
    else if(kind==='str'&&v.length)result={t:'s',v:raw};
    else if(kind==='b'&&['0','1'].includes(raw))result={t:'b',v:raw==='1'};
    else if(kind==='n'&&raw.length<=64&&scalarNumber.test(raw)){
     const numeric=Number(raw);
     if(!Number.isFinite(numeric)||storedDecimalKey(raw)!==storedDecimalKey(String(numeric)))
      throw Error('A stored number cannot be copied without changing its precision.');
     result={t:'n',v:numeric};
    }else throw Error('Stored errors, dates in ISO text form, and unsupported cached cell types cannot be exported.');
    if(typeof result.v==='string'){
     textBudget+=result.v.length;
     if(result.v.length>8000||textBudget>500000||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(result.v))
      throw Error('Use up to 8,000 characters per cell and 500,000 total.');
    }
    const destination=selection?api.utils.encode_cell({r:index-selection.firstRow,c:col-selection.firstCol}):address;
    sheet[destination]=result;maxRow=Math.max(maxRow,index);maxCol=Math.max(maxCol,col);
   }
  }
  if(selection?.compareLiterals){
   if(worksheet.getElementsByTagNameNS(mc,'AlternateContent').length)throw Error('Alternate worksheet content is not supported.');
   return {sheet};
  }
  if(selection?.expandMerged){
   if(worksheet.getElementsByTagNameNS(mc,'AlternateContent').length)throw Error('Alternate worksheet content is not supported.');
   const blocks=children(worksheet,x,'mergeCells');
   if(blocks.length>1)throw Error('Conflicting merged-cell declarations.');
   const merges=blocks[0]?children(blocks[0],x,'mergeCell'):[];
   if(merges.length>500||blocks[0]&&merges.length!==blocks[0].children.length)throw Error('Use standard worksheets with up to 500 merged ranges.');
   const covers=new Set<string>();
   let expanded=0,filled=0,guarded=0,outputSize=0;
   const width=selection.lastCol-selection.firstCol+1,height=selection.lastRow-selection.firstRow+1;
   for(const merge of merges){
    const ref=merge.getAttribute('ref')??'';
    if(!/^[A-Z]{1,3}[1-9][0-9]{0,6}:[A-Z]{1,3}[1-9][0-9]{0,6}$/.test(ref)||merge.children.length)throw Error('A merged range is malformed.');
    const {s,e}=api.utils.decode_range(ref);
    if(s.r>e.r||s.c>e.c||e.r>=1048576||e.c>=16384||(s.r===e.r&&s.c===e.c))throw Error('A merged range is invalid.');
    const y=s.r+1-selection.firstRow,z=e.r+1-selection.firstRow,u=s.c+1-selection.firstCol,v=e.c+1-selection.firstCol;
    if(z<0||v<0||y>=height||u>=width)continue;
    if(y<0||u<0||z>=height||v>=width)throw Error('The selection cuts a merged range. Include the entire merged range, or select different cells.');
    const anchor=sheet[api.utils.encode_cell({r:y,c:u})];
    if(!anchor||anchor.v==='')throw Error('A selected merged range has no stored top-left label.');
    for(let row=y;row<=z;row++)for(let col=u;col<=v;col++){
     const dest=api.utils.encode_cell({r:row,c:col}),first=row===y&&col===u;
     if(covers.has(dest)||!first&&sheet[dest])throw Error('Overlapping merges or stored cells beneath a merged label are not supported.');
     covers.add(dest);
     if(!first){sheet[dest]=anchor;filled++;}
    }
    expanded++;
   }
   if(!expanded)throw Error('Choose a rectangle containing at least one complete merged label.');
   const enc=new TextEncoder(),rows:string[]=[];
   for(let row=0;row<height;row++){
    const fields:string[]=[];
    for(let col=0;col<width;col++){
     const cell=sheet[api.utils.encode_cell({r:row,c:col})];
     let value=cell?.t==='b'?(cell.v?'TRUE':'FALSE'):String(cell?.v??'');
     if(cell?.t==='s'&&(dangerText.test(value)||/^[\t\r\n]/.test(value))){guarded++;value="'"+value;}
     const field=csvCell(value,false);
     outputSize+=enc.encode(field).length+1;
     if(outputSize>2*MiB)throw Error('The expanded CSV would exceed 2 MiB.');
     fields.push(field);
    }
    rows.push(fields.join(','));
   }
   const csv=rows.join('\r\n')+'\r\n';
   if(enc.encode(csv).length>2*MiB)throw Error('The expanded CSV would exceed 2 MiB.');
   return {csv,summary:`${width} columns × ${height} rows. Expanded ${expanded} merged range(s) into ${filled} additional cell(s). ${guarded} formula-like text cell(s) apostrophe-prefixed. No formatting or formulas copied.`};
  }
  if(selection){
   if(!maxRow)throw Error('The selected rectangle contains no stored values.');
   sheet['!ref']=api.utils.encode_range({s:{r:0,c:0},e:{r:selection.lastRow-selection.firstRow,c:selection.lastCol-selection.firstCol}});
  }else if(maxRow)sheet['!ref']=api.utils.encode_range({s:{r:0,c:0},e:{r:maxRow-1,c:maxCol-1}});
  api.utils.book_append_sheet(book,sheet,selection?'Selection':name);
 }
 if(!book.SheetNames.length)throw Error(selection?'That worksheet number is not present.':'No visible worksheets were found.');
 return {bytes:api.write(book,{type:'array',bookType:'xlsx',bookSST:true,compression:true}) as ArrayBuffer,
  summary:selection?`One standalone worksheet, ${selection.lastRow-selection.firstRow+1} × ${selection.lastCol-selection.firstCol+1} cells, starts at A1. ${formulas} cached formula result(s) saved as values. Other cells, formatting and metadata are not copied.`:`Preview: ${book.SheetNames.length} visible sheet(s) retained, ${hidden} hidden sheet(s) omitted, ${formulas} cached formula result(s) saved as values. Formatting, comments, links, charts, formulas and source file metadata are not copied. Numbers are stored without date or currency display formatting.`};
}

export async function excelValuesOnlyCopy(input:Uint8Array){
 const r=await buildExcelValuesCopy(input);if(!r.bytes)throw Error('Workbook export did not produce bytes.');return {bytes:r.bytes,summary:r.summary};
}
function excelRectangle(inputIndex:number,range:string){
 const index=inputIndex;
 boundedOfficeInteger(index,1,80,'Worksheet number');
 const m=/^([A-Z]{1,3})([1-9]\d{0,3})(?::([A-Z]{1,3})([1-9]\d{0,3}))?$/.exec(range.trim().toUpperCase());
 if(!m)throw Error('Enter one A1-style rectangle such as B2:D6.');
 const col=(letters:string)=>Array.from(letters).reduce((n,c)=>n*26+c.charCodeAt(0)-64,0);
 const firstCol=col(m[1]),firstRow=Number(m[2]),lastCol=col(m[3]??m[1]),lastRow=Number(m[4]??m[2]);
 if(lastCol<firstCol||lastRow<firstRow||lastCol>128||lastRow>2000||(lastCol-firstCol+1)*(lastRow-firstRow+1)>10000)throw Error('Select up to 10,000 cells within the first 128 columns and 2,000 rows, from top left to bottom right.');
 return {index,firstRow,lastRow,firstCol,lastCol};
}
export async function excelRangeValuesCopy(input:Uint8Array,index:number,range:string){
 const r=await buildExcelValuesCopy(input,excelRectangle(index,range));if(!r.bytes)throw Error('Workbook export did not produce bytes.');return {bytes:r.bytes,summary:r.summary};
}
export async function compareExcelRectangleLiterals(inputs:Uint8Array[],index:number,range:string){
 if(inputs.length!==2)throw Error('Choose the earlier XLSX and then the revised XLSX.');
 const selection=excelRectangle(index,range);
 const api=await import('xlsx');
 const {sheet:first}=await buildExcelValuesCopy(inputs[0],{...selection,compareLiterals:true});
 const {sheet:second}=await buildExcelValuesCopy(inputs[1],{...selection,compareLiterals:true});
 if(!first||!second)throw Error('Both worksheets are required.');
 function cell(c:import('xlsx').CellObject|undefined){
  return !c?null:c.t==='s'?{type:'text',value:String(c.v??'')}:c.t==='b'?{type:'boolean',value:c.v===true}:{type:'number',value:Number(c.v)};
 }
 const changes:{cell:string;earlier:ReturnType<typeof cell>;revised:ReturnType<typeof cell>}[]=[];
 for(let row=selection.firstRow;row<=selection.lastRow;row++)for(let col=selection.firstCol;col<=selection.lastCol;col++){
  const rel=api.utils.encode_cell({r:row-selection.firstRow,c:col-selection.firstCol});
  const earlier=cell(first[rel]),revised=cell(second[rel]);
  if(earlier?.type===revised?.type&&earlier?.value===revised?.value)continue;
  changes.push({cell:api.utils.encode_cell({r:row-1,c:col-1}),earlier,revised});
 }
 const summary=changes.length+' changed stored cell(s) in worksheet '+index+', '+api.utils.encode_range({s:{r:selection.firstRow-1,c:selection.firstCol-1},e:{r:selection.lastRow-1,c:selection.lastCol-1}})+'.';
 return {summary:summary+(changes.length?' Changed addresses: '+changes.slice(0,15).map(c=>c.cell).join(', ')+(changes.length>15?', …':'.'):''),report:JSON.stringify({scope:'Stored literal cell types and values only; no formatting, formula evaluation or hidden data.',worksheet:index,changes},null,2)+'\n'};
}
export async function excelExpandMergedLabelsCsv(input:Uint8Array,index:number,range:string){
 const r=await buildExcelValuesCopy(input,{...excelRectangle(index,range),expandMerged:true});
 if(!r.csv)throw Error('Merged-label export did not produce CSV.');
 return {csv:r.csv,summary:r.summary};
}

export async function wordEmbeddedImagesZip(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'word/document.xml','wordprocessingml.document.main');
 const document=await read('word/document.xml',w,'document');
 const body=exactlyOne(document,w,'body');
 const relationPart=await read('word/_rels/document.xml.rels',pkg,'Relationships',true);
 const links=new Map((relationPart?relationships(relationPart):[]).map(link=>[link.id,link]));
 const pictures=Array.from(body.getElementsByTagNameNS(a,'blip'));
 if(pictures.length>100)throw Error('Use a Word document with at most 100 picture references.');
 const selected=new Set<string>(),zip=new JSZip();let skippedLinked=0,skippedOther=0,duplicates=0;
 const {auditPngMetadata}=await import('./png-metadata-audit.ts');
 const {jpegDimensions}=await import('./office-b29.ts');
 for(const node of pictures){
  const embedded=node.getAttributeNS(rel,'embed'),linked=node.getAttributeNS(rel,'link');
  if(linked){skippedLinked++;if(!embedded)continue;}
  if(!embedded)continue;
  const relation=links.get(embedded);
  if(!relation||relation.type!==rel+'/image')throw Error('A drawing has a missing or unsupported picture relationship.');
  if(relation.mode!=='Internal'){skippedLinked++;continue;}
  const path=relation.target.startsWith('/')?relation.target.slice(1):'word/'+relation.target;
  if(!/^word\/media\/[A-Za-z0-9_.-]{1,100}\.(png|jpe?g)$/i.test(path)){skippedOther++;continue;}
  if(selected.has(path)){duplicates++;continue;}
  if(selected.size===24)throw Error('Use at most 24 distinct embedded pictures.');
  const bytes=await read.readBinary(path);
  const png=/\.png$/i.test(path);
  let dimensions:{width:number;height:number};
  if(png){
   const info=await auditPngMetadata(new File([bytes],'image.png'));
   if(info.animationChunks)throw Error('Animated PNG pictures are not supported.');
   dimensions=info;
  }else{
   if(bytes[0]!==255||bytes[1]!==216||bytes.at(-2)!==255||bytes.at(-1)!==217)throw Error('An embedded JPEG signature does not match its type.');
   dimensions=jpegDimensions(bytes);
  }
  if(!dimensions.width||!dimensions.height||dimensions.width>8192||dimensions.height>8192||dimensions.width*dimensions.height>16000000)throw Error('An embedded picture exceeds 8,192 pixels per side or 16 million pixels.');
  selected.add(path);
  zip.file('image-'+String(selected.size).padStart(2,'0')+(png?'.png':'.jpg'),bytes);
 }
 if(!selected.size)throw Error('No supported embedded PNG or JPEG was found in the main body. Linked pictures were not retrieved.');
 return {bytes:await zip.generateAsync({type:'arraybuffer',compression:'STORE'}),
  summary:`Extracted ${selected.size} unique PNG/JPEG file(s) in first body-reference order. Skipped ${skippedLinked} linked reference(s), ${skippedOther} unsupported reference(s) and ${duplicates} repeats. Original image metadata remains in the copied bytes.`};
}


export async function workbookVisibleSheetsZip(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const parts=await ordered(read,'xl/workbook.xml',x,'workbook','sheets','sheet','worksheet',/^xl\/worksheets\/sheet\d+\.xml$/);
 const zip=new JSZip(),index:{entry:string;sheet:string;empty:boolean}[]=[];
 let omitted=0,total=0;
 for(const [i,{node,full}] of parts.entries()){
  const state=node.getAttribute('state')??'';
  if(['hidden','veryHidden'].includes(state)){omitted++;continue;}
  if(!['','visible'].includes(state))throw Error('Unsupported worksheet visibility setting.');
  if(index.length===16)throw Error('Use up to 16 visible sheets.');
  const name=node.getAttribute('name')??'';
  if(!name||name.length>31||/[\x00-\x1f\x7f]/.test(name))throw Error('A worksheet has an unsupported name.');
  const csv=await storedSheetCsv(read,full,false);
  const content=new TextEncoder().encode(csv);
  total+=content.length;
  if(total>2*MiB)throw Error('The combined CSV output would exceed 2 MiB.');
  const entry='sheet-'+String(i+1).padStart(2,'0')+'.csv';
  zip.file(entry,content);
  index.push({entry,sheet:name,empty:!content.length});
 }
 if(!index.length)throw Error('The workbook has no visible worksheets.');
 zip.file('sheets.json',JSON.stringify({sheets:index,hiddenSheetsOmitted:omitted},null,2)+'\n');
 return {bytes:await zip.generateAsync({type:'arraybuffer',compression:'DEFLATE'}),summary:`Exported ${index.length} visible sheet(s), with ${omitted} hidden sheet(s) omitted. Empty visible sheets have empty CSVs. Values are the saved contents, not recalculated or formatted; formula-like text is rejected.`};
}

export async function clearPowerPointSpeakerNoteText(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'ppt/presentation.xml','presentationml.presentation.main');
 const parts=await ordered(read,'ppt/presentation.xml',p,'presentation','sldIdLst','sldId','slide',/^ppt\/slides\/slide\d+\.xml$/);
 const zip=await JSZip.loadAsync(input,{createFolders:false});
 const names=Object.keys(zip.files);
 if(names.some(n=>/^_xmlsignatures\//i.test(n)))throw Error('Save an unsigned copy before editing notes.');
 // Keep unrelated package bytes intact and avoid expanding unrelated input: JSZip can
 // reuse original DEFLATE streams. Bound the stated expanded sizes before repacking.
 const view=new DataView(input.buffer,input.byteOffset,input.byteLength);
 for(let end=input.length-22;end>=Math.max(0,input.length-65557);end--){
  if(view.getUint32(end,true)!==0x06054b50||end+22+view.getUint16(end+20,true)!==input.length)continue;
  let pos=view.getUint32(end+16,true),expanded=0;
  while(pos<end){
   const size=view.getUint32(pos+24,true);expanded+=size;
   if(size>16*MiB||expanded>32*MiB)throw Error('The expanded presentation exceeds the per-entry or total package limit.');
   pos+=46+view.getUint16(pos+28,true)+view.getUint16(pos+30,true)+view.getUint16(pos+32,true);
  }
  break;
 }
 const seen=new Set<string>();
 let cleared=0;
 for(const {full} of parts){
  const linked=await read('ppt/slides/_rels/'+full.split('/').pop()+'.rels',pkg,'Relationships',true);
  const notes=linked?relationships(linked).filter(item=>item.type===rel+'/notesSlide'):[];
  if(notes.length>1)throw Error('More than one notes part is linked to a slide.');
  if(!notes.length)continue;
  const {mode,target}=notes[0];
  if(mode!=='Internal'||! /^(?:\.\.\/notesSlides\/|\/ppt\/notesSlides\/)notesSlide\d+\.xml$/.test(target))throw Error('Nonstandard PowerPoint notes relationships are not supported.');
  const path='ppt/notesSlides/'+target.split('/').pop();
  if(seen.has(path))throw Error('The same notes part is linked from multiple slides.');
  seen.add(path);
  const root=await read(path,p,'notes'),tree=exactlyOne(exactlyOne(root,p,'cSld'),p,'spTree');
  let changed=false;
  for(const shape of children(tree,p,'sp')){
   const placeholders=children(shape,p,'nvSpPr').flatMap(n=>children(n,p,'nvPr')).flatMap(n=>children(n,p,'ph'));
   if(!placeholders.some(n=>n.getAttribute('type')==='body'))continue;
   if(placeholders.length!==1)throw Error('A speaker notes placeholder is ambiguous.');
   const box=exactlyOne(shape,p,'txBody');
   const paras=children(box,a,'p');
   if(!paras.length||paras.length>500||Array.from(box.children).some(n=>n.namespaceURI!==a||!['p','bodyPr','lstStyle'].includes(n.localName)))
    throw Error('A speaker notes text box uses unsupported formatting structure.');
   if(paras.length===1&&!paras[0].children.length&&!(paras[0].textContent??'').trim())continue;
   for(const para of paras)box.removeChild(para);
   box.appendChild(root.ownerDocument.createElementNS(a,'a:p'));
   changed=true;
  }
  if(changed){zip.file(path,new XMLSerializer().serializeToString(root),{createFolders:false});cleared++;}
 }
 if(!cleared)throw Error('No supported speaker notes text was found to clear.');
 return {bytes:await zip.generateAsync({type:'arraybuffer',compression:'DEFLATE'}),summary:`Cleared standard speaker-notes text placeholders on ${cleared} slide(s). Slide content and unrelated package parts remain; this is not a privacy scrub.`};
}

/** An editable copy of a bounded ordinary OOXML package. Models stay local. */
async function editOfficePackage(input:Uint8Array, format:string){
 const read=await packageReader(input);
 const view=new DataView(input.buffer,input.byteOffset,input.byteLength);
 for(let end=input.length-22;end>=Math.max(0,input.length-65557);end--){
  if(view.getUint32(end,true)!==0x06054b50||end+22+view.getUint16(end+20,true)!==input.length)continue;
  let pos=view.getUint32(end+16,true),total=0;
  while(pos<end){
   const size=view.getUint32(pos+24,true);total+=size;
   if(size>16*MiB||total>32*MiB)throw Error('Expanded Office content exceeds the editing limit.');
   pos+=46+view.getUint16(pos+28,true)+view.getUint16(pos+30,true)+view.getUint16(pos+32,true);
  }
  break;
 }
 const types=await read('[Content_Types].xml',ct,'Types'),root=await read('_rels/.rels',pkg,'Relationships');
 if(Array.from(types.children).some(n=>/digital-signature|macroEnabled/i.test(n.getAttribute('ContentType')??''))||
    Array.from(root.children).some(n=>/digital-signature/i.test(n.getAttribute('Type')??'')))throw Error('Save an unsigned non-macro '+format+' copy before editing.');
 const zip=await JSZip.loadAsync(input,{createFolders:false});
 if(Object.keys(zip.files).some(n=>/(?:^|\/)_xmlsignatures\/|vbaProject\.bin$/i.test(n)))throw Error('Save an unsigned non-macro '+format+' copy before editing.');
 const write=async(path:string,el:Element,summary:string)=>{
  const xml=new XMLSerializer().serializeToString(el);
  if(new TextEncoder().encode(xml).length>MiB)throw Error('The edited XML part exceeds 1 MiB.');
  zip.file(path,xml,{createFolders:false});
  const bytes=await zip.generateAsync({type:'arraybuffer',compression:'DEFLATE'});
  if(bytes.byteLength>9*MiB)throw Error('The edited Office document exceeds 9 MiB.');
  return {bytes,summary};
 };
 return {read,write,zip};
}

export async function replaceWordBodyText(input:Uint8Array, find:string, replacement:string){
 if(!find||find.length>100||replacement.length>100||find===replacement||[...find+replacement].some(c=>{
  const cp=c.codePointAt(0)!;return cp<32||cp===0x7f||cp===0xfffe||cp===0xffff||cp>=0xd800&&cp<=0xdfff;
 }))throw Error('Enter different literal, single-line text values up to 100 characters. Find text cannot be empty.');
 const {read,write}=await editOfficePackage(input,'Word');
 const path='word/document.xml';
 await mainPart(read,path,'wordprocessingml.document.main');
 const document=await read(path,w,'document'),body=exactlyOne(document,w,'body');
 let replacements=0,paragraphs=0;
 for(const para of children(body,w,'p')){
  const slots=Array.from(para.getElementsByTagNameNS(w,'t'));
  let offset=0;
  const ranges=slots.map(el=>{const value=el.textContent??'',start=offset;offset+=value.length;return {el,value,start,end:offset};});
  const joined=ranges.map(v=>v.value).join('');
  if(!joined.includes(find))continue;
  if(['fldChar','instrText','fldSimple'].some(tag=>para.getElementsByTagNameNS(w,tag).length))throw Error('A match is in a paragraph that uses a Word field; no copy was written.');
  const counts=new Map<Element,number>();
  let i=0,slot=0;
  while((i=joined.indexOf(find,i))!==-1){
   while(slot<ranges.length&&ranges[slot].end<=i)slot++;
   const r=ranges[slot],run=r?.el.parentElement??r?.el.parentNode as Element|null;
   if(!r||i+find.length>r.end||!run||run.namespaceURI!==w||run.localName!=='r'||run.parentNode!==para)
    throw Error('A match spans Word text nodes or uses an unsupported body element; no copy was written.');
   // Joining w:t nodes for detection cannot create text across a break.
   // Only a match proven wholly inside one ordinary w:t is ever changed.
   counts.set(r.el,(counts.get(r.el)??0)+1);
   i+=find.length;
   if(++replacements>2000)throw Error('The document has more than 2,000 matching occurrences.');
  }
  for(const [el,count] of counts){
   const original=el.textContent??'',parts=original.split(find);
   if(parts.length-1!==count)throw Error('Text boundaries are ambiguous; no copy was written.');
   const next=parts.join(replacement);
   el.textContent=next;
   if(/^\s|\s$/.test(next))el.setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve');
  }
  paragraphs++;
 }
 if(!replacements)throw Error('No matching literal text was found in top-level body paragraphs.');
 return write(path,document,`Updated ${replacements} literal match(es) in ${paragraphs} body paragraph(s). Other document parts are not searched; this is not redaction.`);
}

function boundedOfficeInteger(value:number,min:number,max:number,label:string){
 if(!Number.isInteger(value)||value<min||value>max)throw Error(label+' must be a whole number from '+min+' to '+max+'.');
 return value;
}

export async function freezeWorksheetPanes(input:Uint8Array, index:number, rows:number, columns:number){
 boundedOfficeInteger(index,1,80,'Worksheet number');
 boundedOfficeInteger(rows,0,100,'Frozen rows');
 boundedOfficeInteger(columns,0,26,'Frozen columns');
 const {read,write}=await editOfficePackage(input,'Excel');
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const parts=await ordered(read,'xl/workbook.xml',x,'workbook','sheets','sheet','worksheet',/^xl\/worksheets\/sheet\d+\.xml$/);
 const part=parts[index-1];
 if(!part)throw Error('That workbook-order worksheet number is not present.');
 if(![null,'visible'].includes(part.node.getAttribute('state')))throw Error('Choose a visible worksheet. Hidden sheets retain their position in the numbering.');
 const worksheet=await read(part.full,x,'worksheet'),views=exactlyOne(worksheet,x,'sheetViews'),view=exactlyOne(views,x,'sheetView');
 if(view.getAttribute('workbookViewId')!=='0'||['1','true'].includes(view.getAttribute('rightToLeft')??''))throw Error('This tool supports a single standard left-to-right worksheet view.');
 const panes=children(view,x,'pane');
 if(panes.length>1||panes.some(pane=>!['frozen','frozenSplit'].includes(pane.getAttribute('state')??'')))throw Error('A split or ambiguous view is not supported; the workbook was not edited.');
 for(const node of [...panes,...children(view,x,'selection')])view.removeChild(node);
 view.removeAttribute('topLeftCell');
 let column='',c=columns+1;
 while(c){c--;column=String.fromCharCode(65+c%26)+column;c=Math.floor(c/26);}
 const anchor=column+(rows+1);
 const active=rows&&columns?'bottomRight':rows?'bottomLeft':'topRight';
 const before=Array.from(view.children)[0]??null;
 if(rows||columns){
  const pane=worksheet.ownerDocument.createElementNS(x,'pane');
  if(columns)pane.setAttribute('xSplit',String(columns));
  if(rows)pane.setAttribute('ySplit',String(rows));
  pane.setAttribute('topLeftCell',anchor);pane.setAttribute('activePane',active);pane.setAttribute('state','frozen');
  view.insertBefore(pane,before);
 }
 for(const [pane,cell] of rows&&columns?[['topRight',column+'1'],['bottomLeft','A'+(rows+1)],[active,anchor]]:[[rows||columns?active:'',anchor]]){
  const selection=worksheet.ownerDocument.createElementNS(x,'selection');
  if(pane)selection.setAttribute('pane',pane);
  selection.setAttribute('activeCell',cell);selection.setAttribute('sqref',cell);
  view.insertBefore(selection,before);
 }
 return write(part.full,worksheet,`Updated worksheet ${index}: froze ${rows} top row(s) and ${columns} left column(s). Active selection is ${anchor}; other sheets, cells and formulas remain in the package.`);
}

export async function setPowerPointAutoAdvance(input:Uint8Array,index:number,milliseconds:number,clickMode:string){
 boundedOfficeInteger(index,1,80,'Slide number');
 boundedOfficeInteger(milliseconds,0,600000,'Milliseconds');
 if(milliseconds>0&&milliseconds<250)throw Error('Enter 250–600,000 milliseconds, or 0 to remove the timer.');
 if(!['Allow click as well','Timer only'].includes(clickMode)||!milliseconds&&clickMode==='Timer only')
  throw Error('Choose Allow click as well when removing the timer.');
 const {read,write}=await editOfficePackage(input,'PowerPoint');
 await mainPart(read,'ppt/presentation.xml','presentationml.presentation.main');
 const parts=await ordered(read,'ppt/presentation.xml',p,'presentation','sldIdLst','sldId','slide',/^ppt\/slides\/slide\d+\.xml$/);
 const part=parts[index-1];
 if(!part)throw Error('That presentation-order slide number is not present.');
 const slide=await read(part.full,p,'sld');
 if(![null,'1','true'].includes(slide.getAttribute('show')))throw Error('Choose a visible slide.');
 const order=['cSld','clrMapOvr','transition','timing','extLst'];
 const elements=Array.from(slide.children);
 const ranks=elements.map(e=>e.namespaceURI===p?order.indexOf(e.localName):-1);
 if(ranks[0]!==0||ranks.some((rank,i)=>rank<0||i>0&&rank<=ranks[i-1]))throw Error('Use a standard slide with no alternate transition markup.');
 let transition=children(slide,p,'transition')[0];
 if(!transition){
  transition=slide.ownerDocument.createElementNS(p,slide.prefix?slide.prefix+':transition':'transition');
  const after=elements.find(e=>e.localName==='timing'||e.localName==='extLst');
  slide.insertBefore(transition,after??null);
 }
 if(milliseconds)transition.setAttribute('advTm',String(milliseconds));else transition.removeAttribute('advTm');
 transition.setAttribute('advClick',clickMode==='Timer only'?'0':'1');
 return write(part.full,slide,'Slide '+index+': '+(milliseconds?'advance after '+milliseconds+' ms'+(clickMode==='Timer only'?' (timer only).':' or on click.'):'automatic timer removed; advance on click.')+' Existing effects and all other slide parts are kept. Playback also depends on the presentation’s slideshow settings.');
}

export async function setPowerPointSlideVisibility(input:Uint8Array,index:number,mode:string){
 boundedOfficeInteger(index,1,80,'Slide number');
 if(!['show','hide'].includes(mode))throw Error('Choose show or hide.');
 const {read,write}=await editOfficePackage(input,'PowerPoint');
 await mainPart(read,'ppt/presentation.xml','presentationml.presentation.main');
 const parts=await ordered(read,'ppt/presentation.xml',p,'presentation','sldIdLst','sldId','slide',/^ppt\/slides\/slide\d+\.xml$/);
 const part=parts[index-1];
 if(!part)throw Error('That presentation-order slide number is not present.');
 const slide=await read(part.full,p,'sld'),existing=slide.getAttribute('show');
 if(![null,'0','1','false','true'].includes(existing))throw Error('This slide has a nonstandard show flag.');
 slide.setAttribute('show',mode==='show'?'1':'0');
 return write(part.full,slide,`Updated slide ${index} to ${mode==='show'?'shown':'hidden'} in slide-show playback. Its content and notes remain; this is not deletion or redaction.`);
}

export async function setWordParagraphBreak(input:Uint8Array,index:number,mode:string){
 boundedOfficeInteger(index,1,2000,'Paragraph number');
 if(!['on','off','inherit'].includes(mode))throw Error('Choose on, off, or inherit.');
 const {read,write}=await editOfficePackage(input,'Word');
 const path='word/document.xml';
 await mainPart(read,path,'wordprocessingml.document.main');
 const document=await read(path,w,'document'),body=exactlyOne(document,w,'body');
 const para=children(body,w,'p')[index-1];
 if(!para)throw Error('That top-level body paragraph was not found. Count blank paragraphs but not paragraphs inside tables.');
 const found=children(para,w,'pPr');
 if(found.length>1||found.length===1&&para.firstElementChild!==found[0])throw Error('This paragraph has nonstandard properties.');
 let props=found[0];
 if(!props){
  if(mode==='inherit')throw Error('No direct Page break before setting was found on that paragraph.');
  props=document.ownerDocument.createElementNS(w,'w:pPr');para.insertBefore(props,para.firstChild);
 }
 const breaks=children(props,w,'pageBreakBefore');
 if(breaks.length>1||children(props,w,'pPrChange').length)throw Error('Duplicate or tracked paragraph settings are not supported.');
 if(mode==='inherit'){
  if(!breaks.length)throw Error('No direct Page break before setting was found on that paragraph.');
  props.removeChild(breaks[0]);
 }else{
  let sw=breaks[0];
  if(!sw){
   const prev=new Set(['pStyle','keepNext','keepLines']);
   const anchor=Array.from(props.children).find(c=>c.namespaceURI!==w||!prev.has(c.localName))??null;
   sw=document.ownerDocument.createElementNS(w,'w:pageBreakBefore');props.insertBefore(sw,anchor);
  }
  sw.setAttributeNS(w,'w:val',mode==='on'?'1':'0');
 }
 return write(path,document,`Updated top-level Word paragraph ${index}: Page break before ${mode==='inherit'?'inherits from the style':mode==='on'?'is explicitly on':'is explicitly off'}. Manual breaks and other paragraphs are unchanged.`);
}

export async function setWorksheetTabColor(input:Uint8Array,index:number,choice:string){
 boundedOfficeInteger(index,1,80,'Worksheet number');
 const hex=choice.trim();
 if(hex!==''&&!/^#[0-9a-fA-F]{6}$/.test(hex))throw Error('Enter an sRGB color in #RRGGBB format, or enter default to reset.');
 const {read,write}=await editOfficePackage(input,'Excel');
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const parts=await ordered(read,'xl/workbook.xml',x,'workbook','sheets','sheet','worksheet',/^xl\/worksheets\/sheet\d+\.xml$/);
 const part=parts[index-1];
 if(!part)throw Error('That workbook-order worksheet number is not present.');
 if(![null,'visible'].includes(part.node.getAttribute('state')))throw Error('Choose a visible worksheet. Hidden sheets retain their position in the numbering.');
 const sheet=await read(part.full,x,'worksheet'),all=children(sheet,x,'sheetPr');
 if(all.length>1||all.length===1&&sheet.firstElementChild!==all[0])throw Error('This worksheet has nonstandard properties.');
 let props=all[0];
 if(!props){
  if(!hex)throw Error('That worksheet has no stored tab color to reset.');
  props=sheet.ownerDocument.createElementNS(x,'sheetPr');sheet.insertBefore(props,sheet.firstChild);
 }
 const vals=children(props,x,'tabColor');
 if(vals.length>1)throw Error('This worksheet has multiple tab colors.');
 if(vals[0])props.removeChild(vals[0]);
 else if(!hex)throw Error('That worksheet has no stored tab color to reset.');
 if(hex){
  const color=sheet.ownerDocument.createElementNS(x,'tabColor');
  color.setAttribute('rgb','FF'+hex.slice(1).toUpperCase());props.insertBefore(color,props.firstChild);
 }
 return write(part.full,sheet,`Updated worksheet ${index}: tab color ${hex?hex.toUpperCase():'reset to the default'}. Cell values and formulas are not recalculated or rewritten.`);
}

export async function reorderPowerPointSlides(input:Uint8Array,requested:string){
 if(requested.length>400||!/^[1-9]\d?(?:\s*,\s*[1-9]\d?)*$/.test(requested.trim()))throw Error('Enter the order as comma-separated original slide numbers, for example 2, 1, 3.');
 const indices=requested.trim().split(',').map(Number);
 const {read,write}=await editOfficePackage(input,'PowerPoint');
 const path='ppt/presentation.xml';
 await mainPart(read,path,'presentationml.presentation.main');
 const presentation=await read(path,p,'presentation'),list=exactlyOne(presentation,p,'sldIdLst');
 if(children(presentation,p,'custShowLst').length||children(presentation,p,'extLst').length)
  throw Error('Decks with custom shows or presentation extensions (including sections) are not supported.');
 const ids=children(list,p,'sldId');
 const parts=await ordered(read,path,p,'presentation','sldIdLst','sldId','slide',/^ppt\/slides\/slide\d+\.xml$/);
 if(ids.length!==parts.length||ids.length!==list.children.length||ids.length<2||ids.length>80)throw Error('Use a deck with 2–80 standard slides.');
 if(indices.length!==ids.length||new Set(indices).size!==ids.length||indices.some(n=>n>ids.length))
  throw Error('Use every original slide number exactly once, including hidden slides.');
 if(indices.every((n,i)=>n===i+1))throw Error('That is already the presentation order.');
 for(const n of indices)list.appendChild(ids[n-1]);
 return write(path,presentation,`Reordered ${ids.length} slides: ${indices.join(', ')}. Slide parts, notes and hidden flags are unchanged.`);
}

export async function setWordTableRepeatHeader(input:Uint8Array,index:number,count:number){
 boundedOfficeInteger(index,1,200,'Table number');
 boundedOfficeInteger(count,0,10,'Header rows');
 const {read,write}=await editOfficePackage(input,'Word');
 const path='word/document.xml';
 await mainPart(read,path,'wordprocessingml.document.main');
 const document=await read(path,w,'document'),body=exactlyOne(document,w,'body'),tables=children(body,w,'tbl'),table=tables[index-1];
 if(!table||tables.length>200)throw Error('Choose an existing top-level body table (up to 200 tables). Nested and wrapped tables do not count.');
 const rows=children(table,w,'tr');
 if(!rows.length||rows.length>500||count>rows.length||Array.from(table.children).some(el=>el.namespaceURI!==w||!['tblPr','tblGrid','tr'].includes(el.localName)))
  throw Error('Use a plain top-level table of up to 500 direct rows. Header rows cannot exceed the number of rows.');
 const prior=new Set(['cnfStyle','divId','gridBefore','gridAfter','wBefore','wAfter','cantSplit','trHeight']);
 const later=new Set(['tblCellSpacing','jc','hidden']);
 for(const [i,row] of rows.entries()){
  const properties=children(row,w,'trPr');
  if(properties.length>1||Array.from(row.children).some(el=>el.namespaceURI!==w||!['tblPrEx','trPr','tc'].includes(el.localName)))
   throw Error('Wrapped, tracked or nonstandard table rows are not supported.');
  let props=properties[0];
  if(!props&&i<count){
   props=document.ownerDocument.createElementNS(w,'w:trPr');
   row.insertBefore(props,Array.from(row.children).find(el=>el.localName!=='tblPrEx')??null);
  }
  if(!props)continue;
  const flags=children(props,w,'tblHeader');
  if(flags.length>1||Array.from(props.children).some(el=>el.namespaceURI!==w||!(prior.has(el.localName)||later.has(el.localName)||el.localName==='tblHeader')))
   throw Error('Tracked or nonstandard row properties are not supported.');
  if(flags[0])props.removeChild(flags[0]);
  if(i<count){
   const flag=document.ownerDocument.createElementNS(w,'w:tblHeader');
   flag.setAttributeNS(w,'w:val','1');
   props.insertBefore(flag,Array.from(props.children).find(el=>later.has(el.localName))??null);
  }
 }
 return write(path,document,'Table '+index+': '+count+' leading row(s) marked to repeat; all other direct repeat flags removed from this table. Word decides how pages break.');
}

const printMarginNames=['left','right','top','bottom','header','footer'] as const;
export async function setWorksheetPrintMargins(input:Uint8Array,index:number,values:Readonly<Partial<Record<typeof printMarginNames[number],string>>>){
 boundedOfficeInteger(index,1,80,'Worksheet number');
 const updates=printMarginNames.flatMap(name=>{
  const value=(values[name]??'keep').trim().toLowerCase();
  if(value==='keep')return [];
  if(!/^(?:\d(?:\.\d{1,4})?|10(?:\.0{1,4})?)$/.test(value))throw Error('Enter inches from 0 to 10 with up to four decimals, or keep.');
  return [{name,value:String(Number(value))}];
 });
 if(!updates.length)throw Error('Set at least one print margin; all six are currently set to keep.');
 const {read,write}=await editOfficePackage(input,'Excel');
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const parts=await ordered(read,'xl/workbook.xml',x,'workbook','sheets','sheet','worksheet',/^xl\/worksheets\/sheet\d+\.xml$/);
 const part=parts[index-1];
 if(!part||![null,'visible'].includes(part.node.getAttribute('state')))throw Error('Choose an existing visible worksheet in workbook order.');
 const sheet=await read(part.full,x,'worksheet'),margin=exactlyOne(sheet,x,'pageMargins');
 if(sheet.getElementsByTagNameNS(mc,'AlternateContent').length||margin.children.length||printMarginNames.some(name=>{
  const stored=margin.getAttribute(name)??'';
  return !/^\+?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(stored)||!Number.isFinite(Number(stored));
 }))throw Error('Use a worksheet with one standard complete print-margin declaration and no alternate content.');
 for(const {name,value} of updates)margin.setAttribute(name,value);
 return write(part.full,sheet,'Worksheet '+index+': updated '+updates.map(({name,value})=>name+' '+value+' in').join(', ')+'. Cell contents, formulas and print areas are unchanged.');
}

export async function setPowerPointPictureAltText(input:Uint8Array,slideIndex:number,pictureIndex:number,description:string){
 boundedOfficeInteger(slideIndex,1,80,'Slide number');
 boundedOfficeInteger(pictureIndex,1,100,'Picture number');
 const alt=description.trim(),characters=Array.from(alt);
 if(!characters.length||characters.length>240||/[\p{Cc}\p{Cs}\u2028\u2029\u202a-\u202e\u2066-\u2069\ufffe\uffff]/u.test(alt))
  throw Error('Enter 1–240 single-line characters without control or direction-override characters.');
 const {read,write}=await editOfficePackage(input,'PowerPoint');
 await mainPart(read,'ppt/presentation.xml','presentationml.presentation.main');
 const parts=await ordered(read,'ppt/presentation.xml',p,'presentation','sldIdLst','sldId','slide',/^ppt\/slides\/slide\d+\.xml$/);
 const part=parts[slideIndex-1];
 if(!part)throw Error('That slide number is not present.');
 const slide=await read(part.full,p,'sld');
 if(![null,'1','true'].includes(slide.getAttribute('show')))throw Error('Choose a visible slide. Hidden slides still count in the numbering.');
 const drawings=exactlyOne(exactlyOne(slide,p,'cSld'),p,'spTree');
 if(drawings.getElementsByTagNameNS(mc,'AlternateContent').length)throw Error('Slides containing alternate drawing markup are not supported.');
 const figures=children(drawings,p,'pic'),picture=figures[pictureIndex-1];
 if(!picture||figures.length>100)throw Error('Choose a direct picture on this slide (up to 100). Grouped and layout pictures do not count.');
 const nonVisual=exactlyOne(picture,p,'nvPicPr'),properties=exactlyOne(nonVisual,p,'cNvPr'),shapeProperties=exactlyOne(nonVisual,p,'nvPr');
 if(children(shapeProperties,p,'ph').length||properties.getElementsByTagNameNS('*','decorative').length)
  throw Error('Picture placeholders and decorative declarations are not supported.');
 const img=exactlyOne(exactlyOne(picture,p,'blipFill'),a,'blip'),embedding=img.getAttributeNS(rel,'embed');
 if(!embedding||img.hasAttributeNS(rel,'link'))throw Error('Choose an embedded direct picture, not a linked picture.');
 const links=relationships(await read('ppt/slides/_rels/'+part.full.split('/').pop()+'.rels',pkg,'Relationships'));
 const pictureLink=links.find(link=>link.id===embedding);
 const match=pictureLink?.target.match(/^(?:\.\.\/media\/|\/ppt\/media\/)([A-Za-z0-9][A-Za-z0-9._-]{0,127})$/);
 if(!pictureLink||pictureLink.type!==rel+'/image'||pictureLink.mode!=='Internal'||!match)throw Error('This picture does not have a supported internal media relationship.');
 await read.readBinary('ppt/media/'+match[1]);
 properties.setAttribute('descr',alt);
 return write(part.full,slide,'Updated alternative text for slide '+slideIndex+', direct picture '+pictureIndex+'. The picture, title and relationships stay unchanged.');
}

export async function readOfficeB35OpenDocument(input:Uint8Array){
 if(input.length>4*MiB)throw Error('Choose an ODT file up to 4 MiB.');
 const read=await packageReader(input);
 const mime=await read.readBinary('mimetype');
 if(new TextDecoder().decode(mime)!=='application/vnd.oasis.opendocument.text')throw Error('Choose an OpenDocument Writer .odt file.');
 return read('content.xml','urn:oasis:names:tc:opendocument:xmlns:office:1.0','document-content');
}

export async function readOfficeB35Handout(input:Uint8Array,includeNotes:boolean,omitHiddenTextShapes=false){
 const read=await packageReader(input);
 await mainPart(read,'ppt/presentation.xml','presentationml.presentation.main');
 const parts=await ordered(read,'ppt/presentation.xml',p,'presentation','sldIdLst','sldId','slide',/^ppt\/slides\/slide\d+\.xml$/);
 const slides:{number:number;titles:string[];body:string[];notes:string[]}[]=[],used=new Set<string>();
 const placeholders=(shape:Element)=>children(shape,p,'nvSpPr').flatMap(e=>children(e,p,'nvPr')).flatMap(e=>children(e,p,'ph'));
 let total=0;
 for(const [i,part] of parts.entries()){
  const slide=await read(part.full,p,'sld'),show=slide.getAttribute('show')??'1';
  if(['0','false'].includes(show))continue;
  if(!['1','true'].includes(show))throw Error('A PowerPoint slide has an invalid visibility setting.');
  const tree=exactlyOne(exactlyOne(slide,p,'cSld'),p,'spTree');
  if(Array.from(tree.children).some(e=>e.namespaceURI!==p||!['nvGrpSpPr','grpSpPr','sp','pic','cxnSp','extLst'].includes(e.localName)))
   throw Error('Grouped shapes, tables or charts are not supported in an editable text handout.');
  const titles:string[]=[],body:string[]=[];
  let notes:string[]=[];
  for(const shape of children(tree,p,'sp')){
   if(omitHiddenTextShapes){
    const state=children(shape,p,'nvSpPr').flatMap(e=>children(e,p,'cNvPr'))[0]?.getAttribute('hidden')??'0';
    if(!['0','1','false','true'].includes(state))throw Error('A PowerPoint text shape has invalid visibility.');
    if(['1','true'].includes(state))continue;
   }
   const type=placeholders(shape)[0]?.getAttribute('type')??'';
   if(['dt','sldNum','hdr','ftr'].includes(type))continue;
   (['title','ctrTitle'].includes(type)?titles:body).push(...shapeText(shape));
  }
  if(includeNotes){
   const rels=await read('ppt/slides/_rels/'+part.full.split('/').pop()+'.rels',pkg,'Relationships',true);
   const entries=rels?relationships(rels).filter(r=>r.type===rel+'/notesSlide'):[];
   if(entries.length>1)throw Error('More than one notes part is linked to a slide.');
   if(entries.length){
    const {mode,target}=entries[0];
    if(mode!=='Internal'||!/^(?:\.\.\/notesSlides\/|\/ppt\/notesSlides\/)notesSlide\d+\.xml$/.test(target))throw Error('Unsupported PowerPoint notes relationship.');
    const path='ppt/notesSlides/'+target.split('/').pop();
    if(used.has(path))throw Error('The same notes part is linked from more than one slide.');
    used.add(path);
    const doc=await read(path,p,'notes'),notesTree=exactlyOne(exactlyOne(doc,p,'cSld'),p,'spTree');
    notes=children(notesTree,p,'sp').filter(s=>placeholders(s).some(ph=>ph.getAttribute('type')==='body')).flatMap(shapeText);
   }
  }
  total+=[...titles,...body,...notes].reduce((n,t)=>n+t.length,0);
  if(total>85000)throw Error('Use a deck with up to 85,000 included text characters.');
  slides.push({number:i+1,titles,body,notes});
 }
 if(!slides.some(s=>s.titles.length||s.body.length||s.notes.length))throw Error('No supported text was found on visible slides.');
 return slides;
}

export async function readOfficeB36OpenDocument(input:Uint8Array,kind:'spreadsheet'|'presentation'|'text'){
 if(input.length>4*MiB)throw Error('Choose an OpenDocument file up to 4 MiB.');
 const read=await packageReader(input),mime=await read.readBinary('mimetype');
 if(mime.length>100||new TextDecoder('utf-8',{fatal:true}).decode(mime)!=='application/vnd.oasis.opendocument.'+kind)
  throw Error('Choose a matching unencrypted OpenDocument file.');
 const namespace='urn:oasis:names:tc:opendocument:xmlns:office:1.0';
 if(kind==='spreadsheet'){
  const styles=await read('styles.xml',namespace,'document-styles',true);
  if(styles&&Array.from(styles.getElementsByTagNameNS('urn:oasis:names:tc:opendocument:xmlns:style:1.0','table-properties')).some(e=>['false','0'].includes(e.getAttributeNS('urn:oasis:names:tc:opendocument:xmlns:table:1.0','display')??'')))
   throw Error('Hidden ODS sheets are not supported. Unhide or remove them in Calc before sharing.');
 }
 return read('content.xml',namespace,'document-content');
}

export async function replaceSlideLiteralText(input:Uint8Array,index:number,needle:string,replacement:string){
 boundedOfficeInteger(index,1,80,'Slide number');
 if(!needle.trim()||needle.length>160||replacement.length>160||needle===replacement||[needle,replacement].some(v=>/[\p{Cc}\p{Cs}\u2028\u2029\ufffe\uffff]/u.test(v)))throw Error('Enter different single-line find and replacement text, up to 160 characters each. The replacement may be blank.');
 const {read,write}=await editOfficePackage(input,'PowerPoint');
 await mainPart(read,'ppt/presentation.xml','presentationml.presentation.main');
 const parts=await ordered(read,'ppt/presentation.xml',p,'presentation','sldIdLst','sldId','slide',/^ppt\/slides\/slide\d+\.xml$/);
 const part=parts[index-1];
 if(!part)throw Error('That slide number is not present.');
 const slide=await read(part.full,p,'sld');
 if(![null,'true','1'].includes(slide.getAttribute('show')))throw Error('Choose a visible slide. Hidden slides count in numbering.');
 const drawings=exactlyOne(exactlyOne(slide,p,'cSld'),p,'spTree');
 if(drawings.getElementsByTagNameNS(mc,'AlternateContent').length)throw Error('Slides with alternate drawing markup are not supported.');
 let count=0;
 for(const shape of children(drawings,p,'sp'))for(const body of children(shape,p,'txBody'))for(const paragraph of children(body,a,'p'))for(const run of children(paragraph,a,'r')){
  const text=children(run,a,'t');
  if(text.length!==1||text[0].children.length||run.getElementsByTagNameNS(a,'hlinkClick').length||run.getElementsByTagNameNS(a,'hlinkMouseOver').length)continue;
  const raw=text[0].textContent??'';
  const items=raw.split(needle);
  if(items.length===1)continue;
  count+=items.length-1;
  if(count>500)throw Error('More than 500 matches. Use a longer search term.');
  const next=items.join(replacement);
  if(next.length>32767)throw Error('A replacement would make a run too long.');
  text[0].textContent=next;
  if(/^\s|\s$/.test(next))text[0].setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve');
 }
 if(!count)throw Error('No exact match within supported single runs on that slide. Text split across runs is not searched.');
 return write(part.full,slide,count+' exact replacement(s) on slide '+index+'. Slide order and other parts are unchanged.');
}

export async function removeWordLegacyComments(input:Uint8Array){
 const {read,zip}=await editOfficePackage(input,'Word');
 await mainPart(read,'word/document.xml','wordprocessingml.document.main');
 const path='word/comments.xml', doc=await read('word/document.xml',w,'document');
 const types=await read('[Content_Types].xml',ct,'Types');
 const files=Object.keys(zip.files).filter(name=>!zip.files[name].dir);
 const legacyMime='application/vnd.openxmlformats-officedocument.wordprocessingml.comments+xml';
 if(files.some(n=>/^word\/(?!comments\.xml$).*\/(?:comments?|people|person)|^word\/(?!comments\.xml$)(?:comments?|people|person)|^word\/_rels\/comments\.xml\.rels$/i.test(n)))throw Error('Threaded, externally referenced or nonstandard comments are not supported.');
 for(const tag of Array.from(types.children)){
  const mime=tag.getAttribute('ContentType')??'';
  if(/comment|person|people/i.test(mime)&&(mime!==legacyMime||tag.getAttribute('PartName')!=='/'+path))throw Error('Threaded or nonstandard comment parts are not supported.');
 }
 const overrides=children(types,ct,'Override').filter(e=>e.getAttribute('PartName')==='/'+path);
 if(overrides.length!==1||overrides[0].getAttribute('ContentType')!==legacyMime)throw Error('This document has no standard legacy comments part.');
 const relPath='word/_rels/document.xml.rels';
 let owner:Element|undefined, link:Element|undefined;
 for(const name of files.filter(n=>n.endsWith('.rels'))){
  const root=await read(name,pkg,'Relationships');
  for(const r of children(root,pkg,'Relationship')){
   const type=r.getAttribute('Type')??'', target=r.getAttribute('Target')??'';
   const story=type.startsWith(rel+'/')?type.slice(rel.length+1):'';
   const storyPattern:Record<string,RegExp>={header:/^(?:\/word\/)?header\d*\.xml$/,footer:/^(?:\/word\/)?footer\d*\.xml$/,footnotes:/^(?:\/word\/)?footnotes\.xml$/,endnotes:/^(?:\/word\/)?endnotes\.xml$/,glossaryDocument:/^(?:\/word\/)?glossary\/document\.xml$/};
   if(Object.hasOwn(storyPattern,story)&&(name!==relPath||!storyPattern[story].test(target)||!['','Internal'].includes(r.getAttribute('TargetMode')??'')||!zip.file(target.startsWith('/')?target.slice(1):'word/'+target)))throw Error('Nonstandard Word story relationships are not supported.');
   if(!/comment|person|people/i.test(type)&&!/(?:^|\/)comments\.xml(?:$|[?#])/i.test(target))continue;
   if(name!==relPath||link||type!==rel+'/comments'||!['comments.xml','/word/comments.xml'].includes(target)||!['','Internal'].includes(r.getAttribute('TargetMode')??''))throw Error('Threaded or nonstandard comment relationships are not supported.');
   owner=root;link=r;
  }
 }
 if(!owner||!link)throw Error('This document has no standard legacy comment relationship.');
 const comments=await read(path,w,'comments'), definitions=children(comments,w,'comment');
 const ids=definitions.map(x=>x.getAttributeNS(w,'id')??'');
 if(!ids.length||ids.length>2000||new Set(ids).size!==ids.length||ids.some(id=>!/^\d{1,10}$/.test(id)))throw Error('Choose up to 2,000 uniquely identified legacy comments.');
 const known=new Set(ids);
 const tags=['commentRangeStart','commentRangeEnd','commentReference'];
 for(const name of files.filter(n=>/^word\/(?:header\d*|footer\d*|footnotes|endnotes|glossary\/document)\.xml$/i.test(n))){
  const nsRoot=name.split('/').pop()!.replace(/\d*\.xml$/,'');
  const part=await read(name,w,nsRoot==='header'?'hdr':nsRoot==='footer'?'ftr':nsRoot==='document'?'glossaryDocument':nsRoot);
  if(tags.some(tag=>part.getElementsByTagNameNS(w,tag).length))throw Error('This document includes comment markers outside the main document.');
 }
 const markers=tags.flatMap(tag=>Array.from(doc.getElementsByTagNameNS(w,tag)));
 if(markers.length>6000||markers.some(m=>!known.has(m.getAttributeNS(w,'id')??'')||m.children.length||m.textContent))throw Error('Comment markers are malformed or do not match the legacy comment part.');
 for(const marker of markers){
  const parent=marker.parentNode as Element|null;
  if(!parent)throw Error('A comment marker has no parent.');
  parent.removeChild(marker);
  if(marker.localName==='commentReference'&&parent.namespaceURI===w&&parent.localName==='r'&&Array.from(parent.children).every(e=>e.namespaceURI===w&&e.localName==='rPr')&&!parent.textContent?.trim())parent.parentNode?.removeChild(parent);
 }
 owner.removeChild(link);types.removeChild(overrides[0]);zip.remove(path);
 for(const [name,xml] of [[relPath,owner],['[Content_Types].xml',types],['word/document.xml',doc]] as const){
  const text=new XMLSerializer().serializeToString(xml);
  if(new TextEncoder().encode(text).length>MiB)throw Error('The edited XML exceeds 1 MiB.');
  zip.file(name,text,{createFolders:false});
 }
 const bytes=await zip.generateAsync({type:'arraybuffer',compression:'DEFLATE'});
 if(bytes.byteLength>9*MiB)throw Error('The edited document exceeds 9 MiB.');
 return {bytes,summary:ids.length+' legacy comment(s) removed. Tracked changes, properties and other package content were not cleaned. Review the copy before sharing.'};
}

export async function replacePowerPointPresenterNotes(input:Uint8Array,index:number,entered:string){
 boundedOfficeInteger(index,1,80,'Slide number');
 const notes=entered.replace(/\r\n/g,'\n'),lines=notes.split('\n');
 if(!notes.trim()||notes.length>1200||lines.length>12||lines.some(v=>Array.from(v).length>180||/[\p{Cc}\p{Cs}\u2028\u2029\ufffe\uffff]/u.test(v)))
  throw Error('Enter plain presenter text in up to 12 lines (180 characters each, 1,200 total).');
 const {read,write,zip}=await editOfficePackage(input,'PowerPoint');
 await mainPart(read,'ppt/presentation.xml','presentationml.presentation.main');
 const parts=await ordered(read,'ppt/presentation.xml',p,'presentation','sldIdLst','sldId','slide',/^ppt\/slides\/slide\d+\.xml$/),part=parts[index-1];
 if(!part)throw Error('That slide number is not present.');
 const slide=await read(part.full,p,'sld');
 if(![null,'true','1'].includes(slide.getAttribute('show')))throw Error('Choose a visible slide. Hidden slides count in the numbering.');
 const slideFiles=Object.keys(zip.files).filter(n=>/^ppt\/slides\/_rels\/slide\d+\.xml\.rels$/.test(n));
 if(slideFiles.length>80)throw Error('Use a presentation with at most 80 standard slide relationship parts.');
 const key='ppt/slides/_rels/'+part.full.split('/').pop()+'.rels';
 const seen=new Set<string>();
 let chosen='';
 for(const path of slideFiles){
  const links=relationships(await read(path,pkg,'Relationships')).filter(r=>r.type===rel+'/notesSlide');
  if(links.length>1)throw Error('A slide has ambiguous speaker notes.');
  if(!links.length)continue;
  const r=links[0];
  if(r.mode!=='Internal'||! /^(?:\.\.\/notesSlides\/|\/ppt\/notesSlides\/)notesSlide\d+\.xml$/.test(r.target))throw Error('A slide has a nonstandard speaker-notes relationship.');
  const target=r.target.split('/').pop()!;
  if(seen.has(target))throw Error('Multiple slides share the same notes part.');
  seen.add(target);
  if(path===key)chosen=target;
 }
 if(!chosen)throw Error('This slide has no existing standard speaker-notes part. Add a short note in PowerPoint first.');
 const reverse=relationships(await read('ppt/notesSlides/_rels/'+chosen+'.rels',pkg,'Relationships')).filter(r=>r.type===rel+'/slide');
 const file=part.full.split('/').pop()!;
 if(reverse.length!==1||reverse[0].mode!=='Internal'||!['../slides/'+file,'/ppt/slides/'+file].includes(reverse[0].target))throw Error('The notes part does not link back to the selected slide.');
 const path='ppt/notesSlides/'+chosen,root=await read(path,p,'notes'),tree=exactlyOne(exactlyOne(root,p,'cSld'),p,'spTree');
 if(root.getElementsByTagNameNS(mc,'AlternateContent').length)throw Error('Alternate notes content is not supported.');
 const boxes=children(tree,p,'sp').filter(shape=>children(shape,p,'nvSpPr').flatMap(e=>children(e,p,'nvPr')).flatMap(e=>children(e,p,'ph')).some(e=>e.getAttribute('type')==='body'));
 if(boxes.length!==1)throw Error('Use exactly one standard body placeholder on the selected notes page.');
 const placeholder=exactlyOne(exactlyOne(exactlyOne(boxes[0],p,'nvSpPr'),p,'nvPr'),p,'ph');
 if(placeholder.getAttribute('type')!=='body')throw Error('The selected notes body has an ambiguous placeholder.');
 const box=exactlyOne(boxes[0],p,'txBody'),paras=children(box,a,'p');
 if(!paras.length||paras.length>500||Array.from(box.children).some(n=>n.namespaceURI!==a||!['p','bodyPr','lstStyle'].includes(n.localName)))throw Error('Unsupported notes text structure.');
 for(const el of paras)box.removeChild(el);
 const d=root.ownerDocument;
 for(const line of lines){
  const para=d.createElementNS(a,'a:p');
  if(line){
   const run=d.createElementNS(a,'a:r'),text=d.createElementNS(a,'a:t');
   text.textContent=line;if(/^\s|\s$/.test(line))text.setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve');
   run.appendChild(text);para.appendChild(run);
  }
  box.appendChild(para);
 }
 return write(path,root,'Replaced the standard speaker-note body on visible slide '+index+'. Other slides, art and notes are unchanged. Old formatting in the replaced notes body is not carried over.');
}

/** Change only the selected section's stored line-numbering declaration. */
export async function setWordSectionLineNumbering(input:Uint8Array,index:number,count:number,restart:string){
 boundedOfficeInteger(index,1,300,'Section number');
 boundedOfficeInteger(count,0,99,'Count every');
 const mapped:Record<string,string>={'Each page':'newPage','Each section':'newSection','Continuous':'continuous'};
 if(!Object.hasOwn(mapped,restart))throw Error('Choose a restart rule.');
 const {read,write}=await editOfficePackage(input,'Word');
 const path='word/document.xml';
 await mainPart(read,path,'wordprocessingml.document.main');
 const document=await read(path,w,'document'),body=exactlyOne(document,w,'body');
 if(body.getElementsByTagNameNS(mc,'AlternateContent').length||body.getElementsByTagNameNS(w,'sectPrChange').length)throw Error('Alternate markup or tracked section changes are not supported.');
 const terminal=exactlyOne(body,w,'sectPr');
 if(Array.from(body.children).at(-1)!==terminal)throw Error('The final section must be the last body element.');
 const sections=children(body,w,'p').flatMap(paragraph=>{
  const props=children(paragraph,w,'pPr');
  if(props.length>1)throw Error('A paragraph repeats its properties.');
  const nodes=props[0]?children(props[0],w,'sectPr'):[];
  if(nodes.length>1)throw Error('A paragraph repeats its section properties.');
  return nodes;
 });
 sections.push(terminal);
 if(sections.length>300||body.getElementsByTagNameNS(w,'sectPr').length!==sections.length)throw Error('Use at most 300 standard top-level Word sections.');
 const section=sections[index-1];
 if(!section)throw Error('That Word section is not present.');
 const existing=children(section,w,'lnNumType');
 if(existing.length>1)throw Error('Duplicate line numbering is not supported.');
 if(!count){if(existing[0])section.removeChild(existing[0]);}
 else {
  const before=new Set(['headerReference','footerReference','footnotePr','endnotePr','type','pgSz','pgMar','paperSrc','pgBorders']);
  const node=existing[0]??document.ownerDocument.createElementNS(w,'w:lnNumType');
  if(!existing[0])section.insertBefore(node,Array.from(section.children).find(e=>e.namespaceURI!==w||!before.has(e.localName))??null);
  node.setAttributeNS(w,'w:countBy',String(count));
  node.setAttributeNS(w,'w:restart',mapped[restart]);
 }
 return write(path,document,count?`Section ${index}: count every ${count}, restart: ${restart}. Other section settings remain.`:`Section ${index}: direct line numbering removed. Other section settings remain.`);
}

/** Screen view only; preserve print settings and other worksheet data. */
export async function setExcelWorksheetGridlines(input:Uint8Array,index:number,mode:string){
 boundedOfficeInteger(index,1,80,'Worksheet number');
 if(!['Show gridlines','Hide gridlines'].includes(mode))throw Error('Choose show or hide.');
 const {read,write}=await editOfficePackage(input,'Excel');
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const parts=await ordered(read,'xl/workbook.xml',x,'workbook','sheets','sheet','worksheet',/^xl\/worksheets\/sheet\d+\.xml$/);
 const part=parts[index-1];
 if(!part||![null,'visible'].includes(part.node.getAttribute('state')))throw Error('Choose an existing visible worksheet in workbook order.');
 const worksheet=await read(part.full,x,'worksheet'),views=exactlyOne(worksheet,x,'sheetViews'),view=exactlyOne(views,x,'sheetView');
 if(children(views,mc,'AlternateContent').length||view.getAttribute('workbookViewId')!=='0')throw Error('Choose a worksheet with one standard view.');
 view.setAttribute('showGridLines',mode==='Show gridlines'?'1':'0');
 return write(part.full,worksheet,`Worksheet ${index}: ${mode.toLowerCase()} on screen. Cell formatting and print options remain.`);
}

/** Change the deck's loop switch without changing its timing or operating mode. */
export async function setPowerPointShowLoop(input:Uint8Array,mode:string){
 if(!['Loop until Esc','Play once'].includes(mode))throw Error('Choose continuous loop or play once.');
 const {read,write}=await editOfficePackage(input,'PowerPoint');
 await mainPart(read,'ppt/presentation.xml','presentationml.presentation.main');
 const relationships=await read('ppt/_rels/presentation.xml.rels',pkg,'Relationships');
 const refs=relationships&&children(relationships,pkg,'Relationship').filter(e=>e.getAttribute('Type')===rel+'/presProps');
 if(refs.length!==1||!['','Internal'].includes(refs[0].getAttribute('TargetMode')??'')||!['presProps.xml','/ppt/presProps.xml'].includes(refs[0].getAttribute('Target')??''))throw Error('A standard internal presentation-properties relationship is required.');
 const types=await read('[Content_Types].xml',ct,'Types');
 const overrides=children(types,ct,'Override').filter(e=>e.getAttribute('PartName')==='/ppt/presProps.xml');
 if(overrides.length!==1||overrides[0].getAttribute('ContentType')!=='application/vnd.openxmlformats-officedocument.presentationml.presProps+xml')throw Error('Unsupported PowerPoint presentation-properties content type.');
 const path='ppt/presProps.xml',props=await read(path,p,'presentationPr'),shows=children(props,p,'showPr');
 if(shows.length>1||children(props,mc,'AlternateContent').length)throw Error('Duplicate or alternate slideshow settings are not supported.');
 const show=shows[0]??props.ownerDocument.createElementNS(p,props.prefix?props.prefix+':showPr':'showPr');
 if(children(show,p,'kiosk').length)throw Error('Kiosk mode may override looping. Choose a non-kiosk presentation first.');
 if(!shows.length){
  const before=new Set(['htmlPubPr','webPr','prnPr']);
  props.insertBefore(show,Array.from(props.children).find(e=>e.namespaceURI!==p||!before.has(e.localName))??null);
 }
 show.setAttribute('loop',mode==='Loop until Esc'?'1':'0');
 return write(path,props,mode==='Loop until Esc'?'Slide show set to loop. No slide timing was added.':'Slide show loop disabled. Existing slide timings remain.');
}

export async function setWordWidowControl(input:Uint8Array,index:number,mode:string){
 boundedOfficeInteger(index,1,2000,'Paragraph number');
 if(!['Prevent isolated lines','Allow isolated lines','Inherit from style'].includes(mode))throw Error('Choose a paragraph line-break rule.');
 const {read,write}=await editOfficePackage(input,'Word');
 const path='word/document.xml';
 await mainPart(read,path,'wordprocessingml.document.main');
 const document=await read(path,w,'document'),body=exactlyOne(document,w,'body'),paragraph=children(body,w,'p')[index-1];
 if(!paragraph)throw Error('That top-level body paragraph was not found. Count blank paragraphs but not paragraphs inside tables.');
 const declarations=children(paragraph,w,'pPr');
 if(declarations.length>1||declarations.length&&paragraph.children[0]!==declarations[0])throw Error('Choose a paragraph with standard properties.');
 let props=declarations[0];
 const inherit=mode==='Inherit from style';
 const settings=props?children(props,w,'widowControl'):[];
 if(settings.length>1||props&&(children(props,w,'pPrChange').length||children(props,mc,'AlternateContent').length))throw Error('Duplicate, tracked, or alternate paragraph properties are not supported.');
 if(inherit){
  if(!settings.length)throw Error('That paragraph has no direct widow/orphan setting to remove.');
  props.removeChild(settings[0]);
 }else{
  if(!props){props=document.ownerDocument.createElementNS(w,'w:pPr');paragraph.insertBefore(props,paragraph.firstChild);}
  let node=settings[0];
  if(!node){
   const prior=new Set(['pStyle','keepNext','keepLines','pageBreakBefore','framePr']);
   node=document.ownerDocument.createElementNS(w,'w:widowControl');
   props.insertBefore(node,Array.from(props.children).find(e=>e.namespaceURI!==w||!prior.has(e.localName))??null);
  }
  node.setAttributeNS(w,'w:val',mode==='Prevent isolated lines'?'1':'0');
 }
 return write(path,document,`Paragraph ${index}: ${mode.toLowerCase()}. Only the widow/orphan setting changed; page layout depends on your Word viewer.`);
}

export async function setExcelZeroVisibility(input:Uint8Array,index:number,mode:string){
 boundedOfficeInteger(index,1,80,'Worksheet number');
 if(!['Hide numeric zeros','Show numeric zeros'].includes(mode))throw Error('Choose whether to show numeric zeros.');
 const {read,write}=await editOfficePackage(input,'Excel');
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const parts=await ordered(read,'xl/workbook.xml',x,'workbook','sheets','sheet','worksheet',/^xl\/worksheets\/sheet\d+\.xml$/);
 const part=parts[index-1];
 if(!part||![null,'visible'].includes(part.node.getAttribute('state')))throw Error('Choose an existing visible worksheet in workbook order.');
 const worksheet=await read(part.full,x,'worksheet'),views=exactlyOne(worksheet,x,'sheetViews'),view=exactlyOne(views,x,'sheetView');
 if(children(views,mc,'AlternateContent').length||view.getAttribute('workbookViewId')!=='0')throw Error('Choose a worksheet with one standard view.');
 view.setAttribute('showZeros',mode==='Show numeric zeros'?'1':'0');
 return write(part.full,worksheet,`Worksheet ${index}: ${mode.toLowerCase()} on screen. Numeric cells, formulas and other settings remain in the copy.`);
}

export async function setPowerPointShowRange(input:Uint8Array,mode:string,first:number,last:number){
 if(!['Use slide range','Use all slides'].includes(mode))throw Error('Choose a slide range or all slides.');
 const range=mode==='Use slide range';
 if(range&&(!Number.isInteger(first)||!Number.isInteger(last)||first<1||last<first||last>1000))throw Error('Enter a start and end in order between 1 and 1,000.');
 const {read,write}=await editOfficePackage(input,'PowerPoint');
 await mainPart(read,'ppt/presentation.xml','presentationml.presentation.main');
 const deck=await ordered(read,'ppt/presentation.xml',p,'presentation','sldIdLst','sldId','slide',/^ppt\/slides\/slide\d+\.xml$/);
 if(!deck.length||range&&last>deck.length)throw Error('The selected range is outside the deck.');
 const rels=await read('ppt/_rels/presentation.xml.rels',pkg,'Relationships');
 const refs=children(rels,pkg,'Relationship').filter(e=>e.getAttribute('Type')===rel+'/presProps');
 if(refs.length!==1||!['','Internal'].includes(refs[0].getAttribute('TargetMode')??'')||!['presProps.xml','/ppt/presProps.xml'].includes(refs[0].getAttribute('Target')??''))throw Error('A standard internal presentation-properties relationship is required.');
 const types=await read('[Content_Types].xml',ct,'Types');
 const tags=children(types,ct,'Override').filter(e=>e.getAttribute('PartName')==='/ppt/presProps.xml');
 if(tags.length!==1||tags[0].getAttribute('ContentType')!=='application/vnd.openxmlformats-officedocument.presentationml.presProps+xml')throw Error('Unsupported presentation-properties content type.');
 const path='ppt/presProps.xml',props=await read(path,p,'presentationPr'),shows=children(props,p,'showPr');
 if(shows.length>1||children(props,mc,'AlternateContent').length)throw Error('Duplicate or alternate slideshow settings are not supported.');
 const make=(name:string)=>props.ownerDocument.createElementNS(p,props.prefix?props.prefix+':'+name:name);
 const show=shows[0]??make('showPr');
 const ranks=Array.from(show.children).map(e=>e.namespaceURI!==p?-1:['present','browse','kiosk'].includes(e.localName)?0:['sldAll','sldRg'].includes(e.localName)?1:e.localName==='penClr'?2:e.localName==='extLst'?3:-1);
 if(ranks.some((rank,i)=>rank<0||i>0&&rank<=ranks[i-1])||children(show,p,'kiosk').length)throw Error('Choose an ordinary deck without custom, kiosk or alternate show selection.');
 if(!shows.length){
  const before=new Set(['htmlPubPr','webPr','prnPr']);
  props.insertBefore(show,Array.from(props.children).find(e=>e.namespaceURI!==p||!before.has(e.localName))??null);
 }
 const current=Array.from(show.children).find(e=>['sldAll','sldRg'].includes(e.localName));
 const selection=make(range?'sldRg':'sldAll');
 if(range){selection.setAttribute('st',String(first));selection.setAttribute('end',String(last));}
 if(current)show.replaceChild(selection,current);
 else show.insertBefore(selection,Array.from(show.children).find(e=>['penClr','extLst'].includes(e.localName))??null);
 return write(path,props,(range?`Show slides ${first} through ${last}.`:'Show all slides.')+' Every slide, its notes and hidden-slide flags remain; this is not redaction.');
}
export async function setWordKeepNext(input:Uint8Array,index:number,mode:string){
 boundedOfficeInteger(index,1,2000,'Paragraph number');
 if(!['Keep with next','Allow separation','Inherit from style'].includes(mode))throw Error('Choose a paragraph line-break rule.');
 const {read,write}=await editOfficePackage(input,'Word');
 const path='word/document.xml';
 await mainPart(read,path,'wordprocessingml.document.main');
 const document=await read(path,w,'document'),body=exactlyOne(document,w,'body'),paragraph=children(body,w,'p')[index-1];
 const siblings=Array.from(body.children),following=paragraph?siblings[siblings.indexOf(paragraph)+1]:null;
 if(!paragraph||!following||following.namespaceURI!==w||following.localName!=='p')throw Error('Choose a top-level paragraph before the final one that immediately precedes another paragraph. Count blanks, not table cells.');
 const declarations=children(paragraph,w,'pPr');
 if(declarations.length>1||declarations.length&&paragraph.children[0]!==declarations[0])throw Error('Choose a paragraph with standard properties.');
 let props=declarations[0];
 const inherit=mode==='Inherit from style';
 const settings=props?children(props,w,'keepNext'):[];
 if(settings.length>1||props&&(children(props,w,'pPrChange').length||children(props,mc,'AlternateContent').length))throw Error('Duplicate, tracked, or alternate paragraph properties are not supported.');
 if(inherit){
  if(!settings.length)throw Error('That paragraph has no direct keep-with-next setting to remove.');
  props.removeChild(settings[0]);
 }else{
  if(!props){props=document.ownerDocument.createElementNS(w,'w:pPr');paragraph.insertBefore(props,paragraph.firstChild);}
  let node=settings[0];
  if(!node){
   const prior=new Set(['pStyle']);
   node=document.ownerDocument.createElementNS(w,'w:keepNext');
   props.insertBefore(node,Array.from(props.children).find(e=>e.namespaceURI!==w||!prior.has(e.localName))??null);
  }
  node.setAttributeNS(w,'w:val',mode==='Keep with next'?'1':'0');
 }
 return write(path,document,`Paragraph ${index}: ${mode.toLowerCase()}. Only the keep-with-next setting changed; page layout depends on your Word viewer.`);
}

export async function setExcelScreenZoom(input:Uint8Array,index:number,zoom:number){
 boundedOfficeInteger(index,1,80,'Worksheet number');
 boundedOfficeInteger(zoom,10,400,'Screen zoom');
 const {read,write}=await editOfficePackage(input,'Excel');
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const parts=await ordered(read,'xl/workbook.xml',x,'workbook','sheets','sheet','worksheet',/^xl\/worksheets\/sheet\d+\.xml$/);
 const part=parts[index-1];
 if(!part||![null,'visible'].includes(part.node.getAttribute('state')))throw Error('Choose an existing visible worksheet in workbook order.');
 const worksheet=await read(part.full,x,'worksheet'),views=exactlyOne(worksheet,x,'sheetViews'),view=exactlyOne(views,x,'sheetView');
 if(children(views,mc,'AlternateContent').length||view.getAttribute('workbookViewId')!=='0')throw Error('Choose a worksheet with one standard view.');
 if(![null,'normal'].includes(view.getAttribute('view')))throw Error('Choose a worksheet saved in Normal view.');
 view.setAttribute('zoomScale',String(zoom));
 view.setAttribute('zoomScaleNormal',String(zoom));
 return write(part.full,worksheet,`Worksheet ${index}: set Normal screen zoom to ${zoom}%. Cell values, formulas and print setup remain unchanged.`);
}


export async function setPowerPointStartingNumber(input:Uint8Array,first:number){
 boundedOfficeInteger(first,0,9999,'Starting slide number');
 const {read,write}=await editOfficePackage(input,'PowerPoint');
 const path='ppt/presentation.xml';
 await mainPart(read,path,'presentationml.presentation.main');
 const deck=await read(path,p,'presentation');
 const slides=await ordered(read,path,p,'presentation','sldIdLst','sldId','slide',/^ppt\/slides\/slide\d+\.xml$/);
 if(!slides.length)throw Error('Choose a presentation containing at least one conventional slide.');
 deck.setAttribute('firstSlideNum',String(first));
 return write(path,deck,`Set the deck's starting number to ${first}. Slide order, ranges, and placeholders are unchanged. Only existing automatic slide-number fields can display the offset.`);
}

export async function setWordParagraphAlignment(input:Uint8Array,index:number,mode:string){
 boundedOfficeInteger(index,1,2000,'Paragraph number');
 const alignment:Record<string,string>={'Left':'left','Center':'center','Right':'right'};
 const inherit=mode==='Inherit from style';
 if(!inherit&&!Object.hasOwn(alignment,mode))throw Error('Choose a paragraph alignment.');
 const {read,write}=await editOfficePackage(input,'Word'),path='word/document.xml';
 await mainPart(read,path,'wordprocessingml.document.main');
 const document=await read(path,w,'document'),body=exactlyOne(document,w,'body'),paragraph=children(body,w,'p')[index-1];
 if(!paragraph)throw Error('Choose an existing top-level paragraph. Count blank paragraphs but not table cells.');
 const declarations=children(paragraph,w,'pPr');
 if(declarations.length>1||declarations.length&&paragraph.children[0]!==declarations[0])throw Error('Choose a paragraph with standard properties.');
 let props=declarations[0];
 const settings=props?children(props,w,'jc'):[];
 if(settings.length>1||props&&(children(props,w,'pPrChange').length||children(props,mc,'AlternateContent').length))throw Error('Duplicate, tracked, or alternate paragraph properties are not supported.');
 if(inherit){
  if(!settings.length)throw Error('That paragraph has no direct alignment to remove.');
  props.removeChild(settings[0]);
 }else{
  if(!props){props=document.ownerDocument.createElementNS(w,'w:pPr');paragraph.insertBefore(props,paragraph.firstChild);}
  let node=settings[0];
  if(!node){
   const before=new Set(['pStyle','keepNext','keepLines','pageBreakBefore','framePr','widowControl','numPr','suppressLineNumbers','pBdr','shd','tabs','suppressAutoHyphens','kinsoku','wordWrap','overflowPunct','topLinePunct','autoSpaceDE','autoSpaceDN','bidi','adjustRightInd','snapToGrid','spacing','ind','contextualSpacing','mirrorIndents','suppressOverlap']);
   node=document.ownerDocument.createElementNS(w,'w:jc');
   props.insertBefore(node,Array.from(props.children).find(e=>e.namespaceURI!==w||!before.has(e.localName))??null);
  }
  node.setAttributeNS(w,'w:val',alignment[mode]);
 }
 return write(path,document,`Paragraph ${index}: ${mode.toLowerCase()}. Only its direct alignment changed; paragraph text and styles remain in place.`);
}

export async function setExcelPrintGridlines(input:Uint8Array,index:number,mode:string){
 boundedOfficeInteger(index,1,80,'Worksheet number');
 if(!['Print gridlines','Do not print gridlines'].includes(mode))throw Error('Choose whether to print gridlines.');
 const {read,write}=await editOfficePackage(input,'Excel');
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const parts=await ordered(read,'xl/workbook.xml',x,'workbook','sheets','sheet','worksheet',/^xl\/worksheets\/sheet\d+\.xml$/);
 const part=parts[index-1];
 if(!part||![null,'visible'].includes(part.node.getAttribute('state')))throw Error('Choose an existing visible worksheet in workbook order.');
 const worksheet=await read(part.full,x,'worksheet'),options=children(worksheet,x,'printOptions');
 if(options.length>1||children(worksheet,mc,'AlternateContent').length)throw Error('Duplicate or alternate worksheet print options are not supported.');
 const node=options[0]??worksheet.ownerDocument.createElementNS(x,worksheet.prefix?worksheet.prefix+':printOptions':'printOptions');
 if(!options.length){
  const before=new Set(['sheetPr','dimension','sheetViews','sheetFormatPr','cols','sheetData','sheetCalcPr','sheetProtection','protectedRanges','scenarios','autoFilter','sortState','dataConsolidate','customSheetViews','mergeCells','phoneticPr','conditionalFormatting','dataValidations','hyperlinks']);
  worksheet.insertBefore(node,Array.from(worksheet.children).find(e=>e.namespaceURI!==x||!before.has(e.localName))??null);
 }
 node.setAttribute('gridLinesSet','1');
 node.setAttribute('gridLines',mode==='Print gridlines'?'1':'0');
 return write(part.full,worksheet,`Worksheet ${index}: ${mode.toLowerCase()}. Screen gridlines, explicit cell borders and other print settings were not changed.`);
}

export async function setPowerPointMasterShapes(input:Uint8Array,index:number,mode:string){
 boundedOfficeInteger(index,1,250,'Slide number');
 if(!['Show master artwork','Hide master artwork'].includes(mode))throw Error('Choose whether to show master artwork.');
 const {read,write}=await editOfficePackage(input,'PowerPoint'),path='ppt/presentation.xml';
 await mainPart(read,path,'presentationml.presentation.main');
 const parts=await ordered(read,path,p,'presentation','sldIdLst','sldId','slide',/^ppt\/slides\/slide\d+\.xml$/);
 const part=parts[index-1];
 if(!part)throw Error('Choose a slide that exists in deck order.');
 const slide=await read(part.full,p,'sld');
 exactlyOne(slide,p,'cSld');
 slide.setAttribute('showMasterSp',mode==='Show master artwork'?'1':'0');
 return write(part.full,slide,`Slide ${index}: ${mode.toLowerCase()}. Slide visibility, its own content, and the shared master remain unchanged.`);
}

/** Visible worksheets only; literal typed cells, no formula or hidden-cell re-export. */
export async function readOfficeB44LiteralWorkbook(input:Uint8Array){
 const read=await packageReader(input);
 await mainPart(read,'xl/workbook.xml','spreadsheetml.sheet.main');
 const parts=await ordered(read,'xl/workbook.xml',x,'workbook','sheets','sheet','worksheet',/^xl\/worksheets\/sheet\d+\.xml$/);
 const visible=parts.filter(part=>{
  const state=part.node.getAttribute('state')??'visible';
  if(!['visible','hidden','veryHidden'].includes(state))throw Error('Unsupported worksheet visibility.');
  return state==='visible';
 });
 if(!visible.length||visible.length>12)throw Error('Use a workbook with 1–12 visible worksheets.');
 type Cell={row:number;column:number;kind:'text'|'number'|'boolean';value:string};
 let strings:string[]|undefined,totalCells=0,totalText=0;
 const sheets:{name:string;cells:Cell[]}[]=[];
 const sheetNames=new Set<string>();
 const hiddenDimension=(node:Element,key:string)=>{
  const size=node.getAttribute(key);return size!==null&&(!scalarNumber.test(size)||!Number.isFinite(Number(size))||Number(size)<=0);
 };
 for(const {node,full} of visible){
  const name=node.getAttribute('name')??'';
  if(!name.trim()||name.length>31||/[\x00-\x1f]/u.test(name)||sheetNames.has(name.toLowerCase()))throw Error('Use original worksheet names of 1–31 characters without duplicates.');
  sheetNames.add(name.toLowerCase());
  const sheet=await read(full,x,'worksheet');
  if(children(sheet,x,'mergeCells').length||children(sheet,x,'autoFilter').length||children(sheet,mc,'AlternateContent').length)
   throw Error('Remove merged cells, filter ranges and alternate sheet markup before exporting.');
  if(children(sheet,x,'sheetFormatPr').some(node=>!['0','false'].includes(node.getAttribute('zeroHeight')??'0')||hiddenDimension(node,'defaultRowHeight')||hiddenDimension(node,'defaultColWidth')))
   throw Error('Unhide default worksheet rows and columns before exporting.');
  if(children(sheet,x,'cols').flatMap(block=>children(block,x,'col')).some(col=>!['0','false'].includes(col.getAttribute('hidden')??'0')||hiddenDimension(col,'width')))
   throw Error('Unhide worksheet columns before exporting.');
  const cells:Cell[]=[],seenRows=new Set<number>();
  for(const row of children(exactlyOne(sheet,x,'sheetData'),x,'row')){
   const rowNumber=Number(row.getAttribute('r'));
   if(!Number.isInteger(rowNumber)||rowNumber<1||rowNumber>2000||seenRows.has(rowNumber))
    throw Error('Use 1–2,000 explicitly numbered rows per worksheet without duplicates.');
   if(!['0','false'].includes(row.getAttribute('hidden')??'0')||hiddenDimension(row,'ht'))throw Error('Unhide worksheet rows before exporting.');
   seenRows.add(rowNumber);
   const seenColumns=new Set<number>();
   for(const cell of children(row,x,'c')){
    const addr=/^([A-Z]{1,2})([1-9][0-9]{0,3})$/.exec(cell.getAttribute('r')??'');
    const column=addr?[...addr[1]].reduce((n,b)=>n*26+b.charCodeAt(0)-64,0):0;
    if(!addr||Number(addr[2])!==rowNumber||column<1||column>128||seenColumns.has(column))
     throw Error('Use worksheet addresses in up to 128 columns without duplicates.');
    seenColumns.add(column);
    const values=children(cell,x,'v'),inline=children(cell,x,'is');
    if(children(cell,x,'f').length)throw Error('The workbook contains formulas. Save a values-only copy first.');
    if(values.length>1||inline.length>1||(values.length&&inline.length))throw Error('Conflicting worksheet cell data.');
    if(!values.length&&!inline.length)continue;
    const type=cell.getAttribute('t')??'n';
    let value=values[0]?.textContent??'',kind:Cell['kind'];
    if(type==='s'&&values.length){
     if(!strings){
      const links=relationships(await read('xl/_rels/workbook.xml.rels',pkg,'Relationships')).filter(link=>link.type===rel+'/sharedStrings');
      if(links.length!==1||links[0].mode!=='Internal'||!['sharedStrings.xml','/xl/sharedStrings.xml'].includes(links[0].target))
       throw Error('A standard shared-string part is required.');
      strings=children(await read('xl/sharedStrings.xml',x,'sst'),x,'si').map(officeString);
     }
     if(!/^\d{1,6}$/.test(value)||Number(value)>=strings.length)throw Error('Invalid shared-string index.');
     value=strings[Number(value)];kind='text';
    }else if(type==='inlineStr'&&inline.length){
     value=officeString(inline[0]);kind='text';
    }else if(type==='str'&&values.length){kind='text';}
    else if(type==='b'&&values.length&&['0','1'].includes(value)){kind='boolean';value=value==='1'?'true':'false';}
    else if(type==='n'&&values.length&&value.length<=48&&scalarNumber.test(value)&&Number.isFinite(Number(value))){
     kind='number';value=String(Number(value));
    }else throw Error('Use literal text, finite numbers and Boolean cells only; stored errors and typed dates are unsupported.');
    totalText+=value.length;
    if(++totalCells>12000||totalText>140000||value.length>8000)
     throw Error('Use up to 12,000 stored cells and 140,000 characters in total.');
    cells.push({row:rowNumber,column,kind,value});
   }
  }
  sheets.push({name,cells:cells.sort((a,b)=>a.row-b.row||a.column-b.column)});
 }
 if(!totalCells)throw Error('No stored literal cells were found in visible worksheets.');
 return {sheets,totalCells,skipped:parts.length-visible.length};
}
