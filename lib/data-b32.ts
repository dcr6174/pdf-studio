import {parseReconcileCsv} from './csv-key-reconcile.ts';
export const dataB32Slugs=['json-three-way-merge','markdown-reference-to-inline','csv-repair-duplicate-headers'] as const;
export type DataB32Slug=(typeof dataB32Slugs)[number];
export const isDataB32=(v:string):v is DataB32Slug=>(dataB32Slugs as readonly string[]).includes(v);
const enc=new TextEncoder();
function bound(s:string,limit:number){
 if(s.length>limit||enc.encode(s).length>limit)throw Error('Input exceeds the '+limit/1024+' KiB limit.');
 if(/\p{Surrogate}/u.test(s))throw Error('Use valid Unicode text.');
 if(!s.trim())throw Error('Enter input first.');
}
type J=string|J[]|Map<string,J>;
function parse(source:string){
 bound(source,262144);
 let p=source.charCodeAt(0)===0xfeff?1:0,nodes=0;
 const atom=/[ \t\r\n]*("(?:[^"\\\u0000-\u001F]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*"|true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|[{}\[\]:,])/y;
 function token(){
  atom.lastIndex=p;const hit=atom.exec(source);
  if(!hit)throw Error('Invalid JSON near character '+(p+1)+'.');
  p=atom.lastIndex;return hit[1];
 }
 function peek(){const at=p;const t=token();p=at;return t;}
 function value(depth:number):J{
  if(depth>24||++nodes>8000)throw Error('Use JSON with up to 24 nesting levels and 8,000 values.');
  const v=token();
  if(v==='{'){
   const obj=new Map<string,J>();
   if(peek()==='}'){token();return obj;}
   for(;;){
    const key=token();
    if(!key.startsWith('"')||token()!==':')throw Error('Expected a quoted JSON object key and colon.');
    const name=JSON.parse(key) as string;
    if(/\p{Surrogate}/u.test(name)||obj.has(name))throw Error('Use unique keys and valid Unicode.');
    obj.set(name,value(depth+1));const next=token();
    if(next==='}')return obj;
    if(next!==',')throw Error('Expected a comma or closing brace.');
   }
  }
  if(v==='['){
   const out:J[]=[];
   if(peek()===']'){token();return out;}
   for(;;){out.push(value(depth+1));const next=token();if(next===']')return out;if(next!==',')throw Error('Expected a comma or closing bracket.');}
  }
  if(/^[}:,\]]$/.test(v))throw Error('Expected a JSON value.');
  if(v[0]==='"'){const val=JSON.parse(v) as string;if(/\p{Surrogate}/u.test(val))throw Error('Use valid Unicode strings.');return JSON.stringify(val);}
  return v;
 }
 const result=value(0);
 if(!/^[ \t\r\n]*$/.test(source.slice(p))||!(result instanceof Map))throw Error('Each input must be a single JSON object.');
 return result;
}
function same(a:J|undefined,b:J|undefined):boolean{
 if(a===b)return true;
 if(a instanceof Map&&b instanceof Map)return a.size===b.size&&[...a].every(([k,v])=>same(v,b.get(k)));
 if(Array.isArray(a)&&Array.isArray(b))return a.length===b.length&&a.every((v,i)=>same(v,b[i]));
 return false;
}
function emit(j:J):string{
 if(typeof j==='string')return j;
 if(Array.isArray(j))return '['+j.map(emit).join(',')+']';
 return '{'+[...j].map(([k,v])=>JSON.stringify(k)+':'+emit(v)).join(',')+'}';
}
export function mergeJsonBranches(base:string,left:string,right:string){
 const started=parse(base),a=parse(left),b=parse(right),conflicts:string[]=[];
 function merge(x:J|undefined,l:J|undefined,r:J|undefined,path:string):J|undefined{
  if(same(l,r))return l;
  if(same(x,l))return r;
  if(same(x,r))return l;
  if(x instanceof Map&&l instanceof Map&&r instanceof Map){
   const out=new Map<string,J>();
   for(const k of new Set([...x.keys(),...l.keys(),...r.keys()])){
    const chosen=merge(x.get(k),l.get(k),r.get(k),path+'/'+k.replaceAll('~','~0').replaceAll('/','~1'));
    if(chosen!==undefined)out.set(k,chosen);
   }
   return out;
  }
  conflicts.push(path);return undefined;
 }
 const merged=merge(started,a,b,'');
 if(conflicts.length)return {output:JSON.stringify({conflicts},null,2)+'\n',summary:conflicts.length+' conflicting path(s). No merged file.',download:false};
 if(merged===undefined)throw Error('No merged object was produced.');
 return {output:emit(merged)+'\n',summary:'Merged without conflicts. Number tokens preserved.',download:true};
}

export function inlineMarkdownReferences(raw:string){
 bound(raw,262144);
 const lines=raw.replace(/^\uFEFF/,'').split(/(\r\n|\r|\n)/);
 const defs=new Map<string,{url:string;index:number}>(),refs=new Set<string>();
 const active=new Set<number>();
 const label='[a-zA-Z0-9_-]{1,64}';
 const definition=new RegExp('^\\[('+label+')\\]: (https://[^\\s()<>\\[\\]\\\\]+)[ \\t]*$');
 const reference=new RegExp('\\[([^\\[\\]\\\\]+)\\]\\[('+label+')\\]','g');
 let fence:{marker:string;length:number}|undefined,count=0;
 for(let i=0;i<lines.length;i+=2){
  const line=lines[i],edge=/^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
  if(fence){if(edge&&edge[1][0]===fence.marker&&edge[1].length>=fence.length&&!edge[2].trim())fence=undefined;continue;}
  if(edge){fence={marker:edge[1][0],length:edge[1].length};continue;}
  const d=definition.exec(line);
  if(d){
   const key=d[1].toLowerCase(),url=new URL(d[2]);
   if(url.protocol!=='https:'||url.username||url.password||defs.has(key))throw Error('Use one credential-free HTTPS definition for each label.');
   defs.set(key,{url:d[2],index:i});continue;
  }
  if(/[\[\]<>]/.test(line)){
   if(/^\s|[<>`\\!]/.test(line)||/^(?:[-*+]|\d+[.)]) /.test(line))throw Error('Keep links in plain unindented prose, outside inline code, images, lists, or HTML.');
   const remaining=line.replace(reference,(_,text:string,key:string)=>{if(!text.trim())throw Error('Use nonblank link text.');refs.add(key.toLowerCase());count++;return '';});
   if(/[\[\]]/.test(remaining))throw Error('Use explicit [text][label] links only, with single-line HTTPS definitions.');
   active.add(i);
  }
 }
 if(fence)throw Error('Close the fenced code block.');
 if(!count)throw Error('Add at least one explicit reference link.');
 for(const key of refs)if(!defs.has(key))throw Error('A reference has no matching definition.');
 for(const i of active)lines[i]=lines[i].replace(reference,(_,text:string,key:string)=>'['+text+']('+defs.get(key.toLowerCase())!.url+')');
 for(const [k,d] of defs)if(refs.has(k)){lines[d.index]='';if(d.index+1<lines.length)lines[d.index+1]='';}
 return {output:lines.join(''),summary:'Converted '+count+' reference link(s). URLs were not opened.',download:true};
}

const cell=(s:string)=>!s||/["\r\n,]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;
export function repairCsvHeaders(raw:string){
 bound(raw,2097152);
 const {headers,rows}=parseReconcileCsv(raw,true);
 const normalize=(s:string)=>s.normalize('NFKC').trim().toLowerCase();
 const reserved=new Set(headers.map(normalize)),used=new Set<string>();
 let changed=0;
 const next=headers.map((header,index)=>{
  const key=normalize(header);
  if(key&&!used.has(key)){used.add(key);return header;}
  const base=key?Array.from(header.trim()).slice(0,120).join(''):'Column '+(index+1);
  let n=1,trial=key?base+' (2)':base;
  while(reserved.has(normalize(trial))||used.has(normalize(trial))){n++;trial=base+' ('+(key?n+1:n)+')';}
  changed++;used.add(normalize(trial));return trial;
 });
 return {output:[next,...rows].map(row=>row.map(cell).join(',')).join('\n')+'\n',summary:changed+' repaired header(s). '+rows.length+' data record(s) kept.',download:true};
}
export async function loadDataB32(file:File,slug:DataB32Slug){
 const limit=slug==='csv-repair-duplicate-headers'?2097152:262144;
 if(file.size>limit)throw Error('This file is over the '+limit/1024+' KiB limit.');
 try{return new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());}
 catch{throw Error('Use a valid UTF-8 text file.');}
}
