'use client';
import {useState,useSyncExternalStore} from 'react';
import {initialDesign} from './document-design';
import {BusinessRecordWorkspace} from './business-record-workspace';
import {nativeSaveToDownloads} from '@/lib/app-bridge';
import {blankRentReceipt,prepareRentReceipt,rentCurrencies,rentSample,type RentDraft} from '@/lib/rent-receipt';

const subscribe=()=>()=>{};
export function RentReceiptWorkspace(){
 const ready=useSyncExternalStore(subscribe,()=>true,()=>false);
 const [draft,setDraft]=useState(blankRentReceipt);
 const [design,setDesign]=useState(initialDesign);
 const [undo,setUndo]=useState<typeof draft|null>(null);
 const [error,setError]=useState(''),[busy,setBusy]=useState(false);
 let preview:ReturnType<typeof prepareRentReceipt>|null=null;
 let validHint='Complete the required fields to continue.';
 try{preview=prepareRentReceipt(draft);}catch(cause){if(cause instanceof Error)validHint=cause.message;}
 const set=(key:keyof RentDraft,value:string)=>{setUndo(null);setDraft(previous=>({...previous,[key]:value}));setError('');};
 async function download(){
  if(busy)return;
  setError('');
  try{
   const receipt=prepareRentReceipt(draft);
   setBusy(true);
   const {textToPDF}=await import('@/lib/text-document');
   const font=await fetch('/fonts/NotoSans-Regular.ttf');
   if(!font.ok)throw Error('The local document font could not load.');
   const bytes=await textToPDF(receipt.text,new Uint8Array(await font.arrayBuffer()),{size:11,stationery:{...design,summary:'Amount received   '+receipt.amount}});
   const file=new Blob([new Uint8Array(bytes)],{type:'application/pdf'});
   if(await nativeSaveToDownloads(file,receipt.filename))return;
   const url=URL.createObjectURL(file);
   Object.assign(document.createElement('a'),{href:url,download:receipt.filename}).click();
   setTimeout(()=>URL.revokeObjectURL(url),60_000);
  }catch(cause){setError(cause instanceof Error?cause.message:'Could not create the receipt.');}
  finally{setBusy(false);}
 }
 return <BusinessRecordWorkspace design={design} setDesign={setDesign}
  onUndo={undo?()=>{setDraft(undo);setUndo(null);setError('');}:undefined} ready={ready} busy={busy} error={error} validHint={validHint}
  preview={preview?{text:preview.text,total:preview.amount}:null} totalLabel="Amount received"
  note="Record only money already received. This creates a basic record; it does not calculate taxes, determine benefit eligibility, or verify payments."
  onSample={()=>{setUndo(draft);setDraft(rentSample);setError('');}}
  onClear={()=>{setUndo(draft);setDraft(blankRentReceipt());setError('');}}
  onDownload={()=>void download()}>
   <fieldset disabled={busy}><legend>1. Property and people</legend><div className="biz-grid">
    <label>Tenant name<input value={draft.tenant} maxLength={100} autoComplete="off" onChange={e=>set('tenant',e.target.value)}/></label>
    <label>Landlord or agent name<input value={draft.landlord} maxLength={100} autoComplete="off" onChange={e=>set('landlord',e.target.value)}/></label>
    <label>Rental address and unit<textarea value={draft.property} maxLength={300} autoComplete="off" onChange={e=>set('property',e.target.value)}/></label>
    <label>Receipt reference (optional)<input value={draft.reference} maxLength={45} autoComplete="off" onChange={e=>set('reference',e.target.value)}/></label>
   </div></fieldset>
   <fieldset disabled={busy}><legend>2. Rental period and payment</legend><div className="biz-grid">
    <label>Rental period start<input type="date" value={draft.start} onChange={e=>set('start',e.target.value)}/></label>
    <label>Rental period end<input type="date" value={draft.end} onChange={e=>set('end',e.target.value)}/></label>
    <label>Payment received<input type="date" value={draft.received} onChange={e=>set('received',e.target.value)}/></label>
    <label>Amount received<input value={draft.amount} inputMode="decimal" maxLength={10} onChange={e=>set('amount',e.target.value)}/></label>
    <label>Currency<select value={draft.currency} onChange={e=>set('currency',e.target.value)}>{rentCurrencies.map(code=><option key={code}>{code}</option>)}</select></label>
    <label>Payment method (optional)<input value={draft.method} maxLength={80} onChange={e=>set('method',e.target.value)}/></label>
    <label>Notes (optional)<textarea value={draft.note} maxLength={400} onChange={e=>set('note',e.target.value)}/></label>
   </div></fieldset>
 </BusinessRecordWorkspace>;
}
