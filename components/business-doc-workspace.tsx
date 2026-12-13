'use client';
import {useEffect,useMemo,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {ArrowLeft,ArrowUpRight,Check,Copy,Download,FileText,FlaskConical,LockKeyhole,Plus,RotateCcw,Trash2,Undo2} from 'lucide-react';
import Link from '@/components/browser-link';
import {StudioGlyph} from '@/components/studio-glyph';
import {BusinessDocSheet} from './business-doc-sheet';
import {inks,readLogo} from './document-brand';
import {downloadLocal} from '@/lib/download-local';
import {docStrings,issuerInitials,type BusinessDoc} from '@/lib/business-doc';
import {blankLine,businessDocuments,freshBusinessDraft,prepareBusinessDocument,sampleBusinessDraft,currencies,taxModes,type BusinessDraft,type BusinessLine,type BusinessSlug} from '@/lib/business-documents';
import {blankRentReceipt,prepareRentReceipt,rentCurrencies,rentSample,type RentDraft} from '@/lib/rent-receipt';
import {emptySalarySlip,payCurrencies,prepareSalarySlip,salarySample,type PayDraft} from '@/lib/salary-slip';
import {blankExpense,emptyExpenseReport,expenseCurrencies,expenseLimit,expenseReportSample,expenseStatuses,prepareExpenseReport,type ExpenseDraft,type ExpenseLine,type ExpenseStatus} from '@/lib/expense-report';
import './business-doc-workspace.css';

export type BusinessToolSlug=BusinessSlug|'rent-receipt'|'salary-slip'|'expense-report';

const toolCopy:Record<BusinessToolSlug,{title:string;description:string;footnote:string}>={
 invoice:{title:'Invoice generator',description:'Create an itemized invoice with GST, bank details and payment terms.',footnote:'You supply the tax rate. The tool does not check local tax requirements.'},
 receipt:{title:'Receipt generator',description:'Record a payment and download an itemized PDF receipt.',footnote:'This receipt records a payment; it does not collect one.'},
 quote:{title:'Quote generator',description:'Prepare a PDF quotation with itemized prices, GST and validity.',footnote:'You supply the tax rate. The quote does not accept itself.'},
 'purchase-order':{title:'Purchase Order Maker',description:'Create a buyer-to-supplier purchase order with delivery details.',footnote:'The PDF does not submit an order, send an email, or make a payment.'},
 'packing-slip':{title:'Packing slip generator',description:'List shipment contents, SKUs and shipped quantities without prices.',footnote:'The packing slip shows quantities only, not prices.'},
 'rent-receipt':{title:'Rent Receipt maker',description:'Create a rent receipt with amount in words, landlord PAN and revenue stamp.',footnote:'Records money already received. It does not verify the payment or decide HRA eligibility.'},
 'salary-slip':{title:'Salary Slip maker',description:'Create a monthly payslip with earnings, deductions and net pay.',footnote:'Earnings and deductions are entered by you. No statutory payroll amounts are calculated.'},
 'expense-report':{title:'Expense Report maker',description:'List business expenses with categories, statuses and totals.',footnote:'Amounts and statuses are entered by you. No claim is submitted and no payment is verified.'},
};

type State=
 |{kind:'business';slug:BusinessSlug;draft:BusinessDraft}
 |{kind:'rent';draft:RentDraft}
 |{kind:'salary';draft:PayDraft}
 |{kind:'expense';draft:ExpenseDraft};

const previewSourceName=(state:State)=>state.kind==='business'?state.draft.sender:state.kind==='rent'?state.draft.landlord:state.kind==='salary'?state.draft.employer:state.draft.preparedBy;
const isBusiness=(slug:BusinessToolSlug):slug is BusinessSlug=>businessDocuments.some(item=>item.slug===slug);

function initialState(slug:BusinessToolSlug):State{
 if(isBusiness(slug))return {kind:'business',slug,draft:freshBusinessDraft()};
 if(slug==='rent-receipt')return {kind:'rent',draft:blankRentReceipt()};
 if(slug==='salary-slip')return {kind:'salary',draft:emptySalarySlip()};
 return {kind:'expense',draft:emptyExpenseReport()};
}
function sampleState(slug:BusinessToolSlug):State{
 if(isBusiness(slug))return {kind:'business',slug,draft:sampleBusinessDraft(slug)};
 if(slug==='rent-receipt')return {kind:'rent',draft:rentSample};
 if(slug==='salary-slip')return {kind:'salary',draft:salarySample};
 return {kind:'expense',draft:expenseReportSample()};
}
function build(state:State,sample:boolean):{doc:BusinessDoc;total:string|null}{
 if(state.kind==='business'){const prepared=prepareBusinessDocument(state.slug,state.draft,sample);return {doc:prepared.doc,total:prepared.formattedTotal};}
 if(state.kind==='rent'){const prepared=prepareRentReceipt(state.draft,sample);return {doc:prepared.doc,total:prepared.amount};}
 if(state.kind==='salary'){const prepared=prepareSalarySlip(state.draft,sample);return {doc:prepared.doc,total:prepared.amount};}
 const prepared=prepareExpenseReport(state.draft,sample);return {doc:prepared.doc,total:prepared.formattedTotal};
}

export type Design={ink:string;logo?:string;initials?:boolean};
const initialDesign:Design={ink:inks.Iris};

export function BusinessDocWorkspace({slug}:{slug:BusinessToolSlug}){
 const copy=toolCopy[slug];
 const [state,setState]=useState<State>(()=>initialState(slug));
 const [design,setDesign]=useState<Design>(initialDesign);
 const [sample,setSample]=useState(false);
 const [undo,setUndo]=useState<State|null>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const [dirty,setDirty]=useState(false);
 const logoInput=useRef<HTMLInputElement>(null);
 const editor=useRef<HTMLFormElement>(null);
 const previewRef=useRef<HTMLElement>(null);

 const initialsAvailable=issuerInitials(previewSourceName(state))!=='';
 const preview=useMemo(()=>{try{return build(state,sample);}catch{return null;}},[state,sample]);
 const hint=useMemo(()=>{try{build(state,sample);return '';}catch(cause){return cause instanceof Error?cause.message:'';}},[state,sample]);

 useEffect(()=>{
  if(!dirty)return;
  const guard=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue=true;};
  window.addEventListener('beforeunload',guard);
  return ()=>window.removeEventListener('beforeunload',guard);
 },[dirty]);

 function update(next:State){setUndo(state);setState(next);setError('');setNotice('');setSample(false);setDirty(true);}
 function edit(patch:Partial<BusinessDraft>){if(state.kind!=='business')return;update({...state,draft:{...state.draft,...patch}});}
 function editRent(patch:Partial<RentDraft>){if(state.kind!=='rent')return;update({...state,draft:{...state.draft,...patch}});}
 function editPay(patch:Partial<PayDraft>){if(state.kind!=='salary')return;update({...state,draft:{...state.draft,...patch}});}
 function editExpense(patch:Partial<ExpenseDraft>){if(state.kind!=='expense')return;update({...state,draft:{...state.draft,...patch}});}
 function loadSample(){setUndo(state);setState(sampleState(slug));setSample(true);setError('');setNotice('');setDirty(true);}
 function clear(){setUndo(state);setState(initialState(slug));setSample(false);setError('');setNotice('');setDirty(false);}
 function restore(){if(!undo)return;setState(undo);setUndo(null);setError('');}

 async function download(){
  if(busy)return;
  setError('');setNotice('');
  try{
   const prepared=build(state,sample);
   setBusy(true);
   const {businessDocPDF,docFonts}=await import('@/lib/business-doc-pdf');
   const {loadEditingFont,resolveEditingFonts}=await import('@/lib/text-fonts');
   const [regular,bold,italic]=await Promise.all([loadEditingFont('sans'),loadEditingFont('sans-bold'),loadEditingFont('sans-italic')]);
   const fallbacks=await resolveEditingFonts(docStrings(prepared.doc),regular);
   const extra=fallbacks.filter(font=>!['sans','sans-bold','sans-italic'].includes(font.id)).map(font=>font.bytes);
   const bytes=await businessDocPDF(prepared.doc,design,docFonts(regular.bytes,bold.bytes,italic.bytes,extra));
   const blob=new Blob([new Uint8Array(bytes)],{type:'application/pdf'});
   setNotice(await downloadLocal(blob,prepared.doc.filename));
   setDirty(false);
  }catch(cause){setError(cause instanceof Error?cause.message:'The PDF could not be exported. Check your entries.');}
  finally{setBusy(false);}
 }

 return <main className="biz-shell biz-maker biz-doc">
  <div className="biz-maker-trail">
   <Link className="biz-back" href="/business"><ArrowLeft size={16} aria-hidden="true"/>Business documents</Link>
   <span><LockKeyhole size={15} aria-hidden="true"/>On your device</span>
  </div>
  <header className="biz-maker-head">
   <div className="biz-maker-title"><StudioGlyph id={slug} category="business" size={44}/><div><h1>{copy.title}</h1><p>{copy.description}</p></div></div>
   <div className="biz-maker-tools">
    <button type="button" className="biz-button" disabled={busy} onClick={loadSample}><FlaskConical size={16} aria-hidden="true"/>Try sample</button>
    <button type="button" className="biz-button" disabled={busy} onClick={clear}><RotateCcw size={16} aria-hidden="true"/>Clear</button>
    {undo&&<button type="button" className="biz-button" disabled={busy} onClick={restore}><Undo2 size={16} aria-hidden="true"/>Undo</button>}
   </div>
  </header>
  <div className="biz-layout biz-doc-layout">
   <form className="biz-form" id="business-document-form" ref={editor} tabIndex={-1} noValidate onSubmit={event=>{event.preventDefault();if(!busy)void download();}}>
    <fieldset disabled={busy}>
     <legend>{state.kind==='business'&&state.slug==='purchase-order'?'Purchase details':'Document details'}</legend>
     {state.kind==='business'&&<BusinessFields slug={state.slug} draft={state.draft} edit={edit}/>}
     {state.kind==='rent'&&<RentFields draft={state.draft} edit={editRent}/>}
     {state.kind==='salary'&&<SalaryFields draft={state.draft} edit={editPay}/>}
     {state.kind==='expense'&&<ExpenseFields draft={state.draft} edit={editExpense}/>}
    </fieldset>
    <fieldset disabled={busy}>
     <legend>Branding</legend>
     <div className="paper-design">
      <input hidden ref={logoInput} type="file" aria-label="Business logo" accept="image/png,image/jpeg" onChange={async event=>{
       const file=event.target.files?.[0];
       event.target.value='';
       if(!file)return;
       try{setDesign({...design,logo:await readLogo(file)});setNotice('');}catch{setError('Choose a readable PNG or JPEG logo up to 3 MB.');}
      }}/>
      <button type="button" className="biz-button" disabled={busy} onClick={()=>logoInput.current?.click()}>{design.logo?'Change logo':'Add logo'}</button>
      {design.logo&&<button type="button" className="biz-button" disabled={busy} aria-label="Remove logo" onClick={()=>setDesign({ink:design.ink,initials:design.initials})}><Trash2 size={16}/></button>}
      <button type="button" className="biz-button biz-toggle" disabled={busy||Boolean(design.logo)||!initialsAvailable} aria-pressed={design.initials!==false}
       title={design.logo?'A logo replaces the initials tile':!initialsAvailable?'Enter a business name with at least two words to show initials':undefined}
       onClick={()=>setDesign({...design,initials:design.initials===false})}>
       {design.initials!==false?<Check size={16}/>:<span className="biz-toggle-off" aria-hidden="true"/>}Show initials
      </button>
      <div role="group" aria-label="Document accent colour">
       {Object.entries(inks).map(([name,ink])=><button type="button" key={name} aria-label={name} title={name} aria-pressed={ink===design.ink}
        style={{'--swatch':ink} as CSSProperties} disabled={busy} onClick={()=>setDesign({...design,ink})}>{ink===design.ink&&<Check size={16}/>}</button>)}
      </div>
     </div>
    </fieldset>
    <button className="biz-button biz-to-preview" type="button" onClick={()=>previewRef.current?.scrollIntoView({block:'start'})}><FileText size={17} aria-hidden="true"/>Review &amp; download</button>
   </form>
   <aside className="biz-maker-side" aria-label="Document preview and export">
    <section className="biz-preview" aria-labelledby="doc-preview" ref={previewRef} tabIndex={-1}>
     <div className="biz-preview-head"><h2 id="doc-preview">Live preview</h2>{preview?.total&&<strong>{preview.total}</strong>}</div>
     {preview?<div className="doc-stage"><BusinessDocSheet doc={preview.doc} ink={design.ink} logo={design.logo} initials={design.initials}/></div>:
      <div className="biz-preview-empty"><FileText size={27} aria-hidden="true"/><h3>Your document appears here</h3><p>{hint||'Fill in the required details or choose Try sample to see the layout.'}</p></div>}
    </section>
    <div className="biz-maker-export">
     <div className="biz-maker-action-row">
      <button className="biz-button biz-to-editor" type="button" onClick={()=>editor.current?.scrollIntoView({block:'start'})}>Back to edit</button>
      <button className="biz-button biz-primary" form="business-document-form" type="submit" disabled={busy||!preview}><Download size={18} aria-hidden="true"/>{busy?'Preparing PDF…':'Download PDF'}</button>
     </div>
     {error&&<p className="biz-error" role="alert">{error}</p>}
     <div role="status" className={notice?'biz-maker-success':undefined}>{notice&&<><Check size={17} aria-hidden="true"/>{notice}</>}</div>
    </div>
    <p className="biz-footnote">{copy.footnote}</p>
   </aside>
  </div>
  <nav aria-label="Related business documents" className="biz-links">{[...businessDocuments,{slug:'rent-receipt',title:'Rent Receipt maker'},{slug:'salary-slip',title:'Salary Slip maker'},{slug:'expense-report',title:'Expense Report maker'}].filter(item=>item.slug!==slug).map(item=><Link key={item.slug} href={'/business/'+item.slug}>{item.title}<ArrowUpRight size={16} aria-hidden="true"/></Link>)}</nav>
 </main>;
}

function Field({label,children,wide}:{label:string;children:ReactNode;wide?:boolean}){
 return <label className={wide?'biz-maker-wide':undefined}>{label}{children}</label>;
}

function BusinessFields({slug,draft,edit}:{slug:BusinessSlug;draft:BusinessDraft;edit:(patch:Partial<BusinessDraft>)=>void}){
 const purchase=slug==='purchase-order',packing=slug==='packing-slip',invoice=slug==='invoice',receipt=slug==='receipt',quote=slug==='quote';
 const priced=!packing;
 const line=(index:number,patch:Partial<BusinessLine>)=>edit({lines:draft.lines.map((item,i)=>i===index?{...item,...patch}:item)});
 const remove=(index:number)=>edit({lines:draft.lines.filter((_,i)=>i!==index)});
 return <>
  <div className="biz-grid">
   <Field label={purchase?'PO number':'Reference'}><input value={draft.reference} placeholder={purchase?'PO-0458':invoice?'INV-2026-0147':quote?'QT-2026-311':'RCPT-00893'} onChange={e=>edit({reference:e.target.value})} maxLength={50} required/></Field>
   <Field label={purchase?'Order date':packing?'Ship date':'Issue date'}><input type="date" min="1900-01-01" max="2200-12-31" value={draft.date} onChange={e=>edit({date:e.target.value})} required/></Field>
   {invoice&&<Field label="Due date (optional)"><input type="date" min={draft.date||'1900-01-01'} max="2200-12-31" value={draft.due??''} onChange={e=>edit({due:e.target.value})}/></Field>}
   {quote&&<Field label="Valid until (optional)"><input type="date" min={draft.date||'1900-01-01'} max="2200-12-31" value={draft.validUntil} onChange={e=>edit({validUntil:e.target.value})}/></Field>}
   {purchase&&<Field label="Delivery by (optional)"><input type="date" min={draft.date||'1900-01-01'} max="2200-12-31" value={draft.deliveryBy??''} onChange={e=>edit({deliveryBy:e.target.value})}/></Field>}
   {priced&&<Field label="Currency"><select value={draft.currency} onChange={e=>edit({currency:e.target.value})}>{currencies.map(code=><option key={code}>{code}</option>)}</select></Field>}
   {quote&&<Field label="Project or order name (optional)"><input value={draft.project} placeholder="Kitchen + wardrobe fit-out" maxLength={80} onChange={e=>edit({project:e.target.value})}/></Field>}
  </div>
  <div className="biz-grid biz-doc-parties">
   <Field label={packing?'Ship from':purchase?'Buyer name and details':'From name and details'} wide={purchase}>
    <textarea placeholder={packing?'Sender name and return address':'Business name, address and GSTIN'} value={draft.sender} onChange={e=>edit({sender:e.target.value})} maxLength={300} required/>
   </Field>
   <Field label={packing?'Ship to':purchase?'Supplier name and details':'Recipient name and details'} wide={purchase}>
    <textarea placeholder={packing?'Recipient name and shipping address':'Client name, billing address and GSTIN'} value={draft.recipient} onChange={e=>edit({recipient:e.target.value})} maxLength={300} required/>
   </Field>
   {purchase&&<Field label="Delivery address and contact" wide><textarea value={draft.shipTo??''} onChange={e=>edit({shipTo:e.target.value})} maxLength={300} required/></Field>}
  </div>
  {priced&&<div className="biz-grid">
   <Field label="Tax mode">
    <select value={draft.taxMode} onChange={e=>edit({taxMode:e.target.value as BusinessDraft['taxMode']})}>{taxModes.map(mode=><option key={mode.value} value={mode.value}>{mode.label}</option>)}</select>
   </Field>
   {!receipt&&<Field label="Tax rate (%)"><input inputMode="decimal" value={draft.tax} onChange={e=>edit({tax:e.target.value})} maxLength={6} required/></Field>}
   {invoice&&<Field label="Discount (%)"><input inputMode="decimal" placeholder="0" value={draft.discount??''} onChange={e=>edit({discount:e.target.value})} maxLength={6}/></Field>}
   {invoice&&<Field label="Amount paid (optional)"><input inputMode="decimal" placeholder="0.00" value={draft.deposit??''} onChange={e=>edit({deposit:e.target.value})} maxLength={10}/></Field>}
   {purchase&&<Field label="Shipping charge (optional)"><input inputMode="decimal" placeholder="0.00" value={draft.shipping??''} onChange={e=>edit({shipping:e.target.value})} maxLength={10}/></Field>}
   {receipt&&<Field label="Amount received"><input inputMode="decimal" placeholder="0.00" value={draft.paid} onChange={e=>edit({paid:e.target.value})} maxLength={10} required/></Field>}
   {receipt&&<Field label="Payment method"><input value={draft.method} placeholder="UPI · Google Pay" maxLength={100} onChange={e=>edit({method:e.target.value})}/></Field>}
  </div>}
  <div className="biz-items">
   {draft.lines.map((item,index)=><div className={priced&&!packing?'biz-item biz-item-priced':'biz-item biz-item-'+slug} key={index}>
    <Field label={'Item '+(index+1)}><input value={item.name} placeholder={packing?'Block-print bedsheet, double':'Brand identity design'} onChange={e=>line(index,{name:e.target.value})} maxLength={140} required/></Field>
    <Field label="Qty"><input inputMode="numeric" value={item.quantity} onChange={e=>line(index,{quantity:e.target.value})} maxLength={4} required/></Field>
    {priced&&!receipt&&<Field label="Unit price"><input inputMode="decimal" placeholder="0.00" value={item.price} onChange={e=>line(index,{price:e.target.value})} maxLength={10} required/></Field>}
    {receipt&&<Field label="Price (optional)"><input inputMode="decimal" placeholder="0.00" value={item.price} onChange={e=>line(index,{price:e.target.value})} maxLength={10}/></Field>}
    {(invoice||quote)&&<Field label="SAC / HSN"><input value={item.code??''} placeholder="998391" onChange={e=>line(index,{code:e.target.value})} maxLength={8}/></Field>}
    {receipt&&<Field label="GST %"><input inputMode="decimal" placeholder="0" value={item.tax??''} onChange={e=>line(index,{tax:e.target.value})} maxLength={6}/></Field>}
    {packing&&<Field label="SKU"><input value={item.sku??''} placeholder="IL-BS-204" onChange={e=>line(index,{sku:e.target.value})} maxLength={24}/></Field>}
    {packing&&<Field label="Shipped"><input inputMode="numeric" placeholder={item.quantity||'1'} value={item.shipped??''} onChange={e=>line(index,{shipped:e.target.value})} maxLength={4}/></Field>}
    <button type="button" className="biz-button biz-remove" aria-label={'Remove item '+(index+1)} title={'Remove item '+(index+1)} disabled={draft.lines.length===1} onClick={()=>remove(index)}><Trash2 size={17} aria-hidden="true"/></button>
    <button type="button" className="biz-button biz-remove" aria-label={'Duplicate item '+(index+1)} title={'Duplicate item '+(index+1)} disabled={draft.lines.length>=20} onClick={()=>edit({lines:[...draft.lines.slice(0,index+1),{...item},...draft.lines.slice(index+1)]})}><Copy size={17} aria-hidden="true"/></button>
   </div>)}
  </div>
  <button type="button" className="biz-button biz-add" disabled={draft.lines.length>=20} onClick={()=>edit({lines:[...draft.lines,blankLine()]})}><Plus size={17} aria-hidden="true"/>Add item</button>
  <div className="biz-grid">
   <Field label={purchase?'Terms (optional)':'Payment terms (optional)'} wide><input value={draft.terms} placeholder={purchase?'Net 30':'Payment due within 15 days'} maxLength={300} onChange={e=>edit({terms:e.target.value})}/></Field>
   {invoice&&<><Field label="Bank name"><input value={draft.bankName} placeholder="HDFC Bank" maxLength={60} onChange={e=>edit({bankName:e.target.value})}/></Field>
   <Field label="Account number"><input value={draft.bankAccount} placeholder="502000417783" maxLength={30} onChange={e=>edit({bankAccount:e.target.value})}/></Field>
   <Field label="IFSC"><input value={draft.bankIfsc} placeholder="HDFC0001234" maxLength={20} onChange={e=>edit({bankIfsc:e.target.value})}/></Field>
   <Field label="UPI ID"><input value={draft.bankUpi} placeholder="business@hdfcbank" maxLength={60} onChange={e=>edit({bankUpi:e.target.value})}/></Field></>}
   <Field label="Notes (optional)" wide><textarea value={draft.notes} placeholder="Anything else to print below the totals" maxLength={600} onChange={e=>edit({notes:e.target.value})}/></Field>
  </div>
 </>;
}

function RentFields({draft,edit}:{draft:RentDraft;edit:(patch:Partial<RentDraft>)=>void}){
 return <>
  <div className="biz-grid">
   <Field label="Receipt reference (optional)"><input value={draft.reference} placeholder="RR-2026-12" maxLength={45} onChange={e=>edit({reference:e.target.value})}/></Field>
   <Field label="Currency"><select value={draft.currency} onChange={e=>edit({currency:e.target.value})}>{rentCurrencies.map(code=><option key={code}>{code}</option>)}</select></Field>
   <Field label="Tenant name"><input value={draft.tenant} maxLength={100} onChange={e=>edit({tenant:e.target.value})}/></Field>
   <Field label="Landlord or agent name"><input value={draft.landlord} maxLength={100} onChange={e=>edit({landlord:e.target.value})}/></Field>
   <Field label="Tenant address (optional)"><input value={draft.tenantAddress} placeholder="Flat 302, Palm Grove Apts" maxLength={200} onChange={e=>edit({tenantAddress:e.target.value})}/></Field>
   <Field label="Landlord PAN (optional)"><input value={draft.pan} placeholder="ABKPN4821Q" maxLength={20} onChange={e=>edit({pan:e.target.value})}/></Field>
   <Field label="Rental address and unit" wide><textarea value={draft.property} maxLength={300} onChange={e=>edit({property:e.target.value})}/></Field>
  </div>
  <div className="biz-grid">
   <Field label="Rental period start"><input type="date" value={draft.start} onChange={e=>edit({start:e.target.value})}/></Field>
   <Field label="Rental period end"><input type="date" value={draft.end} onChange={e=>edit({end:e.target.value})}/></Field>
   <Field label="Payment received"><input type="date" value={draft.received} onChange={e=>edit({received:e.target.value})}/></Field>
   <Field label="Amount received"><input value={draft.amount} inputMode="decimal" maxLength={10} onChange={e=>edit({amount:e.target.value})}/></Field>
   <Field label="Payment method (optional)"><input value={draft.method} placeholder="NEFT · 3 Dec 2026" maxLength={80} onChange={e=>edit({method:e.target.value})}/></Field>
   <Field label="Note (optional)" wide><textarea value={draft.note} maxLength={400} onChange={e=>edit({note:e.target.value})}/></Field>
  </div>
 </>;
}

function SalaryFields({draft,edit}:{draft:PayDraft;edit:(patch:Partial<PayDraft>)=>void}){
 return <>
  <div className="biz-grid">
   <Field label="Employer name and address" wide><textarea value={draft.employer} placeholder={'Employer name\nAddress\nCIN'} maxLength={300} onChange={e=>edit({employer:e.target.value})}/></Field>
   <Field label="Employee name"><input value={draft.employee} maxLength={100} onChange={e=>edit({employee:e.target.value})}/></Field>
   <Field label="Employee reference (optional)"><input value={draft.employeeId} maxLength={35} onChange={e=>edit({employeeId:e.target.value})}/></Field>
   <Field label="Designation (optional)"><input value={draft.designation} maxLength={40} onChange={e=>edit({designation:e.target.value})}/></Field>
   <Field label="Department (optional)"><input value={draft.department} maxLength={40} onChange={e=>edit({department:e.target.value})}/></Field>
   <Field label="PAN (optional)"><input value={draft.pan} maxLength={20} onChange={e=>edit({pan:e.target.value})}/></Field>
   <Field label="Bank account (optional)"><input value={draft.bank} placeholder="HDFC ··4471" maxLength={40} onChange={e=>edit({bank:e.target.value})}/></Field>
   <Field label="Days paid (optional)"><input value={draft.daysPaid} placeholder="30 / 30" maxLength={20} onChange={e=>edit({daysPaid:e.target.value})}/></Field>
   <Field label="UAN (optional)"><input value={draft.uan} maxLength={20} onChange={e=>edit({uan:e.target.value})}/></Field>
   <Field label="Pay month (YYYY-MM)"><input value={draft.month} placeholder="2026-11" maxLength={7} onChange={e=>edit({month:e.target.value})}/></Field>
   <Field label="Currency"><select value={draft.currency} onChange={e=>edit({currency:e.target.value})}>{payCurrencies.map(code=><option key={code}>{code}</option>)}</select></Field>
  </div>
  <p className="biz-footnote">Add one entry per line, like “Base pay | 30000”. Use positive amounts for deductions.</p>
  <div className="biz-record-formatted">
   <div><label htmlFor="salary-earnings">Earnings</label><textarea id="salary-earnings" rows={4} placeholder="Base pay | 60000" value={draft.earnings} maxLength={1800} onChange={e=>edit({earnings:e.target.value})}/></div>
   <div><label htmlFor="salary-deductions">Deductions (optional)</label><textarea id="salary-deductions" rows={4} placeholder="Provident fund | 7200" value={draft.deductions} maxLength={1800} onChange={e=>edit({deductions:e.target.value})}/></div>
  </div>
 </>;
}

function ExpenseFields({draft,edit}:{draft:ExpenseDraft;edit:(patch:Partial<ExpenseDraft>)=>void}){
 const row=(id:number,patch:Partial<ExpenseLine>)=>edit({lines:draft.lines.map(line=>line.id===id?{...line,...patch}:line)});
 const next=Math.max(0,...draft.lines.map(line=>line.id))+1;
 return <>
  <div className="biz-grid">
   <Field label="Report reference"><input value={draft.reference} placeholder="EXP-2026-088" maxLength={40} onChange={e=>edit({reference:e.target.value})}/></Field>
   <Field label="Prepared by"><input value={draft.preparedBy} maxLength={90} onChange={e=>edit({preparedBy:e.target.value})}/></Field>
   <Field label="Report date"><input type="date" min="1900-01-01" max="2200-12-31" value={draft.date} onChange={e=>edit({date:e.target.value})}/></Field>
   <Field label="Currency"><select value={draft.currency} onChange={e=>edit({currency:e.target.value})}>{expenseCurrencies.map(code=><option key={code}>{code}</option>)}</select></Field>
   <Field label="Approver (optional)"><input value={draft.approver} maxLength={90} onChange={e=>edit({approver:e.target.value})}/></Field>
   <Field label="Approver role (optional)"><input value={draft.approverRole} maxLength={60} onChange={e=>edit({approverRole:e.target.value})}/></Field>
   <Field label="Reviewed on (optional)"><input type="date" min="1900-01-01" max="2200-12-31" value={draft.reviewed} onChange={e=>edit({reviewed:e.target.value})}/></Field>
  </div>
  <div className="biz-items">{draft.lines.map((line,index)=>
   <fieldset key={line.id}><legend>Expense {index+1}</legend><div className="biz-grid">
    <Field label="Date"><input type="date" min="1900-01-01" max="2200-12-31" value={line.date} onChange={e=>row(line.id,{date:e.target.value})}/></Field>
    <Field label="Category"><input value={line.category} placeholder="Travel" maxLength={35} onChange={e=>row(line.id,{category:e.target.value})}/></Field>
    <Field label="Description" wide><input value={line.description} maxLength={100} onChange={e=>row(line.id,{description:e.target.value})}/></Field>
    <Field label="Amount"><input value={line.amount} inputMode="decimal" placeholder="0.00" maxLength={10} onChange={e=>row(line.id,{amount:e.target.value})}/></Field>
    <Field label="Status"><select value={line.status} onChange={e=>row(line.id,{status:e.target.value as ExpenseStatus})}>{expenseStatuses.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select></Field>
    {draft.lines.length>1&&<button type="button" className="biz-button" aria-label={'Remove expense '+(index+1)} onClick={()=>edit({lines:draft.lines.filter(item=>item.id!==line.id)})}><Trash2 size={16}/>Remove</button>}
   </div></fieldset>
  )}</div>
  <button type="button" className="biz-button" disabled={draft.lines.length>=expenseLimit} onClick={()=>edit({lines:[...draft.lines,blankExpense(next)]})}><Plus size={17}/>Add expense</button>
 </>;
}
