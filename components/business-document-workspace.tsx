'use client';
import {ArrowLeft, ArrowUpRight, Check, Download, FileText, FlaskConical, LockKeyhole, Plus, RotateCcw, Trash2, Undo2} from 'lucide-react';
import {DocumentDesign,DocumentPaper,initialDesign} from './document-design';
import {StudioGlyph} from '@/components/studio-glyph';
import {useMemo,useRef,useState,useSyncExternalStore} from 'react';
import {downloadLocal} from '@/lib/download-local';
import {purchaseOrderGuides} from '@/lib/purchase-order-guides';
import Link from '@/components/browser-link';
import {blankLine,businessDocuments,currencies,freshBusinessDraft,getBusinessDocument,prepareBusinessDocument,sampleBusinessDraft,type BusinessDraft,type BusinessSlug} from '@/lib/business-documents';

const formId='business-document-form';
const documentUI={
 invoice:{reference:'INV-001',parties:'From & bill to',section:'Line items',sampleNote:'Thank you for working with us.'},
 receipt:{reference:'REC-001',parties:'Payment parties',section:'Payment received',sampleNote:'Thank you for your payment.'},
 quote:{reference:'QUOTE-001',parties:'From & prepared for',section:'Quoted items',sampleNote:'This quote covers the items listed above.'},
 'purchase-order':{reference:'PO-001',parties:'Buyer, supplier & delivery',section:'Order items',sampleNote:''},
 'packing-slip':{reference:'PACK-001',parties:'Shipping addresses',section:'Shipment contents',sampleNote:'Two cartons. Please check all items on arrival.'},
} satisfies Record<BusinessSlug,{reference:string;parties:string;section:string;sampleNote:string}>;
const subscribe=()=>()=>{};
const samplePurchaseOrder=():BusinessDraft=>({...freshBusinessDraft(),reference:'PO-DEMO-024',date:'2026-04-15',deliveryBy:'2026-05-01',sender:'North Wind Studio',recipient:'Bluebird Workshop',shipTo:'Receiving desk\n12 Market Street',notes:'Use the rear loading entrance.',currency:'INR',tax:'10',shipping:'50.00',lines:[{name:'Notebook packs',quantity:'2',price:'100.00'},{name:'Pencil box',quantity:'1',price:'50.00'}]});

export function BusinessDocumentWorkspace({slug}:{slug:BusinessSlug}){
 const doc=getBusinessDocument(slug)!;
 const purchase=slug==='purchase-order';
 const packing=slug==='packing-slip';
 const ui=documentUI[slug];
 const editor=useRef<HTMLFormElement>(null);
 const preview=useRef<HTMLElement>(null);
 const alert=useRef<HTMLParagraphElement>(null);
 const ready=useSyncExternalStore(subscribe,()=>true,()=>false);
 const [design,setDesign]=useState(initialDesign);
 const totalLabel=purchase?'Order total':slug==='receipt'?'Amount received':'Total';
 const [draft,setDraft]=useState(freshBusinessDraft);
 const [undo,setUndo]=useState<BusinessDraft|null>(null);
 const [pending,setPending]=useState(false);
 const [feedback,setFeedback]=useState('');
 const [error,setError]=useState('');
 const priced=slug==='invoice'||slug==='quote'||purchase;
 const result=useMemo(()=>{try{return prepareBusinessDocument(slug,draft);}catch{return null;}},[slug,draft]);
 function set<K extends keyof BusinessDraft>(key:K,value:BusinessDraft[K]){
  setUndo(null);setFeedback('');setError('');
  setDraft(d=>({...d,[key]:value}));
 }
 function line(i:number,key:keyof BusinessDraft['lines'][number],value:string){
  set('lines',draft.lines.map((r,j)=>i===j?{...r,[key]:value}:r));
 }
 function replace(value:BusinessDraft){setDraft(value);setError('');setFeedback('');}
 function reset(value:BusinessDraft){setUndo(draft);replace(value);}
 function focus(target:HTMLElement|null){target?.scrollIntoView({block:'start'});target?.focus({preventScroll:true});}
 function loadSample(){
  const sample=sampleBusinessDraft();
  reset(purchase?samplePurchaseOrder():{...sample,reference:ui.reference,notes:ui.sampleNote,lines:packing?[{name:'Notebook packs',quantity:'2',price:''},{name:'Pencil box',quantity:'1',price:''}]:sample.lines});
  if(window.matchMedia('(max-width: 820px)').matches)focus(preview.current);
 }
 async function download(){
  setError('');setFeedback('');
  try{
   const validated=prepareBusinessDocument(slug,draft);
   setPending(true);
   const {textToPDF}=await import('@/lib/text-document');
   const font=await fetch('/fonts/NotoSans-Regular.ttf');
   if(!font.ok)throw Error('The local font could not load. Try again when online.');
   const bytes=await textToPDF(validated.text,new Uint8Array(await font.arrayBuffer()),{size:11,stationery:{...design,summary:validated.formattedTotal?totalLabel+'   '+validated.formattedTotal:undefined}});
   const blob=new Blob([new Uint8Array(bytes)],{type:'application/pdf'});
   setFeedback(await downloadLocal(blob,validated.filename));
  }catch(e){setError(e instanceof Error?e.message:'The PDF could not be exported.');requestAnimationFrame(()=>alert.current?.focus());}
  finally{setPending(false);}
 }
 return <main className="biz-shell biz-maker">
  <div className="biz-maker-trail">
   <Link className="biz-back" href="/business"><ArrowLeft size={16} aria-hidden="true"/>Business documents</Link>
   <span><LockKeyhole size={15} aria-hidden="true"/>On your device</span>
  </div>
  <header className="biz-maker-head">
   <div className="biz-maker-title"><StudioGlyph id={slug} category="business" size={44}/><div><h1>{doc.title}</h1><p>{doc.description}</p></div></div>
   <div className="biz-maker-tools">
    <button type="button" className="biz-button" disabled={pending||(purchase&&!ready)} onClick={loadSample}><FlaskConical size={16} aria-hidden="true"/>Try sample</button>
    <button type="button" className="biz-button" disabled={pending} onClick={()=>reset(freshBusinessDraft())}><RotateCcw size={16} aria-hidden="true"/>Clear</button>
    {undo&&<button type="button" className="biz-button" disabled={pending} onClick={()=>{replace(undo);setUndo(null);}}><Undo2 size={16} aria-hidden="true"/>Undo</button>}
   </div>
  </header>
  <div className="biz-layout">
   <form className="biz-form" id={formId} ref={editor} tabIndex={-1} noValidate onSubmit={e=>{e.preventDefault();if(!pending)void download();}}>
    <fieldset disabled={pending}>
     <legend>{purchase?'Purchase details':'Document details'}</legend>
     <div className="biz-grid">
      <label>{purchase?'PO number':'Reference'}<input placeholder={ui.reference} value={draft.reference} onChange={e=>set('reference',e.target.value)} maxLength={50} required/></label>
      <label>{purchase?'Order date':'Issue date'}<input type="date" min="1900-01-01" max="2200-12-31" value={draft.date} onChange={e=>set('date',e.target.value)} required/></label>
      {purchase&&<label>Requested delivery date (optional)<input type="date" min={draft.date||'1900-01-01'} max="2200-12-31" value={draft.deliveryBy??''} onChange={e=>set('deliveryBy',e.target.value)}/></label>}
      {slug==='quote'&&<label>Valid until (optional)<input type="date" min={draft.date||'1900-01-01'} max="2200-12-31" value={draft.validUntil} onChange={e=>set('validUntil',e.target.value)}/></label>}
      {!packing&&<label>Currency<select value={draft.currency} onChange={e=>set('currency',e.target.value)}>{currencies.map(c=><option key={c}>{c}</option>)}</select></label>}
     </div>
     <DocumentDesign design={design} disabled={pending} change={next=>{setDesign(next);setFeedback('');}}/>
    </fieldset>
    <fieldset disabled={pending}>
     <legend>{ui.parties}</legend>
     <div className="biz-grid">
      <label>{packing?'Ship from':purchase?'Buyer name and details':'From name and details'}<textarea placeholder={packing?'Sender name and return address':'Name or business, address'} value={draft.sender} onChange={e=>set('sender',e.target.value)} maxLength={300} required/></label>
      <label>{packing?'Ship to':purchase?'Supplier name and details':'Recipient name and details'}<textarea placeholder={packing?'Recipient name and shipping address':'Name or business, address'} value={draft.recipient} onChange={e=>set('recipient',e.target.value)} maxLength={300} required/></label>
      {purchase&&<label className="biz-maker-wide">Delivery destination<textarea placeholder="Delivery address and receiving contact" value={draft.shipTo??''} onChange={e=>set('shipTo',e.target.value)} maxLength={300} required/></label>}
     </div>
    </fieldset>
    <fieldset disabled={pending}>
     <legend>{ui.section}</legend>
     {slug==='receipt'?<div className="biz-grid">
      <label>Amount received<input placeholder="0.00" inputMode="decimal" value={draft.paid} onChange={e=>set('paid',e.target.value)} maxLength={10} required/></label>
      <label>Payment method (optional)<input placeholder="e.g. bank transfer" value={draft.method} maxLength={100} onChange={e=>set('method',e.target.value)}/></label>
     </div>:<>
      <div className="biz-items">{draft.lines.map((item,i)=><div className={priced?'biz-item biz-item-priced':'biz-item'} key={i}>
       <label>Item {i+1} description<input placeholder={packing?'What is in the shipment?':'Product or service'} value={item.name} onChange={e=>line(i,'name',e.target.value)} maxLength={140} required/></label>
       <label>Quantity<input inputMode="numeric" value={item.quantity} onChange={e=>line(i,'quantity',e.target.value)} maxLength={4} required/></label>
       {priced&&<label>Unit price<input placeholder="0.00" inputMode="decimal" value={item.price} onChange={e=>line(i,'price',e.target.value)} maxLength={10} required/></label>}
       <button type="button" className="biz-button biz-remove" aria-label={'Remove item '+(i+1)} title={'Remove item '+(i+1)} disabled={draft.lines.length===1} onClick={()=>{set('lines',draft.lines.filter((_,j)=>i!==j));setUndo(draft);}}><Trash2 size={17} aria-hidden="true"/></button>
      </div>)}</div>
      <button type="button" className="biz-button biz-add" disabled={draft.lines.length>=20} onClick={()=>set('lines',[...draft.lines,blankLine()])}><Plus size={17} aria-hidden="true"/>Add item</button>
      {draft.lines.length===20&&<p className="biz-maker-hint">20-item limit reached.</p>}
     </>}
    </fieldset>
    <fieldset disabled={pending}>
     <legend>{priced?'Adjustments & notes':'Notes'}</legend>
     <div className="biz-grid">
      {priced&&<label>Manual tax rate (%)<input inputMode="decimal" value={draft.tax} onChange={e=>set('tax',e.target.value)} maxLength={6} required/></label>}
      {purchase&&<label>Shipping charge (optional)<input placeholder="0.00" inputMode="decimal" value={draft.shipping??''} onChange={e=>set('shipping',e.target.value)} maxLength={10}/></label>}
      <label className="biz-maker-wide">{purchase?'Delivery instructions (optional)':'Notes (optional)'}<textarea placeholder={purchase?'e.g. use the loading entrance':packing?'e.g. number of cartons':'Any details to include on the PDF'} maxLength={600} value={draft.notes} onChange={e=>set('notes',e.target.value)}/></label>
     </div>
    </fieldset>
    <button className="biz-button biz-to-preview" type="button" onClick={()=>focus(preview.current)}><FileText size={17} aria-hidden="true"/>Review &amp; download</button>
   </form>
   <aside className="biz-maker-side" aria-label="Document preview and export">
    <section className="biz-preview" aria-labelledby="biz-preview" ref={preview} tabIndex={-1}>
     <div className="biz-preview-head"><h2 id="biz-preview">Live preview</h2>{result?.formattedTotal&&<strong>{result.formattedTotal}</strong>}</div>
     {result?<div className="biz-maker-paper" tabIndex={0} role="region" aria-label="PDF content preview"><DocumentPaper design={design} text={result.text} label={totalLabel} total={result.formattedTotal}/></div>:
      <div className="biz-preview-empty"><FileText size={27} aria-hidden="true"/><h3>Your {doc.heading.toLowerCase()} goes here</h3><p>Fill in the required details or choose Try sample to see what the PDF will contain.</p></div>}
    </section>
    <div className="biz-maker-export">
     <div className="biz-maker-action-row">
      <button className="biz-button biz-to-editor" type="button" onClick={()=>focus(editor.current)}>Back to edit</button>
      <button className="biz-button biz-primary" form={formId} type="submit" disabled={pending||(purchase&&!ready)}><Download size={18} aria-hidden="true"/>{pending?'Preparing PDF…':'Download PDF'}</button>
     </div>
     {error&&<p className="biz-error" role="alert" ref={alert} tabIndex={-1}>{error}</p>}
     <div role="status" className={feedback?'biz-maker-success':undefined}>{feedback&&<><Check size={17} aria-hidden="true"/>{feedback}</>}</div>
    </div>
    <p className="biz-footnote">{purchase?'Tax applies to items, not shipping. The PDF does not submit an order, send an email, or make a payment.':priced?'You supply the tax rate. The tool does not check local tax requirements.':packing?'The packing slip shows quantities only, not prices.':'This receipt records a payment; it does not collect one.'}</p>
   </aside>
  </div>
  {purchase&&<nav aria-label="Purchase order guides" className="biz-links">{purchaseOrderGuides.map(guide=><Link key={guide.slug} href={'/business/guides/'+guide.slug}>{guide.title}<ArrowUpRight size={16} aria-hidden="true"/></Link>)}</nav>}
  <nav aria-label="Related business documents" className="biz-links">{businessDocuments.filter(item=>item.slug!==slug).map(item=><Link key={item.slug} href={'/business/'+item.slug}>{item.title}<ArrowUpRight size={16} aria-hidden="true"/></Link>)}</nav>
 </main>;
}
