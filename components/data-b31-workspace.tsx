'use client';
import {StudioGlyph} from './studio-glyph';
import {useEffect,useRef,useState} from 'react';
import {csvSystematicSample,isDataB31,jsonlBatchZip,jsonlByteBatches,markdownFootnoteRenumber,readDataB31} from '../lib/data-b31';
import {dataB31Samples} from '../lib/data-b31-samples';
import './data-b28.css';

const config={
 'csv-systematic-sample':{input:'Source CSV',action:'Select records',accept:'.csv,text/csv',extension:'csv',media:'text/csv',tip:'Choose the first data record, then a regular interval; the header does not count. Empty physical lines are skipped, but a newline inside a quoted cell stays in its record. Up to 2 MiB, 50 columns and 10,000 data records. Not random or representative. Formula-like text is not changed; use text import for untrusted spreadsheet data.'},
 'jsonl-byte-batches':{input:'Source JSON Lines',action:'Create batches',accept:'.jsonl,.ndjson,.txt,application/x-ndjson,text/plain',extension:'zip',media:'application/zip',tip:'Each output record keeps its original text and has one LF newline. The cap includes UTF-8 bytes and that newline, not the ZIP or its index. Up to 1 MiB input, 10,000 records and 64 batches. A malformed line, blank row or oversized record stops the export.'},
 'markdown-footnote-renumber':{input:'Source Markdown',action:'Renumber footnotes',accept:'.md,.markdown,.txt,text/markdown,text/plain',extension:'md',media:'text/markdown',tip:'Use plain prose and one-line definitions. Labels may contain ASCII letters, digits, underscores and hyphens. Preserves fenced code, same-line code spans and escaped labels. Close all fences and spans, remove uncited definitions, and keep references out of links, lists, raw HTML and nested blocks. Output is plain source, never rendered. Up to 256 KiB.'},
};
type Result={output:string;summary:string;blob:Blob};

export function DataB31Workspace({slug,title,description}:{slug:string;title:string;description:string}){
 const [ready,setReady]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [source,setSource]=useState(''),[settings,setSettings]=useState(slug==='jsonl-byte-batches'?['1024','','']:['1','2','']);
 const [result,setResult]=useState<Result|null>(null);
 const epoch=useRef(0),fileInput=useRef<HTMLInputElement>(null);
 useEffect(()=>{const key=epoch;const f=requestAnimationFrame(()=>setReady(true));return()=>{cancelAnimationFrame(f);key.current++;};},[]);
 if(!isDataB31(slug))return null;
 const selected=slug,c=config[selected],csv=selected==='csv-systematic-sample',json=selected==='jsonl-byte-batches';
 function invalidate(){epoch.current++;setBusy(false);setError('');setResult(null);return epoch.current;}
 function changeSetting(index:number,value:string){
  invalidate();setSettings(current=>current.map((v,i)=>i===index?value:v));
 }
 function reset(sample=false){
  invalidate();const values=sample?dataB31Samples[selected]:{source:'',settings:json?['1024','','']:['1','2','']};
  setSource(values.source);setSettings(values.settings);
  if(fileInput.current)fileInput.current.value='';
 }
 async function load(file:File){
  const job=invalidate();setBusy(true);
  try{const raw=await readDataB31(file,selected);if(job===epoch.current)setSource(raw);}
  catch(e){if(job===epoch.current){setSource('');setError(e instanceof Error?e.message:'The file could not be read.');}}
  finally{if(job===epoch.current)setBusy(false);}
 }
 async function run(){
  const job=invalidate();setBusy(true);
  try{
   if(json){
    const data=jsonlByteBatches(source,settings[0]),blob=await jsonlBatchZip(data);
    if(job===epoch.current)setResult({output:data.output,summary:data.summary,blob});
   }else{
    const data=csv?csvSystematicSample(source,settings[0],settings[1],settings[2]):markdownFootnoteRenumber(source);
    if(job===epoch.current)setResult({output:data.output,summary:data.summary,blob:new Blob([data.output],{type:c.media})});
   }
  }catch(e){if(job===epoch.current)setError(e instanceof Error?e.message:'Review the input and try again.');}
  finally{if(job===epoch.current)setBusy(false);}
 }
 function download(){
  if(!result)return;
  const url=URL.createObjectURL(result.blob),link=document.createElement('a');
  link.href=url;link.download='pdf-studio-'+selected+'.'+c.extension;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <section className="data-b28">
  <header><p>ON YOUR DEVICE</p><h1><StudioGlyph id={slug} size={38}/>{title}</h1><p>{description}</p></header>
  <form onSubmit={e=>{e.preventDefault();if(!busy)void run();}}>
   <fieldset aria-label={title} className="data-b28-stack" disabled={!ready}>
    <div className="data-b28-actions"><button type="button" onClick={()=>reset(true)}>Use sample</button><button type="button" onClick={()=>reset()}>Clear</button></div>
    <label>{c.input}<textarea spellCheck={false} autoCapitalize="none" value={source} onChange={e=>{invalidate();setSource(e.target.value);}} rows={7}/></label>
    <label>Load local file<input ref={fileInput} type="file" accept={c.accept} onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(file)void load(file);}}/></label>
    {csv&&<>
     <label>First data record<input type="text" inputMode="numeric" value={settings[0]} onChange={e=>changeSetting(0,e.target.value)}/></label>
     <label>Interval (records)<input type="text" inputMode="numeric" value={settings[1]} onChange={e=>changeSetting(1,e.target.value)}/></label>
     <label>Maximum rows (optional)<input type="text" inputMode="numeric" value={settings[2]} onChange={e=>changeSetting(2,e.target.value)}/></label>
    </>}
    {json&&<label>Bytes per file<input type="text" inputMode="numeric" value={settings[0]} onChange={e=>changeSetting(0,e.target.value)}/></label>}
    <p>{c.tip}</p>
    <div className="data-b28-actions"><button className="data-b28-primary" disabled={busy} type="submit">{c.action}</button></div>
    {busy&&<p role="status">Working on your device…</p>}
    {error&&<p role="alert">{error}</p>}
    {result&&<section aria-label="Result" className="data-b28-result">
     <p role="status">{result.summary}</p>
     <label>{json?'Batch index':'Output'}<textarea value={result.output} readOnly rows={6} spellCheck={false}/></label>
     <button type="button" onClick={download}>Download {c.extension.toUpperCase()}</button>
    </section>}
   </fieldset>
  </form>
 </section>;
}
