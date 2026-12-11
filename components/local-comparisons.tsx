'use client';
import {useRef,useState} from 'react';
import type {ChangeEvent} from 'react';
import {parseReconcileCsv,readReconcileCsv,type ParsedCsv} from '@/lib/csv-key-reconcile';
import {compareCsvFields,sharedCsvFields} from '@/lib/csv-field-compare';
import {compareZipManifests,readZipManifest} from '@/lib/zip-manifest-compare';
import {csvFieldGuides,zipManifestGuides} from '@/lib/local-comparisons-info';
import './local-comparisons.css';

type Side=0|1;
const sides=[0,1] as const,names=['Reference','Candidate'] as const;
type Pair<T>=[T|null,T|null];
type Counts={changed:number;unchanged:number;removed:number;added:number};
type CsvSide={data:ParsedCsv;name:string;key:number};
type ZipData=Awaited<ReturnType<typeof readZipManifest>>;
type ZipSide={data:ZipData;name:string};
const err=(e:unknown)=>e instanceof Error?e.message:'Could not compare the selected files.';
const patch=<T,>(pair:Pair<T>,i:Side,value:T|null):Pair<T>=>i===0?[value,pair[1]]:[pair[0],value];
function fileFrom(e:ChangeEvent<HTMLInputElement>){const file=e.target.files?.[0];e.target.value='';return file;}
function CountsLine({r}:{r:Counts}){
 return <p role="status">{r.changed} changed · {r.unchanged} unchanged · {r.removed} removed · {r.added} added</p>;
}
function ReportDownload({data,slug}:{data:unknown;slug:string}){
 function download(){
  const blob=new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download='pdf-studio-'+slug+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
 }
 return <button type="button" onClick={download}>Download JSON report</button>;
}

export function CsvFieldComparison(){
 const [files,setFiles]=useState<Pair<CsvSide>>([null,null]),[chosen,setChosen]=useState<readonly string[]|null>(null);
 const [result,setResult]=useState<ReturnType<typeof compareCsvFields>|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const version=useRef(0);
 const [a,b]=files,ready=!!(a&&b&&a.key>=0&&b.key>=0);
 const fields=ready?sharedCsvFields(a.data,a.key,b.data,b.key):[];
 const selected=chosen??fields;
 function invalidate(){setChosen(null);setResult(null);setError('');}
 function reset(){version.current++;setBusy(false);setFiles([null,null]);invalidate();}
 async function pick(i:Side,file:File){
  const ticket=++version.current;setFiles(prev=>patch(prev,i,null));setBusy(true);invalidate();
  try{const data=await readReconcileCsv(file);if(ticket===version.current)setFiles(prev=>patch(prev,i,{data,name:file.name,key:-1}));}
  catch(e){if(ticket===version.current)setError(names[i]+': '+err(e));}
  finally{if(ticket===version.current)setBusy(false);}
 }
 function sample(ix:number){
  reset();
  const g=csvFieldGuides[ix],a=parseReconcileCsv(g.reference),b=parseReconcileCsv(g.candidate);
  setFiles([{data:a,name:'reference.csv',key:a.headers.indexOf(g.keyA)},{data:b,name:'candidate.csv',key:b.headers.indexOf(g.keyB)}]);
  if('fields' in g)setChosen(g.fields);
 }
 function run(){
  if(!ready||busy)return;
  try{setResult(compareCsvFields(a.data,a.key,b.data,b.key,selected));setError('');}
  catch(e){setResult(null);setError(err(e));}
 }
 return <>
  <form className="local-compare-card" onSubmit={e=>{e.preventDefault();run();}}>
   <h2>Compare two CSV files</h2><p>UTF-8 with unique headers, up to 2 MiB, 10,000 records and 50 columns per file.</p>
   <div className="local-compare-inputs">{sides.map(i=><fieldset key={i} disabled={busy}><legend>{names[i]}</legend>
    <label>{names[i]} CSV<input type="file" accept=".csv,text/csv" onChange={e=>{const f=fileFrom(e);if(f)void pick(i,f);}}/></label>
    {files[i]&&<><span className="local-compare-wrap">{files[i].name} · {files[i].data.rows.length} data records</span>
     <label>{names[i]} ID column<select value={files[i].key} onChange={e=>{
      const prior=files[i];if(prior)setFiles(patch(files,i,{...prior,key:Number(e.target.value)}));invalidate();
     }}><option value="-1">Choose a unique ID column</option>{files[i].data.headers.map((h,j)=><option key={j} value={j}>{h}</option>)}</select></label>
    </>}
   </fieldset>)}</div>
   {ready&&<fieldset className="local-compare-fields" disabled={busy}><legend>Shared fields to compare</legend>
    {fields.length?fields.map(name=><label key={name}><input type="checkbox" checked={selected.includes(name)} onChange={e=>{
     const next=new Set(selected);if(e.target.checked)next.add(name);else next.delete(name);
     setChosen(fields.filter(f=>next.has(f)));setResult(null);setError('');
    }}/><bdi>{name}</bdi></label>):<p>No shared non-ID fields. Header names must match exactly.</p>}
   </fieldset>}
   {busy&&<p role="status">Reading CSV…</p>}{error&&<p role="alert">{error}</p>}
   <div className="local-compare-actions"><button type="submit" data-primary disabled={busy||!ready||!selected.length}>Compare field changes</button>
    {csvFieldGuides.map((g,i)=><button key={g.slug} type="button" onClick={()=>sample(i)}>Try {g.sample}</button>)}<button type="button" onClick={reset}>Clear</button>
   </div>
  </form>
  {result&&<section className="local-compare-card" aria-labelledby="csv-field-changes"><h2 id="csv-field-changes">CSV change report</h2><CountsLine r={result}/>
   <p>Record 1 is the first data record after the header. Quoted line breaks and skipped blank lines can make physical line numbers different. No IDs or cell values are included; the selected headers may still be private.</p>
   {result.differences.length>0&&<div className="local-compare-table" tabIndex={0} role="region" aria-label="Changed CSV records">
    <table><thead><tr><th scope="col">Status</th><th scope="col">Reference record</th><th scope="col">Candidate record</th><th scope="col">Changed fields</th></tr></thead>
     <tbody>{result.differences.slice(0,60).map((d,i)=><tr key={i}><th scope="row">{d.kind}</th><td>{d.referenceRecord??'—'}</td><td>{d.candidateRecord??'—'}</td><td><bdi>{d.changedFieldNumbers.map(n=>result.changedByColumn[n-1].field).join(', ')||'—'}</bdi></td></tr>)}</tbody>
    </table>
   </div>}
   {result.differences.length>60&&<p>Showing the first 60 differences. Download all {result.differences.length}.</p>}
   <ReportDownload data={result} slug="csv-field-comparison"/>
  </section>}
 </>;
}

async function zipExample(rows:readonly (readonly [string,string])[]){
 const {default:JSZip}=await import('jszip');
 const zip=new JSZip();
 for(const [path,content] of rows)zip.file(path,content);
 return zip.generateAsync({type:'blob'});
}
export function ZipManifestComparison(){
 const [files,setFiles]=useState<Pair<ZipSide>>([null,null]),[result,setResult]=useState<ReturnType<typeof compareZipManifests>|null>(null);
 const [busy,setBusy]=useState(false),[error,setError]=useState('');const version=useRef(0);
 function reset(){version.current++;setFiles([null,null]);setResult(null);setBusy(false);setError('');}
 async function pick(i:Side,file:File){
  const ticket=++version.current;setFiles(prev=>patch(prev,i,null));setResult(null);setBusy(true);setError('');
  try{const data=await readZipManifest(file);if(ticket===version.current)setFiles(prev=>patch(prev,i,{data,name:file.name}));}
  catch(e){if(ticket===version.current)setError(names[i]+': '+err(e));}
  finally{if(ticket===version.current)setBusy(false);}
 }
 async function sample(ix:number){
  reset();const ticket=version.current;setBusy(true);
  try{
   const g=zipManifestGuides[ix];
   const data=await Promise.all([g.reference,g.candidate].map(async rows=>readZipManifest(await zipExample(rows))));
   if(ticket===version.current)setFiles([{data:data[0],name:'reference.zip'},{data:data[1],name:'candidate.zip'}]);
  }catch(e){if(ticket===version.current)setError(err(e));}
  finally{if(ticket===version.current)setBusy(false);}
 }
 function run(){
  if(!files[0]||!files[1]||busy)return;
  setResult(compareZipManifests(files[0].data,files[1].data));setError('');
 }
 const facts=(v:{bytes:number;crc32:string}|null)=>v?<>{v.bytes.toLocaleString()} bytes · <code>{v.crc32}</code></>:'—';
 return <>
  <form className="local-compare-card" onSubmit={e=>{e.preventDefault();run();}}>
   <h2>Compare two ZIP files</h2><p>Use single-part, unencrypted, classic ZIPs up to 2 GiB, with at most 4,000 entries and a 4 MiB directory each.</p>
   <div className="local-compare-inputs">{sides.map(i=><fieldset key={i} disabled={busy}><legend>{names[i]}</legend>
    <label>{names[i]} ZIP<input type="file" accept=".zip,application/zip,application/x-zip-compressed" onChange={e=>{const f=fileFrom(e);if(f)void pick(i,f);}}/></label>
    {files[i]&&<span className="local-compare-wrap">{files[i].name} · {files[i].data.entries.length} file paths</span>}
   </fieldset>)}</div>
   {busy&&<p role="status">Reading ZIP directory…</p>}{error&&<p role="alert">{error}</p>}
   <div className="local-compare-actions"><button type="submit" data-primary disabled={busy||!files[0]||!files[1]}>Compare ZIP manifests</button>
    {zipManifestGuides.map((g,i)=><button type="button" onClick={()=>void sample(i)} key={g.slug}>Try {g.sample}</button>)}<button type="button" onClick={reset}>Clear</button>
   </div>
  </form>
  {result&&<section className="local-compare-card" aria-labelledby="zip-manifest-changes"><h2 id="zip-manifest-changes">ZIP manifest report</h2><CountsLine r={result}/>
   <p>Names and values are taken from the stored index. Matching CRC-32 and size do not prove that the file bytes match or can be extracted. The JSON report contains archive-relative file paths.</p>
   {result.differences.length>0&&<div className="local-compare-table" tabIndex={0} role="region" aria-label="Changed ZIP entries">
    <table><thead><tr><th scope="col">Path</th><th scope="col">Status</th><th scope="col">Reference</th><th scope="col">Candidate</th></tr></thead>
     <tbody>{result.differences.slice(0,60).map(d=><tr key={d.path}><th scope="row"><bdi>{d.path}</bdi></th><td>{d.kind}</td><td>{facts(d.reference)}</td><td>{facts(d.candidate)}</td></tr>)}</tbody>
    </table>
   </div>}
   {result.differences.length>60&&<p>Showing the first 60 differences. Download all {result.differences.length}.</p>}
   <ReportDownload data={result} slug="zip-manifest-comparison"/>
  </section>}
 </>;
}
