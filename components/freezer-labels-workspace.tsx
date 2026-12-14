'use client';

import {useEffect,useRef,useState} from 'react';
import {Download,Plus,ShieldCheck,Snowflake} from 'lucide-react';
import {downloadLocal} from '@/lib/download-local';
import {blankFreezerLabel,freezerLabelsSample,LABEL_PAPERS,LABELS_PER_SHEET,MAX_LABEL_ROWS,MAX_LABELS,prepareFreezerLabels,type FreezerDraft,type LabelPaper} from '@/lib/freezer-labels';
import './freezer-labels-workspace.css';

type Row=FreezerDraft & {id:number};
export function FreezerLabelsWorkspace({title,description}:{title:string;description:string}){
 const [rows,setRows]=useState<Row[]>([{...blankFreezerLabel(),id:1}]);
 const [paper,setPaper]=useState<LabelPaper>('a4');
 const [sheet,setSheet]=useState(0);
 const [focusId,setFocusId]=useState<number|null>(null);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 const [exportError,setExportError]=useState('');
 const [undo,setUndo]=useState<{rows:Row[]; paper:LabelPaper}|null>(null);
 const next=useRef(2);
 const request=useRef<AbortController|null>(null);
 const form=useRef<HTMLFormElement>(null);
 const result=prepareFreezerLabels(rows);
 const invalid=Object.keys(result.errors).length>0;
 const page=Math.min(sheet,Math.max(0,result.sheets-1));
 const first=page*LABELS_PER_SHEET;
 const labels=result.labels.slice(first,first+LABELS_PER_SHEET);
 const dirty=rows.length>1||rows.some(r=>r.name||r.packed||r.useFirst||r.note||r.copies!=='1');
 useEffect(()=>{
  if(focusId!==null)form.current?.querySelector<HTMLInputElement>('#fz-name-'+focusId)?.focus();
 },[focusId]);
 useEffect(()=>()=>request.current?.abort(),[]);
 function edit(id:number,key:keyof FreezerDraft,value:string){
  setRows(current=>current.map(r=>r.id===id?{...r,[key]:value}:r));
  setUndo(null);
  setMessage('');setExportError('');
 }
 function replace(drafts:readonly FreezerDraft[],nextPaper=paper){
  if(dirty)setUndo({rows,paper});
  const replacement=drafts.map(r=>({...r,id:next.current++}));
  setRows(replacement);setPaper(nextPaper);setSheet(0);setFocusId(replacement[0].id);
  setExportError('');setMessage('');
 }
 function add(){
  if(rows.length>=MAX_LABEL_ROWS)return;
  const id=next.current++;
  setRows(current=>[...current,{...blankFreezerLabel(),id}]);setFocusId(id);
  setMessage('');setExportError('');setUndo(null);
 }
 function remove(id:number){
  setUndo({rows,paper});setMessage('Label row removed.');setExportError('');
  const remaining=rows.filter(r=>r.id!==id);
  setRows(remaining);setFocusId(remaining[Math.min(remaining.length-1,rows.findIndex(r=>r.id===id))]?.id??null);
 }
 async function exportPdf(){
  if(request.current||invalid||result.overflow||!result.labels.length)return;
  const job=new AbortController();
  request.current=job;setBusy(true);setMessage('');setExportError('');
  try{
   const {makeFreezerLabelsPdf}=await import('@/lib/freezer-labels-pdf');
   const pdf=await makeFreezerLabelsPdf(result.labels,paper,job.signal);
   if(job.signal.aborted)return;
   const status=await downloadLocal(new Blob([Uint8Array.from(pdf)],{type:'application/pdf'}),'pdf-studio-freezer-labels.pdf');
   if(!job.signal.aborted)setMessage(status);
  }catch(e){
   if(!job.signal.aborted)setExportError(e instanceof Error?e.message:'The PDF could not be made. Try again.');
  }finally{
   if(request.current===job){request.current=null;setBusy(false);}
  }
 }
 return <section className="fz-workspace" aria-label={title}>
  <div className="fz-header">
   <span className="fz-icon"><Snowflake aria-hidden="true" size={23}/></span>
   <div><h1>{title}</h1><p>{description}</p></div>
  </div>
  <div className="fz-grid">
   <form ref={form} className="fz-panel" onSubmit={e=>e.preventDefault()}>
    <div className="fz-title"><h2>Label details</h2><button className="fz-soft" type="button" disabled={busy} onClick={()=>replace(freezerLabelsSample,'a4')}>Try sample</button></div>
    {rows.map((r,i)=>{
      const error=result.errors[i];
      return <fieldset key={r.id} className="fz-row" disabled={busy} aria-describedby={error?'fz-error-'+r.id:undefined}>
       <legend>Food {i+1}</legend>
       <div className="fz-fields">
        <label className="fz-wide">Food name<input id={'fz-name-'+r.id} value={r.name} maxLength={96} placeholder="e.g. Tomato soup" onChange={e=>edit(r.id,'name',e.target.value)}/></label>
        <label>Packed on<input type="date" min="1900-01-01" max="2199-12-31" value={r.packed} onChange={e=>edit(r.id,'packed',e.target.value)}/></label>
        <label>Copies<input type="number" inputMode="numeric" min={1} max={24} value={r.copies} onChange={e=>edit(r.id,'copies',e.target.value)}/></label>
       </div>
       <details className="fz-optional" open={Boolean(r.note||r.useFirst)||undefined}>
        <summary>Use-first date and note <span>(optional)</span></summary>
        <div className="fz-fields fz-optional-fields">
         <label>Use first<input type="date" min="1900-01-01" max="2199-12-31" value={r.useFirst} onChange={e=>edit(r.id,'useFirst',e.target.value)}/></label>
         <label>Note<input value={r.note} maxLength={96} placeholder="e.g. 2 portions" onChange={e=>edit(r.id,'note',e.target.value)}/></label>
        </div>
       </details>
       {error&&<p className="fz-error" id={'fz-error-'+r.id}>{error}</p>}
       {rows.length>1&&<button className="fz-soft fz-remove" type="button" aria-label={`Remove food ${i+1}`} onClick={()=>remove(r.id)}>Remove</button>}
      </fieldset>;
    })}
    <div className="fz-actions">
     <button className="fz-soft" type="button" disabled={busy||rows.length>=MAX_LABEL_ROWS} onClick={add}><Plus size={17} aria-hidden="true"/> Add food</button>
     <button className="fz-soft" type="button" disabled={busy||!dirty} onClick={()=>replace([blankFreezerLabel()],'a4')}>Clear</button>
     {undo&&<button className="fz-soft" type="button" disabled={busy} onClick={()=>{setRows(undo.rows);setPaper(undo.paper);setSheet(0);setUndo(null);setMessage('Previous labels restored.');}}>Undo</button>}
    </div>
   </form>
   <aside className="fz-panel fz-preview" aria-labelledby="fz-preview-title">
    <div className="fz-title"><h2 id="fz-preview-title">Print preview</h2><label className="fz-paper">Paper size<select value={paper} disabled={busy} onChange={e=>{setPaper(e.target.value as LabelPaper);setUndo(null);setMessage('');setExportError('');}}><option value="a4">A4</option><option value="letter">US Letter</option></select></label></div>
    {result.labels.length>0&&<p className="fz-count">{result.labels.length} {result.labels.length===1?'label':'labels'} · {result.sheets} {result.sheets===1?'sheet':'sheets'}</p>}
    {result.overflow&&<p className="fz-error" role="alert">Reduce the number of copies to {MAX_LABELS} labels or fewer.</p>}
    {invalid&&result.labels.length>0&&<p className="fz-hint">Finish or remove incomplete rows before downloading.</p>}
    <button type="button" className="fz-primary" disabled={busy||invalid||result.overflow||!result.labels.length} onClick={()=>void exportPdf()}><Download size={18} aria-hidden="true"/>{busy?'Preparing PDF…':'Download label PDF'}</button>
    {busy&&<button type="button" className="fz-soft" onClick={()=>{request.current?.abort();setMessage('Export canceled.');}}>Cancel export</button>}
    {exportError&&<p className="fz-error" role="alert">{exportError}</p>}
    {message&&<p className="fz-message" role="status">{message}</p>}
    {!result.labels.length?<div className="fz-empty"><Snowflake size={27} aria-hidden="true"/><p>Enter a food name and packed date, or try the sample, to see your labels.</p></div>:<>
     <ol className="fz-label-list" start={first+1} aria-label={`Labels on sheet ${page+1}`}>
      {labels.map((l,i)=><li className="fz-tag" key={i}><strong dir="auto">{l.name}</strong><span>Packed {l.packed}</span>{l.useFirst&&<span>Use first {l.useFirst}</span>}{l.note&&<span dir="auto">{l.note}</span>}</li>)}
     </ol>
     {result.sheets>1&&<div className="fz-pagination"><button type="button" className="fz-soft" disabled={page===0} onClick={()=>setSheet(page-1)}>Previous</button><span>Sheet {page+1} of {result.sheets}</span><button type="button" className="fz-soft" disabled={page+1===result.sheets} onClick={()=>setSheet(page+1)}>Next</button></div>}
    </>}
    <p className="fz-hint">{LABEL_PAPERS[paper].name} · 88 × 34 mm cut-out labels. Print at Actual size (100%). Use only dates you choose, not storage advice.</p>
   </aside>
  </div>
  <p className="fz-private"><ShieldCheck size={17} aria-hidden="true"/> Your label details stay on this device. This page does not save a draft.</p>
 </section>;
}
