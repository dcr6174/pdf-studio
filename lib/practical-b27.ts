export const practicalB27Slugs=['cron-expression-preview','lap-stopwatch','css-spacing-scale'] as const;
export type PracticalB27=(typeof practicalB27Slugs)[number];
export const isPracticalB27=(slug:string):slug is PracticalB27=>practicalB27Slugs.some(s=>s===slug);
const bound=(s:string,min:number,max:number,label:string)=>{
 if(!/^\d{1,4}$/.test(s)||Number(s)<min||Number(s)>max)throw Error(label+' must be a whole number from '+min+' to '+max+'.');
 return Number(s);
};
function field(s:string,min:number,max:number,label:string,sunday=false){
 const values=new Set<number>(),parts=s.split(',');
 if(parts.length>60||parts.length>1&&s.includes('*'))throw Error('Check the '+label+' field. Use the wildcard by itself or with one step.');
 for(const part of parts){
  const m=/^(\*|\d{1,2}(?:-\d{1,2})?)(?:\/(\d{1,2}))?$/.exec(part);
  if(!m||m[2]&&m[1]!=='*'&&!m[1].includes('-'))throw Error('Use a number, range, list, or wildcard with an optional step in '+label+'.');
  const [a,b]=m[1]==='*'?[min,max]:m[1].split('-').map(Number);
  const end=b??a,step=m[2]?Number(m[2]):1;
  if(a<min||a>max||end<a||end>max||step<1||step>max-min+1)throw Error('Check bounds and step in the '+label+' field.');
  for(let n=a;n<=end;n+=step)values.add(sunday&&n===7?0:n);
 }
 return {values:[...values].sort((a,b)=>a-b),star:s.startsWith('*')};
}
const minuteMs=60_000,dayMs=86_400_000;
export function cronPreview(expr:string,after:string,n:string){
 if(expr.length>180)throw Error('Use at most 180 characters.');
 const fields=expr.trim().split(/[ \t]+/);
 if(fields.length!==5)throw Error('Use exactly five fields: minute, hour, day of month, month, weekday.');
 const limits=[[0,59,'minute'],[0,23,'hour'],[1,31,'day of month'],[1,12,'month'],[0,7,'weekday']] as const;
 const [mi,h,dm,mo,dw]=limits.map(([min,max,label],i)=>field(fields[i],min,max,label,i===4));
 if(!/^20\d\d-\d\d-\d\dT\d\d:\d\d$/.test(after))throw Error('Enter a UTC date and minute from 2000 to 2099.');
 const t=new Date(after+':00Z');
 if(!Number.isFinite(t.valueOf())||t.toISOString().slice(0,16)!==after)throw Error('Enter a valid UTC date and minute.');
 const count=bound(n,1,20,'Run count'),runs:string[]=[];
 const midnight=Date.UTC(t.getUTCFullYear(),t.getUTCMonth(),t.getUTCDate()),end=t.valueOf()+366*dayMs;
 for(let day=midnight;day<=end&&runs.length<count;day+=dayMs){
  const date=new Date(day);
  if(!mo.values.includes(date.getUTCMonth()+1))continue;
  const m=dm.values.includes(date.getUTCDate()),w=dw.values.includes(date.getUTCDay());
  if(!(dm.star||dw.star?m&&w:m||w))continue;
  for(const hr of h.values)for(const mn of mi.values){
   const at=day+(hr*60+mn)*minuteMs;
   if(at>t.valueOf()&&at<=end&&runs.length<count)runs.push(new Date(at).toISOString().replace('.000Z','Z'));
  }
 }
 return runs;
}
export const newWatch={total:0,started:null as number|null,laps:[] as number[]};
export type LapWatch=typeof newWatch;
const maxMs=100*60*60*1000;
export const elapsedWatch=(s:LapWatch,at:number)=>Math.min(maxMs,s.total+(s.started===null?0:Math.max(0,Math.floor(at-s.started))));
export function tickWatch(s:LapWatch,at:number,action:'start'|'pause'|'lap'|'reset'):LapWatch{
 if(action==='reset')return newWatch;
 if(action==='start'&&s.started===null&&s.total<maxMs)return {...s,started:at};
 if(action==='pause'&&s.started!==null)return {...s,started:null,total:elapsedWatch(s,at)};
 if(action==='lap'&&s.started!==null&&s.laps.length<100){
  const total=elapsedWatch(s,at);
  if(total>(s.laps.at(-1)??0))return {...s,laps:[...s.laps,total]};
 }
 return s;
}
export const formatWatch=(ms:number)=>[Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':')+'.'+String(ms%1000).padStart(3,'0');
export const lapsCsv=(laps:number[])=>'lap,split_ms,elapsed_ms\n'+laps.map((n,i)=>[i+1,n-(laps[i-1]??0),n].join(',')+'\n').join('');
export function spacingScale(step:string,root:string,list:string){
 const gap=bound(step,1,64,'Base increment'),font=bound(root,8,40,'Root font size');
 if(list.length>120)throw Error('Use a shorter multipliers list.');
 const input=list.trim().split(/[ ,\t]+/);
 if(input.length>16||!input[0])throw Error('Use 1 to 16 multipliers.');
 const values=input.map(s=>bound(s,0,32,'Each multiplier'));
 if(new Set(values).size!==values.length)throw Error('Use each multiplier only once.');
 return values.sort((a,b)=>a-b).map(multiplier=>{const px=multiplier*gap;return {multiplier,px,rem:String(Number((px/font).toFixed(6)))};});
}
export function spacingCss(rows:ReturnType<typeof spacingScale>){
 return ':root {\n'+rows.map(({multiplier,px,rem})=>'  --space-'+multiplier+': '+rem+'rem; /* '+px+'px at the chosen root */').join('\n')+'\n}\n';
}
export function stopwatchLapSample(raw:string){
 if(raw.length>1200)throw Error('Use at most 100 cumulative lap times in milliseconds.');
 const text=raw.trim().split(/[ \t\n]+/);
 if(!text[0]||text.length>100)throw Error('Enter 1 to 100 cumulative lap times in milliseconds.');
 const points=text.map(x=>/^\d{1,9}$/.test(x)?Number(x):NaN);
 if(points.some((p,i)=>!Number.isInteger(p)||p<1||p>maxMs||p<=(points[i-1]??0)))throw Error('Lap times must be increasing whole milliseconds up to 100 hours.');
 return lapsCsv(points);
}
