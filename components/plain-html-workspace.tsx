'use client';

import {Clipboard,Download,FileText,LockKeyhole} from 'lucide-react';
import {useRef,useState} from 'react';
import {downloadLocal} from '@/lib/download-local';
import {htmlToPlainText,plainHtmlSample,readPlainHtml} from '@/lib/plain-html-reader';
import './plain-html-workspace.css';

export function PlainHtmlWorkspace({title,description}:{title:string;description:string}){
 const input=useRef<HTMLInputElement>(null),output=useRef<HTMLTextAreaElement>(null),version=useRef(0);
 const [source,setSource]=useState(''),[result,setResult]=useState(''),[keep,setKeep]=useState(true);
 const [error,setError]=useState(''),[note,setNote]=useState(''),[loading,setLoading]=useState(false);
 function clearResult(){version.current++;setResult('');setError('');setNote('');setLoading(false);return version.current;}
 function change(value:string){clearResult();setSource(value);}
 async function open(file:File){
  const current=clearResult();setLoading(true);
  try{const text=await readPlainHtml(file);if(version.current===current){setSource(text);setNote('HTML file opened.');}}
  catch(cause){if(version.current===current)setError(cause instanceof Error?cause.message:'Could not read this file.');}
  finally{if(version.current===current)setLoading(false);}
 }
 function extract(){
  clearResult();
  try{const text=htmlToPlainText(source,keep);setResult(text);const count=text.split('\n').length;setNote(count===1?'1 line ready.':count+' lines ready.');}
  catch(cause){setError(cause instanceof Error?cause.message:'Could not extract text.');}
 }
 async function copy(){
  const current=version.current;
  try{if(!navigator.clipboard)throw new Error('Clipboard unavailable.');await navigator.clipboard.writeText(result);if(current===version.current)setNote('Text copied.');}
  catch{if(current===version.current){output.current?.focus();output.current?.select();setNote('Text selected. Copy it with your device’s clipboard controls.');}}
 }
 async function save(){
  const current=version.current;
  try{const note=await downloadLocal(new Blob([result],{type:'text/plain;charset=utf-8'}),'pdf-studio-plain-text.txt');if(current===version.current)setNote(note);}
  catch{if(current===version.current)setError('Could not start the download.');}
 }

 return <section className="plain-html-workspace">
  <div className="plain-html-heading"><FileText aria-hidden="true"/><div><h1>{title}</h1><p>{description}</p></div></div>
  <div className="plain-html-grid">
   <div className="plain-html-card">
    <div className="plain-html-buttons">
     <button type="button" onClick={()=>input.current?.click()}>Choose HTML file</button>
     <input type="file" hidden ref={input} accept=".html,.htm,text/html" onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(file)void open(file);}}/>
     <button type="button" onClick={()=>change(plainHtmlSample)}>Try sample</button>
     {source&&<button type="button" onClick={()=>change('')}>Clear</button>}
    </div>
    <label htmlFor="plain-html-source">HTML source</label>
    <textarea id="plain-html-source" spellCheck={false} placeholder="<p>Paste your HTML here.</p>" value={source} rows={7} maxLength={131073} onChange={e=>change(e.target.value)}/>
    <label className="plain-html-option"><input type="checkbox" checked={keep} onChange={e=>{clearResult();setKeep(e.target.checked);}}/>Keep line breaks</label>
    <button type="button" className="plain-html-primary" disabled={loading} onClick={extract}>{loading?'Opening…':'Extract text'}</button>
    <p>Up to 128 KB of UTF-8 HTML. Link labels are kept; link URLs, styles, images, and scripts are left out.</p>
    {error&&<p role="alert">{error}</p>}
   </div>
   <section className="plain-html-card plain-html-result" aria-labelledby="plain-html-result-title">
    <h2 id="plain-html-result-title">Plain text</h2>
    <textarea ref={output} aria-label="Extracted text" readOnly value={result} rows={9} placeholder="Extracted text appears here."/>
    <div className="plain-html-buttons">
     <button type="button" disabled={!result} onClick={()=>void copy()}><Clipboard size={16} aria-hidden="true"/>Copy text</button>
     <button type="button" disabled={!result} onClick={()=>void save()}><Download size={16} aria-hidden="true"/>Download TXT</button>
    </div>
    <p role="status">{note}</p>
   </section>
  </div>
  <p className="plain-html-private"><LockKeyhole size={15} aria-hidden="true"/>Runs on your device. Nothing is uploaded.</p>
 </section>;
}
