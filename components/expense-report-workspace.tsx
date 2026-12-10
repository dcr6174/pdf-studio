'use client';
import {useRef,useState,useSyncExternalStore} from 'react';
import {nativeSaveToDownloads} from '@/lib/app-bridge';
import {blankExpense,emptyExpenseReport,expenseCurrencies,expenseLimit,expenseReportSample,expenseStatuses,prepareExpenseReport,type ExpenseDraft,type ExpenseLine,type ExpenseStatus} from '@/lib/expense-report';

const subscribe=()=>()=>{};
export function ExpenseReportWorkspace(){
 const ready=useSyncExternalStore(subscribe,()=>true,()=>false);
 const [draft,setDraft]=useState(emptyExpenseReport);
 const [error,setError]=useState(''),[busy,setBusy]=useState(false);
 const nextId=useRef(2),exporting=useRef(false);
 function change<K extends Exclude<keyof ExpenseDraft,'lines'>>(key:K,value:ExpenseDraft[K]){
  setDraft(prev=>({...prev,[key]:value}));setError('');
 }
 function rowChange<K extends Exclude<keyof ExpenseLine,'id'>>(id:number,key:K,value:ExpenseLine[K]){
  setDraft(prev=>({...prev,lines:prev.lines.map(line=>line.id===id?{...line,[key]:value}:line)}));setError('');
 }
 function addExpense(){
  const item=blankExpense(nextId.current++);
  setDraft(prev=>prev.lines.length<expenseLimit?{...prev,lines:[...prev.lines,item]}:prev);setError('');
 }
 function removeExpense(id:number){
  setDraft(prev=>prev.lines.length>1?{...prev,lines:prev.lines.filter(line=>line.id!==id)}:prev);setError('');
 }
 let preview:ReturnType<typeof prepareExpenseReport>|null=null;
 try{preview=prepareExpenseReport(draft);}catch{}
 async function exportPdf(){
  if(exporting.current)return;
  setError('');
  try {
   const report=prepareExpenseReport(draft);
   exporting.current=true;setBusy(true);
   const {textToPDF}=await import('@/lib/text-document');
   const font=await fetch('/fonts/NotoSans-Regular.ttf');
   if(!font.ok)throw Error('The document font could not load. Try again when online.');
   const bytes=await textToPDF(report.text,new Uint8Array(await font.arrayBuffer()),{size:11});
   const blob=new Blob([new Uint8Array(bytes)],{type:'application/pdf'});
   if(await nativeSaveToDownloads(blob,report.filename))return;
   const url=URL.createObjectURL(blob);
   Object.assign(document.createElement('a'),{href:url,download:report.filename}).click();
   setTimeout(()=>URL.revokeObjectURL(url),60_000);
  }catch(cause){setError(cause instanceof Error?cause.message:'Could not download the report.');}
  finally{exporting.current=false;setBusy(false);}
 }
 return <div className="biz-layout">
  <form className="biz-form" noValidate onSubmit={event=>{event.preventDefault();void exportPdf();}}>
   <fieldset disabled={busy}><legend>1. Identify the report</legend><div className="biz-grid">
    <label>Report reference<input value={draft.reference} maxLength={40} placeholder="TRIP-014" autoComplete="off" onChange={e=>change('reference',e.target.value)}/></label>
    <label>Prepared by<input value={draft.preparedBy} maxLength={90} autoComplete="off" onChange={e=>change('preparedBy',e.target.value)}/></label>
    <label>Report date<input type="date" min="1900-01-01" max="2200-12-31" value={draft.date} onChange={e=>change('date',e.target.value)}/></label>
    <label>Currency<select value={draft.currency} onChange={e=>change('currency',e.target.value)}>{expenseCurrencies.map(code=><option key={code}>{code}</option>)}</select></label>
   </div></fieldset>
   <fieldset disabled={busy}><legend>2. Add recorded expenses</legend>
    <p className="biz-footnote">Enter up to {expenseLimit} positive amounts in one currency. Use a period for decimals, with no commas.</p>
    <div className="biz-items">{draft.lines.map((line,index)=>
     <fieldset key={line.id}><legend>Expense {index+1}</legend><div className="biz-grid">
      <label>Expense date<input type="date" min="1900-01-01" max="2200-12-31" value={line.date} onChange={e=>rowChange(line.id,'date',e.target.value)}/></label>
      <label>Description<input value={line.description} maxLength={100} autoComplete="off" onChange={e=>rowChange(line.id,'description',e.target.value)}/></label>
      <label>Category<input value={line.category} maxLength={35} placeholder="Transport" autoComplete="off" onChange={e=>rowChange(line.id,'category',e.target.value)}/></label>
      <label>Amount<input value={line.amount} maxLength={10} inputMode="decimal" placeholder="0.00" onChange={e=>rowChange(line.id,'amount',e.target.value)}/></label>
      <label>Payment status<select value={line.status} onChange={e=>rowChange(line.id,'status',e.target.value as ExpenseStatus)}>{expenseStatuses.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
      {draft.lines.length>1&&<button type="button" className="biz-button" aria-label={'Remove expense '+(index+1)} onClick={()=>removeExpense(line.id)}>Remove</button>}
     </div></fieldset>
    )}</div>
    <button type="button" className="biz-button" disabled={!ready||draft.lines.length>=expenseLimit} onClick={addExpense}>Add expense</button>
    <div className="biz-actions">
     <button className="biz-button biz-primary" type="submit" disabled={!ready||busy}>{busy?'Creating PDF…':'Download PDF'}</button>
     <button className="biz-button" type="button" disabled={!ready} onClick={()=>{setDraft(expenseReportSample());nextId.current=4;setError('');}}>Try sample</button>
     <button className="biz-button" type="button" disabled={!ready} onClick={()=>{setDraft(emptyExpenseReport());nextId.current=2;setError('');}}>Clear</button>
    </div>{error&&<p role="alert" className="biz-error">{error}</p>}
   </fieldset>
  </form>
  <section className="biz-preview" aria-labelledby="expense-review">
   <div className="biz-preview-head"><h2 id="expense-review">3. Review recorded costs</h2>{preview&&<strong>{preview.formattedTotal}</strong>}</div>
   {preview?<pre>{preview.text}</pre>:<p>Fill in the report and expenses or try the sample to preview your PDF.</p>}
   <p className="biz-footnote">Amounts and statuses are entered by you. No receipts are attached, no claim is submitted, and no payment or eligibility is verified. Your entries stay on this device.</p>
  </section>
 </div>;
}
