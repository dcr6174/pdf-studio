import {parseReconcileCsv} from './csv-key-reconcile.ts';

const documentLimit=256*1024,csvLimit=2*1024*1024;
export const dataB28Slugs=['xml-syntax-check','xml-namespace-inventory','csv-split-by-group'] as const;
export const isDataB28=(slug:string)=>dataB28Slugs.some(s=>s===slug);
function checkInput(source:string,limit:number,label:string){
 if(source.length>limit||new TextEncoder().encode(source).byteLength>limit)throw Error('Use '+label+' up to '+(limit/1024)+' KiB.');
 if(!source.trim())throw Error('Enter some '+label+' first.');
}
export async function readDataB28(file:File,csv:boolean){
 const limit=csv?csvLimit:documentLimit;
 if(file.size>limit)throw Error('Choose a file up to '+(limit/1024)+' KiB.');
 let source:string;
 try{source=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());}
 catch{throw Error('Choose a valid UTF-8 text file.');}
 checkInput(source,limit,csv?'CSV':'text');
 return source;
}
function parseXml(source:string,parser:Pick<DOMParser,'parseFromString'>){
 checkInput(source,documentLimit,'XML');
 if(/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(source))throw Error('Remove the DOCTYPE or entity declaration before checking.');
 const xml=parser.parseFromString(source,'application/xml');
 const parserDiagnostics=['http://www.w3.org/1999/xhtml','http://www.mozilla.org/newlayout/xml/parsererror.xml'];
 if(!xml.documentElement||parserDiagnostics.some(ns=>xml.getElementsByTagNameNS(ns,'parsererror').length))throw Error('The XML is not well-formed. Check the root, tag pairs, quoted attributes and escaped characters.');
 return xml;
}
export function xmlSyntaxCheck(source:string,parser:Pick<DOMParser,'parseFromString'>){
 const xml=parseXml(source,parser);
 const pending:Array<readonly [Element,number]>=[[xml.documentElement,1]];
 let elements=0,depth=0;
 while(pending.length){
  const [element,level]=pending.pop()!;
  if(level>64||++elements>12000)throw Error('Use XML with at most 64 element levels and 12,000 elements.');
  depth=Math.max(depth,level);
  for(let child=element.lastChild;child;child=child.previousSibling)if(child.nodeType===1)pending.push([child as Element,level+1]);
 }
 return {wellFormed:true,root:xml.documentElement.tagName,elements,depth};
}
const xmlns='http://www.w3.org/2000/xmlns/';
export function xmlNamespaceInventory(source:string,parser:Pick<DOMParser,'parseFromString'>){
 const xml=parseXml(source,parser);
 const elements:Array<{node:Element;path:string;depth:number}>=[{node:xml.documentElement,path:'/1',depth:1}];
 const declarations:Array<{path:string;prefix:string;uri:string}>=[];
 const usage=new Map<string,{prefix:string;uri:string;elements:number;attributes:number}>();
 let processed=0,chars=0,attributeCount=0;
 function bound(extra:number){
  chars+=extra;
  if(chars>32000)throw Error('Namespace labels and paths exceed the report limit. Audit a smaller section.');
 }
 function count(prefix:string,uri:string,kind:'elements'|'attributes'){
  const key=JSON.stringify([prefix,uri]);
  let entry=usage.get(key);
  if(!entry){
   if(usage.size>=120)throw Error('Use XML with at most 120 distinct namespace and prefix pairs.');
   bound(prefix.length+uri.length);
   entry={prefix,uri,elements:0,attributes:0};usage.set(key,entry);
  }
  entry[kind]++;
 }
 while(elements.length){
  const {node,path,depth}=elements.pop()!;
  if(depth>64||++processed>12000)throw Error('Use XML with at most 64 element levels and 12,000 elements.');
  count(node.prefix??'',node.namespaceURI??'','elements');
  for(const attr of Array.from(node.attributes)){
   if(++attributeCount>24000)throw Error('Use XML with at most 24,000 attributes.');
   if(attr.namespaceURI===xmlns){
    if(declarations.length>=500)throw Error('Use XML with at most 500 namespace declarations.');
    const prefix=attr.prefix==='xmlns'?attr.localName:'',uri=attr.value;
    bound(path.length+prefix.length+uri.length);
    declarations.push({path,prefix,uri});
   }else count(attr.prefix??'',attr.namespaceURI??'','attributes');
  }
  const children:Element[]=[];
  for(let child=node.firstChild;child;child=child.nextSibling)if(child.nodeType===1)children.push(child as Element);
  for(let child=children.length-1;child>=0;child--)elements.push({node:children[child],path:path+'/'+(child+1),depth:depth+1});
 }
 return {declarations,usage:[...usage.values()]};
}
export const inspectSplitCsv=(source:string)=>parseReconcileCsv(source);
const quoteCsv=(value:string)=>/[",\r\n]/.test(value)?'"'+value.replace(/"/g,'""')+'"':value;
const csvRecord=(values:readonly string[])=>values.map(quoteCsv).join(',')+'\r\n';
const numeric=/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/;
function safeCsv(rows:readonly string[][]){
 for(const [index,row] of rows.entries())if(row.some(value=>{
   const normalized=value.normalize('NFKC');
   const stripped=normalized.replace(/^[\p{White_Space}\p{Cf}\p{Cc}]+/u,'');
   return /^[\p{White_Space}\p{Cf}\p{Cc}]*[\t\r\n]/u.test(normalized)||(/^[=@+\-]/.test(stripped)&&!numeric.test(normalized));
 }))throw Error(index===0?'The header contains a formula-like cell.':'Data record '+index+' contains a formula-like cell. Clean the input before exporting.');
}
export function csvSplitByGroup(dataset:ReturnType<typeof inspectSplitCsv>,column:number){
 const {headers,rows}=dataset;
 if(!Number.isInteger(column)||column<0||column>=headers.length)throw Error('Choose a grouping column.');
 if(!rows.length)throw Error('Add at least one data record.');
 safeCsv([headers,...rows]);
 const groups=new Map<string,string[][]>();
 for(const row of rows){
  const key=row[column];
  if(key.length>256)throw Error('Use group labels up to 256 characters.');
  const group=groups.get(key);
  if(group)group.push(row);else{
   if(groups.size>=64)throw Error('Use a grouping column with at most 64 distinct values.');
   groups.set(key,[row]);
  }
 }
 const manifest:{file:string;group:string;records:number}[]=[];
 const entries:{name:string;content:string}[]=[];
 const header=csvRecord(headers),encode=new TextEncoder();
 let index=0,bytes=0;
 for(const [group,items] of groups){
  const name='group-'+String(++index).padStart(3,'0')+'.csv',content=header+items.map(csvRecord).join('');
  bytes+=encode.encode(content).byteLength;
  if(bytes>3*1024*1024)throw Error('The grouped CSV output exceeds 3 MiB.');
  entries.push({name,content});manifest.push({file:name,group,records:items.length});
 }
 const summary={column:headers[column],records:rows.length,groups:manifest};
 entries.push({name:'groups.json',content:JSON.stringify(summary,null,2)+'\n'});
 return {entries,...summary};
}
export async function makeGroupZip(entries:readonly {name:string;content:string}[]){
 const {default:JSZip}=await import('jszip');
 const zip=new JSZip();
 for(const {name,content} of entries)zip.file(name,content,{date:new Date('2000-01-01T12:00:00Z')});
 return zip.generateAsync({type:'uint8array',compression:'STORE'});
}
