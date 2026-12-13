'use client';
import {StudioGlyph} from './studio-glyph';

import {useEffect,useRef,useState,useSyncExternalStore,type FormEvent} from 'react';
import {clozeWorksheet,multiLegClock,previewRasterType,webFigure,type PracticalB37Slug} from '@/lib/practical-b37';
import {practicalB37Samples as samples} from '@/lib/practical-b37-samples';
import {downloadLocal} from '@/lib/download-local';
import './practical-b37.css';

const subscribe=()=>()=>{};
type Form={title:string;body:string;meaning:string;path:string;alt:string;caption:string;start:string};
const empty=():Form=>({title:'',body:'',meaning:'informative',path:'',alt:'',caption:'',start:''});
type Outcome={kind:'cloze';data:ReturnType<typeof clozeWorksheet>}|{kind:'figure';data:ReturnType<typeof webFigure>}|{kind:'timeline';data:ReturnType<typeof multiLegClock>};
const configs={
 'cloze-worksheet-builder':{kind:'cloze',button:'Build worksheet'},
 'web-figure-alt-caption-builder':{kind:'figure',button:'Build figure'},
 'multi-leg-clock-planner':{kind:'timeline',button:'Build timeline'},
} as const;

export function PracticalB37Workspace({slug,title,description}:{slug:PracticalB37Slug;title:string;description:string}){
 const {kind,button}=configs[slug];
 const ready=useSyncExternalStore(subscribe,()=>true,()=>false);
 const [form,setForm]=useState<Form>(empty),[result,setResult]=useState<Outcome|null>(null);
 const [error,setError]=useState(''),[notice,setNotice]=useState(''),[preview,setPreview]=useState('');
 const [reveal,setReveal]=useState(false);
 const previewVersion=useRef(0),fileInput=useRef<HTMLInputElement>(null);
 const previewUrl=useRef('');
 useEffect(()=>()=>{previewVersion.current++;if(previewUrl.current)URL.revokeObjectURL(previewUrl.current);previewUrl.current='';},[]);
 function clearResult(next:Form){setForm(next);setResult(null);setError('');setNotice('');setReveal(false);}
 function edit(field:keyof Form,v:string){clearResult({...form,[field]:v});}
 function clearPreview(){
   previewVersion.current++;
   if(previewUrl.current)URL.revokeObjectURL(previewUrl.current);
   previewUrl.current='';setPreview('');
   if(fileInput.current)fileInput.current.value='';
 }
 async function choose(f?:File){
   if(!f){clearPreview();return;}
   clearPreview();
   setError('');const v=previewVersion.current;
   try{
     if(!f.size||f.size>8*1024*1024)throw Error('Choose a PNG or JPEG up to 8 MiB.');
     const head=new Uint8Array(await f.slice(0,128*1024).arrayBuffer());
     const type=previewRasterType(head);
     if(previewVersion.current!==v)return;
     const url=URL.createObjectURL(new Blob([f],{type}));
     previewUrl.current=url;setPreview(url);
   }catch(e){if(previewVersion.current===v)setError(e instanceof Error?e.message:'Could not read this preview.');}
 }
 function run(e:FormEvent){
   e.preventDefault();setError('');setNotice('');setResult(null);setReveal(false);
   try{
     const data:Outcome=kind==='cloze'?{kind,data:clozeWorksheet(form.title,form.body)}
       :kind==='figure'?{kind,data:webFigure(form.meaning,form.path,form.alt,form.caption)}
       :{kind,data:multiLegClock(form.start,form.body)};
     setResult(data);
   }catch(err){setError(err instanceof Error?err.message:'Check the input and try again.');}
 }
 async function copy(content:string){
   try{await navigator.clipboard.writeText(content);setNotice('Copied.');}
   catch{setNotice('Clipboard unavailable. Use the download instead.');}
 }
 async function dl(content:string,name:string,type:string){
   try{setNotice(await downloadLocal(new Blob([content],{type:type+';charset=utf-8'}),'pdf-studio-'+name));}
   catch{setNotice('Could not download this file. Try again.');}
 }
 return <div className="everyday-workspace p37">
   <header><h1><StudioGlyph id={slug} size={38}/>{title}</h1><p>{description}</p></header>
   <p className="p37-privacy">Runs in this browser. Inputs and previews are not uploaded or stored.</p>
   <form onSubmit={run} aria-busy={!ready}>
   <fieldset disabled={!ready}>
     <legend>Input</legend>
     <div className="p37-actions">
       {kind==='cloze'&&samples.cloze.map(s=><button key={s.label} type="button" onClick={()=>clearResult({...empty(),title:s.title,body:s.text})}>{s.label}</button>)}
       {kind==='figure'&&samples.figure.map(s=><button key={s.label} type="button" onClick={()=>{clearPreview();clearResult({...empty(),meaning:s.meaning,path:s.path,alt:s.alt,caption:s.caption});}}>{s.label}</button>)}
       {kind==='timeline'&&samples.timeline.map(s=><button key={s.label} type="button" onClick={()=>clearResult({...empty(),start:s.start,body:s.steps})}>{s.label}</button>)}
     </div>
     {kind==='cloze'&&<>
       <label>Worksheet title<input maxLength={200} value={form.title} onChange={e=>edit('title',e.currentTarget.value)}/></label>
       <label>Passage with marked answers<textarea maxLength={10000} rows={6} value={form.body} onChange={e=>edit('body',e.currentTarget.value)}/></label>
       <p>Place each answer between double brackets, like [[rain]]. The worksheet and answer key download separately.</p>
     </>}
     {kind==='figure'&&<>
       <label>Image purpose<select value={form.meaning} onChange={e=>edit('meaning',e.currentTarget.value)}><option value="informative">Conveys information</option><option value="decorative">Decorative only</option></select></label>
       <label>Relative path for your site<input spellCheck={false} placeholder="images/example.jpg" maxLength={140} value={form.path} onChange={e=>edit('path',e.currentTarget.value)}/></label>
       <label>Alternative text<input maxLength={560} value={form.alt} onChange={e=>edit('alt',e.currentTarget.value)}/></label>
       <label>Visible caption (optional)<input maxLength={1000} value={form.caption} onChange={e=>edit('caption',e.currentTarget.value)}/></label>
       <label>Local image preview (optional)<input ref={fileInput} type="file" accept="image/png,image/jpeg" onChange={e=>void choose(e.currentTarget.files?.item(0)??undefined)}/></label>
       {preview&&<button type="button" onClick={clearPreview}>Remove local preview</button>}
       <p>The typed path is never fetched here. Optional previews accept PNG or JPEG up to 8 MiB and 4 million pixels. Your preview file does not go into the HTML. Review the text yourself; this is not an accessibility certification.</p>
     </>}
     {kind==='timeline'&&<>
       <label>Departure (24-hour HH:MM)<input placeholder="08:00" maxLength={5} value={form.start} onChange={e=>edit('start',e.currentTarget.value)}/></label>
       <label>Legs and breaks<textarea rows={6} maxLength={6000} value={form.body} onChange={e=>edit('body',e.currentTarget.value)}/></label>
       <p>One line each: travel | Station to hotel | 45, or break | Transfer | 15. Durations are minutes. The same clock applies throughout; no time zones or live schedules.</p>
     </>}
     <div className="p37-actions"><button type="submit">{button}</button><button type="button" onClick={()=>{clearPreview();clearResult(empty());}}>Reset</button></div>
   </fieldset></form>
   {error&&<p role="alert" className="p37-error">{error}</p>}
   <p role="status">{notice||(result?'Result ready.':'')}</p>
   {result&&<section aria-label="Result" className="p37-result">
     <h2>Result</h2>
     {result.kind==='cloze'&&<>
       <h3 dir="auto">{result.data.title}</h3>
       <p className="p37-passage" dir="auto">{result.data.segments.map((s,i)=>s.gap?<span key={i} className="p37-gap">[{result.data.segments.slice(0,i+1).filter(x=>x.gap).length}]</span>:<span key={i}>{s.text}</span>)}</p>
       <div className="p37-actions">
         <button type="button" onClick={()=>dl(result.data.worksheet,'cloze-worksheet.html','text/html')}>Download worksheet</button>
         <button type="button" onClick={()=>dl(result.data.key,'cloze-answer-key.html','text/html')}>Download answer key</button>
         <button type="button" aria-expanded={reveal} onClick={()=>setReveal(v=>!v)}>{reveal?'Hide answer key':'Show answer key'}</button>
       </div>
       {reveal&&<ol aria-label="Answer key">{result.data.answers.map((a,i)=><li key={i} dir="auto">{a}</li>)}</ol>}
     </>}
     {result.kind==='figure'&&<>
       <figure>
         {/* eslint-disable-next-line @next/next/no-img-element -- Private browser-local blob must not use a server image optimizer. */}
         {preview?<img src={preview} alt={result.data.alt} onError={()=>{clearPreview();setError('The browser could not display this preview.');}}/>:<p>Choose an optional local image to view the figure.</p>}
         {result.data.caption&&<figcaption dir="auto">{result.data.caption}</figcaption>}
       </figure>
       <pre className="p37-markup">{result.data.output}</pre>
       <div className="p37-actions"><button type="button" onClick={()=>void copy(result.data.output)}>Copy markup</button><button type="button" onClick={()=>dl(result.data.output,'figure.html','text/html')}>Download markup</button></div>
     </>}
     {result.kind==='timeline'&&<>
       <p>Arrival: Day {result.data.last.endDay} at {result.data.last.end}. Travel: {result.data.travel} min. Breaks: {result.data.breaks} min.</p>
       <ol>{result.data.rows.map((r,i)=><li key={i}><strong dir="auto">{r.label}</strong>: Day {r.startDay} {r.start} to Day {r.endDay} {r.end} ({r.kind}, {r.length} min)</li>)}</ol>
       <div className="p37-actions"><button type="button" onClick={()=>void copy(result.data.output)}>Copy timeline</button><button type="button" onClick={()=>dl(result.data.output,'multi-leg-timeline.txt','text/plain')}>Download timeline</button></div>
     </>}
   </section>}
 </div>;
}
