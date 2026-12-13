'use client';
import {StudioGlyph} from './studio-glyph';
import {useEffect,useRef,useState} from 'react';
import {csvSplitByGroup,inspectSplitCsv,isDataB28,xmlNamespaceInventory,makeGroupZip,readDataB28,xmlSyntaxCheck} from '../lib/data-b28';
import './data-b28.css';

const message=(e:unknown)=>e instanceof Error?e.message:'Try again with a smaller, valid file.';
function save(filename:string,type:string,data:BlobPart){
 const url=URL.createObjectURL(new Blob([data],{type})),anchor=document.createElement('a');
 anchor.href=url;anchor.download='pdf-studio-'+filename;anchor.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
const samples={XML:'<?xml version="1.0"?>\n<manifest><page id="1"/><page id="2"/></manifest>',Namespaces:'<index xmlns="urn:book"><item ref="007"/><appendix xmlns=""><page/></appendix></index>',CSV:'id,team,note\n001,East,"with, comma"\n002,West,Ready\n003,East,Later'};
const tips={XML:'Checks syntax, not XSD or DTD rules. Up to 256 KiB; DOCTYPE and entity declarations are rejected, and referenced resources are not loaded.',Namespaces:'List declarations and count element and attribute names by their resolved namespace. /1 is the root; later numbers are 1-based child elements. Namespace identifiers are text, never opened.',CSV:'Use UTF-8 comma-separated data up to 2 MiB, with one unique header per column. Groups match exactly, including spaces, case and leading zeros. The ZIP includes a groups.json index. Common formula-like cells are rejected; import zero-padded codes as text.'};
type Result={kind:'xml';report:ReturnType<typeof xmlSyntaxCheck>}|{kind:'namespaces';report:ReturnType<typeof xmlNamespaceInventory>}|{kind:'csv';report:ReturnType<typeof csvSplitByGroup>;blob:ArrayBuffer};
export function DataB28Workspace({slug,title,description}:{slug:string;title:string;description:string}){
 const csv=slug==='csv-split-by-group',xml=slug==='xml-syntax-check',kind=csv?'CSV':'XML',sampleKind=csv?'CSV':xml?'XML':'Namespaces';
 const [ready,setReady]=useState(false);
 useEffect(()=>{const frame=requestAnimationFrame(()=>setReady(true));return()=>cancelAnimationFrame(frame);},[]);
 const [source,setSource]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const [result,setResult]=useState<Result|null>(null),[dataset,setDataset]=useState<ReturnType<typeof inspectSplitCsv>|null>(null),[column,setColumn]=useState('0');
 const generation=useRef(0),fileInput=useRef<HTMLInputElement>(null);
 if(!isDataB28(slug))return null;
 function invalidate(){
  generation.current++;
  setBusy(false);setError('');setResult(null);
  return generation.current;
 }
 function replace(text:string){
  invalidate();setSource(text);setDataset(null);setColumn('0');
  if(fileInput.current)fileInput.current.value='';
 }
 async function load(file:File){
  replace('');const job=generation.current;setBusy(true);
  try{const text=await readDataB28(file,csv);if(job===generation.current)setSource(text);}
  catch(e){if(job===generation.current)setError(message(e));}
  finally{if(job===generation.current)setBusy(false);}
 }
 function run(){
  invalidate();
  try{
   if(csv){setDataset(inspectSplitCsv(source));setColumn('0');}
   else if(xml)setResult({kind:'xml',report:xmlSyntaxCheck(source,new DOMParser())});
   else setResult({kind:'namespaces',report:xmlNamespaceInventory(source,new DOMParser())});
  }catch(e){setDataset(null);setError(message(e));}
 }
 async function createZip(){
  if(!dataset)return;
  const job=invalidate();setBusy(true);
  try{
   const report=csvSplitByGroup(dataset,Number(column)),data=await makeGroupZip(report.entries);
   if(job===generation.current)setResult({kind:'csv',report,blob:Uint8Array.from(data).buffer});
  }catch(e){if(job===generation.current)setError(message(e));}
  finally{if(job===generation.current)setBusy(false);}
 }
 function download(){
  if(!result)return;
  if(result.kind==='csv')save('grouped-csv.zip','application/zip',result.blob);
  else save(result.kind==='xml'?'xml-syntax.json':'xml-namespace-inventory.json','application/json',JSON.stringify(result.report,null,2)+'\n');
 }
 return <section className="data-b28">
  <header><p>ON YOUR DEVICE</p><h1><StudioGlyph id={slug} size={38}/>{title}</h1><p>{description}</p></header>
  <fieldset aria-label={title} disabled={!ready} className="data-b28-stack">
   <div className="data-b28-fields">
    <label>Choose {kind} file<input ref={fileInput} type="file" accept={csv?'.csv,text/csv':'.xml,application/xml,text/xml'} onChange={e=>{const file=e.target.files?.[0];if(file)void load(file);}}/></label>
    <div className="data-b28-actions"><button type="button" onClick={()=>replace(samples[sampleKind])}>Use sample</button><button type="button" onClick={()=>replace('')}>Clear</button></div>
   </div>
   <label>{kind} text<textarea spellCheck={false} autoCapitalize="none" value={source} onChange={e=>replace(e.target.value)} rows={7}/></label>
   <p>{tips[sampleKind]}</p>
   <div className="data-b28-actions"><button type="button" className="data-b28-primary" onClick={run} disabled={busy}>{csv?'Read columns':xml?'Check XML syntax':'Inventory namespaces'}</button></div>
   {csv&&dataset&&<div className="data-b28-fields">
    <label>Group by column<select value={column} onChange={e=>{invalidate();setColumn(e.target.value);}}>{dataset.headers.map((header,i)=><option key={i} value={i}>{header}</option>)}</select></label>
    <button type="button" disabled={busy} className="data-b28-primary" onClick={()=>void createZip()}>Create ZIP</button>
   </div>}
   {busy&&<p role="status">Working on your device…</p>}
   {error&&<p role="alert">{error}</p>}
   {result&&<section aria-label="Result" className="data-b28-result">
    <p role="status">{result.kind==='xml'?'The XML is well-formed.':result.kind==='namespaces'?result.report.declarations.length+' namespace declarations; '+result.report.usage.length+' namespace and prefix pairs.':result.report.groups.length+' CSV files ready ('+result.report.records+' data records).'}</p>
    {result.kind==='xml'&&<dl><dt>Root element</dt><dd>{result.report.root}</dd><dt>Elements</dt><dd>{result.report.elements}</dd><dt>Element levels</dt><dd>{result.report.depth}</dd></dl>}
    {result.kind==='namespaces'&&<>
     <h2>Declarations</h2>
     {result.report.declarations.length===0?<p>No explicit declarations.</p>:<ul>{result.report.declarations.slice(0,30).map(d=><li key={d.path+'-'+d.prefix}><code>{d.path}</code> · {d.prefix||'(default)'} · <code>{d.uri||'(no namespace)'}</code></li>)}</ul>}
     <h2>Resolved name usage</h2>
     <ul>{result.report.usage.slice(0,30).map(u=><li key={JSON.stringify([u.prefix,u.uri])}>{u.prefix||'(unprefixed)'} · <code>{u.uri||'(no namespace)'}</code> · {u.elements} elements, {u.attributes} attributes</li>)}</ul>
     {(result.report.declarations.length>30||result.report.usage.length>30)&&<p>The JSON download includes all entries.</p>}
    </>}
    {result.kind==='csv'&&<ul>{result.report.groups.map(g=><li key={g.file}><code>{g.file}</code> · {g.group===''?'(empty)':JSON.stringify(g.group)} · {g.records} {g.records===1?'record':'records'}</li>)}</ul>}
    <button type="button" onClick={download}>{result.kind==='csv'?'Download ZIP':'Download JSON report'}</button>
   </section>}
  </fieldset>
 </section>;
}
