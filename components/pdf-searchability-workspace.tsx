'use client';

import {Download,FileSearch,LockKeyhole} from 'lucide-react';
import {useEffect,useRef,useState} from 'react';
import Link from '@/components/browser-link';
import {downloadLocal} from '@/lib/download-local';
import {auditPdfSearchability,coverageLabel,reviewPages,searchabilityCsv,searchabilitySample,type CoverageRow,type TextCoverage} from '@/lib/pdf-searchability';
import './pdf-searchability-workspace.css';

export function PdfSearchabilityWorkspace({title,description}:{title:string;description:string}){
 const picker=useRef<HTMLInputElement>(null),active=useRef<AbortController|null>(null);
 const [rows,setRows]=useState<CoverageRow[]>([]),[filter,setFilter]=useState<'review'|'all'>('review');
 const [working,setWorking]=useState(false),[error,setError]=useState(''),[note,setNote]=useState('');
 const [progress,setProgress]=useState({done:0,total:0});
 useEffect(()=>()=>active.current?.abort(),[]);
 async function run(file?:File){
  active.current?.abort();const task=new AbortController();active.current=task;
  setRows([]);setError('');setNote('');setProgress({done:0,total:0});setWorking(true);setFilter('review');
  try{
   const source=file??await searchabilitySample();
   const output=await auditPdfSearchability(source,task.signal,(done,total)=>{if(active.current===task)setProgress({done,total});});
   if(active.current===task){setRows(output);setNote(output.length===1?'1 page checked.':output.length+' pages checked.');}
  }catch(cause){if(active.current===task&&!task.signal.aborted)setError(cause instanceof Error?cause.message:'Could not check this PDF.');}
  finally{if(active.current===task){active.current=null;setWorking(false);}}
 }
 function reset(message=''){
  active.current?.abort();active.current=null;setWorking(false);setError('');setRows([]);setProgress({done:0,total:0});setNote(message);
 }
 async function save(){
  if(!rows.length)return;
  try{setNote(await downloadLocal(new Blob([searchabilityCsv(rows)],{type:'text/csv;charset=utf-8'}),'pdf-studio-searchability-report.csv'));}
  catch{setError('Could not start the download.');}
 }
 const tally=rows.reduce((sum,row)=>{sum[row.status]++;return sum;},{none:0,little:0,found:0});
 const flagged=reviewPages(rows),visible=filter==='review'?rows.filter(r=>r.status!=='found'):rows;
 return <section className="searchability-workspace">
  <div className="searchability-heading"><FileSearch aria-hidden="true"/><div><h1>{title}</h1><p>{description}</p></div></div>
  <div className="searchability-card">
   <h2>Choose a PDF to check</h2>
   <div className="searchability-actions">
    <button type="button" className="searchability-primary" onClick={()=>picker.current?.click()}>Choose PDF</button>
    <input ref={picker} type="file" hidden accept=".pdf,application/pdf" onChange={event=>{const file=event.currentTarget.files?.[0];event.currentTarget.value='';if(file)void run(file);}}/>
    {working?<button type="button" onClick={()=>reset('Check stopped.')}>Stop</button>:<button type="button" onClick={()=>void run()}>Try sample</button>}
    {!working&&rows.length>0&&<button type="button" onClick={()=>reset()}>Clear report</button>}
   </div>
   <p>Up to 120 pages or 32 MB. The original stays unchanged.</p>
   {working&&<div className="searchability-progress"><p>{progress.total?'Checking page '+progress.done+' of '+progress.total+'…':'Opening PDF…'}</p><progress aria-label="Pages checked" max={progress.total||1} value={progress.total?progress.done:undefined}/></div>}
   {error&&<p role="alert">{error}</p>}
   <p role="status">{note}</p>
  </div>
  {!!rows.length&&<section className="searchability-card searchability-results" aria-labelledby="searchability-results-title">
   <h2 id="searchability-results-title">Searchability report</h2>
   <div className="searchability-counts">{(['none','little','found'] as TextCoverage[]).map(s=><div key={s}><strong>{tally[s]}</strong><span>{coverageLabel[s]}</span></div>)}</div>
   <p className="searchability-flagged">Pages to review: <strong>{flagged||'None flagged'}</strong></p>
   <div className="searchability-actions">
    <button type="button" aria-pressed={filter==='review'} onClick={()=>setFilter('review')}>Needs review ({tally.none+tally.little})</button>
    <button type="button" aria-pressed={filter==='all'} onClick={()=>setFilter('all')}>All pages ({rows.length})</button>
   </div>
   {visible.length?<div className="searchability-table" tabIndex={0} role="region" aria-label="Page-by-page text counts"><table><thead><tr><th scope="col">Page</th><th scope="col">Letters or digits</th><th scope="col">Status</th></tr></thead><tbody>{visible.map(r=><tr key={r.page}><th scope="row">{r.page}</th><td>{r.characters}</td><td>{coverageLabel[r.status]}</td></tr>)}</tbody></table></div>:<p>No pages in this view.</p>}
   <p>Fewer than 32 letters or digits counts as little text. A blank page, picture, or outlined lettering may show no text. This checks extractable text, not recognition accuracy.</p>
   <div className="searchability-actions"><button type="button" onClick={()=>void save()}><Download size={16} aria-hidden="true"/>Download CSV report</button><Link href="/tools/ocr-pdf">Open OCR PDF</Link></div>
  </section>}
  <p className="searchability-private"><LockKeyhole size={15} aria-hidden="true"/>Checked on your device. The report contains counts, not your PDF text.</p>
 </section>;
}
