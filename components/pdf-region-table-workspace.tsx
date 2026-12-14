'use client';

import {useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {FileSearch,Download,ShieldCheck} from 'lucide-react';
import {downloadLocal} from '@/lib/download-local';
import BrowserImage from '@/components/browser-image';
import type {RegionRow,TableRegion} from '@/lib/pdf-region-table';
import type {RegionTableExample} from '@/lib/pdf-region-table-examples';
import './pdf-region-table-workspace.css';

type Settings={pages:string;left:string;right:string;top:string;bottom:string;cuts:string;tolerance:string;removeHeader:boolean};
type Ready={name:string;pages:number};
type Engine=typeof import('@/lib/pdf-region-table-client');
type OpenDocument=Awaited<ReturnType<Engine['openRegionDocument']>>;
type Review=Awaited<ReturnType<Engine['readRegionTable']>>;
type Row=RegionRow&{included:boolean;reviewed:boolean};
const subscribe=()=>()=>{};
const defaults:Settings={pages:'1',left:'5',right:'95',top:'10',bottom:'90',cuts:'50',tolerance:'0.4',removeHeader:false};
const labels={left:'Left',right:'Right',top:'Top',bottom:'Bottom'};
const span=15;
function pagesFrom(text:string,max:number){
 const out=new Set<number>();
 for(const part of text.split(',')){
  const m=/^\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?\s*$/.exec(part);
  if(!m)throw Error('Enter pages like 1, 3–5.');
  const lo=Number(m[1]),hi=Number(m[2]??m[1]);
  if(lo<1||hi>max||lo>hi||hi-lo>=30)throw Error('Choose valid pages within this PDF.');
  for(let v=lo;v<=hi;v++){out.add(v);if(out.size>30)throw Error('Choose up to 30 pages.');}
 }
 return [...out].sort((a,b)=>a-b);
}
function pct(t:string){
 if(!/^\s*\d{1,3}(?:\.\d{1,3})?\s*$/.test(t))throw Error('Use percentages from 0 to 100.');
 const n=Number(t);
 if(n>100)throw Error('Use percentages from 0 to 100.');
 return n/100;
}
function regionFrom(s:Settings):TableRegion{
 const left=pct(s.left),right=pct(s.right),top=pct(s.top),bottom=pct(s.bottom),cuts=s.cuts.trim()?s.cuts.split(',').map(pct):[];
 const rowTolerance=pct(s.tolerance);
 if(right<=left||bottom<=top)throw Error('The right and bottom edges must follow the left and top edges.');
 if(cuts.length>31||cuts.some((cut,i)=>cut<=left||cut>=right||(i>0&&cut<=cuts[i-1])))throw Error('Place dividers inside the region in increasing order.');
 if(rowTolerance<=0||rowTolerance>.025)throw Error('Set the row tolerance above 0 and at most 2.5%.');
 return {left,right,top,bottom,cuts,rowTolerance};
}
function displaySettings(r:TableRegion,pages:number[],removeHeader:boolean):Settings {
 const pct=(n:number)=>String(Math.round(n*100_000)/1000);
 return {pages:pages.join(', '),left:pct(r.left),right:pct(r.right),top:pct(r.top),bottom:pct(r.bottom),cuts:r.cuts.map(pct).join(', '),tolerance:pct(r.rowTolerance),removeHeader};
}

export function PdfRegionTableWorkspace({title,description}:{title:string;description:string}){
 const [settings,setSettings]=useState(defaults);
 const [ready,setReady]=useState<Ready|null>(null);
 const [previewNo,setPreviewNo]=useState(0);
 const [previewImage,setPreviewImage]=useState('');
 const [review,setReview]=useState<Review|null>(null);
 const [rows,setRows]=useState<Row[]>([]);
 const [pageIndex,setPageIndex]=useState(0);
 const [firstRowAsHeader,setFirstRowAsHeader]=useState(false);
 const [numericColumns,setNumericColumns]=useState<number[]>([]);
 const [pending,setPending]=useState('');
 const [error,setError]=useState('');
 const [previewError,setPreviewError]=useState('');
 const [status,setStatus]=useState('');
 const docRef=useRef<OpenDocument|null>(null);
 const reviewBox=useRef<HTMLElement>(null);
 const controller=useRef<AbortController|null>(null);
 const hydrated=useSyncExternalStore(subscribe,()=>true,()=>false);
 const disabled=!hydrated||!!pending;
 const unresolved=rows.filter(row=>row.included&&row.review&&!row.reviewed).length;
 const included=rows.filter(row=>row.included).length;
 const maxPageIndex=Math.max(0,Math.ceil(rows.length/span)-1);
 let overlay:TableRegion|null=null;
 try{overlay=regionFrom(settings);}catch{/* Do not draw a misleading invalid selection. */}
 useEffect(()=>()=>{controller.current?.abort();void docRef.current?.stop();},[]);
 useEffect(()=>{if(review)reviewBox.current?.focus();},[review]);
 function clearResult(){setFirstRowAsHeader(false);setNumericColumns([]);setRows([]);setReview(null);setPageIndex(0);setStatus('');setError('');}
 function edit<K extends keyof Settings>(key:K,value:Settings[K]){setSettings(s=>({...s,[key]:value}));clearResult();}
 async function run(message:string,work:(e:Engine,signal:AbortSignal)=>Promise<void>){
  if(controller.current)return;
  const active=new AbortController();controller.current=active;setPending(message);setStatus('');setError('');
  try {const e=await import('@/lib/pdf-region-table-client');active.signal.throwIfAborted();await work(e,active.signal);}
  catch(e){if(!active.signal.aborted)setError(e instanceof Error?e.message:'Could not finish. Try a smaller document.');}
  finally{if(controller.current===active){controller.current=null;setPending('');}}
 }
 async function draw(source:OpenDocument,target:number,e:Engine,signal:AbortSignal){
  const surface=document.createElement('canvas');
  setPreviewError('');
  try{await e.previewRegionPage(source,target,surface,signal);signal.throwIfAborted();setPreviewImage(surface.toDataURL('image/png'));setPreviewNo(target);}
  catch(err){signal.throwIfAborted();setPreviewNo(0);setPreviewImage('');setPreviewError(err instanceof Error?err.message:'Preview unavailable.');}
 }
 function choose(file?:File,example?:RegionTableExample){
  if((ready||rows.length)&&!window.confirm('Replace this PDF and its current review?'))return;
  void run('Opening PDF…',async(e,signal)=>{
   let chosen=file,next=defaults;
   if(example){const {makeRegionExample,regionTableExamples}=await import('@/lib/pdf-region-table-examples');const d=regionTableExamples[example];chosen=await makeRegionExample(example);next=displaySettings(d.region,d.pages,d.removeRepeatedHeader);}
   signal.throwIfAborted();
   if(!chosen)return;
   const opened=await e.openRegionDocument(chosen,signal);
   if(signal.aborted){await opened.stop();signal.throwIfAborted();}
   const prior=docRef.current;docRef.current=opened;
   void prior?.stop();
   clearResult();setSettings(next);setPreviewNo(0);setPreviewImage('');setReady({name:chosen.name,pages:opened.doc.numPages});
   await draw(opened,pagesFrom(next.pages,opened.doc.numPages)[0],e,signal);
   setStatus('PDF opened. Review the region before extracting rows.');
  });
 }
 function chosenPages(){if(!ready)throw Error('Open a PDF first.');return pagesFrom(settings.pages,ready.pages);}
 function inspect(){
  void run('Reading selectable text…',async(e,signal)=>{
   const doc=docRef.current;if(!doc)throw Error('Choose a local PDF first.');
   const output=await e.readRegionTable(doc,chosenPages(),regionFrom(settings),settings.removeHeader,signal,n=>setPending('Reading page '+n+'…'));
   signal.throwIfAborted();
   setReview(output);setPageIndex(0);setRows(output.rows.map(row=>({...row,included:true,reviewed:!row.review})));
   setStatus(output.rows.length?'Check the extracted rows and resolve any flagged ones before downloading.':'No selectable rows found in this region.');
  });
 }
 function setRow(i:number,edit:Partial<Row>){setRows(prev=>prev.map((row,index)=>index===i?{...row,...edit}:row));}
 function changeCell(rowIndex:number,col:number,text:string){
  setRows(prev=>prev.map((r,i)=>i===rowIndex?{...r,reviewed:!r.review,cells:r.cells.map((v,j)=>j===col?text:v)}:r));
 }
 function exportTable(){
  void run('Building spreadsheet…',async(e,signal)=>{
   if(unresolved)throw Error('Confirm or exclude each flagged row first.');
   const bytes=await e.regionTableSpreadsheet(rows.filter(r=>r.included),signal,{firstRowAsHeader,numericColumns});signal.throwIfAborted();
   setStatus(await downloadLocal(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),'reviewed-pdf-rows-pdf-studio.xlsx'));
  });
 }
 function choosePreview(relative:number){
  void run('Drawing page…',async(e,signal)=>{
   const doc=docRef.current;if(!doc)return;
   const matches=chosenPages();
   const i=matches.indexOf(previewNo);
   await draw(doc,matches[Math.max(0,Math.min(matches.length-1,i+relative))],e,signal);
  });
 }
 return <section className="rt-editor">
  <div className="rt-hero"><FileSearch aria-hidden="true"/><div><h1>{title}</h1><p>{description}</p></div></div>
  <div className="rt-actions">
   <label className="rt-pick">Open PDF<input type="file" accept="application/pdf,.pdf" disabled={disabled} onClick={e=>{e.currentTarget.value='';}} onChange={e=>{const f=e.target.files?.[0];if(f)choose(f);}}/></label>
   <button type="button" disabled={disabled} onClick={()=>choose(undefined,'repeat-header')}>Try a two-page inventory</button>
   <button type="button" disabled={disabled} onClick={()=>choose(undefined,'cross-divider')}>Try a row that needs review</button>
   {pending&&<button type="button" onClick={()=>{controller.current?.abort();setStatus('Action cancelled.');}}>Cancel</button>}
  </div>
  <div className="rt-status"><p role="status">{pending||status}</p>{error&&!review&&<p role="alert">{error}</p>}</div>
  {ready&&<div className="rt-grid">
   <div className="rt-card"><h2>Preview the table area</h2><p>{ready.name} · {ready.pages} {ready.pages===1?'page':'pages'}</p>
    <div className="rt-actions"><button disabled={disabled} type="button" onClick={()=>choosePreview(-1)}>Previous selected page</button><button disabled={disabled} type="button" onClick={()=>choosePreview(1)}>Next selected page</button></div>
    {previewError&&<p role="alert">{previewError}</p>}
    <div className="rt-preview">{previewImage&&<BrowserImage src={previewImage} loading="eager" alt={'Preview of PDF page '+previewNo}/>}
      {previewNo>0&&overlay&&<div className="rt-region" aria-hidden="true" style={{left:(overlay.left*100)+'%',width:((overlay.right-overlay.left)*100)+'%',top:(overlay.top*100)+'%',height:((overlay.bottom-overlay.top)*100)+'%'}}>
       {overlay.cuts.map(cut=><i key={cut} style={{left:((cut-overlay.left)/(overlay.right-overlay.left)*100)+'%'}}/>)}
      </div>}
    </div>
    {previewNo>0&&<p>Page {previewNo}. The outline and dotted lines show the region and columns.</p>}
   </div>
   <div className="rt-card"><h2>Set pages and dividers</h2>
    <label>Pages<input value={settings.pages} placeholder="1, 3–5" disabled={disabled} onChange={e=>edit('pages',e.target.value)}/></label>
    <p>Enter each edge as a percentage. The same area is reused on the pages you select.</p>
    <div className="rt-fields">{(Object.keys(labels) as (keyof typeof labels)[]).map(key=><label key={key}>{labels[key]} edge (%)<input value={settings[key]} inputMode="decimal" disabled={disabled} onChange={e=>edit(key,e.target.value)}/></label>)}</div>
    <label>Vertical dividers (%)<input value={settings.cuts} placeholder="For example: 35, 60" disabled={disabled} onChange={e=>edit('cuts',e.target.value)}/></label>
    <details><summary>More settings</summary><label>Row tolerance (%)<input value={settings.tolerance} inputMode="decimal" disabled={disabled} onChange={e=>edit('tolerance',e.target.value)}/></label></details>
    <label className="rt-check"><input type="checkbox" checked={settings.removeHeader} disabled={disabled} onChange={e=>edit('removeHeader',e.target.checked)}/>Omit identical first rows after the first selected page</label>
    <button className="rt-primary" type="button" disabled={disabled} onClick={inspect}>Read table rows</button>
   </div>
  </div>}
  {review&&<section className="rt-card rt-review" aria-labelledby="rt-review-heading" ref={reviewBox} tabIndex={-1}>
    <h2 id="rt-review-heading">Review rows before downloading</h2>
    <p>{included} of {rows.length} rows selected. {unresolved} selected rows still need review.</p>
    {review.removedHeaders>0&&<p>Omitted repeated first rows: {review.removedHeaders}.</p>}
    {review.emptyPages.length>0&&<p>No text in the selected area on page(s) {review.emptyPages.join(', ')}.</p>}
    {review.rotated.length>0&&<p>Skipped rotated pages: {review.rotated.join(', ')}.</p>}
    {(review.unplaced+review.ignoredDirection)>0&&<p>Skipped {review.unplaced+review.ignoredDirection} unsupported text runs.</p>}
    {rows.length>0&&<div className="rt-table" tabIndex={0} aria-label="Extracted rows, horizontally scrollable"><table><thead><tr><th>Source</th>{rows[0].cells.map((_,i)=><th key={i}>Column {i+1}</th>)}<th>Include</th></tr></thead>
     <tbody>{rows.slice(pageIndex*span,(pageIndex+1)*span).map((row,index)=>{
      const i=pageIndex*span+index;
      return <tr key={i}><td>Page {row.page}{row.review&&<small>Crosses a divider</small>}</td>
       {row.cells.map((text,col)=><td key={col}><input aria-label={'Row '+(i+1)+', column '+(col+1)} disabled={disabled} maxLength={12000} value={text} onChange={e=>changeCell(i,col,e.target.value)}/></td>)}
       <td><label className="rt-check"><input type="checkbox" checked={row.included} disabled={disabled} onChange={e=>setRow(i,{included:e.target.checked})}/>Include row {i+1}</label>
         {row.included&&row.review&&<label className="rt-check"><input type="checkbox" checked={row.reviewed} disabled={disabled} onChange={e=>setRow(i,{reviewed:e.target.checked})}/>Confirmed</label>}</td></tr>;
     })}</tbody></table></div>}
    {maxPageIndex>0&&<div className="rt-actions"><button type="button" disabled={pageIndex===0} onClick={()=>setPageIndex(v=>v-1)}>Previous rows</button><p>Page {pageIndex+1} of {maxPageIndex+1}</p><button type="button" disabled={pageIndex>=maxPageIndex} onClick={()=>setPageIndex(v=>v+1)}>More rows</button></div>}
    {rows.length>0&&<details className="rt-export-options">
      <summary>Spreadsheet options</summary>
      <label className="rt-check"><input type="checkbox" checked={firstRowAsHeader} disabled={disabled} onChange={e=>{setError('');setFirstRowAsHeader(e.target.checked);}}/>Use first included row as column names</label>
      {firstRowAsHeader&&included<2&&<p>Include at least one data row after the names.</p>}
      <fieldset disabled={disabled}><legend>Number columns (optional)</legend>
        <p>Keep codes, dates, and values with units as text. For quantities or prices, select the columns to convert. Use a decimal point and no currency symbols or commas.</p>
        <div className="rt-number-columns">{rows[0].cells.map((_,col)=><label className="rt-check" key={col}><input type="checkbox" checked={numericColumns.includes(col)} onChange={e=>{const checked=e.target.checked;setError('');setNumericColumns(v=>checked?[...v,col]:v.filter(x=>x!==col));}}/>Column {col+1} as numbers</label>)}</div>
      </fieldset>
    </details>}
    {error&&<p className="rt-export-error" role="alert">{error}</p>}
    <button className="rt-primary" type="button" disabled={disabled||included<(firstRowAsHeader?2:1)||!!unresolved} onClick={exportTable}><Download size={16} aria-hidden="true"/>Download XLSX</button>
  </section>}
  <p className="rt-privacy"><ShieldCheck size={17} aria-hidden="true"/> Files stay on this device.</p>
  <p>For upright PDFs with selectable, horizontal left-to-right text. This does not run OCR or reconstruct merged cells and formatting. Use your source to verify every figure.</p>
 </section>;
}
