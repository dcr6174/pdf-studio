'use client';
import {useState,useSyncExternalStore} from 'react';
import {initialDesign} from './document-design';
import {BusinessRecordWorkspace} from './business-record-workspace';
import {nativeSaveToDownloads} from '@/lib/app-bridge';
import {emptySalarySlip,payCurrencies,prepareSalarySlip,salarySample,type PayDraft} from '@/lib/salary-slip';

const subscribe=()=>()=>{};
export function SalarySlipWorkspace(){
 const ready=useSyncExternalStore(subscribe,()=>true,()=>false);
 const [draft,setDraft]=useState(emptySalarySlip);
 const [design,setDesign]=useState(initialDesign);
 const [undo,setUndo]=useState<typeof draft|null>(null);
 const [error,setError]=useState(''),[busy,setBusy]=useState(false);
 const set=(key:keyof PayDraft,value:string)=>{setUndo(null);setDraft(previous=>({...previous,[key]:value}));setError('');};
 let preview:ReturnType<typeof prepareSalarySlip>|null=null;
 let validHint='Complete the required fields to continue.';
 try{preview=prepareSalarySlip(draft);}catch(cause){if(cause instanceof Error)validHint=cause.message;}
 async function exportPdf(){
  if(busy)return;
  setError('');
  try{
   const slip=prepareSalarySlip(draft);
   setBusy(true);
   const {textToPDF}=await import('@/lib/text-document');
   const font=await fetch('/fonts/NotoSans-Regular.ttf');
   if(!font.ok)throw Error('The local document font could not load.');
   const bytes=await textToPDF(slip.text,new Uint8Array(await font.arrayBuffer()),{size:11,stationery:{...design,summary:'Net pay   '+slip.amount}});
   const blob=new Blob([new Uint8Array(bytes)],{type:'application/pdf'});
   if(await nativeSaveToDownloads(blob,slip.filename))return;
   const url=URL.createObjectURL(blob);
   Object.assign(document.createElement('a'),{href:url,download:slip.filename}).click();
   setTimeout(()=>URL.revokeObjectURL(url),60_000);
  }catch(cause){setError(cause instanceof Error?cause.message:'Could not export the payslip.');}
  finally{setBusy(false);}
 }
 return <BusinessRecordWorkspace design={design} setDesign={setDesign}
  onUndo={undo?()=>{setDraft(undo);setUndo(null);setError('');}:undefined} ready={ready} busy={busy} error={error} validHint={validHint}
  preview={preview?{text:preview.text,total:preview.amount}:null} totalLabel="Net pay"
  note="Earnings and deductions are entered by you. This does not calculate statutory payroll amounts, verify pay, or submit the document."
  onSample={()=>{setUndo(draft);setDraft(salarySample);setError('');}}
  onClear={()=>{setUndo(draft);setDraft(emptySalarySlip());setError('');}}
  onDownload={()=>void exportPdf()}>
   <fieldset disabled={busy}><legend>1. Choose the pay period</legend><div className="biz-grid">
    <label>Employer name<input value={draft.employer} maxLength={100} autoComplete="off" onChange={e=>set('employer',e.target.value)}/></label>
    <label>Employee name<input value={draft.employee} maxLength={100} autoComplete="off" onChange={e=>set('employee',e.target.value)}/></label>
    <label>Employee reference (optional)<input value={draft.employeeId} maxLength={35} autoComplete="off" onChange={e=>set('employeeId',e.target.value)}/></label>
    <label>Pay month (YYYY-MM)<input value={draft.month} placeholder="2026-05" maxLength={7} onChange={e=>set('month',e.target.value)}/></label>
    <label>Currency<select value={draft.currency} onChange={e=>set('currency',e.target.value)}>{payCurrencies.map(code=><option key={code}>{code}</option>)}</select></label>
   </div></fieldset>
   <fieldset disabled={busy}><legend>2. Enter recorded amounts</legend>
    <p id="pay-format" className="biz-footnote">Add one entry per line, like “Base pay | 30000”. Use positive amounts for deductions. Leave out national IDs and bank details.</p>
    <div className="biz-record-formatted">
    <div><label htmlFor="salary-earnings">Earnings</label><textarea id="salary-earnings" rows={3} placeholder="Base pay | 30000" value={draft.earnings} maxLength={1800} aria-describedby="pay-format" onChange={e=>set('earnings',e.target.value)}/></div>
    <div><label htmlFor="salary-deductions">Deductions (optional)</label><textarea id="salary-deductions" rows={3} placeholder="Health insurance | 800" value={draft.deductions} maxLength={1800} aria-describedby="pay-format" onChange={e=>set('deductions',e.target.value)}/></div>
    </div>
   </fieldset>
 </BusinessRecordWorkspace>;
}
