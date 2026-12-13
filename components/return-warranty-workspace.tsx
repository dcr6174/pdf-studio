'use client';

import {useRef,useState,useSyncExternalStore} from 'react';
import {CalendarDays,Download,ShieldCheck} from 'lucide-react';
import {downloadLocal} from '@/lib/download-local';
import {exportPurchaseCalendar,restorePurchaseDeadlines,upcomingPurchaseDeadlines,validatedPurchase,type DeadlineEvent,type PurchaseDeadline} from '@/lib/return-warranty-core';
import {returnWarrantyExamples,returnWarrantyExampleDate} from '@/lib/return-warranty-examples';
import './return-warranty-workspace.css';

type Example=keyof typeof returnWarrantyExamples;
const key='ps:return-warranty:1';
const blank:PurchaseDeadline={id:'',product:'',retailer:'',note:'',returnBy:'',warrantyBy:'',disposition:'open'};
const subscribe=()=>()=>{};
const currentDay=()=>{
 const date=new Date();
 return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
};
function watchDay(fn:()=>void){
 window.addEventListener('focus',fn);
 const timer=window.setInterval(fn,60_000);
 return ()=>{window.removeEventListener('focus',fn);window.clearInterval(timer);};
}
const eventId=(e:DeadlineEvent)=>e.id+':'+e.kind;
const formatKind=(e:DeadlineEvent)=>e.kind==='return'?'Return':'Warranty';
const dispositionLabels={open:'Undecided',keeping:'Keeping',returned:'Returned'} as const;
const encode=(records:PurchaseDeadline[])=>JSON.stringify({version:1,records},null,2);
const errorText=(e:unknown)=>e instanceof Error?e.message:'That action did not finish.';

export function ReturnWarrantyWorkspace({title,description}:{title:string;description:string}){
 const [records,setRecords]=useState<PurchaseDeadline[]>([]);
 const [draft,setDraft]=useState(blank);
 const itemInput=useRef<HTMLInputElement>(null);
 const [selected,setSelected]=useState<Record<string,boolean>>({});
 const [asOf,setAsOf]=useState('');
 const [remember,setRemember]=useState(false);
 const [privateLabels,setPrivateLabels]=useState(true);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [status,setStatus]=useState('');
 const [storageIssue,setStorageIssue]=useState('');
 const hydrated=useSyncExternalStore(subscribe,()=>true,()=>false);
 const deviceDay=useSyncExternalStore(watchDay,currentDay,()=>'');
 const date=asOf||deviceDay;
 let events:DeadlineEvent[]=[];
 let dateError='';
 if(date)try{events=upcomingPurchaseDeadlines(records,date);}catch(e){dateError=errorText(e);}
 const ahead=events.filter(e=>e.remaining>=0);
 const past=events.filter(e=>e.remaining<0);
 const checked=ahead.filter(e=>selected[eventId(e)]);
 const active=!hydrated||busy;
 function replaceRecords(next:PurchaseDeadline[]){
  setRecords(next);
  if(remember){
   try{window.localStorage.setItem(key,encode(next));setStorageIssue('');}
   catch{setStorageIssue('The saved copy could not update. Download a backup to keep these changes.');}
  }
 }
 function clearSelection(id:string){
  setSelected(prev=>Object.fromEntries(Object.entries(prev).filter(([key])=>!key.startsWith(id+':'))));
 }
 function recordStatus(message:string){setStatus(message);setError('');}
 function enableStorage(){
  if(remember){
   try{window.localStorage.removeItem(key);setRemember(false);setStorageIssue('');recordStatus('Saved copy removed from this browser.');}
   catch{setStorageIssue('The browser blocked access to its saved copy. Check browser storage settings.');}
   return;
  }
  try{
   const prior=window.localStorage.getItem(key);
   if(prior&&!window.confirm('Replace the saved list in this browser with the current list?'))return;
   window.localStorage.setItem(key,encode(records));setRemember(true);setStorageIssue('');recordStatus('This browser will now keep a local copy.');
  }catch{setStorageIssue('This browser is not allowing local storage. You can still download a backup.');}
 }
 function restoreSaved(){
  try{
   const raw=window.localStorage.getItem(key);
   if(!raw)throw Error('No saved list was found in this browser.');
   const next=restorePurchaseDeadlines(raw);
   if(records.length&&!window.confirm('Replace the current list with the saved local list?'))return;
   setRecords(next);setDraft(blank);setSelected({});setAsOf('');setRemember(true);setStorageIssue('');recordStatus('Saved list restored.');
  }catch(e){setStorageIssue(errorText(e));}
 }
 function save(){
  setStatus('');
  try{
   if(!draft.id&&records.length>=120)throw Error('This list can hold up to 120 purchases.');
   const next=validatedPurchase({...draft,id:draft.id||crypto.randomUUID()});
   replaceRecords([...records.filter(r=>r.id!==next.id),next]);
   clearSelection(next.id);
   setDraft(blank);recordStatus('Purchase saved to this list.');
  }catch(e){setError(errorText(e));}
 }
 function settle(id:string,disposition:PurchaseDeadline['disposition']){
  replaceRecords(records.map(r=>r.id===id?{...r,disposition}:r));
  clearSelection(id);
  setDraft(d=>d.id===id?{...d,disposition}:d);recordStatus('Item status updated.');
 }
 function drop(id:string){
  if(!window.confirm('Remove this purchase and its deadlines?'))return;
  replaceRecords(records.filter(r=>r.id!==id));clearSelection(id);if(draft.id===id)setDraft(blank);
  recordStatus('Purchase removed.');
 }
 function clear(){
  if(!window.confirm('Clear all purchases from this list and its saved copy, if enabled?'))return;
  replaceRecords([]);setDraft(blank);setSelected({});setAsOf('');recordStatus('List cleared.');
 }
 function example(which:Example){
  if(records.length&&!window.confirm('Replace this list with sample purchases?'))return;
  const list=returnWarrantyExamples[which].records.map(x=>validatedPurchase(x));
  replaceRecords(list);setDraft(blank);setSelected({});setAsOf(returnWarrantyExampleDate);recordStatus('Sample loaded. You are reviewing a fixed sample date.');
 }
 async function restoreFile(file:File){
  setBusy(true);setError('');
  try{
   if(file.size>150_000)throw Error('Choose a backup up to 150 KB.');
   const data=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
   const next=restorePurchaseDeadlines(data);
   if(records.length&&!window.confirm('Replace the current list with this backup?'))return;
   replaceRecords(next);setDraft(blank);setSelected({});setAsOf('');recordStatus('Backup restored.');
  }catch(e){setError(errorText(e));}finally{setBusy(false);}
 }
 async function take(kind:'backup'|'calendar'){
  setBusy(true);setError('');
  try{
   if(kind==='calendar'){
    const ics=await exportPurchaseCalendar(checked,new Date(),privateLabels);
    recordStatus(await downloadLocal(new Blob([ics],{type:'text/calendar;charset=utf-8'}),'purchase-deadlines-pdf-studio.ics'));
   }else{
    recordStatus(await downloadLocal(new Blob([encode(records)],{type:'application/json;charset=utf-8'}),'purchase-deadlines-backup-pdf-studio.json'));
   }
  }catch(e){setError(errorText(e));}finally{setBusy(false);}
 }
 function field<K extends keyof PurchaseDeadline>(name:K,value:PurchaseDeadline[K]){setDraft(d=>({...d,[name]:value}));}
 return <section className="rw-sheet">
  <div className="rw-hero"><CalendarDays size={27} aria-hidden="true"/><div><h1>{title}</h1><p>{description}</p></div></div>
  <div className="rw-actions"><button type="button" disabled={active} onClick={()=>example('two-deadlines')}>Try return and warranty dates</button><button type="button" disabled={active} onClick={()=>example('private-calendar')}>Try a private calendar export</button></div>
  <div className="rw-status"><p role="status">{status}</p>{error&&<p role="alert">{error}</p>}</div>
  <div className="rw-grid">
   <form className="rw-card" onSubmit={e=>{e.preventDefault();save();}}>
    <h2>{draft.id?'Edit purchase':'Add a purchase'}</h2>
    <label>Item name<input ref={itemInput} value={draft.product} maxLength={80} required disabled={active} onChange={e=>field('product',e.target.value)}/></label>
    <div className="rw-grid rw-date-fields">
     <label>Return deadline<input type="date" min="2000-01-01" max="2099-12-31" value={draft.returnBy} disabled={active} onChange={e=>field('returnBy',e.target.value)}/></label>
     <label>Warranty deadline<input type="date" min="2000-01-01" max="2099-12-31" value={draft.warrantyBy} disabled={active} onChange={e=>field('warrantyBy',e.target.value)}/></label>
    </div>
    <p>Enter at least one date shown in your paperwork. This tool does not look up deadlines.</p>
    <details><summary>Optional retailer and notes</summary>
     <label>Retailer<input value={draft.retailer} maxLength={80} disabled={active} onChange={e=>field('retailer',e.target.value)}/></label>
     <label>Private note<textarea value={draft.note} rows={2} maxLength={400} disabled={active} onChange={e=>field('note',e.target.value)}/></label>
    </details>
    <div className="rw-actions">
     <button type="submit" className="rw-primary" disabled={active}>Save purchase</button>
     {draft.id&&<button type="button" disabled={active} onClick={()=>setDraft(blank)}>Cancel edit</button>}
    </div>
   </form>
   <section className="rw-card" aria-labelledby="rw-deadlines">
    <h2 id="rw-deadlines">Upcoming deadlines</h2>
    <label>Review date<input type="date" min="2000-01-01" max="2099-12-31" value={date} disabled={active} onChange={e=>{setAsOf(e.target.value);setSelected({});}}/></label>
    {asOf&&<button type="button" disabled={active} onClick={()=>{setAsOf('');setSelected({});}}>Use today’s date</button>}
    {dateError&&<p role="alert">{dateError}</p>}
    {ahead.length>0?<ul className="rw-deadline-list">{ahead.map(e=><li key={eventId(e)}>
     <label className="rw-check"><input type="checkbox" checked={!!selected[eventId(e)]} disabled={active} onChange={event=>setSelected(s=>({...s,[eventId(e)]:event.target.checked}))}/>
      <span><strong>{e.product} · {formatKind(e)}</strong><small>{e.date} · {e.status==='today'?'Due today':e.remaining+' day'+(e.remaining===1?'':'s')+' left'}</small></span>
     </label>
    </li>)}</ul>:<p>No upcoming deadlines for this review date.</p>}
    {past.length>0&&<details><summary>Passed dates ({past.length})</summary><ul>{past.map(e=><li key={eventId(e)}>{e.product} · {formatKind(e)} · {e.date}</li>)}</ul></details>}
    <label className="rw-check"><input type="checkbox" checked={privateLabels} disabled={active} onChange={e=>setPrivateLabels(e.target.checked)}/>Hide item names in the calendar file</label>
    <button className="rw-primary" type="button" disabled={active||!checked.length} onClick={()=>void take('calendar')}><Download size={16} aria-hidden="true"/>Download selected dates (.ics)</button>
    <p>Import the file into your own calendar. The site does not add events or send reminders.</p>
   </section>
  </div>
  {records.length>0&&<section className="rw-card rw-purchases" aria-labelledby="rw-purchases"><h2 id="rw-purchases">Purchases ({records.length})</h2>
   <ul>{records.map(record=><li key={record.id}><div><strong>{record.product}</strong>{record.retailer&&<p>{record.retailer}</p>}</div>
    <label>Status for {record.product}<select value={record.disposition} disabled={active} onChange={e=>settle(record.id,e.target.value as PurchaseDeadline['disposition'])}>
     {Object.entries(dispositionLabels).map(([k,label])=><option key={k} value={k}>{label}</option>)}
    </select></label>
    <div className="rw-actions"><button type="button" aria-label={'Edit '+record.product} disabled={active} onClick={()=>{setDraft(record);requestAnimationFrame(()=>itemInput.current?.focus());}}>Edit</button><button type="button" aria-label={'Remove '+record.product} disabled={active} onClick={()=>drop(record.id)}>Remove</button></div>
   </li>)}</ul>
  </section>}
  <section className="rw-card rw-storage" aria-labelledby="rw-storage"><h2 id="rw-storage"><ShieldCheck size={17} aria-hidden="true"/>Local storage and backup</h2>
   <p>Your list is temporary unless you save it in this browser. This copy and backups are not encrypted. Calendar files never include retailer or note fields.</p>
   <div className="rw-actions">
    <button type="button" disabled={active} onClick={enableStorage}>{remember?'Turn off saved copy':'Save a copy in this browser'}</button>
    <button type="button" disabled={active} onClick={restoreSaved}>Open saved list</button>
    <button type="button" disabled={active||!records.length} onClick={()=>void take('backup')}>Download private backup</button>
    <label className="rw-pick">Restore JSON backup<input type="file" accept=".json,application/json" disabled={active} onClick={e=>{e.currentTarget.value='';}} onChange={e=>{const f=e.target.files?.[0];if(f)void restoreFile(f);}}/></label>
    <button type="button" disabled={active||!records.length} onClick={clear}>Clear list</button>
   </div>
   {storageIssue&&<p role="alert">{storageIssue}</p>}
  </section>
 </section>;
}
