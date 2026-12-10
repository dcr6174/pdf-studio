'use client';
import {useState,useSyncExternalStore} from 'react';
import {nativeSaveToDownloads} from '@/lib/app-bridge';
import {emptySalarySlip,payCurrencies,prepareSalarySlip,salarySample,type PayDraft} from '@/lib/salary-slip';

const subscribe=()=>()=>{};
export function SalarySlipWorkspace(){
 const ready=useSyncExternalStore(subscribe,()=>true,()=>false);
 const [draft,setDraft]=useState(emptySalarySlip);
 const [error,setError]=useState(''),[busy,setBusy]=useState(false);
 const set=(key:keyof PayDraft,value:string)=>{setDraft(previous=>({...previous,[key]:value}));setError('');};
 let preview:ReturnType<typeof prepareSalarySlip>|null=null;
 try{preview=prepareSalarySlip(draft);}catch{}
 async function exportPdf(){
  if(busy)return;
  setError('');
  try{
   const slip=prepareSalarySlip(draft);
   setBusy(true);
   const {textToPDF}=await import('@/lib/text-document');
   const font=await fetch('/fonts/NotoSans-Regular.ttf');
   if(!font.ok)throw Error('The local document font could not load.');
   const bytes=await textToPDF(slip.text,new Uint8Array(await font.arrayBuffer()),{size:11});
   const blob=new Blob([new Uint8Array(bytes)],{type:'application/pdf'});
   if(await nativeSaveToDownloads(blob,slip.filename))return;
   const url=URL.createObjectURL(blob);
   Object.assign(document.createElement('a'),{href:url,download:slip.filename}).click();
   setTimeout(()=>URL.revokeObjectURL(url),60_000);
  }catch(cause){setError(cause instanceof Error?cause.message:'Could not export the payslip.');}
  finally{setBusy(false);}
 }
 return <div className="biz-layout">
  <form className="biz-form" noValidate onSubmit={event=>{event.preventDefault();void exportPdf();}}>
   <fieldset disabled={busy}><legend>1. Choose the pay period</legend><div className="biz-grid">
    <label>Employer name<input value={draft.employer} maxLength={100} autoComplete="off" onChange={e=>set('employer',e.target.value)}/></label>
    <label>Employee name<input value={draft.employee} maxLength={100} autoComplete="off" onChange={e=>set('employee',e.target.value)}/></label>
    <label>Employee reference (optional)<input value={draft.employeeId} maxLength={35} autoComplete="off" onChange={e=>set('employeeId',e.target.value)}/></label>
    <label>Pay month (YYYY-MM)<input value={draft.month} placeholder="2026-05" maxLength={7} onChange={e=>set('month',e.target.value)}/></label>
    <label>Currency<select value={draft.currency} onChange={e=>set('currency',e.target.value)}>{payCurrencies.map(code=><option key={code}>{code}</option>)}</select></label>
   </div></fieldset>
   <fieldset disabled={busy}><legend>2. Enter recorded amounts</legend>
    <p id="pay-format">Use one “Label | amount” per line. Enter deductions as positive amounts. Skip ID numbers such as national IDs or bank details.</p>
    <label htmlFor="salary-earnings">Earnings</label><textarea id="salary-earnings" rows={4} value={draft.earnings} maxLength={1800} aria-describedby="pay-format" onChange={e=>set('earnings',e.target.value)}/>
    <label htmlFor="salary-deductions">Deductions (optional)</label><textarea id="salary-deductions" rows={4} value={draft.deductions} maxLength={1800} aria-describedby="pay-format" onChange={e=>set('deductions',e.target.value)}/>
    <div className="biz-actions">
     <button className="biz-button biz-primary" type="submit" disabled={!ready||busy}>{busy?'Creating PDF…':'Download PDF'}</button>
     <button type="button" className="biz-button" disabled={!ready} onClick={()=>{setDraft(salarySample);setError('');}}>Try sample</button>
    </div>{error&&<p role="alert" className="biz-error">{error}</p>}
   </fieldset>
  </form>
  <section className="biz-preview" aria-labelledby="salary-preview">
   <div className="biz-preview-head"><h2 id="salary-preview">3. Review net pay</h2>{preview&&<strong>{preview.amount}</strong>}</div>
   {preview?<pre>{preview.text}</pre>:<p>Complete the fields or load the sample. The preview appears when your entries are valid.</p>}
   <p className="biz-footnote">This tool adds the earnings you enter and subtracts the deductions you enter. It does not calculate statutory payroll amounts, verify pay, or submit the document anywhere.</p>
  </section>
 </div>;
}
