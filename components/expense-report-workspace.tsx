'use client';
import {useRef,useState,useSyncExternalStore} from 'react';
import {initialDesign} from './document-design';
import {BusinessRecordWorkspace} from './business-record-workspace';
import {nativeSaveToDownloads} from '@/lib/app-bridge';
import {blankExpense,emptyExpenseReport,expenseCurrencies,expenseLimit,expenseReportSample,expenseStatuses,prepareExpenseReport,type ExpenseDraft,type ExpenseLine,type ExpenseStatus} from '@/lib/expense-report';

const subscribe=()=>()=>{};
export function ExpenseReportWorkspace(){
 const ready=useSyncExternalStore(subscribe,()=>true,()=>false);
 const [draft,setDraft]=useState(emptyExpenseReport);
 const [design,setDesign]=useState(initialDesign);
 const [undo,setUndo]=useState<typeof draft|null>(null);
 const [error,setError]=useState(''),[busy,setBusy]=useState(false);
 const nextId=useRef(2),exporting=useRef(false);
 function change<K extends Exclude<keyof ExpenseDraft,'lines'>>(key:K,value:ExpenseDraft[K]){
  setUndo(null);setDraft(prev=>({...prev,[key]:value}));setError('');
 }
 function rowChange<K extends Exclude<keyof ExpenseLine,'id'>>(id:number,key:K,value:ExpenseLine[K]){
  setUndo(null);setDraft(prev=>({...prev,lines:prev.lines.map(line=>line.id===id?{...line,[key]:value}:line)}));setError('');
 }
 function addExpense(){
  const item=blankExpense(nextId.current++);
  setUndo(null);setDraft(prev=>prev.lines.length<expenseLimit?{...prev,lines:[...prev.lines,item]}:prev);setError('');
 }
 function removeExpense(id:number){
  setUndo(draft);setDraft(prev=>prev.lines.length>1?{...prev,lines:prev.lines.filter(line=>line.id!==id)}:prev);setError('');
 }
 let preview:ReturnType<typeof prepareExpenseReport>|null=null;
 let validHint='Complete the required fields to continue.';
 try{preview=prepareExpenseReport(draft);}catch(cause){if(cause instanceof Error)validHint=cause.message;}
 async function exportPdf(){
  if(exporting.current)return;
  setError('');
  try {
   const report=prepareExpenseReport(draft);
   exporting.current=true;setBusy(true);
   const {textToPDF}=await import('@/lib/text-document');
   const font=await fetch('/fonts/NotoSans-Regular.ttf');
   if(!font.ok)throw Error('The document font could not load. Try again when online.');
   const bytes=await textToPDF(report.text,new Uint8Array(await font.arrayBuffer()),{size:11,stationery:{...design,summary:'Recorded total   '+report.formattedTotal}});
   const blob=new Blob([new Uint8Array(bytes)],{type:'application/pdf'});
   if(await nativeSaveToDownloads(blob,report.filename))return;
   const url=URL.createObjectURL(blob);
   Object.assign(document.createElement('a'),{href:url,download:report.filename}).click();
   setTimeout(()=>URL.revokeObjectURL(url),60_000);
  }catch(cause){setError(cause instanceof Error?cause.message:'Could not download the report.');}
  finally{exporting.current=false;setBusy(false);}
 }
 return <BusinessRecordWorkspace design={design} setDesign={setDesign}
  onUndo={undo?()=>{nextId.current=Math.max(...undo.lines.map(line=>line.id))+1;setDraft(undo);setUndo(null);setError('');}:undefined} ready={ready} busy={busy} error={error} validHint={validHint}
  preview={preview?{text:preview.text,total:preview.formattedTotal}:null} totalLabel="Recorded total"
  note="Amounts and statuses are entered by you. No receipts are attached, no claim is submitted, and no payment or eligibility is verified."
  onSample={()=>{setUndo(draft);setDraft(expenseReportSample());nextId.current=4;setError('');}}
  onClear={()=>{setUndo(draft);setDraft(emptyExpenseReport());nextId.current=2;setError('');}}
  onDownload={()=>void exportPdf()}>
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
    </fieldset>
 </BusinessRecordWorkspace>;
}
