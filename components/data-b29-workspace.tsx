'use client';
import {StudioGlyph} from './studio-glyph';
import {useEffect,useRef,useState} from 'react';
import {applyUnifiedTextPatch,iniToJson,isDataB29,readDataB29,stackCsvByHeader} from '../lib/data-b29';
import {dataB29Samples} from '../lib/data-b29-samples';
import './data-b28.css';

const configs={
 'csv-stack-by-header':{label:'First CSV',second:'Second CSV',action:'Stack CSVs',extension:'csv',type:'text/csv',accept:'.csv,text/csv',tip:'Each CSV needs a unique, nonblank header row. Header names match exactly. Up to 2 MiB each, with 10,000 combined records and 50 output columns. Formula-like text is preserved; inspect untrusted values in a text editor or import all fields as text.'},
 'apply-unified-text-patch':{label:'Original text',second:'Unified diff',action:'Apply patch',extension:'txt',type:'text/plain',accept:'.txt,.diff,.patch,text/plain',tip:'One plain unified diff, up to 200 hunks and 256 KiB per input. Matches original lines exactly; no changes on a mismatch. Normalizes CRLF and CR to LF and preserves explicit final newline markers. No paths are opened, commands run, or files overwritten.'},
 'ini-to-json':{label:'INI text',second:'',action:'Convert INI',extension:'json',type:'application/json',accept:'.ini,.cfg,.txt,text/plain',tip:'Use key=value and [section] lines. Keeps values as strings, trims edge spaces, and ignores whole-line ; and # comments only. No interpolation, multiline values or repeated keys. Up to 256 KiB.'},
};

export function DataB29Workspace({slug,title,description}:{slug:string;title:string;description:string}){
 const [ready,setReady]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [first,setFirst]=useState(''),[second,setSecond]=useState(''),[mode,setMode]=useState<'strict'|'union'>('strict');
 const [result,setResult]=useState<string|null>(null);
 const generation=useRef(0),firstFile=useRef<HTMLInputElement>(null),secondFile=useRef<HTMLInputElement>(null);
 useEffect(()=>{const f=requestAnimationFrame(()=>setReady(true));return()=>cancelAnimationFrame(f);},[]);
 if(!isDataB29(slug))return null;
 const selected=slug,config=configs[selected];
 const change=(side:0|1,value:string)=>{invalidate();(side===0?setFirst:setSecond)(value);};
 function invalidate(){generation.current++;setBusy(false);setError('');setResult(null);return generation.current;}
 function reset(sample=false){
  invalidate();const values=sample?dataB29Samples[selected]:{first:'',second:''};
  setFirst(values.first);setSecond(values.second);setMode('strict');
  for(const field of [firstFile,secondFile])if(field.current)field.current.value='';
 }
 async function load(file:File,side:0|1){
  const job=invalidate();setBusy(true);
  try{const source=await readDataB29(file,selected);if(job===generation.current)(side===0?setFirst:setSecond)(source);}
  catch(e){if(job===generation.current)setError(e instanceof Error?e.message:'The file could not be read.');}
  finally{if(job===generation.current)setBusy(false);}
 }
 function run(){
  invalidate();
  try{setResult(selected==='csv-stack-by-header'?stackCsvByHeader(first,second,mode):selected==='apply-unified-text-patch'?applyUnifiedTextPatch(first,second):iniToJson(first));}
  catch(e){setError(e instanceof Error?e.message:'Review the input and try again.');}
 }
 function download(){
  if(result===null)return;
  const url=URL.createObjectURL(new Blob([result],{type:config.type}));
  const anchor=document.createElement('a');anchor.href=url;anchor.download='pdf-studio-'+slug+'.'+config.extension;anchor.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <section className="data-b28">
  <header><p>ON YOUR DEVICE</p><h1><StudioGlyph id={slug} size={38}/>{title}</h1><p>{description}</p></header>
  <form onSubmit={e=>{e.preventDefault();if(!busy)run();}}>
   <fieldset aria-label={title} className="data-b28-stack" disabled={!ready}>
    <div className="data-b28-actions"><button type="button" onClick={()=>reset(true)}>Use sample</button><button type="button" onClick={()=>reset()}>Clear</button></div>
    {selected==='csv-stack-by-header'&&<label>Header alignment<select aria-label="Header alignment" value={mode} onChange={e=>{invalidate();setMode(e.target.value==='union'?'union':'strict');}}><option value="strict">Require matching headers</option><option value="union">Keep all headers</option></select></label>}
    <label>{config.label}<textarea spellCheck={false} autoCapitalize="none" value={first} onChange={e=>change(0,e.target.value)} rows={6}/></label>
    <label>Load {config.label.toLowerCase()} file<input ref={firstFile} type="file" disabled={busy} accept={config.accept} onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(file)void load(file,0);}}/></label>
    {config.second&&<>
     <label>{config.second}<textarea spellCheck={false} autoCapitalize="none" value={second} onChange={e=>change(1,e.target.value)} rows={6}/></label>
     <label>Load {config.second.toLowerCase()} file<input ref={secondFile} type="file" disabled={busy} accept={config.accept} onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(file)void load(file,1);}}/></label>
    </>}
    <p>{config.tip}</p>
    <div className="data-b28-actions"><button className="data-b28-primary" disabled={busy} type="submit">{config.action}</button></div>
    {busy&&<p role="status">Reading the chosen file on your device…</p>}
    {error&&<p role="alert">{error}</p>}
    {result!==null&&<section aria-label="Result" className="data-b28-result">
     <p role="status">{result?'New file ready.':'This patch produces an empty text file.'}</p>
     <label>Output<textarea value={result} readOnly rows={6} spellCheck={false}/></label>
     <button type="button" onClick={download}>Download {config.extension.toUpperCase()}</button>
    </section>}
   </fieldset>
  </form>
 </section>;
}
