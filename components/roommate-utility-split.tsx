'use client';
import {useId,useState,type FormEvent} from 'react';
import {roommateSplitCsv,roommateSplitExamples,splitMoney,splitRoommateUtilities,type RoommateSplitInput} from '@/lib/roommate-utility-split';
import './roommate-utility-split.css';

const blankPerson=()=>({name:'',from:'',to:''});
const empty:RoommateSplitInput={start:'',end:'',fixed:'',usage:'',mode:'days',people:[blankPerson(),blankPerson()]};
const symbols={INR:'₹',USD:'$',EUR:'€',GBP:'£'};

export function RoommateUtilitySplit({title,description}:{title:string;description:string}){
 const id=useId();
 const [input,setInput]=useState(empty),[currency,setCurrency]=useState<keyof typeof symbols>('INR');
 const [out,setOut]=useState<ReturnType<typeof splitRoommateUtilities>|null>(null),[error,setError]=useState('');
 const money=(n:number)=>symbols[currency]+splitMoney(n);
 const update=(next:RoommateSplitInput)=>{setInput(next);setOut(null);setError('');};
 const personEdit=(index:number,key:'name'|'from'|'to',value:string)=>update({...input,people:input.people.map((p,i)=>i===index?{...p,[key]:value}:p)});
 function run(e:FormEvent){
  e.preventDefault();setError('');setOut(null);
  try{setOut(splitRoommateUtilities(input));}catch(ex){setError(ex instanceof Error?ex.message:'Check the amounts and dates.');}
 }
 function download(){
  if(!out)return;
  const url=URL.createObjectURL(new Blob([roommateSplitCsv(out,currency)],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='roommate-utility-split.csv';link.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <div className="roommate-split">
  <header className="roommate-intro"><span>HOUSEHOLD · PRIVATE CALCULATOR</span><h1>{title}</h1><p>{description}</p></header>
  <div className="roommate-samples"><strong>Try an example</strong>{roommateSplitExamples.map(s=><button type="button" key={s.label} onClick={()=>update(s.input)}>{s.label}</button>)}</div>
  <form onSubmit={run} className="roommate-form">
   <section className="roommate-card" aria-labelledby={id+'bill'}>
    <h2 id={id+'bill'}>1. Enter the bill</h2>
    <p>Use the service dates on the bill. First and last days both count.</p>
    <div className="roommate-fields">
     <label>Bill starts<input type="date" required value={input.start} onChange={e=>update({...input,start:e.target.value})}/></label>
     <label>Bill ends<input type="date" required value={input.end} onChange={e=>update({...input,end:e.target.value})}/></label>
     <label>Fixed charges<input inputMode="decimal" maxLength={14} value={input.fixed} placeholder="0.00" onChange={e=>update({...input,fixed:e.target.value})}/></label>
     <label>Usage charges<input inputMode="decimal" maxLength={14} value={input.usage} placeholder="0.00" onChange={e=>update({...input,usage:e.target.value})}/></label>
     <label>Currency (display only)<select value={currency} onChange={e=>setCurrency(e.target.value as keyof typeof symbols)}><option value="INR">INR (₹)</option><option value="USD">USD ($)</option><option value="EUR">EUR (€)</option><option value="GBP">GBP (£)</option></select></label>
    </div>
    <p>Fixed charges are always split evenly. Enter a fixed plan fee there, and metered charges under Usage.</p>
   </section>
   <section className="roommate-card" aria-labelledby={id+'people'}>
    <h2 id={id+'people'}>2. Add roommates</h2>
    <p>Leave a roommate’s date blank if they were there at the start or end of the bill. Enter only one continuous stay per person.</p>
    {input.people.map((p,i)=><fieldset key={i} className="roommate-person">
     <legend>Roommate {i+1}</legend>
     <div className="roommate-fields">
      <label>Name (optional)<input maxLength={48} value={p.name} placeholder={'Roommate '+(i+1)} onChange={e=>personEdit(i,'name',e.target.value)}/></label>
      <label>First day (optional)<input type="date" value={p.from} onChange={e=>personEdit(i,'from',e.target.value)}/></label>
      <label>Last day (optional)<input type="date" value={p.to} onChange={e=>personEdit(i,'to',e.target.value)}/></label>
     </div>
     {input.people.length>2&&<button type="button" onClick={()=>update({...input,people:input.people.filter((_,j)=>j!==i)})} aria-label={'Remove roommate '+(i+1)}>Remove</button>}
    </fieldset>)}
    <button type="button" disabled={input.people.length===12} onClick={()=>update({...input,people:[...input.people,blankPerson()]})}>+ Add roommate</button>
   </section>
   <section className="roommate-card" aria-labelledby={id+'method'}>
    <h2 id={id+'method'}>3. Choose how to split usage</h2>
    <label className="roommate-option"><input type="radio" name={id+'mode'} checked={input.mode==='days'} onChange={()=>update({...input,mode:'days'})}/> <span><strong>By days stayed</strong><small>Each person pays in proportion to their days in the bill period. This estimates usage, not actual consumption.</small></span></label>
    <label className="roommate-option"><input type="radio" name={id+'mode'} checked={input.mode==='equal'} onChange={()=>update({...input,mode:'equal'})}/> <span><strong>Evenly</strong><small>Everyone listed pays the same usage share, regardless of days, apart from rounding.</small></span></label>
    <button className="roommate-main" type="submit">Calculate split</button>
    {error&&<p role="alert" className="roommate-error">{error}</p>}
   </section>
  </form>
  <div aria-live="polite" aria-atomic="true">{out&&<section className="roommate-card roommate-result" aria-labelledby={id+'out'}>
   <div className="roommate-result-heading"><div><h2 id={id+'out'}>Who pays what</h2><p>{out.billDays} bill days · {money(out.total)} total</p></div><button type="button" onClick={download}>Download CSV</button></div>
   <ul>{out.rows.map((p,i)=><li key={i}><strong>{p.name}</strong><span>{p.days} {p.days===1?'day':'days'}</span><strong>{money(p.total)}</strong><small>Fixed {money(p.fixed)} · Usage {money(p.usage)}</small></li>)}</ul>
   <p>Each charge is rounded separately. Leftover cents or paise go to the largest fractional shares first; ties follow the list order. The shares add up to the bill.</p>
  </section>}</div>
  <p className="roommate-private">No uploads. This calculator keeps names and bill amounts in this tab only.</p>
 </div>;
}
