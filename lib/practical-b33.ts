export const practicalB33Slugs=['critical-path-planner','boolean-truth-table','time-zone-availability-overlap'] as const;
export type PracticalB33Slug=typeof practicalB33Slugs[number];
export const isPracticalB33=(s:string):s is PracticalB33Slug=>(practicalB33Slugs as readonly string[]).includes(s);
const split=(s:string,count:number)=>{
 if(s.length>4096)throw Error('Use no more than 4,096 characters.');
 const lines=s.trim().split(/\r?\n/);
 if(lines.some(l=>!l.trim())||lines.length>count||lines.length<2)throw Error('Enter between 2 and '+count+' nonblank rows.');
 return lines.map(l=>l.split('|').map(x=>x.trim()));
};

export function criticalPathB33(input:string){
 const tasks=split(input,40).map(parts=>{
  const [id,len,parents]=parts;
  if(parts.length!==3||!/^[A-Za-z][A-Za-z0-9_-]{0,19}$/.test(id)||!/^\d{1,5}$/.test(len)||Number(len)<1||Number(len)>10080)throw Error('Each row needs a short task ID, 1–10,080 whole minutes, and previous IDs or -.');
  const needs=parents==='-'?[]:parents.split(',').map(x=>x.trim());
  if(needs.length>39||new Set(needs).size!==needs.length||needs.includes(id))throw Error('A task cannot require itself or repeat a prerequisite.');
  return {id,length:Number(len),needs};
 });
 const byId=new Map(tasks.map(t=>[t.id,t]));
 if(byId.size!==tasks.length)throw Error('Each task ID must be unique.');
 if(tasks.some(t=>t.needs.some(n=>!byId.has(n))))throw Error('Every prerequisite must match a listed task ID.');
 const result=new Map<string,{id:string;duration:number;earliestStart:number;earliestFinish:number;latestStart:number;latestFinish:number;slack:number}>();
 while(result.size<tasks.length){
  const before=result.size;
  for(const t of tasks)if(!result.has(t.id)&&t.needs.every(n=>result.has(n))){
   const start=Math.max(0,...t.needs.map(n=>result.get(n)!.earliestFinish));
   result.set(t.id,{id:t.id,duration:t.length,earliestStart:start,earliestFinish:start+t.length,latestStart:0,latestFinish:0,slack:0});
  }
  if(result.size===before)throw Error('The dependencies form a cycle. No schedule was produced.');
 }
 const order=Array.from(result.values()),duration=Math.max(...order.map(t=>t.earliestFinish));
 for(const task of order.slice().reverse()){
  const next=tasks.filter(t=>t.needs.includes(task.id));
  task.latestFinish=Math.min(duration,...next.map(t=>result.get(t.id)!.latestStart));
  task.latestStart=task.latestFinish-task.duration; task.slack=task.latestStart-task.earliestStart;
 }
 return {duration,tasks:tasks.map(t=>result.get(t.id)!),criticalEdges:tasks.flatMap(t=>t.needs.filter(n=>result.get(n)!.slack===0&&result.get(t.id)!.slack===0&&result.get(n)!.earliestFinish===result.get(t.id)!.earliestStart).map(n=>[n,t.id]))};
}

export function truthTableB33(source:string){
 if(!source.trim()||source.length>256)throw Error('Enter an expression up to 256 characters.');
 const tokens=source.match(/[A-Za-z][A-Za-z0-9_]{0,11}|[()]|\S/g)??[];
 if(tokens.length>100)throw Error('Use no more than 100 tokens.');
 const names=new Set<string>();
 const reserved=['NOT','AND','XOR','OR'];let i=0;
 type Exp=(v:Map<string,boolean>)=>boolean;
 function atom():Exp{
  const token=tokens[i++];
  if(token==='('){const expr=parse(3);if(tokens[i++]!==')')throw Error('Close every opening parenthesis.');return expr;}
  if(token==='NOT'){const n=atom();return v=>!n(v);}
  if(!token||!/^[A-Za-z][A-Za-z0-9_]{0,11}$/.test(token)||reserved.includes(token))throw Error('Use a variable, NOT, or a parenthesized expression here.');
  names.add(token);
  if(names.size>6)throw Error('Use no more than six variables.');
  return v=>v.get(token)!;
 }
 const ops=['AND','XOR','OR'] as const;
 function parse(level:number):Exp{
  if(level===0)return atom();
  let first=parse(level-1);const op=ops[level-1];
  while(tokens[i]===op){i++;const left=first,right=parse(level-1);first=v=>op==='AND'?left(v)&&right(v):op==='XOR'?left(v)!==right(v):left(v)||right(v);}
  return first;
 }
 const run=parse(3);
 if(i!==tokens.length)throw Error('Use AND, XOR or OR between values and uppercase operator names.');
 const variables=Array.from(names).sort(),rows=Array.from({length:2**variables.length},(_,n)=>{
  const values=variables.map((_,j)=>(n>>(variables.length-1-j))&1);
  return [...values,Number(run(new Map(variables.map((v,j)=>[v,Boolean(values[j])]))))];
 });
 return {variables,rows};
}

const zoneNames=['UTC','Asia/Kolkata','Asia/Kathmandu','Asia/Tokyo','Asia/Singapore','Asia/Dubai','Europe/London','Europe/Paris','America/New_York','America/Chicago','America/Los_Angeles','America/St_Johns','America/Sao_Paulo','Australia/Sydney','Australia/Adelaide','Pacific/Auckland'] as const;
export const availabilityZones=zoneNames;
const minute=60000;
const printer=(zone:string)=>new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function localString(f:ReturnType<typeof printer>,n:number){
 const s=Object.fromEntries(f.formatToParts(n).map(p=>[p.type,p.value]));
 return s.year+'-'+s.month+'-'+s.day+'T'+s.hour+':'+s.minute;
}
function localEndpoint(input:string,f:ReturnType<typeof printer>){
 const m=/^(20\d{2})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(input);
 if(!m)throw Error('Enter dates and times as YYYY-MM-DDTHH:mm, from 2000 through 2099.');
 const [,y,mo,d,h,mi]=m.map(Number);
 const nominal=Date.UTC(y,mo-1,d,h,mi);
 if(new Date(nominal).toISOString().slice(0,16)!==input)throw Error('Enter a valid calendar date and time.');
 const matches:number[]=[];
 for(let delta=-14*60;delta<=14*60;delta++){
  const guess=nominal+delta*minute;
  if(localString(f,guess)===input)matches.push(guess);
 }
 if(matches.length!==1)throw Error(matches.length?'That local time is ambiguous during a clock change. Choose a different time.':'That local time does not exist in the selected zone. Choose a different time.');
 return matches[0];
}
export function zoneAvailabilityB33(input:string){
 const users=split(input,6).map(p=>{
  const [name,zone,start,end]=p;
  if(p.length!==4||!name||name.length>40||!(zoneNames as readonly string[]).includes(zone))throw Error('Each row needs a name, a supported time zone, a dated start and a dated end.');
  const f=printer(zone),a=localEndpoint(start,f),b=localEndpoint(end,f);
  if(b<=a||b-a>48*60*minute)throw Error('Each end must follow its start by no more than 48 hours.');
  return {name,zone,formatter:f,start:a,end:b};
 });
 if(new Set(users.map(x=>x.name)).size!==users.length)throw Error('Use a different name for each participant.');
 const a=Math.max(...users.map(x=>x.start)),b=Math.min(...users.map(x=>x.end));
 if(b<=a)return {minutes:0,startUtc:null,endUtc:null,local:[]};
 const iso=(n:number)=>new Date(n).toISOString().slice(0,16)+'Z';
 return {minutes:(b-a)/minute,startUtc:iso(a),endUtc:iso(b),local:users.map(u=>({name:u.name,zone:u.zone,start:localString(u.formatter,a),end:localString(u.formatter,b)}))};
}
