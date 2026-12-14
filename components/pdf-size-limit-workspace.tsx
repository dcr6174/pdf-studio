'use client';

import {useEffect,useRef,useState,type FormEvent} from 'react';
import {Archive,CheckCircle2,FileText,LockKeyhole,Upload} from 'lucide-react';
import {downloadLocal} from '@/lib/download-local';
import {pdfSizeLimit,sizeLimitBytes,sizeLimitExamples,type PdfSizeEvent,type PdfSizeResult,type PdfSizeUnit,type SizeLimitExample} from '@/lib/pdf-size-limit-settings';
import styles from './pdf-size-limit.module.css';

const bytes=(n:number)=>n.toLocaleString('en-US');
type Job={worker:Worker;timer:number};

export function PdfSizeLimitWorkspace({title,description}:{title:string;description:string}){
 const [input,setInput]=useState<File|SizeLimitExample|null>(null);
 const [amount,setAmount]=useState('5');
 const [unit,setUnit]=useState<PdfSizeUnit>('MiB');
 const [running,setRunning]=useState(false);
 const [saving,setSaving]=useState(false);
 const [progress,setProgress]=useState<{done:number;total:number}|null>(null);
 const [report,setReport]=useState<PdfSizeResult|null>(null);
 const [error,setError]=useState('');
 const [announcement,setAnnouncement]=useState('');
 const [hovered,setHovered]=useState(false);
 const job=useRef<Job|null>(null);
 const picker=useRef<HTMLInputElement>(null);
 const submit=useRef<HTMLButtonElement>(null);
 const revision=useRef(0);

 function stop(){
  if(!job.current)return;
  job.current.worker.terminate();
  window.clearTimeout(job.current.timer);
  job.current=null;
 }
 useEffect(()=>()=>{stop();revision.current++;},[]);
 function discard(){
  stop();revision.current++;setRunning(false);setSaving(false);setReport(null);setError('');setAnnouncement('');setProgress(null);
 }
 function choose(files:FileList|null){
  if(!files?.length)return;
  discard();
  setInput(null);
  if(files.length!==1){setError('Choose one PDF at a time.');return;}
  const file=files[0];
  if(!file.size||file.size>pdfSizeLimit.input){setError('Choose a non-empty PDF up to 48 MiB.');return;}
  if(!/\.pdf$/i.test(file.name)&&file.type!=='application/pdf'){setError('Choose a PDF file.');return;}
  setInput(file);
 }
 function sample(example:SizeLimitExample){
  discard();
  setInput(example);setAmount(sizeLimitExamples[example].limit);setUnit(sizeLimitExamples[example].unit);
  if(picker.current)picker.current.value='';
  setAnnouncement('Example ready. Choose Check PDF parts.');
 }
 function clear(){
  discard();setInput(null);
  if(picker.current){picker.current.value='';picker.current.focus();}
  setAnnouncement('PDF removed.');
 }
 function cancel(){
  discard();setAnnouncement('Check cancelled. The PDF is still selected.');
  window.requestAnimationFrame(()=>submit.current?.focus());
 }
 function check(e:FormEvent){
  e.preventDefault();
  if(running||saving)return;
  discard();
  if(!input){setError('Choose a PDF or load an example first.');picker.current?.focus();return;}
  let cap:number;
  try{cap=sizeLimitBytes(amount,unit);}catch(e){setError(e instanceof Error?e.message:'Check the limit.');return;}
  try{
   const worker=new Worker(new URL('../lib/pdf-size-limit.worker.ts',import.meta.url),{type:'module'});
   const finish=(message:string)=>{
    if(worker!==job.current?.worker)return;
    stop();setRunning(false);setProgress(null);setError(message);
   };
   const timer=window.setTimeout(()=>finish('The PDF took too long to check. Try fewer pages or a higher limit.'),pdfSizeLimit.timeout);
   job.current={worker,timer};
   worker.onerror=()=>finish('The local PDF worker could not run. Try reopening the tool in a current browser.');
   worker.onmessageerror=()=>finish('The browser could not read the split result. Try a smaller source PDF.');
   worker.onmessage=({data}:MessageEvent<PdfSizeEvent>)=>{
    if(worker!==job.current?.worker)return;
    if(data.type==='progress'){setProgress({done:data.done,total:data.total});return;}
    if(data.type==='error'){finish(data.message);return;}
    stop();setRunning(false);setProgress(null);setReport(data.result);
    const count=data.result.parts.length;
    setAnnouncement(count===1?'One PDF fits. The ZIP is ready.':count+' PDFs fit. The ZIP is ready.');
   };
   setRunning(true);
   worker.postMessage({input,cap});
  }catch{stop();setRunning(false);setError('This browser could not start the local PDF worker.');}
 }
 async function save(){
  if(!report||saving)return;
  const id=revision.current;
  setSaving(true);setError('');
  try{
   const status=await downloadLocal(new Blob([report.archive],{type:'application/zip'}),'pdf-studio-size-limited-pdfs.zip');
   if(id===revision.current)setAnnouncement(status);
  }catch{
   if(id===revision.current)setError('The ZIP did not download. Try again.');
  }finally{if(id===revision.current)setSaving(false);}
 }
 const filename=input===null?'':typeof input==='string'?sizeLimitExamples[input].name:input.name;
 return <section className={styles.workspace} aria-label={title}>
  <header className={styles.header}>
   <p className={styles.kicker}><LockKeyhole size={15} aria-hidden='true'/> LOCAL PDF TOOL</p>
   <h1>{title}</h1><p>{description}</p>
  </header>
  <div className={styles.layout}>
   <form className={styles.panel} onSubmit={check} noValidate>
    <h2>1. Choose a PDF</h2>
    <div className={styles.drop} data-hover={hovered}
     onDragOver={e=>{e.preventDefault();setHovered(true);}}
     onDragLeave={()=>setHovered(false)}
     onDrop={e=>{e.preventDefault();setHovered(false);choose(e.dataTransfer.files);}}>
     <Upload size={23} aria-hidden='true'/>
     <input className={styles.picker} id='size-limit-file' ref={picker} type='file' accept='.pdf,application/pdf' onChange={e=>{choose(e.currentTarget.files);e.currentTarget.value='';}}/>
     <label className={styles.choose} htmlFor='size-limit-file'>{input?'Choose another PDF':'Choose PDF'}</label>
     <p className={styles.hint}>Or drop one here · Up to 48 MiB and 40 pages</p>
    </div>
    {filename&&<div className={styles.source}><FileText size={18} aria-hidden='true'/><span>{filename}</span><button type='button' onClick={clear}>Remove</button></div>}
    <h2>2. Set the limit per PDF</h2>
    <div className={styles.fields}>
     <label htmlFor='size-limit-amount'>Maximum size<input id='size-limit-amount' aria-describedby='size-limit-units' type='text' inputMode='decimal' maxLength={12} value={amount} onChange={e=>{discard();setAmount(e.target.value);}}/></label>
     <label htmlFor='size-limit-unit'>Unit<select aria-describedby='size-limit-units' id='size-limit-unit' value={unit} onChange={e=>{discard();setUnit(e.target.value as PdfSizeUnit);}}>
      <option value='KB'>KB</option><option value='MiB'>MiB</option>
     </select></label>
    </div>
    <p className={styles.hint} id='size-limit-units'>1 KB = 1,000 bytes. 1 MiB = 1,048,576 bytes. If your limit says 5 MB (decimal), use 5,000 KB.</p>
    {error&&<p className={styles.error} role='alert'>{error}</p>}
    <div className={styles.actions}>
     <button type='submit' ref={submit} className={styles.primary} disabled={running||saving}>Check PDF parts</button>
     {running&&<button type='button' onClick={cancel}>Cancel check</button>}
     {report&&<a href='#size-limit-review'>Review PDF parts</a>}
    </div>
    <div className={styles.actions}>
     <button type='button' onClick={()=>sample('packet')}>Try split example</button>
     <button type='button' onClick={()=>sample('large-page')}>Try oversized page</button>
    </div>
   </form>
   <section className={styles.panel} aria-labelledby='size-limit-review'>
    <h2 id='size-limit-review'>3. Review and download</h2>
    <div className={styles.feedback}>
     {running&&<p role='status'>{progress?'Checked '+progress.done+' of '+progress.total+' pages…':'Reading the PDF on this device…'}</p>}
     <p className={styles.status} role='status'>{announcement}</p>
    </div>
    {report?<><p className={styles.ready}><CheckCircle2 size={19} aria-hidden='true'/> {report.parts.length} {report.parts.length===1?'PDF':'PDFs'} · {report.pages} {report.pages===1?'page':'pages'} · Cap {bytes(report.cap)} bytes each</p>
     <ol className={styles.parts} aria-label='PDF parts and actual file sizes'>{report.parts.map((part,i)=>
      <li key={part.name}><span><strong>Part {i+1}</strong><small>{part.start===part.end?'Page '+part.start:'Pages '+part.start+'–'+part.end}</small></span><span>{bytes(part.bytes)} bytes</span></li>)}</ol>
     <button className={styles.primary} type='button' onClick={save} disabled={saving}><Archive size={18} aria-hidden='true'/> {saving?'Preparing download…':'Download PDFs as ZIP'}</button>
     <p className={styles.hint}>Extract the ZIP first. The cap applies to each PDF inside it.</p>
    </>:<p className={styles.hint}>Exact file sizes and page ranges will appear here. No partial download is offered if a page cannot fit.</p>}
    <details><summary>What can I split?</summary><p className={styles.hint}>Plain page PDFs only. Pages stay whole and in order. No compression is applied to the page content. Bookmarks, source metadata and custom page labels are not carried over. Passwords, forms, signatures, annotations, attachments, named destinations, tagged PDFs and layers are not supported. Check the output before submitting it.</p></details>
   </section>
  </div>
 </section>;
}
