'use client';
import {useEffect,useId,useMemo,useRef,useState,type FormEvent} from 'react';
import {ArrowRight,Download,FileText,Layers,Plus,ShieldCheck,Wallet} from 'lucide-react';
import {downloadLocal} from '@/lib/download-local';
import {invoiceCurrencies,invoicePaymentReview,validateInvoiceRows,validatePaymentRows,MAX_INVOICE_ALLOCATIONS,type InvoiceAllocation,type InvoiceAmount,type PaymentAmount,type InvoiceMap} from '@/lib/invoice-payment-mapper-core';
import './invoice-payment-mapper-workspace.css';

const emptyRow={customer:'',ref:'',amount:''};
const emptyPart={customer:'',payment:'',invoice:'',amount:''};
const fresh=():InvoiceMap=>({currency:'INR',invoices:[],payments:[],allocations:[]});
type Step='invoices'|'payments'|'allocations';
const asKey=(...parts:(string|number)[])=>JSON.stringify(parts);
const isAllocation=(row:InvoiceAmount|PaymentAmount|InvoiceAllocation):row is InvoiceAllocation=>'invoice' in row&&'payment' in row;
const examples=[
 {title:'One payment, two invoices',project:{currency:'INR',invoices:[{customer:'Lotus',invoice:'0007',amount:'750'},{customer:'Lotus',invoice:'0008',amount:'500'}],payments:[{customer:'Lotus',payment:'0091',amount:'1200'}],allocations:[]}},
 {title:'Four payments, one invoice',project:{currency:'GBP',invoices:[{customer:'Cedar',invoice:'001',amount:'200'}],payments:Array.from({length:4},(_,i)=>({customer:'Cedar',payment:'P-0'+(i+1),amount:'50'})),allocations:[]}},
] satisfies {title:string;project:InvoiceMap}[];
const steps=[{id:'invoices',name:'Invoices',Icon:FileText},{id:'payments',name:'Payments',Icon:Wallet},{id:'allocations',name:'Allocate',Icon:Layers}] as const;
const message=(e:unknown)=>e instanceof Error?e.message:'That change could not be applied.';

export function InvoicePaymentMapperWorkspace({title,description}:{title:string;description:string}){
 const [project,setProject]=useState<InvoiceMap>(fresh);
 const [previous,setPrevious]=useState<InvoiceMap|null>(null);
 const [step,setStep]=useState<Step>('invoices');
 const [row,setRow]=useState(emptyRow),[part,setPart]=useState(emptyPart);
 const [editing,setEditing]=useState<number|null>(null);
 const [hiddenAfter,setHiddenAfter]=useState(8);
 const [feedback,setFeedback]=useState(''),[error,setError]=useState('');
 const [resetConfirm,setResetConfirm]=useState(false);
 const [busy,setBusy]=useState<'import'|'export'|null>(null);
 const work=useRef<AbortController|null>(null);
 const field=useId();
 const editor=useRef<HTMLFormElement|null>(null);
 const hasDraft=editing!==null||Boolean(row.customer||row.ref||row.amount||part.amount);
 const hasRows=Boolean(project.invoices.length||project.payments.length);
 const isReady=Boolean(project.invoices.length&&project.payments.length);
 const review=useMemo(()=>isReady?invoicePaymentReview(project):null,[isReady,project]);
 const customers=[...new Set(project.invoices.map(x=>x.customer))].filter(c=>project.payments.some(x=>x.customer===c));
 const inOptions=project.invoices.filter(x=>x.customer===part.customer);
 const payOptions=project.payments.filter(x=>x.customer===part.customer);
 const invoiceRemaining=review?.invoices.find(x=>x.customer===part.customer&&x.invoice===part.invoice)?.open;
 const paymentRemaining=review?.payments.find(x=>x.customer===part.customer&&x.payment===part.payment)?.remaining;
 useEffect(()=>()=>work.current?.abort(),[]);

 function clearDraft(){
  setRow(emptyRow);setPart(emptyPart);setEditing(null);
 }
 function switchStep(value:Step,force=false){
  if(value!==step&&hasDraft&&!force){setError('Add, save or discard the current draft before switching steps.');return;}
  if(value===step&&!force)return;
  clearDraft();setStep(value);setHiddenAfter(8);setError('');setFeedback('');setResetConfirm(false);
 }
 function apply(next:InvoiceMap,text:string){
  validateInvoiceRows(next.invoices);validatePaymentRows(next.payments);
  if(next.allocations.length||next.invoices.length&&next.payments.length)invoicePaymentReview(next);
  setPrevious(project);setProject(next);setFeedback(text);setError('');
 }
 function addSource(event:FormEvent){
  event.preventDefault();
  try{
   const {customer,ref,amount}=row;
   if(step==='invoices'){
    const invoices=[...project.invoices];
    const value={customer,invoice:ref,amount};
    if(editing===null)invoices.push(value);else invoices[editing]=value;
    apply({...project,invoices},editing===null?'Invoice added.':'Invoice updated.');
   }else if(step==='payments'){
    const payments=[...project.payments];
    const value={customer,payment:ref,amount};
    if(editing===null)payments.push(value);else payments[editing]=value;
    apply({...project,payments},editing===null?'Payment added.':'Payment updated.');
   }
   clearDraft();
  }catch(e){setError(message(e));}
 }
 function addAllocation(event:FormEvent){
  event.preventDefault();
  try{
   const allocations=[...project.allocations];
   if(editing===null)allocations.push(part);else allocations[editing]=part;
   apply({...project,allocations},editing===null?'Payment allocation added.':'Payment allocation updated.');
   setEditing(null);setPart({...emptyPart,customer:part.customer});
  }catch(e){setError(message(e));}
 }
 function remove(index:number){
  try{
   if(step==='allocations')apply({...project,allocations:project.allocations.filter((_,i)=>i!==index)},'Allocation removed.');
   else if(step==='invoices')apply({...project,invoices:project.invoices.filter((_,i)=>i!==index)},'Invoice removed.');
   else apply({...project,payments:project.payments.filter((_,i)=>i!==index)},'Payment removed.');
   clearDraft();
  }catch{setError('Remove any allocations linked to this record before deleting it.');}
 }
 function undo(){
  if(!previous)return;
  setProject(previous);setPrevious(null);switchStep('invoices',true);setFeedback('Last change undone.');
 }
 async function importCsv(file:File,kind:'invoices'|'payments'){
  if(work.current||hasDraft)return;
  const controller=new AbortController();work.current=controller;setBusy('import');setError('');setFeedback('');
  try{
   const io=await import('@/lib/invoice-payment-mapper-io');
   const incoming=kind==='invoices'?await io.importInvoices(file):await io.importPayments(file);
   if(controller.signal.aborted)return;
   // Append only: a new file cannot replace or unlink existing records implicitly.
   const next=kind==='invoices'?{...project,invoices:[...project.invoices,...incoming.filter(x=>'invoice' in x)]}:
    {...project,payments:[...project.payments,...incoming.filter(x=>'payment' in x)]};
   apply(next,incoming.length+' '+kind+' added from CSV.');clearDraft();
  }catch(e){if(!controller.signal.aborted)setError(message(e));}
  finally{if(work.current===controller){work.current=null;setBusy(null);}}
 }
 async function save(){
  if(!review||work.current||hasDraft)return;
  const controller=new AbortController();work.current=controller;setBusy('export');setError('');setFeedback('');
  try{
   const {exportInvoicePaymentReview}=await import('@/lib/invoice-payment-mapper-io');
   const bytes=await exportInvoicePaymentReview(project,controller.signal);
   if(controller.signal.aborted)return;
   const blob=new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
   const result=await downloadLocal(blob,'pdf-studio-invoice-payment-review.xlsx');
   if(!controller.signal.aborted)setFeedback(result);
  }catch(e){if(!controller.signal.aborted)setError(message(e));}
  finally{if(work.current===controller){work.current=null;setBusy(null);}}
 }
 const rows=project[step];
 const formTitle=step==='invoices'?'invoice':'payment';
 const canPrepare=Boolean(customers.length);
 const rowSheet=step==='invoices'?'customer, invoice, amount':'customer, payment, amount';
 return <section className="ipm" aria-labelledby={field+'title'}>
  <header className="ipm-header">
   <div><p className="ipm-tag"><ShieldCheck size={16} aria-hidden="true"/> No upload. No bank connection.</p><h1 id={field+'title'}>{title}</h1><p>{description}</p></div>
   <label className="ipm-currency">Currency<select aria-label="Currency" value={project.currency} disabled={hasRows||Boolean(busy)} onChange={e=>setProject({...project,currency:e.target.value})}>{invoiceCurrencies.map(c=><option key={c}>{c}</option>)}</select></label>
  </header>
  {!hasRows&&<div className="ipm-examples"><span>Start with an example:</span>{examples.map(ex=><button key={ex.title} type="button" disabled={Boolean(busy)||hasDraft} onClick={()=>{try{apply(ex.project,'Example loaded. Choose the payment and invoice to allocate.');setStep('allocations');}catch(e){setError(message(e));}}}>{ex.title}</button>)}</div>}
  <nav className="ipm-steps" aria-label="Payment review steps">{steps.map(({id,name,Icon})=><button key={id} type="button" disabled={Boolean(busy)} aria-current={step===id?'step':undefined} onClick={()=>switchStep(id)}><Icon size={17} aria-hidden="true"/><span>{name}</span><small>{project[id].length}</small></button>)}</nav>
  <div className="ipm-grid">
   <section className="ipm-card" aria-label={step==='allocations'?'Payment allocations':steps.find(x=>x.id===step)?.name}>
    {step!=='allocations'?<>
     <h2>{editing===null?(step==='invoices'?'Add an invoice':'Add a payment'):'Edit '+formTitle}</h2>
     <form ref={editor} onSubmit={addSource}>
      <fieldset disabled={Boolean(busy)}>
       <div className="ipm-fields">
        <label>Customer ID<input value={row.customer} required maxLength={96} onChange={e=>setRow({...row,customer:e.target.value})}/></label>
        <label>{step==='invoices'?'Invoice':'Payment'} ID<input value={row.ref} required maxLength={96} onChange={e=>setRow({...row,ref:e.target.value})}/></label>
        <label>Amount ({project.currency})<input value={row.amount} inputMode="decimal" placeholder="0.00" required maxLength={12} onChange={e=>setRow({...row,amount:e.target.value})}/></label>
       </div>
       <div className="ipm-actions"><button className="ipm-primary" type="submit"><Plus size={17} aria-hidden="true"/>{editing===null?'Add '+formTitle:'Save '+formTitle}</button>{hasDraft&&<button type="button" onClick={()=>{clearDraft();setError('');}}>Discard draft</button>}</div>
      </fieldset>
     </form>
     <details className="ipm-import"><summary>Add rows from CSV</summary><p>Use UTF-8 CSV with these exact columns: <code>{rowSheet}</code>. Existing rows stay in place.</p><label className="ipm-file">Choose {formTitle} CSV<input type="file" accept=".csv,text/csv" disabled={Boolean(busy)||hasDraft} onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(file)void importCsv(file,step);}}/></label></details>
    </>:<>
     <h2>{editing===null?'Allocate a payment':'Edit allocation'}</h2>
     {!canPrepare?<p>Add at least one invoice and payment with the same customer ID.</p>:<form ref={editor} onSubmit={addAllocation}>
      <fieldset disabled={Boolean(busy)}>
       <div className="ipm-fields">
        <label>Customer<select aria-label="Customer" required value={part.customer} onChange={e=>setPart({...emptyPart,customer:e.target.value})}><option value="">Choose customer</option>{customers.map(c=><option key={c}>{c}</option>)}</select></label>
        <label>Payment<select aria-label="Payment" required disabled={!part.customer} value={part.payment} onChange={e=>setPart({...part,payment:e.target.value})}><option value="">Choose payment</option>{payOptions.map(p=><option key={p.payment}>{p.payment}</option>)}</select></label>
        <label>Invoice<select aria-label="Invoice" required disabled={!part.customer} value={part.invoice} onChange={e=>setPart({...part,invoice:e.target.value})}><option value="">Choose invoice</option>{inOptions.map(p=><option key={p.invoice}>{p.invoice}</option>)}</select></label>
        <label>Amount to allocate ({project.currency})<input value={part.amount} inputMode="decimal" placeholder="0.00" required maxLength={12} onChange={e=>setPart({...part,amount:e.target.value})}/></label>
       </div>
       {editing===null&&(invoiceRemaining!==undefined||paymentRemaining!==undefined)&&<div className="ipm-remaining">{paymentRemaining!==undefined&&<span>Payment unallocated: {project.currency} {paymentRemaining}</span>}{invoiceRemaining!==undefined&&<span>Invoice open: {project.currency} {invoiceRemaining}</span>}</div>}
       <div className="ipm-actions"><button className="ipm-primary" type="submit" disabled={!part.invoice||!part.payment||!part.amount||editing===null&&project.allocations.length>=MAX_INVOICE_ALLOCATIONS}><Plus size={17} aria-hidden="true"/>{editing===null?'Add allocation':'Save allocation'}</button>{hasDraft&&<button type="button" onClick={()=>{clearDraft();setError('');}}>Discard draft</button>}</div>
      </fieldset>
     </form>}
    </>}
    {error&&<p role="alert" className="ipm-error">{error}</p>}
    {feedback&&<p role="status" className="ipm-feedback">{feedback}</p>}
    {busy&&<button type="button" onClick={()=>{work.current?.abort();setFeedback('Canceled.');}}>Cancel {busy}</button>}
    {!!rows.length&&<ul className="ipm-rows" aria-label="Saved rows">{rows.slice(0,hiddenAfter).map((r,i)=>{
     const label=isAllocation(r)?r.payment+' to '+r.invoice:'invoice' in r?r.invoice:r.payment;
     const invoiceLine=step==='invoices'?review?.invoices[i]:undefined;
     const paymentLine=step==='payments'?review?.payments[i]:undefined;
     return <li key={asKey(r.customer,label,i)}>
      <div><strong>{label}</strong><span>{r.customer} · {project.currency} {r.amount}</span>{invoiceLine&&<span>Open: {project.currency} {invoiceLine.open}</span>}{paymentLine&&<span>Unallocated: {project.currency} {paymentLine.remaining}</span>}</div>
      <button type="button" aria-label={'Edit '+label} disabled={Boolean(busy)||hasDraft} onClick={()=>{setEditing(i);if(isAllocation(r))setPart(r);else setRow({customer:r.customer,ref:label,amount:r.amount});requestAnimationFrame(()=>editor.current?.querySelector<HTMLElement>('input,select')?.focus());}}>Edit</button>
      <button type="button" aria-label={'Remove '+label} disabled={Boolean(busy)||hasDraft} onClick={()=>remove(i)}>Remove</button>
     </li>;
    })}</ul>}
    {rows.length>hiddenAfter&&<button type="button" onClick={()=>setHiddenAfter(n=>n+12)}>Show {Math.min(12,rows.length-hiddenAfter)} more</button>}
    {(step!=='allocations'||review)&&<div className="ipm-actions ipm-next">
     {step!=='allocations'&&<button type="button" disabled={Boolean(busy)} onClick={()=>switchStep(step==='invoices'?'payments':'allocations')}>Next: {step==='invoices'?'payments':'allocate'} <ArrowRight size={17} aria-hidden="true"/></button>}
     {review&&<a className="ipm-review-link" href={'#'+field+'review'}>Go to review</a>}
    </div>}
   </section>
   <aside id={field+'review'} className="ipm-card ipm-review" aria-label="Review and export">
    <h2>Review and export</h2>
    {review?<><dl><div><dt>Open invoice balance</dt><dd>{project.currency} {review.totals.open}</dd></div><div><dt>Unallocated payments</dt><dd>{project.currency} {review.totals.unallocated}</dd></div><div><dt>Allocated</dt><dd>{project.currency} {review.totals.allocated}</dd></div></dl>
    <button className="ipm-primary" type="button" disabled={Boolean(busy)||hasDraft} onClick={()=>void save()}><Download size={17} aria-hidden="true"/>{busy==='export'?'Preparing workbook…':'Download XLSX review'}</button>
    {hasDraft&&<p>Save or discard the current draft before downloading.</p>}<p>The workbook lists invoices, payments and allocations. It does not post anything to your accounts.</p>
    </>:<p>Add invoices and payments to see open balances and unallocated amounts.</p>}
    <div className="ipm-actions">{previous&&<button type="button" disabled={Boolean(busy)} onClick={undo}>Undo last change</button>}{hasRows&&!resetConfirm&&<button type="button" disabled={Boolean(busy)} onClick={()=>setResetConfirm(true)}>Clear all</button>}</div>
    {resetConfirm&&<div className="ipm-reset"><p>Clear the invoices, payments and allocations in this session?</p><div className="ipm-actions"><button type="button" disabled={Boolean(busy)} onClick={()=>{apply(fresh(),'');switchStep('invoices',true);setFeedback('All rows cleared.');}}>Yes, clear rows</button><button type="button" onClick={()=>setResetConfirm(false)}>Keep rows</button></div></div>}
    <p>Rows stay in this tab until you close or reload it.</p>
   </aside>
  </div>
 </section>;
}
