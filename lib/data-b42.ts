import {parseReconcileCsv} from './csv-key-reconcile.ts';
import {readB38,readJson,serialize} from './data-b38.ts';
export const readDataB42=readB38;
const encoder=new TextEncoder();
function table(raw:string){
 if(encoder.encode(raw).length>262144||/[\p{Cs}\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/u.test(raw))throw Error('Use valid UTF-8 CSV up to 256 KiB.');
 const t=parseReconcileCsv(raw);
 if(!t.rows.length||t.rows.length>2500||t.headers.length>40)throw Error('Use 1–2,500 records and at most 40 columns.');
 return t;
}
function fields(header:string[],names:string[]){
 const indices=names.map(name=>header.indexOf(name));
 if(indices.includes(-1)||new Set(indices).size!==indices.length)throw Error('Enter distinct exact column names from the header.');
 return indices;
}
function label(s:string){
 if(!s.trim()||s.length>128)throw Error('Use nonblank labels up to 128 characters.');
 return s;
}
function time(s:string){
 if(!/^(?:0|[1-9][0-9]{0,8})$/u.test(s))throw Error('Use whole-number timestamps from 0 to 999,999,999.');
 return Number(s);
}
export function dwellReport(raw:string,stream:string,state:string,stamp:string,end:string){
 const {headers,rows}=table(raw),[gi,si,ti]=fields(headers,[stream,state,stamp]),limit=time(end);
 const all=new Map<string,{last:number;state:string;totals:Map<string,number>}>();
 const add=(map:Map<string,number>,key:string,n:number)=>map.set(key,(map.get(key)??0)+n);
 for(const row of rows){
  const key=label(row[gi]),status=label(row[si]),t=time(row[ti]),prior=all.get(key);
  if(t>=limit||(prior&&t<=prior.last))throw Error('Timestamps must increase strictly within each stream and precede the end.');
  if(prior){add(prior.totals,prior.state,t-prior.last);prior.last=t;prior.state=status;}
  else {if(all.size>=100)throw Error('Use at most 100 streams.');all.set(key,{last:t,state:status,totals:new Map()});}
 }
 return [...all].map(([name,s])=>{add(s.totals,s.state,limit-s.last);return {stream:name,states:[...s.totals].map(([state,duration])=>({state,duration}))};});
}
function exact(s:string){
 if(!/^-?(?:0|[1-9][0-9]{0,17})(?:\.[0-9]{1,6})?$/u.test(s))throw Error('Use plain decimal scores with up to 18 whole and six fractional digits.');
 const [whole,fraction='']=s.replace(/^-/u,'').split('.');
 return BigInt((s.startsWith('-')?'-':'')+whole+fraction.padEnd(6,'0'));
}
export function paretoFrontier(raw:string,id:string,cost:string,benefit:string){
 const {headers,rows}=table(raw),[ii,ci,bi]=fields(headers,[id,cost,benefit]);
 const entries=rows.map((r,i)=>({i,id:label(r[ii]),cost:r[ci],benefit:r[bi],c:exact(r[ci]),b:exact(r[bi])}));
 entries.sort((a,b)=>a.c<b.c?-1:a.c>b.c?1:a.b>b.b?-1:a.b<b.b?1:a.i-b.i);
 let best:bigint|undefined,winningCost:bigint|undefined;
 return entries.filter(x=>{
  if(best===undefined||x.b>best){best=x.b;winningCost=x.c;return true;}
  return x.b===best&&x.c===winningCost;
 }).sort((a,b)=>a.i-b.i).map(({i,id,cost,benefit})=>({record:i+1,id,cost,benefit}));
}
type Path=Array<string|null>;
function shape(source:string){
 const root=readJson(source),out=new Map<string,{path:Path;types:Set<string>}>();
 function scan(n:typeof root,path:Path){
  const key=JSON.stringify(path);
  if(key.length>4096)throw Error('Keep each encoded path within 4,096 characters.');
  let entry=out.get(key);
  if(!entry){entry={path,types:new Set()};out.set(key,entry);}
  entry.types.add(n.type!=='value'?n.type:n.raw.startsWith('"')?'string':n.raw==='null'?'null':/^(?:true|false)$/u.test(n.raw)?'boolean':'number');
  if(n.type==='object')for(const [key,child] of n.entries)scan(child,[...path,key]);
  else if(n.type==='array')for(const item of n.items)scan(item,[...path,null]);
 }
 scan(root,[]);
 return out;
}
export function shapeDrift(before:string,after:string){
 const a=shape(before),b=shape(after),changes=[];
 for(const key of new Set([...a.keys(),...b.keys()])){
  const first=a.get(key),second=b.get(key);
  const earlier=[...(first?.types??[])].sort(),later=[...(second?.types??[])].sort();
  if(earlier.join(',')!==later.join(','))changes.push({path:(first??second)!.path,before:earlier,after:later});
 }
 const text=JSON.stringify({changes},null,2)+'\n';
 if(encoder.encode(text).length>1048576)throw Error('The shape report exceeds 1 MiB.');
 return {count:changes.length,text};
}

export function shapeBundle(raw:string){
 const root=readJson(raw);
 if(root.type!=='object'||root.entries.size!==2||!root.entries.has('before')||!root.entries.has('after'))throw Error('Use one JSON object containing exactly before and after.');
 return shapeDrift(serialize(root.entries.get('before')!),serialize(root.entries.get('after')!));
}
