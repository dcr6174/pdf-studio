'use client';

import {useEffect,useId,useRef,useState,type FormEvent} from 'react';
import {BookOpen,Download,Search,ShieldCheck,Upload} from 'lucide-react';
import {downloadLocal} from '@/lib/download-local';
import type {ChatDateOrder,ChatFilter,ChatMessage} from '@/lib/whatsapp-text-reader-core';
import './whatsapp-text-reader-workspace.css';

type ArchiveInfo={kind:'archive';format:string;entries:number;needsDateOrder:boolean;dateChoices:ChatDateOrder[];order:ChatDateOrder|null;hasUnparsedIntro:boolean;senders:string[]|null;senderCount:number|null};
type Page={kind:'page';total:number;offset:number;pageLength:number;rows:ChatMessage[]};
type Reply=ArchiveInfo|Page|{kind:'export';blob:Blob;entries:number}|{kind:'error';message:string};
type Filters={query:string;sender:string;from:string;through:string};
const blank:Filters={query:'',sender:'',from:'',through:''};
const examples=[
 {title:'Trip planning',content:'18/05/26, 19:04 - Messages and calls are end-to-end encrypted.\n18/05/26, 19:05 - అనూ: Bring the train tickets\nMeet by the east gate.\n20/05/26, 18:22 - Dev: Shared the packing list\n'},
 {title:'Date order',content:'[05/06/26, 12:01:02 AM] अमन: Paid 2 units\n[05/07/26, 12:15:09 PM] Mia: Add one item\n'},
] as const;
function failure(e:unknown){return e instanceof Error?e.message:'This text archive could not be opened.';}

export function WhatsAppTextReaderWorkspace({title,description}:{title:string;description:string}){
 const [info,setInfo]=useState<ArchiveInfo|null>(null);
 const [page,setPage]=useState<Page|null>(null);
 const [draft,setDraft]=useState<Filters>(blank),[applied,setApplied]=useState<Filters>(blank);
 const [busy,setBusy]=useState<'reading'|'filtering'|'exporting'|null>(null);
 const [error,setError]=useState(''),[status,setStatus]=useState('');
 const fileInput=useRef<HTMLInputElement>(null),results=useRef<HTMLHeadingElement>(null);
 const active=useRef<Worker|null>(null),job=useRef<AbortController|null>(null),sequence=useRef(0);
 const [openNames,setOpenNames]=useState<ReadonlySet<number>>(()=>new Set());
 const id=useId();
 const filtersValue=(opts:Filters):ChatFilter=>({...opts,sender:opts.sender.trim()||null});
 useEffect(()=>()=>{job.current?.abort();active.current?.terminate();},[]);
 function clean(){
  job.current?.abort();job.current=null;
  active.current?.terminate();active.current=null;
  setInfo(null);setPage(null);setDraft(blank);setApplied(blank);setBusy(null);setError('');setStatus('');setOpenNames(new Set());
  if(fileInput.current)fileInput.current.value='';
 }
 function call(worker:Worker,signal:AbortSignal,jobData:Record<string,unknown>):Promise<Reply>{
  const number=++sequence.current;
  signal.throwIfAborted();
  return new Promise((resolve,reject)=>{
   const dispose=()=>{
    signal.removeEventListener('abort',onAbort);worker.removeEventListener('message',onMessage);worker.removeEventListener('error',onError);
   };
   const onAbort=()=>{dispose();reject(signal.reason);};
   const onError=()=>{dispose();reject(Error('The background text reader could not start. Try reopening the .txt file.'));};
   const onMessage=(event:MessageEvent<Reply & {id:number}>)=>{
    if(event.data.id!==number)return;
    dispose();
    if(event.data.kind==='error')reject(Error(event.data.message));else resolve(event.data);
   };
   signal.addEventListener('abort',onAbort,{once:true});
   worker.addEventListener('message',onMessage);
   worker.addEventListener('error',onError,{once:true});
   try{worker.postMessage({id:number,...jobData});}catch(error){dispose();reject(error);}
  });
 }
 async function operation(kind:'reading'|'filtering'|'exporting',fn:(worker:Worker,signal:AbortSignal)=>Promise<void>){
  if(job.current||!active.current)return;
  const controller=new AbortController();job.current=controller;setBusy(kind);setError('');setStatus('');
  try{await fn(active.current,controller.signal);}
  catch(e){if(!controller.signal.aborted)setError(failure(e));}
  finally{if(job.current===controller){job.current=null;setBusy(null);}}
 }
 async function showPage(worker:Worker,signal:AbortSignal,values:Filters,offset:number,focus=false){
  const response=await call(worker,signal,{kind:'page',filters:filtersValue(values),offset});
  if(response.kind!=='page')throw Error('The results could not be opened.');
  signal.throwIfAborted();
  setPage(response);setApplied(values);setOpenNames(new Set());
  setStatus(response.total+' matching '+(response.total===1?'entry.':'entries.'));
  if(focus)requestAnimationFrame(()=>results.current?.focus());
 }
 async function open(file:File){
  clean();
  if(typeof Worker!=='function'){setError('This reader needs browser background processing. Try an updated browser.');return;}
  try{active.current=new Worker(new URL('../lib/whatsapp-text-reader.worker.ts',import.meta.url),{type:'module'});}
  catch(e){setError(failure(e));return;}
  await operation('reading',async(worker,signal)=>{
   const response=await call(worker,signal,{kind:'open',file});
   if(response.kind!=='archive')throw Error('The chat file could not be opened.');
   signal.throwIfAborted();setInfo(response);
   if(!response.needsDateOrder)await showPage(worker,signal,blank,0);
  });
 }
 function chooseOrder(order:ChatDateOrder){
  void operation('reading',async(worker,signal)=>{
   const response=await call(worker,signal,{kind:'date-order',order});
   if(response.kind!=='archive')throw Error('The selected date order could not be read.');
   signal.throwIfAborted();setInfo(response);
   await showPage(worker,signal,blank,0,true);
  });
 }
 function filter(event:FormEvent){
  event.preventDefault();
  void operation('filtering',(worker,signal)=>showPage(worker,signal,draft,0,true));
 }
 function move(offset:number){void operation('filtering',(worker,signal)=>showPage(worker,signal,applied,offset,true));}
 function exportVisible(){
  void operation('exporting',async(worker,signal)=>{
   const response=await call(worker,signal,{kind:'export',filters:filtersValue(applied)});
   if(response.kind!=='export')throw Error('The selected entries could not be saved.');
   signal.throwIfAborted();
   const receipt=await downloadLocal(response.blob,'pdf-studio-chat-selection.json');
   if(!signal.aborted)setStatus(receipt);
  });
 }
 const changed=Object.keys(draft).some(k=>draft[k as keyof Filters]!==applied[k as keyof Filters]);
 return <section className="wtr" aria-labelledby={id+'title'}>
  <header className="wtr-header">
   <p><ShieldCheck size={16} aria-hidden="true"/> Read on this device. No upload.</p>
   <h1 id={id+'title'}>{title}</h1><p>{description}</p>
   <div className="wtr-actions">
    <label className="wtr-pick"><Upload size={17} aria-hidden="true"/>{info?'Open another':'Choose chat .txt'}<input ref={fileInput} type="file" accept=".txt,text/plain" disabled={Boolean(busy)} onChange={e=>{const file=e.currentTarget.files?.[0];if(file)void open(file);}}/></label>
    {info&&!busy&&<button type="button" onClick={()=>{clean();setStatus('Chat cleared from this reader.');}}>Clear reader</button>}
    {busy==='reading'&&<button type="button" onClick={()=>{clean();setStatus('Reading canceled.');}}>Cancel reading</button>}
   </div>
   {!info&&!busy&&<div className="wtr-actions wtr-examples"><span>Or try a sample:</span>{examples.map(e=><button key={e.title} type="button" onClick={()=>void open(new File([e.content],'sample.txt',{type:'text/plain'}))}>{e.title}</button>)}</div>}
   <details><summary>How to get the text file</summary><p>In WhatsApp, export the chat without media. If it came in a ZIP, extract the .txt file first. This reader supports common numeric Android and iPhone text formats up to 8 MiB. It does not open media or restore chats into WhatsApp.</p></details>
  </header>
  {error&&<p className="wtr-error" role="alert">{error}</p>}
  <p className="wtr-status" role="status">{busy==='reading'?'Reading the file locally…':busy==='filtering'?'Finding matching entries…':busy==='exporting'?'Preparing the selected text…':status}</p>
  {info?.needsDateOrder&&<section className="wtr-card" aria-label="Choose date order">
   <h2>How are dates written in this export?</h2>
   <p>For example, 05/06 can mean 5 June or May 6. Choose the order used by the device that created the file.</p>
   <div className="wtr-actions">{info.dateChoices.includes('DMY')&&<button disabled={Boolean(busy)} type="button" onClick={()=>chooseOrder('DMY')}>Day first · 5 June</button>}{info.dateChoices.includes('MDY')&&<button disabled={Boolean(busy)} type="button" onClick={()=>chooseOrder('MDY')}>Month first · May 6</button>}</div>
  </section>}
  {info&&!info.needsDateOrder&&<div className="wtr-grid">
   <section className="wtr-card" aria-label="Find messages">
    <h2><Search size={19} aria-hidden="true"/> Find messages</h2>
    <p>{info.entries.toLocaleString('en-US')} entries · {info.order==='DMY'?'Day first':'Month first'} dates</p>
    <form onSubmit={filter}><fieldset disabled={Boolean(busy)}>
     <label>Words to find <input type="search" value={draft.query} maxLength={180} onChange={e=>setDraft({...draft,query:e.currentTarget.value})}/></label>
     <details className="wtr-advanced"><summary>Filter by sender or date</summary><label>Sender (optional) <input list={id+'names'} value={draft.sender} maxLength={96} onChange={e=>setDraft({...draft,sender:e.currentTarget.value})}/></label>
     <datalist id={id+'names'}>{info.senders?.map(s=><option key={s} value={s}/>)}</datalist>
     <div className="wtr-date"><label>From <input type="date" value={draft.from} onChange={e=>setDraft({...draft,from:e.currentTarget.value})}/></label><label>Through <input type="date" value={draft.through} onChange={e=>setDraft({...draft,through:e.currentTarget.value})}/></label></div></details>
     <div className="wtr-actions"><button type="submit" className="wtr-primary">Search chat</button><button type="button" onClick={()=>{setDraft(blank);void operation('filtering',(worker,signal)=>showPage(worker,signal,blank,0));}}>Reset filters</button></div>
    </fieldset></form>
    {info.hasUnparsedIntro&&<p>Text before the first timestamp is not included as a message.</p>}
    <p>Sender names are inferred from the text. Check the original line if a message looks out of place.</p>
   </section>
   <section className="wtr-card wtr-results" aria-label="Chat entries">
    <header className="wtr-result-header">
     <div><h2 ref={results} tabIndex={-1}><BookOpen size={19} aria-hidden="true"/> Chat entries</h2>
      {page&&<p>{page.total?((page.offset+1)+'–'+(page.offset+page.rows.length)+' of '+page.total):'No entries match.'}</p>}</div>
     <button type="button" disabled={Boolean(busy)||changed||!page?.total||page.total>5000} onClick={exportVisible}><Download size={17} aria-hidden="true"/> Download JSON</button>
    </header>
    <p>{changed?'Search with the changed filters before downloading.':page&&page.total>5000?'Narrow to 5,000 entries or fewer to download.':'The downloaded file includes the message text in these results.'}</p>
    {!!page?.rows.length&&<ol start={page.offset+1}>{page.rows.map(row=><li key={row.line}>
     <div className="wtr-message-head"><strong><bdi>{row.sender??'System or unnamed'}</bdi></strong><span>{row.date} · {row.time.slice(0,5)} · Line {row.line}</span></div>
     <p dir="auto" className="wtr-message">{row.body.length>680&&!openNames.has(row.line)?row.body.slice(0,680)+'…':row.body}</p>
     {row.body.length>680&&<button type="button" onClick={()=>setOpenNames(prior=>{const next=new Set(prior);if(next.has(row.line))next.delete(row.line);else next.add(row.line);return next;})}>{openNames.has(row.line)?'Show less':'Show full message'}</button>}
    </li>)}</ol>}
    {page&&page.total>page.pageLength&&<div className="wtr-actions">
     <button type="button" disabled={Boolean(busy)||changed||page.offset===0} onClick={()=>move(page.offset-page.pageLength)}>Previous page</button>
     <button type="button" disabled={Boolean(busy)||changed||page.offset+page.pageLength>=page.total} onClick={()=>move(page.offset+page.pageLength)}>Next page</button>
    </div>}
   </section>
  </div>}
 </section>;
}
