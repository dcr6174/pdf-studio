import {parseReconcileCsv} from './csv-key-reconcile.ts';
import {strictDataBytes} from './data-b34.ts';

const limit=512*1024, maxRows=2500, encoder=new TextEncoder();
const unsupported=/[\p{Surrogate}\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/u;
function input(raw:string){
 if(!raw.trim()||raw.length>limit||encoder.encode(raw).length>limit||unsupported.test(raw))throw Error('Choose nonempty UTF-8 up to 512 KiB without control characters.');
}
export async function readDataB37(file:File){
 if(!file.size||file.size>limit)throw Error('Choose a nonempty UTF-8 file up to 512 KiB.');
 return strictDataBytes(await file.arrayBuffer(),limit);
}
function csv(rows:string[][]){
 let guarded=0;
 const text=rows.map(row=>row.map(value=>{
  let s=value;
  if(/^[\t\r\n]|^[\s\uFEFF\u200B]*[=+\-@＝＋－＠]/u.test(s)){s="'"+s;guarded++;}
  return /[,\r\n"]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;
 }).join(',')).join('\r\n')+'\r\n';
 if(encoder.encode(text).length>2*1024*1024)throw Error('The output exceeds 2 MiB.');
 return {text,guarded};
}
function entities(s:string){
 const named:Record<string,string>={amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:'\u00a0'};
 return s.replace(/&(#(?:x[0-9a-f]+|[0-9]+)|[a-z][a-z0-9]*);/gi,(_,n:string)=>{
  if(n.startsWith('#')){
   const hex=n[1]?.toLowerCase()==='x';
   const x=Number.parseInt(n.slice(hex?2:1),hex?16:10);
   if(x<1||x>0x10ffff||x>=0xd800&&x<=0xdfff)throw Error('Invalid character reference in bookmark export.');
   const ch=String.fromCodePoint(x);
   if(unsupported.test(ch))throw Error('Invalid character reference in bookmark export.');
   return ch;
  }
  if(!Object.hasOwn(named,n.toLowerCase()))throw Error('An unsupported named character appears in the bookmark export.');
  return named[n.toLowerCase()];
 });
}
export function bookmarksToCsv(raw:string){
 input(raw);
 const m=/^\s*<!DOCTYPE\s+NETSCAPE-Bookmark-file-1\s*>/i.exec(raw);
 if(!m)throw Error('Choose a Netscape Bookmark HTML export from your browser.');
 const tokenizer=/<!--[\s\S]*?-->|<\/?[a-z][a-z0-9-]*(?:\s+[a-z][a-z0-9_:-]*(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>\x60]+))?)*\s*\/?>|[^<]+/iy;
 const allowed=new Set(['a','dd','dl','dt','h1','h3','hr','meta','p','title']);
 const stack:string[]=[];
 const rows=[['folder_path','title','url']];
 let start=m[0].length, caption='', state='', pending:string|undefined, href='', roots=0, skipped=0, total=0, count=0;
 tokenizer.lastIndex=start;
 for(let tok=tokenizer.exec(raw);tok;tok=tokenizer.exec(raw)){
  if(tok.index!==start||++count>40_000)throw Error('Malformed or too large a Netscape bookmark export.');
  start=tokenizer.lastIndex;
  const t=tok[0];
  if(t.startsWith('<!--'))continue;
  if(t[0]!=='<'){
   if(state==='a'||state==='h3'){caption+=t;if(caption.length>1000)throw Error('Bookmark labels are limited to 1,000 characters.');}
   else if(!state&&t.trim())throw Error('Unexpected text in the bookmark structure.');
   continue;
  }
  const tag=/^<(\/?)([a-z][a-z0-9-]*)/i.exec(t)!;
  const close=tag[1], name=tag[2].toLowerCase();
  if(!allowed.has(name))throw Error('Unsupported markup in the bookmark export.');
  if(state==='dd'&&name!=='dd')state='';
  if(state&&!(close&&name===state))throw Error('Unexpected nested markup in the bookmark export.');
  if(name==='title'||name==='h1'||name==='dd'){
   if(close){if(state!==name)throw Error('Unexpected closing tag in the bookmark export.');state='';}
   else {if(state)throw Error('Unexpected nested markup in the bookmark export.');state=name;}
   continue;
  }
  if(name==='dl'){
   if(close){
    if(!stack.length||pending!==undefined)throw Error('Unbalanced bookmark folders.');
    stack.pop();
   }else{
    if(!stack.length){if(++roots>1||pending!==undefined)throw Error('Use one top-level bookmark list.'); stack.push('');}
    else {if(pending===undefined||stack.length>16)throw Error('Folder name missing or nesting exceeds 16 folders.');stack.push(pending);pending=undefined;}
   }
   continue;
  }
  if(name==='h3'||name==='a'){
   if(!stack.length||pending!==undefined)throw Error('Unbalanced bookmark folders.');
   if(close){
    if(state!==name)throw Error('Unexpected closing tag in the bookmark export.');
    const label=entities(caption).trim();
    state='';
    if(name==='h3'){if(!label)throw Error('Each bookmark folder needs a name.');pending=label;}
    else{
     if(++total>maxRows)throw Error('Use up to 2,500 bookmarks.');
     let target:URL|undefined;
     try{target=new URL(href);}catch{/* skipped */}
     if(!/^https?:\/\//i.test(href)||/[\t\r\n\\]/.test(href)||!target||!['http:','https:'].includes(target.protocol)||target.username||target.password){skipped++;continue;}
     const folders=stack.slice(1).map(x=>x.replaceAll('\\','\\\\').replaceAll('/','\\/')).join('/');
     rows.push([folders,label,href]);
    }
   }else{
    state=name;caption='';href='';
    if(name==='a'){
     const a=Array.from(t.slice(tag[0].length).matchAll(/([a-z][a-z0-9_:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/gi)).filter(x=>x[1].toLowerCase()==='href');
     if(a.length!==1||(a[0][2]??a[0][3])===undefined)throw Error('Each bookmark needs one quoted HREF.');
     href=entities(a[0][2]??a[0][3]);
     if(href.length>2048)throw Error('Bookmark URLs are limited to 2,048 characters.');
    }
   }
  }else if(pending!==undefined&&!['p','dt'].includes(name))throw Error('Expected a folder list after its heading.');
 }
 if(start!==raw.length||stack.length||pending!==undefined||state&&state!=='dd'||!roots)throw Error('Unbalanced or malformed bookmark export.');
 if(rows.length===1)throw Error('No supported HTTP or HTTPS bookmarks were found.');
 return {...csv(rows),count:rows.length-1,skipped};
}
function nameList(value:string,maximum:number){
 const parts=value===''?[]:value.split(',').map(x=>x.trim());
 if(parts.length>maximum||parts.some(x=>!x||x.length>80||unsupported.test(x))||new Set(parts).size!==parts.length)
  throw Error('Use distinct comma-separated names within the listed limit.');
 return parts;
}
function coord(value:string,max:number){
 if(!/^-?(?:\d{1,3}(?:\.\d{1,10})?|\.\d{1,10})$/.test(value))throw Error('Use decimal coordinates with up to 10 decimal places.');
 const [whole,part='']=value.replace(/^-/,'').split('.');
 if(Number(whole)>max||Number(whole)===max&&/[1-9]/.test(part))throw Error('A coordinate is outside the accepted range.');
 return Number(value);
}
export function csvToGeoPoints(raw:string,lonName:string,latName:string,propNames:string){
 input(raw);
 const {headers,rows}=parseReconcileCsv(raw);
 const props=nameList(propNames,8), names=[lonName.trim(),latName.trim(),...props];
 if(!rows.length||rows.length>maxRows||new Set(names).size!==names.length||names.some(x=>!x||!headers.includes(x)))
  throw Error('Use 1–2,500 rows and choose distinct exact headers.');
 const col=names.map(x=>headers.indexOf(x));
 const features=rows.map(r=>({type:'Feature',geometry:{type:'Point',coordinates:[coord(r[col[0]],180),coord(r[col[1]],90)]},
  properties:Object.fromEntries(props.map((key,i)=>[key,r[col[i+2]]]))}));
 const text=JSON.stringify({type:'FeatureCollection',features},null,2)+'\n';
 if(encoder.encode(text).length>2*1024*1024)throw Error('The output exceeds 2 MiB.');
 return {text,count:features.length};
}
const xmlName=/^[A-Za-z_][A-Za-z0-9_.-]{0,79}$/;
export function xmlAttributesToCsv(raw:string,element:string,namespace:string,attributes:string){
 input(raw);
 const attr=nameList(attributes,12), target=element.trim(), ns=namespace.trim()||null;
 if(!xmlName.test(target)||!attr.length||attr.some(n=>!xmlName.test(n)||n==='xmlns')||namespace.length>250)
  throw Error('Use a record local name and 1–12 distinct unprefixed attribute names.');
 const body=raw.replace(/^<\?xml\s+version=(?:"1\.0"|'1\.0')(?:\s+encoding=(?:"UTF-8"|'UTF-8'))?(?:\s+standalone=(?:"(?:yes|no)"|'(?:yes|no)'))?\s*\?>/i,'');
 if(/<!(?:DOCTYPE|ENTITY)\b|<\?/i.test(body))throw Error('Use XML without DTDs, entities or processing instructions.');
 const doc=new DOMParser().parseFromString(body,'application/xml');
 if(!doc.documentElement||doc.documentElement.localName==='parsererror'||doc.getElementsByTagNameNS('http://www.mozilla.org/newlayout/xml/parsererror.xml','parsererror').length||doc.getElementsByTagNameNS('http://www.w3.org/1999/xhtml','parsererror').length)
  throw Error('Choose well-formed XML.');
 const elements=Array.from(doc.documentElement.children).filter(x=>x.localName===target&&x.namespaceURI===ns);
 if(!elements.length||elements.length>maxRows)throw Error('Find 1–2,500 matching direct children with the exact namespace.');
 const rows=elements.map(x=>{
  if(x.children.length||x.textContent?.trim())throw Error('Selected records must contain attributes only, not nested elements or text.');
  return attr.map(k=>x.getAttributeNS(null,k)??'');
 });
 return {...csv([attr,...rows]),count:rows.length};
}
