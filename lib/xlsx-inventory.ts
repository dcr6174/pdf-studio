import {extractEntry,inspectZip} from './local-archive';
const spreadsheet=['http://schemas.openxmlformats.org/spreadsheetml/2006/main','http://purl.oclc.org/ooxml/spreadsheetml/main'];
const office=['http://schemas.openxmlformats.org/officeDocument/2006/relationships','http://purl.oclc.org/ooxml/officeDocument/relationships'];
const packageNs='http://schemas.openxmlformats.org/package/2006/relationships';
const miB=1024*1024;
export const workbookLimits={file:24*miB,sheets:80,metadata:miB,sheet:4*miB,total:20*miB};
const invalid=()=>Error('The workbook structure could not be read as a standard XLSX file.');
const children=(el:Element,ns:string,name:string)=>Array.from(el.children).filter(x=>x.namespaceURI===ns&&x.localName===name);
const one=(el:Element,ns:string,name:string)=>{const items=children(el,ns,name);if(items.length!==1)throw invalid();return items[0];};
function openXml(source:string,rootName:string,nsCandidates:string[]){
 if(/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(source))throw Error('This workbook uses XML declarations that are not supported.');
 const xml=new DOMParser().parseFromString(source,'application/xml');
 const root=xml.documentElement;
 if(xml.getElementsByTagNameNS('*','parsererror').length||root.localName!==rootName||!nsCandidates.includes(root.namespaceURI||''))throw invalid();
 return root;
}
function pathFromTarget(target:string,base:string){
 if(!target||!/^[a-z0-9_.\-/]+$/i.test(target))throw invalid();
 const p=(target.startsWith('/')?target.slice(1):base+target).split('/');
 if(p.some(segment=>!segment||segment==='.'||segment==='..')||!p.at(-1)?.endsWith('.xml'))throw invalid();
 return p.join('/');
}
function readRelations(el:Element){
 const result=new Map<string,{type:string;target:string;mode:string}>();
 for(const rel of children(el,packageNs,'Relationship')){
  const id=rel.getAttribute('Id')||'',type=rel.getAttribute('Type')||'',target=rel.getAttribute('Target')||'';
  if(!id||!type||!target||result.has(id))throw invalid();
  result.set(id,{type,target,mode:rel.getAttribute('TargetMode')||'Internal'});
 }
 return result;
}
const relIs=(type:string,local:string)=>office.some(ns=>type===ns+'/'+local);
function integer(s:string,max:number){
 if(!/^[1-9]\d{0,6}$/.test(s)||Number(s)>max)throw invalid();
 return Number(s);
}
export function columnLabel(column:number){
 let s='';
 while(column){column--;s=String.fromCharCode(65+column%26)+s;column=Math.floor(column/26);}
 return s;
}
type Grid={cells:number;formulaCells:number;maxRow:number;maxColumn:number};
function readGrid(top:Element):Grid{
 const ns=top.namespaceURI!;
 const data=one(top,ns,'sheetData');
 let maxRow=0,maxColumn=0,rowIndex=0,cells=0,formulaCells=0;
 for(const row of children(data,ns,'row')){
  const num=row.getAttribute('r');
  rowIndex=num===null?rowIndex+1:integer(num,1048576);
  if(rowIndex>1048576)throw invalid();
  let colIndex=0;
  for(const cell of children(row,ns,'c')){
   const ref=cell.getAttribute('r');
   if(ref){
    const at=/^([A-Z]{1,3})([1-9]\d{0,6})$/.exec(ref);
    if(!at||integer(at[2],1048576)!==rowIndex)throw invalid();
    colIndex=0;
    for(const char of at[1])colIndex=26*colIndex+char.charCodeAt(0)-64;
   }else colIndex++;
   if(colIndex>16384)throw invalid();
   cells++;
   if(children(cell,ns,'f').length)formulaCells++;
   maxRow=Math.max(maxRow,rowIndex);maxColumn=Math.max(maxColumn,colIndex);
  }
 }
 return {cells,formulaCells,maxRow,maxColumn};
}
export type SheetInventory={name:string;visibility:'visible'|'hidden'|'veryHidden';kind:'worksheet'|'chartsheet'|'other';grid:Grid|null};
export async function inspectWorkbook(file:File){
 if(!/\.xlsx$/i.test(file.name)||file.size>workbookLimits.file)throw Error('Choose an XLSX workbook of 24 MiB or less.');
 const zip=await inspectZip(file);
 const find=new Map(zip.entries.map(entry=>[entry.name,entry]));
 let total=0;
 const read=async(path:string,limit:number,root:string,namespaces:string[])=>{
  const entry=find.get(path);
  if(!entry||entry.size>limit||total+entry.size>workbookLimits.total)throw Error('A required XLSX XML part is missing or exceeds the inspection limit.');
  total+=entry.size;
  const bytes=await (await extractEntry(zip,entry)).arrayBuffer();
  let text:string;
  try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}
  catch{throw Error('A worksheet uses non-UTF-8 XML. Re-save it as XLSX and try again.');}
  return openXml(text,root,namespaces);
 };
 const pkg=readRelations(await read('_rels/.rels',workbookLimits.metadata,'Relationships',[packageNs]));
 const workbook=[...pkg.values()].filter(r=>relIs(r.type,'officeDocument'));
 if(workbook.length!==1||workbook[0].mode!=='Internal')throw invalid();
 const bookPath=pathFromTarget(workbook[0].target,'');
 const cut=bookPath.lastIndexOf('/')+1,dir=bookPath.slice(0,cut);
 const book=await read(bookPath,workbookLimits.metadata,'workbook',spreadsheet);
 const rels=readRelations(await read(dir+'_rels/'+bookPath.slice(cut)+'.rels',workbookLimits.metadata,'Relationships',[packageNs]));
 const ns=book.namespaceURI!;
 const elements=children(one(book,ns,'sheets'),ns,'sheet');
 if(!elements.length||elements.length>workbookLimits.sheets)throw Error('Choose a workbook with 1–80 tabs.');
 const sheets:SheetInventory[]=[],seen=new Set<string>();
 for(const el of elements){
  const name=el.getAttribute('name')||'',state=el.getAttribute('state')||'visible',id=office.map(uri=>el.getAttributeNS(uri,'id')).find(Boolean);
  if(!name||name.length>64||!id||seen.has(id)||!['visible','hidden','veryHidden'].includes(state))throw invalid();
  const rel=rels.get(id);
  if(!rel||rel.mode!=='Internal')throw Error('A tab points outside this workbook or is missing its internal link.');
  seen.add(id);
  const kind=relIs(rel.type,'worksheet')?'worksheet':relIs(rel.type,'chartsheet')?'chartsheet':'other';
  const grid=kind==='worksheet'?readGrid(await read(pathFromTarget(rel.target,dir),workbookLimits.sheet,'worksheet',spreadsheet)):null;
  sheets.push({name,visibility:state as SheetInventory['visibility'],kind,grid});
 }
 return {sheets};
}
