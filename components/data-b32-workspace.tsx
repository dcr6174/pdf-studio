'use client';
import {StudioGlyph} from './studio-glyph';
import {useEffect,useRef,useState} from 'react';
import {dataB32Cases} from '../lib/data-b32-cases';
import {inlineMarkdownReferences,isDataB32,loadDataB32,mergeJsonBranches,repairCsvHeaders} from '../lib/data-b32';
import './data-b28.css';

const config={
 'json-three-way-merge':{labels:['Base JSON','Left JSON','Right JSON'],accept:'.json,application/json,text/plain',ext:'json',action:'Merge snapshots',tip:'Use three JSON objects up to 256 KiB each. Same-key edits and delete-vs-edit conflicts stop the download. Arrays are indivisible and different number spellings are treated as different values.'},
 'markdown-reference-to-inline':{labels:['Source Markdown'],accept:'.md,.markdown,.txt,text/plain',ext:'md',action:'Convert reference links',tip:'Use explicit [text][label] in unindented prose with one credential-free HTTPS definition per label. Skip fenced code. Lists, inline code on a reference-bearing line, HTML and mixed link syntax are unsupported. Up to 256 KiB.'},
 'csv-repair-duplicate-headers':{labels:['Source CSV'],accept:'.csv,text/csv',ext:'csv',action:'Repair headers',tip:'Use UTF-8 CSV up to 2 MiB, 50 columns and 10,000 data records. Keep first name, repair blanks and compatibility collisions, and preserve data cell values. Formula-like values are unchanged; use text import for untrusted spreadsheet data.'},
};
type Result={output:string;summary:string;download:boolean};
export function DataB32Workspace({slug,title,description}:{slug:string;title:string;description:string}){
 const [ready,setReady]=useState(false),[fileBusy,setFileBusy]=useState(false),[values,setValues]=useState(['','','']),[result,setResult]=useState<Result|null>(null),[error,setError]=useState('');
 const epoch=useRef(0);
 useEffect(()=>{const r=epoch;const id=requestAnimationFrame(()=>setReady(true));return()=>{cancelAnimationFrame(id);r.current++;};},[]);
 if(!isDataB32(slug))return null;
 const s=slug,c=config[s];
 function invalidate(){epoch.current++;setResult(null);setError('');setFileBusy(false);return epoch.current;}
 async function load(file:File,i:number){
  const key=invalidate();setFileBusy(true);
  try{const data=await loadDataB32(file,s);if(key===epoch.current)setValues(xs=>xs.map((x,j)=>i===j?data:x));}
  catch(e){if(key===epoch.current){setValues(xs=>xs.map((x,j)=>i===j?'':x));setError(e instanceof Error?e.message:'Could not read the file.');}}
  finally{if(key===epoch.current)setFileBusy(false);}
 }
 function run(){
  invalidate();
  try{setResult(s==='json-three-way-merge'?mergeJsonBranches(values[0],values[1],values[2]):s==='markdown-reference-to-inline'?inlineMarkdownReferences(values[0]):repairCsvHeaders(values[0]));}
  catch(e){setError(e instanceof Error?e.message:'Check the input.');}
 }
 function download(){
  if(!result?.download)return;
  const url=URL.createObjectURL(new Blob([result.output],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');
  a.href=url;a.download='pdf-studio-'+s+'.'+c.ext;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <section className="data-b28">
  <header><p>ON YOUR DEVICE</p><h1><StudioGlyph id={slug} size={38}/>{title}</h1><p>{description}</p></header>
  <form onSubmit={e=>{e.preventDefault();if(!fileBusy)run();}}>
   <fieldset className="data-b28-stack" aria-label={title} disabled={!ready}>
    <div className="data-b28-actions"><button type="button" onClick={()=>{invalidate();const f=dataB32Cases.find(x=>x.tool===s)!.files;setValues([f[0],f[1]??'',f[2]??'']);}}>Use sample</button><button type="button" onClick={()=>{invalidate();setValues(['','','']);}}>Clear</button></div>
    {c.labels.map((name,i)=><div key={name}>
     <label>{name}<textarea value={values[i]} rows={6} spellCheck={false} autoCapitalize="none" onChange={e=>{invalidate();setValues(xs=>xs.map((x,j)=>i===j?e.target.value:x));}}/></label>
     <label>Load {name.toLowerCase()} file<input type="file" accept={c.accept} onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';if(f)void load(f,i);}}/></label>
    </div>)}
    <p>{c.tip}</p>
    <div className="data-b28-actions"><button className="data-b28-primary" type="submit" disabled={fileBusy}>{c.action}</button></div>
    {error&&<p role="alert">{error}</p>}
    {result&&<section aria-label="Result" className="data-b28-result"><p role="status">{result.summary}</p><label>{result.download?'Output':'Conflict paths'}<textarea value={result.output} readOnly rows={6} spellCheck={false}/></label>{result.download&&<button type="button" onClick={download}>Download {c.ext.toUpperCase()}</button>}</section>}
   </fieldset>
  </form>
 </section>;
}
