'use client';
import {StudioGlyph} from './studio-glyph';
import {useEffect,useRef,useState} from 'react';
import {csvGroupCarryForward,csvToXmlRecords,dotenvKeyParity,isDataB30,readDataB30} from '../lib/data-b30';
import {dataB30Samples} from '../lib/data-b30-samples';
import './data-b28.css';

const configs={
 'dotenv-key-parity':{label:'Reference dotenv',second:'Comparison dotenv',action:'Compare key names',extension:'json',type:'application/json',accept:'.env,.txt,text/plain',tip:'Compare names only, up to 128 KiB per input. Supports one NAME=value per line, optional export, whole-line comments and closed single-line quotes. Values are never expanded or shown. Review the variable names before sharing your report.'},
 'csv-group-carry-forward':{label:'Source CSV',second:'',action:'Fill within groups',extension:'csv',type:'text/csv',accept:'.csv,text/csv',tip:'Only empty fields are filled. Carry stops when the exact group key changes. Up to 2 MiB, 50 columns, and 10,000 records. Formula-like text remains literal in the output CSV; use text import for untrusted spreadsheet contents.'},
 'csv-to-xml-records':{label:'Source CSV',second:'',action:'Convert to XML',extension:'xml',type:'application/xml',accept:'.csv,text/csv',tip:'Writes XML 1.0 UTF-8 in a fixed records/record/field structure. Header names are attributes; values stay text. No DTD, custom schema, type inference or XML generation from markup. Up to 2 MiB, 50 columns, and 10,000 records.'},
};

export function DataB30Workspace({slug,title,description}:{slug:string;title:string;description:string}){
 const [ready,setReady]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [first,setFirst]=useState(''),[second,setSecond]=useState(''),[key,setKey]=useState(''),[value,setValue]=useState('');
 const [result,setResult]=useState<string|null>(null);
 const generation=useRef(0),firstFile=useRef<HTMLInputElement>(null),secondFile=useRef<HTMLInputElement>(null);
 useEffect(()=>{const f=requestAnimationFrame(()=>setReady(true));return()=>cancelAnimationFrame(f);},[]);
 if(!isDataB30(slug))return null;
 const selected=slug,config=configs[selected];
 const change=(side:0|1,value:string)=>{invalidate();(side===0?setFirst:setSecond)(value);};
 function invalidate(){generation.current++;setBusy(false);setError('');setResult(null);return generation.current;}
 function reset(sample=false){
  invalidate();const values=sample?dataB30Samples[selected]:{first:'',second:'',key:'',value:''};
  setFirst(values.first);setSecond(values.second);setKey(values.key);setValue(values.value);
  for(const field of [firstFile,secondFile])if(field.current)field.current.value='';
 }
 async function load(file:File,side:0|1){
  const job=invalidate();setBusy(true);
  try{const source=await readDataB30(file,selected);if(job===generation.current)(side===0?setFirst:setSecond)(source);}
  catch(e){if(job===generation.current){(side===0?setFirst:setSecond)('');setError(e instanceof Error?e.message:'The file could not be read.');}}
  finally{if(job===generation.current)setBusy(false);}
 }
 function run(){
  invalidate();
  try{setResult(selected==='dotenv-key-parity'?dotenvKeyParity(first,second):selected==='csv-group-carry-forward'?csvGroupCarryForward(first,key,value):csvToXmlRecords(first));}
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
    {selected==='csv-group-carry-forward'&&<>
     <label>Group column<input type="text" value={key} onChange={e=>{invalidate();setKey(e.target.value);}}/></label>
     <label>Column to fill<input type="text" value={value} onChange={e=>{invalidate();setValue(e.target.value);}}/></label>
    </>}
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
     <p role="status">New file ready.</p>
     <label>Output<textarea value={result} readOnly rows={6} spellCheck={false}/></label>
     <button type="button" onClick={download}>Download {config.extension.toUpperCase()}</button>
    </section>}
   </fieldset>
  </form>
 </section>;
}
