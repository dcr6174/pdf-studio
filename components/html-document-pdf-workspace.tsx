'use client';

import {Download, FileCode2, LockKeyhole} from 'lucide-react';
import {useRef,useState} from 'react';
import {downloadLocal} from '@/lib/download-local';
import type {HtmlPdfSettings} from '@/lib/html-document-pdf';
import {htmlPdfSample} from '@/lib/html-document-pdf-sample';
import './html-document-pdf-workspace.css';


export function HtmlDocumentPdfWorkspace({title,description}:{title:string;description:string}){
 const [source,setSource]=useState(''),[paper,setPaper]=useState<HtmlPdfSettings['paper']>('A4');
 const [orientation,setOrientation]=useState<HtmlPdfSettings['orientation']>('Portrait');
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 const [result,setResult]=useState<{blob:Blob;pages:number}|null>(null);
 const input=useRef<HTMLInputElement>(null),generation=useRef(0);
 const resetResult=()=>{const version=++generation.current;setBusy(false);setResult(null);setMessage('');setError('');return version;};
 function change(text:string){resetResult();setSource(text);}
 async function read(file:File){
  const version=resetResult();setBusy(true);
  try{
   const {readHtmlDocument}=await import('@/lib/html-document-pdf');
   const text=await readHtmlDocument(file);
   if(version===generation.current){setSource(text);setMessage('HTML file opened.');}
  }catch(cause){if(version===generation.current)setError(cause instanceof Error?cause.message:'Could not open this HTML file.');}
  finally{if(version===generation.current)setBusy(false);}
 }
 async function convert(){
  const version=resetResult();setBusy(true);
  try{
   const {htmlDocumentPdf}=await import('@/lib/html-document-pdf');
   const output=await htmlDocumentPdf(source,{paper,orientation});
   if(version===generation.current){setResult(output);setMessage(output.pages===1?'1 page ready.':output.pages+' pages ready.');}
  }catch(cause){if(version===generation.current)setError(cause instanceof Error?cause.message:'Could not convert the HTML.');}
  finally{if(version===generation.current)setBusy(false);}
 }
 async function save(){
  if(!result)return;
  const version=generation.current;
  try{const text=await downloadLocal(result.blob,'html-document-pdf-studio.pdf');if(version===generation.current)setMessage(text);}
  catch{if(version===generation.current)setError('Could not start the download. Try again.');}
 }
 return <section className="html-pdf-workspace">
  <header><FileCode2 aria-hidden="true"/><div><h1>{title}</h1><p>{description}</p></div></header>
  <div className="html-pdf-card">
   <div className="html-pdf-toolbar">
    <button type="button" onClick={()=>input.current?.click()}>Choose HTML file</button>
    <input ref={input} type="file" hidden accept=".html,.htm,text/html" onChange={event=>{const file=event.currentTarget.files?.[0];event.currentTarget.value='';if(file)void read(file);}}/>
    <button type="button" onClick={()=>change(htmlPdfSample)}>Try sample</button>
    {source&&<button type="button" onClick={()=>change('')}>Clear</button>}
   </div>
   <label htmlFor="html-pdf-source">HTML code</label>
   <textarea id="html-pdf-source" rows={8} value={source} maxLength={102401} spellCheck={false} placeholder="<h1>Your heading</h1>" aria-describedby="html-pdf-scope" onChange={event=>change(event.target.value)}/>
   <p id="html-pdf-scope">Use up to 100 KB of UTF-8 HTML. Headings, paragraphs and lists are laid out for print. CSS, images, scripts and clickable links are not included. No webpage URLs.</p>
   <div className="html-pdf-settings">
    <label>Paper size<select value={paper} onChange={event=>{resetResult();setPaper(event.target.value as HtmlPdfSettings['paper']);}}><option>A4</option><option>Letter</option></select></label>
    <label>Orientation<select value={orientation} onChange={event=>{resetResult();setOrientation(event.target.value as HtmlPdfSettings['orientation']);}}><option>Portrait</option><option>Landscape</option></select></label>
   </div>
   <div className="html-pdf-toolbar">
    <button type="button" className="html-pdf-primary" disabled={busy} onClick={()=>void convert()}>{busy?'Working…':'Create PDF'}</button>
    {result&&<button type="button" onClick={()=>void save()}><Download size={17} aria-hidden="true"/>Download PDF</button>}
   </div>
   {message&&<p role="status">{message}</p>}
   {error&&<p role="alert">{error}</p>}
  </div>
  <p className="html-pdf-private"><LockKeyhole size={15} aria-hidden="true"/>Your HTML stays on this device.</p>
 </section>;
}
