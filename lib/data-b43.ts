import {parseReconcileCsv} from './csv-key-reconcile.ts';
import {readB38,readJson} from './data-b38.ts';

export const readDataB43=readB38;
const encoder=new TextEncoder();
function table(raw:string){
 if(raw.length>262144||encoder.encode(raw).length>262144||/[\p{Cs}\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/u.test(raw))throw Error('Use valid UTF-8 CSV up to 256 KiB.');
 const t=parseReconcileCsv(raw);
 if(!t.rows.length||t.rows.length>1000||t.headers.length>32)throw Error('Use 1–1,000 data records and at most 32 columns.');
 return t;
}
function fields(header:string[],names:string[]){
 const pos=names.map(name=>header.indexOf(name));
 if(pos.includes(-1)||new Set(pos).size!==pos.length)throw Error('Enter distinct exact column names from the header.');
 return pos;
}
function report(result:unknown){
 const text=JSON.stringify(result,null,2)+'\n';
 if(encoder.encode(text).length>1048576)throw Error('The JSON report exceeds 1 MiB.');
 return text;
}
function label(s:string){
 if(!s.trim()||s.length>128)throw Error('Use nonblank labels up to 128 characters.');
 return s;
}
function tick(s:string){
 if(!/^(?:0|[1-9][0-9]{0,8})$/u.test(s))throw Error('Use whole-number interval endpoints from 0 to 999,999,999.');
 return Number(s);
}

type Span={record:number;start:number;end:number};
export function intervalIntersections(raw:string,first:string,second:string,side:string,start:string,end:string){
 const {headers,rows}=table(raw),[ai,bi,si,lo,hi]=fields(headers,[first,second,side,start,end]);
 const groups=new Map<string,{left:Span[];right:Span[]}>();
 for(const [i,row] of rows.entries()){
  const key=JSON.stringify([label(row[ai]),label(row[bi])]),slot=row[si],a=tick(row[lo]),b=tick(row[hi]);
  if(slot!=='left'&&slot!=='right')throw Error('Set each list marker to left or right.');
  if(a>=b)throw Error('Each start must be less than its end.');
  const g=groups.get(key)??{left:[],right:[]};
  g[slot].push({record:i+1,start:a,end:b});groups.set(key,g);
 }
 const intersections:{leftRecord:number;rightRecord:number;start:number;end:number}[]=[];
 for(const {left,right} of groups.values())for(const l of left)for(const r of right){
  const low=Math.max(l.start,r.start),high=Math.min(l.end,r.end);
  if(low>=high)continue;
  if(intersections.length>=2500)throw Error('The export would contain more than 2,500 intersecting pairs.');
  intersections.push({leftRecord:l.record,rightRecord:r.record,start:low,end:high});
 }
 intersections.sort((a,b)=>a.leftRecord-b.leftRecord||a.rightRecord-b.rightRecord);
 return {count:intersections.length,text:report({records:rows.length,intersections})};
}

export function dependencyWaves(raw:string,task:string,prerequisite:string){
 const {headers,rows}=table(raw),[ti,pi]=fields(headers,[task,prerequisite]);
 const nodes=new Map<string,{needs:Set<string>;unlocks:Set<string>;declared:boolean}>();
 function get(name:string){
  const n=nodes.get(name)??{needs:new Set<string>(),unlocks:new Set<string>(),declared:false};
  nodes.set(name,n);return n;
 }
 for(const row of rows){
  const name=label(row[ti]),node=get(name);node.declared=true;
  const p=row[pi];if(p==='')continue;
  const need=get(label(p));node.needs.add(p);need.unlocks.add(name);
 }
 const implicitTasks=[...nodes].filter(([,n])=>!n.declared).map(([name])=>name);
 const waves:string[][]=[];
 let ready=[...nodes].filter(([,n])=>!n.needs.size).map(([name])=>name);
 while(ready.length){
  waves.push(ready);const next:string[]=[];
  for(const name of ready)for(const target of nodes.get(name)!.unlocks){
   const t=nodes.get(target)!;
   t.needs.delete(name);
   if(!t.needs.size)next.push(target);
  }
  ready=next;
 }
 const blocked=[...nodes].filter(([,n])=>n.needs.size).map(([task,n])=>({task,waitingFor:[...n.needs]}));
 return {waves:waves.length,blocked:blocked.length,text:report({waves,implicitTasks,blocked})};
}

export function unsafeIntegerLiterals(raw:string){
 const root=readJson(raw),findings:{pointer:string;direction:'below safe range'|'above safe range'}[]=[];
 const max='9007199254740991';
 let plainIntegerLiterals=0;
 function visit(n:typeof root,pointer:string){
  if(pointer.length>4096)throw Error('Use JSON Pointers no longer than 4,096 characters.');
  if(n.type==='object')for(const [k,v] of n.entries)visit(v,pointer+'/'+k.replaceAll('~','~0').replaceAll('/','~1'));
  else if(n.type==='array')n.items.forEach((v,i)=>visit(v,pointer+'/'+i));
  else if(/^-?(?:0|[1-9][0-9]*)$/u.test(n.raw)){
   plainIntegerLiterals++;
   const negative=n.raw.startsWith('-'),digits=negative?n.raw.slice(1):n.raw;
   if(digits.length>max.length||(digits.length===max.length&&digits>max))findings.push({pointer,direction:negative?'below safe range':'above safe range'});
  }
 }
 visit(root,'');return {count:findings.length,text:report({plainIntegerLiterals,findings})};
}
