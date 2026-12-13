export const roommateSplitSlug='roommate-utility-split';
export type RoommateSplitInput={start:string;end:string;fixed:string;usage:string;mode:'days'|'equal';people:{name:string;from:string;to:string}[]};
const millis=86_400_000;
function day(raw:string){
 const d=Date.parse(raw+'T00:00:00Z');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(raw)||raw<'1900-01-01'||raw>'2200-12-31'||!Number.isFinite(d)||new Date(d).toISOString().slice(0,10)!==raw)throw Error('Use valid dates from 1900 to 2200.');
 return d/millis;
}
function minor(raw:string){
 const value=raw.trim()||'0',match=/^(\d{1,8})(?:\.(\d{1,2}))?$/.exec(value);
 if(!match)throw Error('Enter charges from 0 to 99,999,999.99, using a decimal point and no separators.');
 return Number(match[1])*100+Number((match[2]??'').padEnd(2,'0'));
}
export const splitMoney=(minorUnits:number)=>Math.floor(minorUnits/100)+'.'+String(minorUnits%100).padStart(2,'0');
function allocate(amount:number,weights:number[]){
 const denominator=weights.reduce((sum,n)=>sum+n,0);
 // Bounds: 12 × 366 days; each numerator is < 3.66 trillion, exactly representable.
 const shares=weights.map((weight,i)=>({i,pay:Math.floor(amount*weight/denominator),r:amount*weight%denominator}));
 const left=amount-shares.reduce((sum,row)=>sum+row.pay,0);
 for(const row of [...shares].sort((a,b)=>b.r-a.r||a.i-b.i).slice(0,left))row.pay++;
 return shares.map(row=>row.pay);
}
export function splitRoommateUtilities(input:RoommateSplitInput){
 const start=day(input.start),end=day(input.end),billDays=end-start+1;
 if(billDays<1||billDays>366)throw Error('Choose a billing period from 1 to 366 days.');
 if(input.people.length<2||input.people.length>12)throw Error('Add 2 to 12 roommates.');
 if(input.mode!=='days'&&input.mode!=='equal')throw Error('Choose how to split usage.');
 const fixed=minor(input.fixed),usage=minor(input.usage);
 if(!fixed&&!usage)throw Error('Enter at least one charge above zero.');
 const people=input.people.map((p,i)=>{
  const name=p.name.trim()||'Roommate '+(i+1);
  if(name.length>48||/[\x00-\x1f\x7f]/.test(name))throw Error('Use single-line roommate names up to 48 characters.');
  const from=p.from?day(p.from):start,to=p.to?day(p.to):end;
  if(to<from)throw Error('Roommate '+(i+1)+': last day cannot be before first day.');
  const days=Math.max(0,Math.min(end,to)-Math.max(start,from)+1);
  if(!days)throw Error('Roommate '+(i+1)+' has no days in this bill period. Remove them or check their dates.');
  return {name,days};
 });
 const fixedShares=allocate(fixed,people.map(()=>1));
 const usageShares=allocate(usage,people.map(p=>input.mode==='days'?p.days:1));
 return {billDays,total:fixed+usage,rows:people.map((p,i)=>({...p,fixed:fixedShares[i],usage:usageShares[i],total:fixedShares[i]+usageShares[i]}))};
}
export const roommateSplitExamples=[
 {label:'Mid-month move-in',input:{start:'2026-06-01',end:'2026-06-30',fixed:'60.00',usage:'180.00',mode:'days',people:[{name:'Anu',from:'',to:''},{name:'Dev',from:'2026-06-16',to:''}]}},
 {label:'Equal split with rounding',input:{start:'2026-02-26',end:'2026-03-02',fixed:'10.01',usage:'50.02',mode:'equal',people:[{name:'Meera',from:'',to:''},{name:'Ravi',from:'',to:'2026-02-28'},{name:'Sam',from:'2026-03-01',to:''}]}},
] satisfies {label:string;input:RoommateSplitInput}[];
export function roommateSplitCsv(result:ReturnType<typeof splitRoommateUtilities>,currency:string){
 const escape=(s:string)=>'"'+(/^[=+@\-\s]/.test(s)?"'":"")+s.replaceAll('"','""')+'"';
 return ['Roommate,Currency,Days in bill period,Fixed share,Usage share,Total share',...result.rows.map(p=>[escape(p.name),currency,p.days,splitMoney(p.fixed),splitMoney(p.usage),splitMoney(p.total)].join(','))].join('\r\n')+'\r\n';
}
