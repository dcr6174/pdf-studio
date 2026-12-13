import {parseReconcileCsv} from './csv-key-reconcile.ts';
import {readB38,readJson} from './data-b38.ts';

export const readDataB44=readB38;
const encoder=new TextEncoder();
const labelLimit=128;
function table(raw:string){
 if(raw.length>262144||encoder.encode(raw).length>262144||/[\p{Cs}\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/u.test(raw))throw Error('Use valid UTF-8 CSV up to 256 KiB.');
 const {headers,rows}=parseReconcileCsv(raw);
 if(headers.length>32||rows.length>1000)throw Error('Use at most 1,000 data records and 32 columns.');
 return {headers,rows};
}
function label(s:string){
 if(!s.trim()||s.length>labelLimit||/[\u0000-\u001f\u007f-\u009f\u2028\u2029\p{Cs}]/u.test(s))throw Error('Use nonblank labels up to 128 characters without control characters.');
 return s;
}
function report(value:unknown){
 const s=JSON.stringify(value,null,2)+'\n';
 if(encoder.encode(s).length>1048576)throw Error('The JSON report exceeds 1 MiB.');
 return s;
}
const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
type Span=[number,number];
function minute(value:string,isEnd=false){
 if(isEnd&&value==='24:00')return 1440;
 if(!/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(value))throw Error('Use 24-hour HH:MM-HH:MM windows; 24:00 is allowed only as an end.');
 return Number(value.slice(0,2))*60+Number(value.slice(3));
}
function windows(raw:string):Span[]{
 if(!raw.trim())return [];
 const ranges=raw.split(';');
 if(ranges.length>12)throw Error('Use at most 12 windows per person per day.');
 const spans=ranges.map((t):Span=>{
  const m=/^\s*([0-9]{2}:[0-9]{2})\s*-\s*([0-9]{2}:[0-9]{2})\s*$/.exec(t);
  if(!m)throw Error('Use 24-hour HH:MM-HH:MM windows separated by semicolons.');
  const start=minute(m[1]),end=minute(m[2],true);
  if(end<=start)throw Error('Each window must end after it starts; split overnight ranges across days.');
  return [start,end];
 }).sort((a,b)=>a[0]-b[0]);
 const union:Span[]=[];
 for(const [a,b] of spans){
  const prev=union.at(-1);
  if(prev&&a<=prev[1])prev[1]=Math.max(b,prev[1]);
  else union.push([a,b]);
 }
 return union;
}
function intersect(a:Span[],b:Span[]):Span[]{
 const out:Span[]=[];
 for(let i=0,j=0;i<a.length&&j<b.length;){
  const start=Math.max(a[i][0],b[j][0]),end=Math.min(a[i][1],b[j][1]);
  if(end>start)out.push([start,end]);
  if(a[i][1]<=b[j][1])i++;else j++;
 }
 return out;
}
const display=(m:number)=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
export function weeklyAvailability(raw:string){
 const {headers,rows}=table(raw);
 const h=['person',...days];
 if(headers.length!==h.length||h.some(k=>!headers.includes(k))||rows.length<2||rows.length>80)
  throw Error('Use 2–80 people and the exact headers person, Mon, Tue, Wed, Thu, Fri, Sat and Sun.');
 const id=headers.indexOf('person'),people=new Set<string>();
 for(const row of rows){
  const name=label(row[id]);
  if(people.has(name))throw Error('Each participant needs a unique person label.');
  people.add(name);
 }
 const shared=days.map(day=>{
  const col=headers.indexOf(day);
  let open:Span[]=[[0,1440]];
  for(const row of rows)open=intersect(open,windows(row[col]));
  return {day,windows:open.map(([a,b])=>({start:display(a),end:display(b),minutes:b-a}))};
 });
 return {windows:shared.reduce((n,d)=>n+d.windows.length,0),text:report({people:people.size,days:shared})};
}
function axis(input:string){
 if(input.length>3300)throw Error('Each required label list must fit within 3,300 characters.');
 const tokens=input.split('|').map(v=>label(v.trim()));
 if(tokens.length>25||tokens.length!==new Set(tokens).size)throw Error('Use 1–25 distinct labels per axis, separated by |.');
 return tokens;
}
export function groupedPairChecklist(raw:string,groupField:string,memberField:string,groupAxis:string,memberAxis:string){
 const {headers,rows}=table(raw);
 const gi=headers.indexOf(groupField),mi=headers.indexOf(memberField);
 if(gi<0||mi<0||gi===mi)throw Error('Choose two distinct exact CSV headers.');
 const groups=axis(groupAxis),members=axis(memberAxis);
 const expected=new Set(groups.flatMap(g=>members.map(m=>JSON.stringify([g,m]))));
 const seen=new Map<string,{group:string;item:string;records:number[]}>();
 for(const [i,row] of rows.entries()){
  const group=label(row[gi]),item=label(row[mi]),key=JSON.stringify([group,item]);
  const pair=seen.get(key)??{group,item,records:[]};
  pair.records.push(i+1);seen.set(key,pair);
 }
 const missing=groups.flatMap(group=>members.filter(item=>!seen.has(JSON.stringify([group,item]))).map(item=>({group,item})));
 const duplicates=[...seen].filter(([key,p])=>expected.has(key)&&p.records.length>1).map(([,p])=>p);
 const unexpected=[...seen].filter(([key])=>!expected.has(key)).map(([,p])=>p);
 return {missing:missing.length,duplicates:duplicates.length,unexpected:unexpected.length,text:report({required:expected.size,covered:expected.size-missing.length,missing,duplicates,unexpected})};
}
export function reverseLookupAudit(source:string){
 const tree=readJson(source);
 if(tree.type!=='object'||!tree.entries.size||tree.entries.size>1000)throw Error('Use a nonempty flat JSON object with at most 1,000 entries.');
 const groups=new Map<string,string[]>();
 for(const [key,node] of tree.entries){
  if(node.type!=='value'||!node.raw.startsWith('"'))throw Error('Every value must be a string, not a number, null, array or nested object.');
  const value=label(JSON.parse(node.raw) as string);
  const keys=groups.get(value)??[];
  keys.push(label(key));groups.set(value,keys);
 }
 const collisions=[...groups].filter(([,keys])=>keys.length>1).map(([value,keys])=>({value,keys}));
 return {collisions:collisions.length,text:report({entries:tree.entries.size,distinctValues:groups.size,collisions})};
}
