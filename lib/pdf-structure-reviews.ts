import {PDFArray,PDFDict,PDFDocument,PDFHexString,PDFName,PDFNumber,PDFString} from 'pdf-lib';

const name=(key:string)=>PDFName.of(key);
const read=(dict:PDFDict,key:string)=>{
 const raw=dict.get(name(key));
 if(raw===undefined)return undefined;
 const value=dict.context.lookup(raw);
 if(value===undefined)throw Error('A PDF structure entry could not be read.');
 return value;
};
const maxBytes=8*1024*1024;
const maxPages=300;
const maxTreeNodes=1500;
async function open(file:File){
 if(file.size>maxBytes)throw Error('Choose a PDF up to 8 MiB.');
 const data=new Uint8Array(await file.arrayBuffer());
 if(data.length<32||!new TextDecoder().decode(data.subarray(0,8)).startsWith('%PDF-'))throw Error('Choose a file with a valid PDF header.');
 try{return await PDFDocument.load(data,{updateMetadata:false,throwOnInvalidObject:true});}
 catch{throw Error('Could not read this PDF. Choose an unlocked, undamaged PDF.');}
}
function visitPages(doc:PDFDocument,visit:(page:PDFDict,index:number)=>void){
 const queue:{obj:unknown;depth:number}[]=[{obj:read(doc.catalog,'Pages'),depth:0}];
 const visited=new Set<PDFDict>();
 let n=0;
 while(queue.length){
  const {obj,depth}=queue.pop()!;
  if(!(obj instanceof PDFDict)||visited.has(obj)||depth>32)throw Error('The PDF has a malformed or deeply nested page tree.');
  visited.add(obj);
  const kind=read(obj,'Type');
  if(kind===name('Page')){
   if(++n>maxPages)throw Error('Choose a PDF with at most 300 pages.');
   visit(obj,n);
  } else if(kind===name('Pages')){
   const kids=read(obj,'Kids');
   if(!(kids instanceof PDFArray)||visited.size+queue.length+kids.size()>maxTreeNodes)throw Error('The page tree is invalid or too large.');
   for(let i=kids.size()-1;i>=0;i--)queue.push({obj:kids.lookup(i),depth:depth+1});
  } else throw Error('The PDF contains an invalid page entry.');
 }
 if(!n)throw Error('The PDF has no readable pages.');
 return n;
}
function flags(dict:PDFDict,key:string,defaults=0){
 const entry=read(dict,key);
 if(entry===undefined)return defaults;
 const n=entry instanceof PDFNumber?entry.asNumber():-1;
 if(!Number.isInteger(n)||n<0||n>0xffffffff)throw Error('The PDF contains an invalid flag value.');
 return n;
}
const typeLabels=new Map<string,string>([
 ['Text','Sticky note'],['FreeText','Free text'],['Highlight','Highlight'],['Underline','Underline'],['Squiggly','Squiggly underline'],['StrikeOut','Strikeout'],
 ['Stamp','Stamp'],['Caret','Caret'],['Ink','Drawing'],['Line','Line'],['Square','Rectangle'],['Circle','Ellipse'],['Polygon','Polygon'],['PolyLine','Polyline'],
 ['Link','Link'],['Widget','Form widget'],['Popup','Popup companion'],['FileAttachment','Attachment marker'],['Redact','Redaction mark'],
 ['Sound','Sound'],['Movie','Movie'],['Screen','Screen'],['Watermark','Watermark'],['3D','3D'],['RichMedia','Rich media'],['PrinterMark','Printer mark'],['TrapNet','Trap network'],['Projection','Projection'],
]);
export async function inspectPdfAnnotations(file:File){
 const doc=await open(file);
 const pages:{page:number;annotations:number;types:{type:string;count:number;printFlag:number;noViewFlag:number;hiddenFlag:number}[]}[]=[];
 let total=0;
 const pageCount=visitPages(doc,(node,page)=>{
  const annots=read(node,'Annots');
  if(annots===undefined)return;
  if(!(annots instanceof PDFArray)||annots.size()+total>2500)throw Error('The annotation list is invalid or exceeds 2,500 entries.');
  const types=new Map<string,(typeof pages)[number]['types'][number]>();
  for(let i=0;i<annots.size();i++){
   const annot=annots.lookup(i);
   if(!(annot instanceof PDFDict))throw Error('Page '+page+' has an unreadable annotation entry.');
   const sub=read(annot,'Subtype');
   const type=sub instanceof PDFName?(typeLabels.get(sub.decodeText())??'Other annotation'):'Unspecified annotation';
   const f=flags(annot,'F');
   const row=types.get(type)??{type,count:0,printFlag:0,noViewFlag:0,hiddenFlag:0};
   row.count++;
   if(f&4)row.printFlag++;
   if(f&32)row.noViewFlag++;
   if(f&2)row.hiddenFlag++;
   types.set(type,row);
  }
  total+=annots.size();
  if(annots.size())pages.push({page,annotations:annots.size(),types:[...types.values()]});
 });
 return {pageCount,total,annotatedPages:pages.length,pages};
}

type Field={name:string[];type:string;required:boolean;readOnly:boolean;noExport:boolean;widgets:number};
const bit=(index:number)=>2**(index-1);
function label(type:unknown,f:number){
 if(type===name('Tx'))return f&bit(14)?'Password text':f&bit(13)?'Multiline text':'Single-line text';
 if(type===name('Btn'))return f&bit(17)?'Push button':f&bit(16)?'Radio group':'Checkbox';
 if(type===name('Ch'))return f&bit(18)?(f&bit(19)?'Editable dropdown':'Dropdown'):(f&bit(22)?'Multiple-choice list':'Choice list');
 if(type===name('Sig'))return 'Signature field';
 if(type instanceof PDFName)throw Error('The PDF contains an unsupported form field type.');
 throw Error('A terminal form field has no readable type.');
}
function fieldMap(doc:PDFDocument){
 const acro=read(doc.catalog,'AcroForm');
 const map=new Map<string,Field>();
 if(acro===undefined)return map;
 if(!(acro instanceof PDFDict))throw Error('The PDF contains an unreadable AcroForm.');
 if(acro.has(name('XFA')))throw Error('XFA forms are not supported. Choose a standard AcroForm PDF.');
 const roots=read(acro,'Fields');
 if(!(roots instanceof PDFArray)||roots.size()>maxTreeNodes)throw Error('The PDF contains an invalid or oversized form field tree.');
 type Item={obj:unknown;path:string[];type:unknown;inheritedFlags:number;depth:number;parent?:PDFDict};
 const todo:Item[]=[];
 for(let i=roots.size()-1;i>=0;i--)todo.push({obj:roots.lookup(i),path:[],type:undefined,inheritedFlags:0,depth:0});
 const seen=new Set<PDFDict>();
 while(todo.length){
  const {obj,path,type,inheritedFlags,depth,parent}=todo.pop()!;
  if(!(obj instanceof PDFDict)||seen.has(obj)||depth>32)throw Error('The form field tree is malformed or too deeply nested.');
  if(parent&&read(obj,'Parent')!==parent)throw Error('A form field refers to an inconsistent parent.');
  seen.add(obj);
  const partial=read(obj,'T');
  if(!(partial instanceof PDFString||partial instanceof PDFHexString)||partial.asBytes().length>512)throw Error('A form field is anonymous or has an unreadable or long name.');
  const part=partial.decodeText();
  if(!part||part.length>180||/[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/u.test(part))throw Error('A form field has an unsupported name.');
  const nextPath=[...path,part];
  if(nextPath.join('.').length>512)throw Error('The PDF contains a form field path longer than 512 characters.');
  const nextType=read(obj,'FT')??type;
  const f=flags(obj,'Ff',inheritedFlags);
  const subtype=read(obj,'Subtype');
  const kids=read(obj,'Kids');
  if(kids!==undefined&&(!(kids instanceof PDFArray)||seen.size+todo.length+kids.size()>maxTreeNodes))throw Error('The form field tree is invalid or too large.');
  let widgets=subtype===name('Widget')?1:0,branches=0;
  if(kids instanceof PDFArray){
   if(widgets&&kids.size())throw Error('A merged form widget has unexpected child entries.');
   for(let i=kids.size()-1;i>=0;i--){
    const child=kids.lookup(i);
    if(!(child instanceof PDFDict)||seen.has(child))throw Error('The PDF has malformed or duplicate form entries.');
    if(read(child,'Subtype')===name('Widget')&&!child.has(name('T'))&&!child.has(name('FT'))){
     if(read(child,'Parent')!==obj)throw Error('A widget refers to an inconsistent field.');
     seen.add(child);widgets++;
    }else{
     branches++;
     todo.push({obj:child,path:nextPath,type:nextType,inheritedFlags:f,depth:depth+1,parent:obj});
    }
   }
  }
  if(branches&&widgets)throw Error('A field mixes widget children and nested fields.');
  if(branches)continue;
  const id=JSON.stringify(nextPath);
  if(map.has(id))throw Error('The PDF contains duplicate fully qualified field names.');
  if(map.size>=750)throw Error('Choose a form with at most 750 terminal fields.');
  map.set(id,{name:nextPath,type:label(nextType,f),required:!!(f&2),readOnly:!!(f&1),noExport:!!(f&4),widgets});
 }
 return map;
}
export async function comparePdfFormStructure(reference:File,candidate:File){
 // Read in succession; no output contains field values, choices, scripts, labels or filenames.
 const before=fieldMap(await open(reference));
 const after=fieldMap(await open(candidate));
 const added:Field[]=[],removed:Field[]=[],changed:{name:string[];changes:{property:string;reference:string|boolean|number;candidate:string|boolean|number}[]}[]=[];
 const props=['type','required','readOnly','noExport','widgets'] as const;
 for(const [key,newField] of after){
  const old=before.get(key);
  if(!old){added.push(newField);continue;}
  const changes=props.filter(p=>old[p]!==newField[p]).map(property=>({property,reference:old[property],candidate:newField[property]}));
  if(changes.length)changed.push({name:newField.name,changes});
 }
 for(const [key,previous] of before)if(!after.has(key))removed.push(previous);
 return {referenceFields:before.size,candidateFields:after.size,added,removed,changed};
}
