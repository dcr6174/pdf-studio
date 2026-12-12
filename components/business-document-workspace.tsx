'use client';
import {StudioGlyph} from '@/components/studio-glyph';
import {useMemo,useState,useSyncExternalStore} from 'react';
import {nativeSaveToDownloads} from '@/lib/app-bridge';
import {purchaseOrderGuides} from '@/lib/purchase-order-guides';
import Link from '@/components/browser-link';
import {blankLine,businessDocuments,currencies,freshBusinessDraft,getBusinessDocument,prepareBusinessDocument,sampleBusinessDraft,type BusinessDraft,type BusinessSlug} from '@/lib/business-documents';

const subscribe=()=>()=>{};
const samplePurchaseOrder=():BusinessDraft=>({...freshBusinessDraft(),reference:'PO-DEMO-024',date:'2026-04-15',deliveryBy:'2026-05-01',sender:'North Wind Studio',recipient:'Bluebird Workshop',shipTo:'Receiving desk\n12 Market Street',notes:'Use the rear loading entrance.',currency:'INR',tax:'10',shipping:'50.00',lines:[{name:'Notebook packs',quantity:'2',price:'100.00'},{name:'Pencil box',quantity:'1',price:'50.00'}]});

export function BusinessDocumentWorkspace({slug}:{slug:BusinessSlug}){
 const doc=getBusinessDocument(slug)!;
 const purchase=slug==='purchase-order';
 const ready=useSyncExternalStore(subscribe,()=>true,()=>false);
 const [draft,setDraft]=useState(freshBusinessDraft);
 const [pending,setPending]=useState(false);
 const [feedback,setFeedback]=useState('');
 const [error,setError]=useState('');
 const priced=slug==='invoice'||slug==='quote'||purchase;
 const result=useMemo(()=>{try{return prepareBusinessDocument(slug,draft);}catch{return null;}},[slug,draft]);
 function set<K extends keyof BusinessDraft>(key:K,value:BusinessDraft[K]){
  setFeedback('');setError('');
  setDraft(d=>({...d,[key]:value}));
 }
 function line(i:number,key:keyof BusinessDraft['lines'][number],value:string){
  set('lines',draft.lines.map((r,j)=>i===j?{...r,[key]:value}:r));
 }
 function reset(value:BusinessDraft){setDraft(value);setError('');setFeedback('');}
 async function download(){
  setError('');setFeedback('');
  try{
   const validated=prepareBusinessDocument(slug,draft);
   setPending(true);
   const {textToPDF}=await import('@/lib/text-document');
   const font=await fetch('/fonts/NotoSans-Regular.ttf');
   if(!font.ok)throw Error('The local font could not load. Try again when online.');
   const bytes=await textToPDF(validated.text,new Uint8Array(await font.arrayBuffer()),{size:11});
   const blob=new Blob([new Uint8Array(bytes)],{type:'application/pdf'});
   if(purchase&&await nativeSaveToDownloads(blob,validated.filename)){setFeedback('PDF saved.');return;}
   const url=URL.createObjectURL(blob);
   const anchor=document.createElement('a');anchor.href=url;anchor.download=validated.filename;anchor.click();
   setTimeout(()=>URL.revokeObjectURL(url),10000);
   setFeedback('PDF downloaded.');
  }catch(e){setError(e instanceof Error?e.message:'The PDF could not be exported.');}
  finally{setPending(false);}
 }
 return <main className="biz-shell">
  <Link className="biz-back" href="/business">← All business documents</Link>
  <header className="biz-head"><p>PDF STUDIO / BUSINESS DOCUMENTS</p><StudioGlyph id={slug} category="business" size={46}/><h1>{doc.title}</h1><p>{doc.description} Your details stay on this device.</p></header>
  <div className="biz-layout">
   <form className="biz-form" noValidate onSubmit={e=>{e.preventDefault();if(!pending)void download();}}>
    <fieldset disabled={pending}>
     <legend>{purchase?'Purchase details':'Document details'}</legend>
     <div className="biz-grid">
      <label>{purchase?'PO number':'Reference'}<input value={draft.reference} onChange={e=>set('reference',e.target.value)} maxLength={50} required/></label>
      <label>{purchase?'Order date':'Issue date'}<input type="date" value={draft.date} onChange={e=>set('date',e.target.value)} required/></label>
      {purchase&&<label>Requested delivery date (optional)<input type="date" value={draft.deliveryBy??''} onChange={e=>set('deliveryBy',e.target.value)}/></label>}
      {slug==='quote'&&<label>Valid until (optional)<input type="date" value={draft.validUntil} onChange={e=>set('validUntil',e.target.value)}/></label>}
      {slug!=='packing-slip'&&<label>Currency<select value={draft.currency} onChange={e=>set('currency',e.target.value)}>{currencies.map(c=><option key={c}>{c}</option>)}</select></label>}
      <label>{slug==='packing-slip'?'Ship from':purchase?'Buyer name and details':'From name and details'}<textarea value={draft.sender} onChange={e=>set('sender',e.target.value)} maxLength={300} required/></label>
      <label>{slug==='packing-slip'?'Ship to':purchase?'Supplier name and details':'Recipient name and details'}<textarea value={draft.recipient} onChange={e=>set('recipient',e.target.value)} maxLength={300} required/></label>
      {purchase&&<label>Delivery destination<textarea value={draft.shipTo??''} onChange={e=>set('shipTo',e.target.value)} maxLength={300} required/></label>}
     </div>
    </fieldset>
    <fieldset disabled={pending}>
     <legend>{slug==='receipt'?'Payment':'Line items'}</legend>
     {slug==='receipt'?<div className="biz-grid">
      <label>Amount received<input inputMode="decimal" value={draft.paid} onChange={e=>set('paid',e.target.value)} maxLength={10} required/></label>
      <label>Payment method (optional)<input value={draft.method} maxLength={100} onChange={e=>set('method',e.target.value)}/></label>
     </div>:<>
      <div className="biz-items">{draft.lines.map((item,i)=><div className="biz-item" key={i}>
       <label>Item {i+1} description<input value={item.name} onChange={e=>line(i,'name',e.target.value)} maxLength={140} required/></label>
       <label>Quantity<input inputMode="numeric" value={item.quantity} onChange={e=>line(i,'quantity',e.target.value)} maxLength={4} required/></label>
       {priced&&<label>Unit price<input inputMode="decimal" value={item.price} onChange={e=>line(i,'price',e.target.value)} maxLength={10} required/></label>}
       <button type="button" className="biz-button" aria-label={'Remove item '+(i+1)} disabled={draft.lines.length===1} onClick={()=>set('lines',draft.lines.filter((_,j)=>i!==j))}>Remove</button>
      </div>)}</div>
      <button type="button" className="biz-button" disabled={draft.lines.length>=20} onClick={()=>set('lines',[...draft.lines,blankLine()])}>+ Add item</button>
      {purchase&&<label>Shipping charge (optional)<input inputMode="decimal" value={draft.shipping??''} onChange={e=>set('shipping',e.target.value)} maxLength={10}/></label>}
      {priced&&<label>Manual tax rate (%)<input inputMode="decimal" value={draft.tax} onChange={e=>set('tax',e.target.value)} maxLength={6} required/></label>}
     </>}
    </fieldset>
    <fieldset disabled={pending}>
     <legend>Finish</legend>
     <label>{purchase?'Delivery instructions (optional)':'Notes (optional)'}<textarea maxLength={600} value={draft.notes} onChange={e=>set('notes',e.target.value)}/></label>
     <div className="biz-actions"><button type="submit" className="biz-button biz-primary" disabled={purchase&&!ready}>{pending?'Preparing PDF…':'Download PDF'}</button><button type="button" className="biz-button" disabled={purchase&&!ready} onClick={()=>reset(purchase?samplePurchaseOrder():sampleBusinessDraft())}>Try sample</button><button type="button" className="biz-button" onClick={()=>reset(freshBusinessDraft())}>Clear</button></div>
     {error&&<p className="biz-error" role="alert">{error}</p>}
     <p role="status">{feedback}</p>
    </fieldset>
   </form>
   <section className="biz-preview" aria-labelledby="biz-preview">
    <div className="biz-preview-head"><h2 id="biz-preview">Preview</h2>{result?.formattedTotal&&<strong>{result.formattedTotal}</strong>}</div>
    {result?<pre>{result.text}</pre>:<p>Fill in the required details or try the sample to preview your PDF.</p>}
    <p className="biz-footnote">{purchase?'Tax is applied to items only at the rate you enter. Export creates a PDF; it does not submit an order, send an email, or make a payment.':priced?'The tax rate is supplied by you. This tool does not validate local invoicing or tax requirements.':'Review the details before sharing the document.'}</p>
   </section>
  </div>
  {purchase&&<nav aria-label="Purchase order guides" className="biz-links">{purchaseOrderGuides.map(guide=><Link key={guide.slug} href={'/business/guides/'+guide.slug}>{guide.title} →</Link>)}</nav>}
  <nav aria-label="Related business documents" className="biz-links">{businessDocuments.filter(item=>item.slug!==slug).map(item=><Link key={item.slug} href={'/business/'+item.slug}>{item.title} →</Link>)}</nav>
 </main>;
}
