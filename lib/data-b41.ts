import {parseReconcileCsv} from './csv-key-reconcile.ts';
import {readB38,readJson,serialize} from './data-b38.ts';

export const readDataB41=readB38;
const utf8=new TextEncoder();
function table(text:string){
 if(utf8.encode(text).length>256*1024||/[\p{Cs}\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/u.test(text))throw Error('Use valid UTF-8 CSV up to 256 KiB.');
 const t=parseReconcileCsv(text);
 if(!t.rows.length||t.rows.length>2500||t.headers.length>40)throw Error('Use 1–2,500 records and at most 40 columns.');
 return t;
}
function exactColumns(headers:string[],names:string[]){
 const ids=names.map(n=>headers.indexOf(n));
 if(ids.includes(-1)||new Set(ids).size!==ids.length)throw Error('Use different, exact names from the header row.');
 return ids;
}
function time(value:string){
 if(!/^(0|[1-9]\d{0,8})$/u.test(value))throw Error('Use whole-number times from 0 to 999,999,999.');
 return Number(value);
}
function boundedLabel(s:string){
 if(!s.trim()||s.length>128)throw Error('Use nonblank labels up to 128 characters.');
 return s;
}
export function peakConcurrent(csv:string,resource:string,from:string,to:string){
 const {headers,rows}=table(csv),[ri,fi,ti]=exactColumns(headers,[resource,from,to]);
 const maps=new Map<string,Map<number,number>>();
 for(const row of rows){
  const key=boundedLabel(row[ri]),first=time(row[fi]),last=time(row[ti]);
  if(first>=last)throw Error('Each start must be earlier than its end.');
  let events=maps.get(key);
  if(!events){
   if(maps.size>=100)throw Error('Use at most 100 resources.');
   events=new Map(); maps.set(key,events);
  }
  events.set(first,(events.get(first)??0)+1);events.set(last,(events.get(last)??0)-1);
 }
 return {records:rows.length,resources:[...maps].map(([resource,events])=>{
  let active=0,peak=0;
  const spans:{start:number;end:number}[]=[];
  const stamps=[...events.keys()].sort((a,b)=>a-b);
  for(let i=0;i<stamps.length-1;i++){
   const a=stamps[i],b=stamps[i+1];
   active+=events.get(a)!;
   if(!active||active<peak)continue;
   if(active>peak){peak=active;spans.length=0;}
   const prior=spans.at(-1);
   if(prior?.end===a)prior.end=b;
   else spans.push({start:a,end:b});
  }
  return {resource,peak,spans};
 })};
}
export function transitionMatrix(csv:string,state:string,stream:string){
 const {headers,rows}=table(csv),[si,gi]=exactColumns(headers,stream?[state,stream]:[state]);
 const states=new Map<string,number>(),last=new Map<string,string>();
 const output:{from:string;to:string;count:number}[]=[];
 const pairs=new Map<string,typeof output[number]>();
 let steps=0,changed=0;
 for(const row of rows){
  const next=boundedLabel(row[si]),group=stream?boundedLabel(row[gi]):'';
  if(!states.has(next)&&states.size>=50)throw Error('Use at most 50 distinct states.');
  if(!last.has(group)&&last.size>=100)throw Error('Use at most 100 streams.');
  states.set(next,(states.get(next)??0)+1);
  const prev=last.get(group);
  last.set(group,next);
  if(prev===undefined)continue;
  steps++; if(prev!==next)changed++;
  const k=JSON.stringify([prev,next]),pair=pairs.get(k);
  if(pair)pair.count++;
  else{const v={from:prev,to:next,count:1};pairs.set(k,v);output.push(v);}
 }
 return {records:rows.length,streams:last.size,steps,changed,states:[...states].map(([state,count])=>({state,count})),transitions:output};
}
export function expandNestedArrays(text:string,idField:string,arrayField:string){
 if([idField,arrayField].some(k=>!k.trim()||k.length>128||/[\p{Cc}\p{Cs}]/u.test(k))||idField===arrayField)
  throw Error('Choose two different exact property names up to 128 characters.');
 const root=readJson(text);
 if(root.type!=='array'||!root.items.length||root.items.length>500)throw Error('Use an outer JSON array with 1–500 objects.');
 const ids=new Set<string>(),lines:string[]=[];
 for(const [i,parent] of root.items.entries()){
  if(parent.type!=='object')throw Error('Parent '+(i+1)+' must be an object.');
  const id=parent.entries.get(idField),arr=parent.entries.get(arrayField);
  if(id?.type!=='value'||!id.raw.startsWith('"')||arr?.type!=='array')throw Error('Each parent needs a text ID and the selected array.');
  const label=JSON.parse(id.raw) as string;
  if(ids.has(label)||!label.trim()||label.length>128)throw Error('Parent IDs must be unique, nonblank text up to 128 characters.');
  ids.add(label);
  for(const [j,item] of arr.items.entries()){
   if(lines.length>=2000)throw Error('Expand at most 2,000 child records.');
   lines.push('{"parent":'+JSON.stringify(label)+',"index":'+(j+1)+',"item":'+serialize(item)+'}');
  }
 }
 const result='['+lines.join(',\n')+']\n';
 if(utf8.encode(result).length>1024*1024)throw Error('The result exceeds 1 MiB.');
 return {parents:ids.size,children:lines.length,text:result};
}
