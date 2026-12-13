'use client';
import {StudioGlyph} from './studio-glyph';
import {useEffect,useRef,useState} from 'react';
import {dataB33Cases} from '../lib/data-b33-cases';
import {inventoryMarkdownHeadings,isDataB33,loadDataB33,promoteCsvHeader,weightedByGroup} from '../lib/data-b33';
import './data-b28.css';
const config={
 'csv-promote-record-to-header':{fields:['Header record number'],input:'Source CSV',action:'Promote header',tip:'Enter the one-based logical record to use as the header. Skip entirely blank lines; count quoted multiline fields as part of one record. Max 2 MiB, 50 fields, 10,001 logical records.'},
 'markdown-heading-inventory-csv':{fields:[],input:'Source Markdown',action:'Export headings',tip:'List simple top-level # headings with source lines and parent lines. Skip standalone comments, initial front matter and fenced code. Not rendered Markdown, Setext or HTML. Up to 256 KiB.'},
 'csv-weighted-mean-by-group':{fields:['Group header','Value header','Weight header'],input:'Source CSV',action:'Calculate weighted means',tip:'Use exact header text. Supply plain values and nonnegative weights with at most six decimal places. Groups with zero total weight have a blank mean. Results round once to six places, ties away from zero. Up to 2 MiB and 1,000 distinct groups.'},
};
export function DataB33Workspace({slug,title,description}:{slug:string;title:string;description:string}){
 const [ready,setReady]=useState(false),[raw,setRaw]=useState(''),[opts,setOpts]=useState(['','','']),[busy,setBusy]=useState(false);
 const [result,setResult]=useState<{output:string;summary:string}|null>(null),[error,setError]=useState('');
 const epoch=useRef(0);
 useEffect(()=>{const generation=epoch;const id=requestAnimationFrame(()=>setReady(true));return()=>{cancelAnimationFrame(id);generation.current++;};},[]);
 if(!isDataB33(slug))return null;
 const key=slug,c=config[key],isMarkdown=key==='markdown-heading-inventory-csv';
 function reset(){epoch.current++;setError('');setResult(null);setBusy(false);return epoch.current;}
 async function load(file:File){
  const frame=reset();setBusy(true);
  try{const s=await loadDataB33(file,key);if(frame===epoch.current)setRaw(s);}
  catch(e){if(frame===epoch.current){setRaw('');setError(e instanceof Error?e.message:'Could not read file.');}}
  finally{if(frame===epoch.current)setBusy(false);}
 }
 function run(){
  reset();
  try{setResult(key==='csv-promote-record-to-header'?promoteCsvHeader(raw,opts[0]):isMarkdown?inventoryMarkdownHeadings(raw):weightedByGroup(raw,opts[0],opts[1],opts[2]));}
  catch(e){setError(e instanceof Error?e.message:'Check your input.');}
 }
 function save(){
  if(!result)return;
  const url=URL.createObjectURL(new Blob([result.output],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');
  a.href=url;a.download='pdf-studio-'+key+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <section className="data-b28">
  <header><p>ON YOUR DEVICE</p><h1><StudioGlyph id={slug} size={38}/>{title}</h1><p>{description}</p></header>
  <form onSubmit={e=>{e.preventDefault();if(!busy)run();}}>
   <fieldset className="data-b28-stack" aria-label={title} disabled={!ready}>
    <div className="data-b28-actions">
     <button type="button" onClick={()=>{reset();const f=dataB33Cases.find(x=>x.tool===key)!;setRaw(f.raw);setOpts([...(f.params as readonly string[]),'','',''].slice(0,3));}}>Use sample</button>
     <button type="button" onClick={()=>{reset();setRaw('');setOpts(['','','']);}}>Clear</button>
    </div>
    <label>{c.input}<textarea rows={8} aria-label={c.input} value={raw} spellCheck={false} autoCapitalize="none" onChange={e=>{reset();setRaw(e.target.value);}}/></label>
    <label>Load {isMarkdown?'Markdown':'CSV'} file<input type="file" accept={isMarkdown?'.md,.markdown,.txt,text/plain':'.csv,text/csv,text/plain'} onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';if(f)void load(f);}}/></label>
    {c.fields.map((field,i)=><label key={field}>{field}<input type="text" inputMode={key==='csv-promote-record-to-header'?'numeric':'text'} maxLength={256} value={opts[i]} onChange={e=>{reset();const value=e.target.value;setOpts(old=>old.map((x,j)=>i===j?value:x));}}/></label>)}
    <p>{c.tip}</p><p>CSV values may be interpreted as formulas or reformatted in spreadsheets. Open untrusted output as plain text or import every column as text.</p>
    <div className="data-b28-actions"><button type="submit" className="data-b28-primary" disabled={busy}>{c.action}</button></div>
    {error&&<p role="alert">{error}</p>}
    {result&&<section aria-label="Result" className="data-b28-result"><p role="status">{result.summary}</p><label>Output<textarea rows={7} aria-label="Output" readOnly spellCheck={false} value={result.output}/></label><button type="button" onClick={save}>Download CSV</button></section>}
   </fieldset>
  </form>
 </section>;
}
