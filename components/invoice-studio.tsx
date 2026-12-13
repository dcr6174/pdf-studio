'use client';
import {StudioGlyph} from './studio-glyph';
import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {ArrowLeft,ArrowUpRight,Check,Copy,Download,FlaskConical,ImagePlus,LockKeyhole,Plus,RotateCcw,Trash2,Undo2} from 'lucide-react';
import Link from './browser-link';
import Image from './browser-image';
import {ExportStamp} from './export-stamp';
import {blankLine,businessDocuments,currencies,formatBusinessMoney,freshBusinessDraft,prepareBusinessDocument,sampleBusinessDraft,type BusinessDraft} from '@/lib/business-documents';
import {downloadLocal} from '@/lib/download-local';
import './invoice-studio.css';

const inks={Iris:'#5639bd',Ocean:'#145ab2',Pine:'#076655',Graphite:'#273349',Berry:'#a42a59'};
type Invoice={draft:BusinessDraft;ink:string;logo?:string};
const initial=():Invoice=>({draft:freshBusinessDraft(),ink:inks.Iris});
const blank='—';
function totals(draft:BusinessDraft){
 // Amounts can be previewed while the user is still filling in contact details.
 try{return prepareBusinessDocument('invoice',{...draft,reference:'Draft',date:'2000-01-01',due:'',sender:'Sender',recipient:'Recipient',lines:draft.lines.map(item=>({...item,name:item.name||'Item'}))});}
 catch{return null;}
}

async function readLogo(file:File){
 if(file.size>3*1024*1024||!['image/jpeg','image/png'].includes(file.type))throw Error('Choose a PNG or JPEG logo up to 3 MB.');
 const image=await createImageBitmap(file);
 try{
  const canvas=document.createElement('canvas'),ratio=Math.min(1,520/image.width,260/image.height);
  canvas.width=Math.max(1,Math.round(image.width*ratio));canvas.height=Math.max(1,Math.round(image.height*ratio));
  const ctx=canvas.getContext('2d');
  if(!ctx)throw Error('Could not read this image.');
  ctx.drawImage(image,0,0,canvas.width,canvas.height);
  return canvas.toDataURL('image/png');
 }finally{image.close();}
}

function InvoiceSheet({invoice,quote}:{invoice:Invoice;quote:ReturnType<typeof totals>}){
 const {draft:d,logo}=invoice,summary=quote?.invoice;
 const money=(n?:number)=>n===undefined?blank:formatBusinessMoney(n,d.currency);
 return <article className="invoice-paper" aria-label="Invoice layout">
  <div className="inv-paper-head">
   <div>{logo&&<Image src={logo} alt="Business logo" width={100} height={45}/>}<b>INVOICE</b></div>
   <div>Issued <span>{d.date||blank}</span>{d.due&&<>Due <span>{d.due}</span></>}</div>
  </div>
  <p>Reference <b>{d.reference||blank}</b></p>
  <div className="inv-parties">{[d.sender,d.recipient].map((v,i)=><div key={i}><b>{i?'Bill to':'From'}</b><div className="inv-address-text">{v||(i?'Client details':'Your business')}</div></div>)}</div>
  <table><thead><tr><th>Description</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead>
   <tbody>{d.lines.map((item,i)=><tr key={i}><td>{item.name||'Item '+(i+1)}</td><td>{item.quantity||blank}</td>
    <td>{item.price||blank}</td><td>{summary?money(summary.amounts[i]).slice(4):blank}</td></tr>)}</tbody>
  </table>
  <dl>
   <div><dt>Subtotal</dt><dd>{money(summary?.subtotal)}</dd></div>
   {!!summary?.discount&&<div><dt>Discount ({d.discount}%)</dt><dd>−{money(summary.discount)}</dd></div>}
   <div><dt>Tax ({d.tax||'0'}%)</dt><dd>{money(summary?.tax)}</dd></div>
   {!!summary?.paid&&<><div><dt>Total</dt><dd>{quote?.formattedTotal}</dd></div><div><dt>Paid</dt><dd>{money(summary.paid)}</dd></div></>}
   <div><dt>{summary?.paid?'Balance due':'Total'}</dt><dd>{money(summary?.balance)}</dd></div>
  </dl>
  {d.notes.trim()&&<><b>Notes &amp; payment details</b><pre>{d.notes}</pre></>}
 </article>;
}

export function InvoiceStudio(){
 const [invoice,setInvoice]=useState<Invoice>(initial),[undo,setUndo]=useState<Invoice>();
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [dirty,setDirty]=useState(false);
 const logoInput=useRef<HTMLInputElement>(null),preview=useRef<HTMLElement>(null),editor=useRef<HTMLFormElement>(null);
 const {draft:d,ink,logo}=invoice,quote=totals(d);
 const hasContent=!!(d.reference||d.sender||d.recipient||d.date||logo||d.notes||d.due||d.tax!=='0'||d.discount||d.deposit||d.lines.some(l=>l.price||l.name||l.quantity!=='1'));
 useEffect(()=>{
  if(!dirty)return;
  const guard=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue=true;};
  window.addEventListener('beforeunload',guard);
  return ()=>window.removeEventListener('beforeunload',guard);
 },[dirty]);
 function change(patch:Partial<Invoice>){
  setUndo(undefined);setInvoice(v=>({...v,...patch}));setError('');setNotice('');setDirty(true);
 }
 function edit(patch:Partial<BusinessDraft>){change({draft:{...d,...patch}});}
 function line(index:number,patch:Partial<BusinessDraft['lines'][number]>){
  edit({lines:d.lines.map((l,i)=>i===index?{...l,...patch}:l)});
 }
 function replace(next:Invoice){
  if(hasContent&&!window.confirm('Replace this invoice? You can undo this change.'))return;
  change(next);setUndo(hasContent?invoice:undefined);
  if(!next.draft.reference)setDirty(false);
 }
 async function download(){
  if(busy)return;
  setError('');setNotice('');
  try{
   const prepared=prepareBusinessDocument('invoice',d);
   setBusy(true);
   const {invoicePDF}=await import('@/lib/invoice-pdf');
   const data=await invoicePDF(d,ink,logo);
   setNotice(await downloadLocal(new Blob([new Uint8Array(data)],{type:'application/pdf'}),prepared.filename));
   setDirty(false);
  }catch(err){setError(err instanceof Error?err.message:'Unable to create the invoice. Check your entries.');}
  finally{setBusy(false);}
 }
 return <main className="inv-studio" style={{'--inv-ink':ink} as CSSProperties}>
  <div className="inv-trail"><Link href="/business"><ArrowLeft size={16}/>Business documents</Link><span><LockKeyhole size={14}/>On your device</span></div>
  <header className="inv-title"><div><h1><StudioGlyph id="invoice" category="business" size={44}/>Invoice generator</h1><p>Create an itemized invoice and download it as a PDF.</p></div>
   <div className="inv-tools">
    <button type="button" disabled={busy} onClick={()=>replace({...initial(),draft:sampleBusinessDraft()})}><FlaskConical size={16}/>Try sample</button>
    <button type="button" disabled={busy} onClick={()=>replace(initial())}><RotateCcw size={16}/>Clear</button>
    {undo&&<button type="button" disabled={busy} onClick={()=>change(undo)}><Undo2 size={16}/>Undo</button>}
   </div>
  </header>
  <div className="inv-columns">
   <form tabIndex={-1} ref={editor} id="invoice-form" noValidate onSubmit={e=>{e.preventDefault();void download();}}>
    <fieldset disabled={busy}>
     <legend>Invoice details</legend>
     <div className="inv-grid">
      <label>Reference<input required maxLength={50} value={d.reference} placeholder="INV-001" onChange={e=>edit({reference:e.target.value})}/></label>
      <label>Currency<select value={d.currency} onChange={e=>edit({currency:e.target.value})}>{currencies.map(c=><option key={c}>{c}</option>)}</select></label>
      <label>Issue date<input required type="date" min="1900-01-01" max="2200-12-31" value={d.date} onChange={e=>edit({date:e.target.value})}/></label>
      <label>Due date (optional)<input type="date" min={d.date||'1900-01-01'} max="2200-12-31" value={d.due||''} onChange={e=>edit({due:e.target.value})}/></label>
     </div>
     <div className="inv-design">
      <input ref={logoInput} type="file" accept="image/png,image/jpeg" hidden aria-label="Business logo" onChange={async e=>{
       const file=e.target.files?.[0];e.target.value='';if(!file)return;
       setBusy(true);
       try{change({logo:await readLogo(file)});}catch{setError('Choose a readable PNG or JPEG logo up to 3 MB.');}
       finally{setBusy(false);}
      }}/>
      <button type="button" onClick={()=>logoInput.current?.click()}>{logo?<Image src={logo} alt="" width={26} height={24}/>:<ImagePlus size={17}/>}{logo?'Change logo':'Add logo'}</button>
      {logo&&<button type="button" aria-label="Remove logo" onClick={()=>change({logo:undefined})}><Trash2 size={16}/></button>}
      <div role="group" aria-label="Invoice colour">{Object.entries(inks).map(([name,value])=><button type="button" key={name} title={name} aria-label={name} aria-pressed={ink===value} style={{'--swatch':value} as CSSProperties} onClick={()=>change({ink:value})}>{ink===value&&<Check size={16}/>}</button>)}</div>
     </div>
    </fieldset>
    <fieldset disabled={busy}>
     <legend>From &amp; bill to</legend>
     <div className="inv-grid inv-address">
      <label>From name and details<textarea required maxLength={300} rows={4} value={d.sender} placeholder="Your business, address and tax ID" onChange={e=>edit({sender:e.target.value})}/></label>
      <label>Recipient name and details<textarea required maxLength={300} rows={4} value={d.recipient} placeholder="Client name and billing address" onChange={e=>edit({recipient:e.target.value})}/></label>
     </div>
    </fieldset>
    <fieldset disabled={busy}>
     <legend>Line items</legend>
     {d.lines.map((item,i)=><div className="inv-line" key={i}>
      <label>Item {i+1} description<input required maxLength={140} value={item.name} placeholder="Product or service" onChange={e=>line(i,{name:e.target.value})}/></label>
      <label>Quantity<input required inputMode="numeric" maxLength={4} value={item.quantity} onChange={e=>line(i,{quantity:e.target.value})}/></label>
      <label>Unit price<input required inputMode="decimal" maxLength={10} value={item.price} placeholder="0.00" onChange={e=>line(i,{price:e.target.value})}/></label>
      <button type="button" aria-label={'Duplicate item '+(i+1)} disabled={d.lines.length>=20} onClick={()=>edit({lines:[...d.lines.slice(0,i+1),{...item},...d.lines.slice(i+1)]})}><Copy size={16}/></button>
      <button type="button" aria-label={'Remove item '+(i+1)} disabled={d.lines.length===1} onClick={()=>{edit({lines:d.lines.filter((_,j)=>i!==j)});setUndo(invoice);}}><Trash2 size={16}/></button>
     </div>)}
     <button type="button" disabled={d.lines.length>=20} onClick={()=>edit({lines:[...d.lines,blankLine()]})}><Plus size={18}/>Add item</button>
    </fieldset>
    <fieldset disabled={busy}>
     <legend>Adjustments &amp; payment</legend>
     <div className="inv-grid">
      <label>Discount (%)<input inputMode="decimal" maxLength={6} placeholder="0" value={d.discount||''} onChange={e=>edit({discount:e.target.value})}/></label>
      <label>Manual tax rate (%)<input required inputMode="decimal" maxLength={6} value={d.tax} onChange={e=>edit({tax:e.target.value})}/></label>
      <label>Amount paid ({d.currency})<input inputMode="decimal" maxLength={10} placeholder="0.00" value={d.deposit||''} onChange={e=>edit({deposit:e.target.value})}/></label>
      <p>Tax applies after the discount. Payments reduce the balance due.</p>
      <label className="inv-notes">Notes &amp; payment details<textarea rows={3} maxLength={600} value={d.notes} placeholder="Payment instructions or a thank-you note" onChange={e=>edit({notes:e.target.value})}/></label>
     </div>
    </fieldset>
   </form>
   <aside className="inv-side" aria-label="Invoice preview and export">
    <section tabIndex={-1} ref={preview} className="biz-preview inv-preview">
     <div className="biz-preview-head"><h2>Live preview</h2><strong aria-live="polite">{quote?.formattedTotal||blank}</strong></div>
     <InvoiceSheet invoice={invoice} quote={quote}/>
    </section>
    <div className="inv-export">
     <button className="inv-jump" type="button" onClick={()=>{
      const toForm=(preview.current?.getBoundingClientRect().top??0)<window.innerHeight*.7;
      const target=toForm?editor.current:preview.current;
      target?.scrollIntoView({block:'start'});target?.focus({preventScroll:true});
     }}>Edit / preview</button>
     <button className="inv-primary" form="invoice-form" type="submit" disabled={busy}><Download size={18}/>{busy?'Preparing…':'Download PDF'}</button>
     {error&&<p role="alert">{error}</p>}
     {notice&&<div className="inv-confirm"><ExportStamp/><span role="status">{notice}</span></div>}
    </div>
   </aside>
  </div>
  <nav className="biz-links" aria-label="Related business documents">{businessDocuments.filter(t=>t.slug!=='invoice').map(t=><Link key={t.slug} href={'/business/'+t.slug}>{t.title}<ArrowUpRight size={16}/></Link>)}</nav>
 </main>;
}
