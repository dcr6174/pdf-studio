import JSZip from 'jszip';

const MiB=1024*1024;
export const docxAuditMaxBytes=16*MiB;
const maxExpandedPart=2*MiB;
const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const CT='http://schemas.openxmlformats.org/package/2006/content-types';
const R='http://schemas.openxmlformats.org/package/2006/relationships';
const OFFICE_REL='http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
const DOC_TYPE='application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml';

type Stream={
 on(event:'data',listener:(data:Uint8Array)=>void):Stream;
 on(event:'error',listener:(error:unknown)=>void):Stream;
 on(event:'end',listener:()=>void):Stream;
 pause():void;
 resume():void;
};

function directoryCount(input:Uint8Array){
 if(input.byteLength>docxAuditMaxBytes)throw Error('Choose a DOCX up to 16 MiB.');
 const view=new DataView(input.buffer,input.byteOffset,input.byteLength);
 for(let end=input.length-22;end>=Math.max(0,input.length-65557);end--){
  if(view.getUint32(end,true)!==0x06054b50||end+22+view.getUint16(end+20,true)!==input.length)continue;
  const count=view.getUint16(end+10,true),start=view.getUint32(end+16,true);
  if(!count||count>500||view.getUint16(end+4,true)||view.getUint16(end+6,true)||view.getUint16(end+8,true)!==count||start+view.getUint32(end+12,true)!==end)break;
  let pos=start;
  for(let i=0;i<count;i++){
   if(pos+46>end||view.getUint32(pos,true)!==0x02014b50)throw Error('Invalid DOCX ZIP directory.');
   if((view.getUint16(pos+8,true)&0x2041)||![0,8].includes(view.getUint16(pos+10,true))
    ||[20,24,42].some(off=>view.getUint32(pos+off,true)===0xffffffff)||view.getUint16(pos+34,true)!==0)
    throw Error('Encrypted or nonstandard DOCX ZIP packages are not supported.');
   pos+=46+view.getUint16(pos+28,true)+view.getUint16(pos+30,true)+view.getUint16(pos+32,true);
  }
  if(pos===end)return count;
  break;
 }
 throw Error('Choose a standard, unencrypted DOCX package with at most 500 entries.');
}

async function boundedXml(zip:JSZip,path:string){
 const entry=zip.file(path);
 if(!entry)throw Error('A required DOCX part is missing.');
 const data=await new Promise<Uint8Array>((resolve,reject)=>{
  const stream=(entry as typeof entry&{internalStream(type:'uint8array'):Stream}).internalStream('uint8array');
  let size=0;
  const chunks:Uint8Array[]=[];
  stream.on('data',part=>{
   size+=part.length;
   if(size>maxExpandedPart){stream.pause();reject(Error('DOCX layout XML expands beyond the 2 MiB per-part limit.'));return;}
   chunks.push(part);
  }).on('error',reject).on('end',()=>{
   const merged=new Uint8Array(size);
   let offset=0;
   for(const part of chunks){merged.set(part,offset);offset+=part.length;}
   resolve(merged);
  }).resume();
 });
 const text=new TextDecoder('utf-8',{fatal:true}).decode(data);
 if(/<!DOCTYPE|<!ENTITY/i.test(text))throw Error('DTD and entity declarations are not supported in DOCX XML.');
 const parsed=new DOMParser().parseFromString(text,'application/xml');
 if(parsed.getElementsByTagNameNS('*','parsererror').length)throw Error('The DOCX contains malformed layout XML.');
 return parsed.documentElement;
}

const native=(el:Element,name:string,ns=W)=>el.namespaceURI===ns&&el.localName===name;
function direct(el:Element|undefined,name:string,ns=W){return el?Array.from(el.children).filter(e=>native(e,name,ns)):[];}
function one(el:Element|undefined,name:string,ns=W){
 const list=direct(el,name,ns);
 if(list.length>1)throw Error('The DOCX contains conflicting repeated layout settings.');
 return list[0] as Element|undefined;
}
function measurement(el:Element|undefined,key:string,allowNegative=false){
 const value=el?.getAttributeNS(W,key);
 if(value===undefined||value===null)return null;
 // Only transitional integer twips: do not guess when reading a different unit syntax.
 if(!/^-?\d{1,7}$/.test(value))throw Error('A DOCX layout measurement is unsupported.');
 const amount=Number(value);
 if((!allowNegative&&amount<0)||Math.abs(amount)>144000)throw Error('A DOCX layout measurement is outside the supported range.');
 return amount;
}
function state(el:Element|undefined){
 if(!el)return null;
 const val=el.getAttributeNS(W,'val');
 if(val===null||['1','true','on'].includes(val))return true;
 if(['0','false','off'].includes(val))return false;
 throw Error('A DOCX on/off layout setting is invalid.');
}
const mm=(n:number)=>Math.round(n*25.4/1440*100)/100;
function paper(w:number,h:number){
 const x=mm(Math.min(w,h)),y=mm(Math.max(w,h));
 return ([['A3',297,420],['A4',210,297],['A5',148,210],['US Letter',215.9,279.4],['US Legal',215.9,355.6],['Tabloid',279.4,431.8]] as const)
  .find(([,width,height])=>Math.abs(x-width)<=1&&Math.abs(y-height)<=1)?.[0]??'Custom or other';
}
function sectionReport(el:Element|undefined,index:number){
 const dim=one(el,'pgSz'),pgMar=one(el,'pgMar'),cols=one(el,'cols');
 const width=measurement(dim,'w'),height=measurement(dim,'h');
 if(width===0||height===0)throw Error('A DOCX section has zero page width or height.');
 const orientation=dim?.getAttributeNS(W,'orient')??null;
 if(orientation!==null&&!['portrait','landscape'].includes(orientation))throw Error('An unexpected DOCX page orientation was found.');
 const startType=one(el,'type')?.getAttributeNS(W,'val')??null;
 if(startType!==null&&!['nextPage','continuous','evenPage','oddPage','nextColumn'].includes(startType))throw Error('An unknown DOCX section start setting was found.');
 const dimensions=width!==null&&height!==null?{widthMm:mm(width),heightMm:mm(height),paper:paper(width,height),shape:width===height?'square':width>height?'landscape':'portrait'}:null;
 const margins={top:measurement(pgMar,'top',true),right:measurement(pgMar,'right'),bottom:measurement(pgMar,'bottom',true),left:measurement(pgMar,'left'),gutter:measurement(pgMar,'gutter')};
 const columnCount=measurement(cols,'num');
 if(columnCount!==null&&(columnCount<1||columnCount>45))throw Error('A DOCX column count is outside the supported range.');
 const customColumns=direct(cols,'col').length;
 if(customColumns>45)throw Error('Too many explicit DOCX columns.');
 return {section:index,storedProperties:!!el,paper:dimensions,storedOrientation:orientation,storedStartType:startType,
  marginsMm:{top:margins.top===null?null:mm(margins.top),right:margins.right===null?null:mm(margins.right),bottom:margins.bottom===null?null:mm(margins.bottom),left:margins.left===null?null:mm(margins.left),gutter:margins.gutter===null?null:mm(margins.gutter)},
  storedColumnCount:columnCount,explicitColumnDefinitions:customColumns};
}

export async function readConventionalDocx(input:Uint8Array){
 const count=directoryCount(input),zip=await JSZip.loadAsync(input,{createFolders:false});
 const entries=Object.values(zip.files);
 if(entries.length!==count||entries.some(e=>(e.unsafeOriginalName!==undefined&&e.unsafeOriginalName!==e.name)
  ||e.name.startsWith('/')||e.name.includes('\\')||e.name.split('/').includes('..')))throw Error('Ambiguous or nonstandard DOCX component paths.');
 const ct=await boundedXml(zip,'[Content_Types].xml'),rels=await boundedXml(zip,'_rels/.rels');
 if(!native(ct,'Types',CT)||!native(rels,'Relationships',R)
  ||direct(ct,'Override',CT).filter(v=>v.getAttribute('PartName')==='/word/document.xml'&&v.getAttribute('ContentType')===DOC_TYPE).length!==1
  ||direct(rels,'Relationship',R).filter(v=>v.getAttribute('Type')===OFFICE_REL+'officeDocument'&&['word/document.xml','/word/document.xml'].includes(v.getAttribute('Target')??'')&&[null,'Internal'].includes(v.getAttribute('TargetMode'))).length!==1)
  throw Error('Choose a standard DOCX document, not a template, spreadsheet or macro-enabled file.');
 const doc=await boundedXml(zip,'word/document.xml');
 const body=one(doc,'body');
 if(!native(doc,'document')||!body)throw Error('Only conventional Word DOCX packages are supported.');
 return {zip,body,readPart:(path:string)=>boundedXml(zip,path)};
}

export async function auditDocxPageSetup(input:Uint8Array){
 const {zip,body}=await readConventionalDocx(input);
 const sections:ReturnType<typeof sectionReport>[]=[];
 const known=new Set<Element>();
 let runPageBreaks=0,paragraphPageBreakBefore=0;
 // Only main-body top-level paragraphs count; no inherited styles or deleted/revision content.
 for(const para of direct(body,'p')){
  const props=one(para,'pPr'),section=one(props,'sectPr');
  if(state(one(props,'pageBreakBefore'))===true)paragraphPageBreakBefore++;
  if(section){known.add(section);sections.push(sectionReport(section,sections.length+1));}
  for(const run of direct(para,'r'))runPageBreaks+=direct(run,'br').filter(b=>b.getAttributeNS(W,'type')==='page').length;
  if(sections.length>=200)throw Error('Choose a DOCX with at most 200 sections.');
 }
 const terminal=one(body,'sectPr');
 if(terminal)known.add(terminal);
 sections.push(sectionReport(terminal,sections.length+1));
 // Alternate wrappers may contain genuine layout settings; never silently miss sections.
 const previous=Array.from(body.getElementsByTagNameNS(W,'sectPr')).filter(e=>!known.has(e)&&!(e.parentElement&&native(e.parentElement,'sectPrChange')));
 if(previous.length)throw Error('Section settings inside unsupported Word markup cannot be reliably audited.');
 let mirroredMargins:boolean|null=null,gutterAtTop:boolean|null=null;
 if(zip.file('word/settings.xml')){
  // Do not trust a conventional settings filename unless its owning part links to it.
  if(zip.file('word/_rels/document.xml.rels')){
   const docRels=await boundedXml(zip,'word/_rels/document.xml.rels');
   if(native(docRels,'Relationships',R)&&direct(docRels,'Relationship',R).some(v=>v.getAttribute('Type')===OFFICE_REL+'settings'&&['settings.xml','/word/settings.xml'].includes(v.getAttribute('Target')??'')&&[null,'Internal'].includes(v.getAttribute('TargetMode')))){
    const settings=await boundedXml(zip,'word/settings.xml');
    if(!native(settings,'settings'))throw Error('Invalid DOCX settings part.');
    mirroredMargins=state(one(settings,'mirrorMargins'))??false;
    gutterAtTop=state(one(settings,'gutterAtTop'))??false;
   }
  }
 }
 const frameSizes=new Set(sections.flatMap(s=>s.paper?[s.paper.widthMm+':'+s.paper.heightMm]:[]));
 const warnings:string[]=[];
 if(frameSizes.size>1)warnings.push('Multiple stored page shapes or dimensions: check print preview section by section.');
 if(sections.some(s=>!s.paper||Object.values(s.marginsMm).some(v=>v===null)))warnings.push('Some page dimensions or margins are not stored. Word may inherit or supply them.');
 if(sections.some(s=>s.paper&&s.storedOrientation&&s.paper.shape!==s.storedOrientation))warnings.push('An orientation value differs from its stored page dimensions.');
 if(sections.some(s=>s.paper&&s.marginsMm.left!==null&&s.marginsMm.right!==null&&s.marginsMm.left+s.marginsMm.right>=s.paper.widthMm))warnings.push('Side margins consume the width of a section.');
 if(sections.some(s=>s.marginsMm.top!==null&&s.marginsMm.top<0||s.marginsMm.bottom!==null&&s.marginsMm.bottom<0))warnings.push('A section stores negative top or bottom margins. Header and footer overlap needs visual review.');
 return {sections,runPageBreaks,paragraphPageBreakBefore,mirroredMargins,gutterAtTop,warnings};
}

function setting(n:number|null){return n===null?'not stored':n+' mm';}
export function summarizeDocxPageSetup(audit:Awaited<ReturnType<typeof auditDocxPageSetup>>){
 const sections=audit.sections.slice(0,20).flatMap(s=>[
  'Section '+s.section+': '+(s.paper?s.paper.paper+' · '+s.paper.widthMm+' × '+s.paper.heightMm+' mm · '+s.paper.shape:'page size not stored')+' · start: '+(s.storedStartType??'not stored'),
  'Margins (top / right / bottom / left): '+[s.marginsMm.top,s.marginsMm.right,s.marginsMm.bottom,s.marginsMm.left].map(setting).join(' / ')+' · gutter: '+setting(s.marginsMm.gutter)+' · stored columns: '+(s.storedColumnCount??'not stored')+(s.explicitColumnDefinitions?' ('+s.explicitColumnDefinitions+' column definitions)':''),
 ]);
 return [
  'Sections: '+audit.sections.length+' · page break markers: '+audit.runPageBreaks+' · page-break-before settings: '+audit.paragraphPageBreakBefore,
  'Mirrored margins: '+(audit.mirroredMargins===null?'not checked':audit.mirroredMargins?'on':'off')+' · gutter at top: '+(audit.gutterAtTop===null?'not checked':audit.gutterAtTop?'on':'off'),
  ...sections,
  ...(audit.sections.length>20?['Download the report to see all sections.']:[]),
  ...audit.warnings,
  'Break counts cover only explicit settings in top-level body paragraphs. This is not a rendered preview or page count.',
 ].join('\n');
}
