'use client';
import {StudioGlyph} from './studio-glyph';
import {useEffect,useRef,useState,useSyncExternalStore,type FormEvent} from 'react';
import {embedSnippet,prompterOffset,prompterPlan,staffPlan,type PracticalB34Slug} from '@/lib/practical-b34';
import './practical-b34.css';

const subscribeToHydration=()=>()=>{};
const hydrated=()=>true, serverRender=()=>false;
const speech='Welcome to our rehearsal. We will read the opening slowly and leave room for a pause after each key point.';
function message(e:unknown){return e instanceof Error?e.message:'Check your entries and try again.';}
function download(content:BlobPart,type:string,name:string){
 const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');
 a.href=url;a.download='pdf-studio-'+name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function Prompter(){
 const [script,setScript]=useState(''),[speed,setSpeed]=useState('120'),[mirror,setMirror]=useState(false),[error,setError]=useState('');
 const [result,setResult]=useState<ReturnType<typeof prompterPlan>|null>(null),[playing,setPlaying]=useState(false);
 const [status,setStatus]=useState('Paused.');
 const viewport=useRef<HTMLDivElement>(null),active=useRef(0),fileId=useRef(0);
 useEffect(()=>{
  const pause=()=>{if(document.hidden){setPlaying(false);setStatus('Paused.');}};
  document.addEventListener('visibilitychange',pause);return()=>document.removeEventListener('visibilitychange',pause);
 },[]);
 useEffect(()=>{
  if(!playing||!result)return;
  const target=viewport.current;
  if(!target)return;
  let frame=0,last=performance.now();
  const advance=(now:number)=>{
   active.current=Math.min(result.seconds,active.current+Math.max(0,(now-last)/1000));last=now;
   target.scrollTop=prompterOffset(active.current,result.seconds,target.scrollHeight-target.clientHeight);
   if(active.current>=result.seconds){setPlaying(false);setStatus('Finished.');}
   else frame=requestAnimationFrame(advance);
  };
  frame=requestAnimationFrame(advance);
  return()=>cancelAnimationFrame(frame);
 },[playing,result]);
 function clearPreview(){setResult(null);setPlaying(false);setError('');active.current=0;setStatus('Paused.');}
 function stop(){setPlaying(false);setStatus('Paused.');}
 function reset(){stop();active.current=0;if(viewport.current)viewport.current.scrollTop=0;}
 function run(e:FormEvent){e.preventDefault();fileId.current++;clearPreview();try{setResult(prompterPlan(script,speed));}catch(e){setError(message(e));}}
 async function importText(file:File){
  const id=++fileId.current;clearPreview();
  try{
   if(!file.name.toLowerCase().endsWith('.txt')||file.size>65536)throw Error('Choose a UTF-8 .txt file up to 64 KiB.');
   const contents=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
   if(id!==fileId.current)return;setScript(contents);
  }catch(e){if(id===fileId.current)setError(e instanceof TypeError?'Save the file in UTF-8 and try again.':message(e));}
 }
 function seek(direction:number){
  const el=viewport.current;if(!el||!result)return;
  stop();const travel=el.scrollHeight-el.clientHeight;if(!travel)return;
  el.scrollTop+=direction*el.clientHeight/2;active.current=result.seconds*el.scrollTop/travel;
 }
 return <>
  <form onSubmit={run}>
   <label>Script<textarea aria-label="Script" rows={6} maxLength={65536} value={script} spellCheck={false} onChange={e=>{fileId.current++;clearPreview();setScript(e.target.value);}}/></label>
   <div className="p34-fields">
    <label>UTF-8 text file<input type="file" accept=".txt,text/plain" onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void importText(file);}}/></label>
    <label>Words per minute<input inputMode="numeric" maxLength={3} value={speed} onChange={e=>{fileId.current++;clearPreview();setSpeed(e.target.value);}}/></label>
   </div>
   <p>Use up to 5,000 words and 64 KiB. Preparing the script does not start motion. You can move it with buttons or start automatic scroll.</p>
   <div className="p34-actions"><button type="submit">Prepare script</button><button type="button" onClick={()=>{fileId.current++;clearPreview();setScript(speech);setSpeed('120');}}>Try sample</button><button type="button" onClick={()=>{fileId.current++;clearPreview();setScript('');setSpeed('120');setMirror(false);}}>Clear</button></div>
   {error&&<p role="alert">{error}</p>}
  </form>
  {result&&<section className="p34-panel" aria-label="Script preview">
   <h2>Read your script</h2><p role="status">{result.words} words at {speed} WPM: {Number(result.seconds.toFixed(2))} seconds. {status}</p>
   <div className="p34-actions">
    <button type="button" onClick={()=>{if(playing){stop();return;}if(active.current>=result.seconds)reset();setPlaying(true);setStatus('Scrolling.');}}>{playing?'Pause':'Play'}</button>
    <button type="button" onClick={()=>seek(-1)}>Go back</button><button type="button" onClick={()=>seek(1)}>Move forward</button>
    <button type="button" onClick={reset}>Restart</button>
    <label className="p34-check"><input type="checkbox" checked={mirror} onChange={e=>setMirror(e.target.checked)}/> Mirror horizontally</label>
   </div>
   <div className="p34-prompter">
    <div className="p34-viewport" tabIndex={0} ref={viewport} role="region" aria-label="Scrollable script"
     onWheel={stop} onTouchStart={stop} onKeyDown={e=>{if(e.key===' '){e.preventDefault();if(playing)stop();else seek(e.shiftKey?-1:1);}else if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End'].includes(e.key))stop();}}
     onScroll={e=>{if(playing)return;const el=e.currentTarget,travel=el.scrollHeight-el.clientHeight;if(travel)active.current=result.seconds*el.scrollTop/travel;}}>
     <div className={'p34-script'+(mirror?' p34-mirror':'')}>{script}</div>
    </div>
   </div>
  </section>}
 </>;
}

const staffInitial={size:'A4',kind:'staff',systems:'8',gap:'2',pages:'1'};
function Staff(){
 const [values,setValues]=useState(staffInitial),[error,setError]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const current=useRef(0);
 function change(k:keyof typeof values,v:string){current.current++;setBusy(false);setError('');setNotice('');setValues(s=>({...s,[k]:v}));}
 function preset(v:typeof values){current.current++;setBusy(false);setError('');setNotice('');setValues(v);}
 let layout:ReturnType<typeof staffPlan>|null=null;
 try{layout=staffPlan(values.size,values.kind,values.systems,values.gap,values.pages);}catch{/* Errors stay next to the export button. */}
 async function run(e:FormEvent){
  e.preventDefault();const revision=++current.current;setNotice('');setError('');setBusy(true);
  try{staffPlan(values.size,values.kind,values.systems,values.gap,values.pages);
   const {exportStaffPdf}=await import('@/lib/practical-b34-pdf');
   const bytes=await exportStaffPdf(values.size,values.kind,values.systems,values.gap,values.pages);
   if(current.current===revision){download(new Uint8Array(bytes),'application/pdf','music-manuscript.pdf');setNotice('PDF downloaded. Print at Actual Size to preserve spacing.');}
  }catch(e){if(current.current===revision)setError(message(e));}
  finally{if(current.current===revision)setBusy(false);}
 }
 return <><form onSubmit={run}><div className="p34-fields">
  <label>Paper<select aria-label="Paper" value={values.size} onChange={e=>change('size',e.target.value)}><option>A4</option><option value="Letter">US Letter</option></select></label>
  <label>Notation<select aria-label="Notation" value={values.kind} onChange={e=>change('kind',e.target.value)}><option value="staff">Five-line staff</option><option value="tab">Six-line guitar TAB</option></select></label>
  <label>Systems per page<input value={values.systems} inputMode="numeric" maxLength={2} onChange={e=>change('systems',e.target.value)}/></label>
  <label>Line spacing (mm)<input value={values.gap} inputMode="decimal" maxLength={4} onChange={e=>change('gap',e.target.value)}/></label>
  <label>Pages<input value={values.pages} inputMode="numeric" maxLength={2} onChange={e=>change('pages',e.target.value)}/></label>
 </div><p>Print 1–20 portrait pages with blank vector lines. Add notes, clefs, or tablature numbers by hand.</p>
 <div className="p34-actions"><button type="submit" disabled={busy}>{busy?'Making PDF…':'Download PDF'}</button><button type="button" onClick={()=>preset(staffInitial)}>Reset</button></div>
 {error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}</form>
 {layout&&<figure className="p34-paper"><figcaption>{layout.lineCount} lines × {layout.anchors.length} systems per page · {layout.pageCount} {layout.pageCount===1?'page':'pages'}</figcaption>
  <svg viewBox={'0 0 '+layout.width+' '+layout.height} aria-label="First page layout" role="img">
   <rect x="0" y="0" width={layout.width} height={layout.height} fill="#fff"/>
   {layout.anchors.flatMap((a,i)=>Array.from({length:layout.lineCount},(_,j)=>{const y=layout.height-a+j*layout.distance;return <line key={i+':'+j} x1={layout.margin} x2={layout.width-layout.margin} y1={y} y2={y} stroke="#333" strokeWidth="0.65"/>;}))}
  </svg>
 </figure>}</>;
}

const blank={url:'',title:'',width:'560',height:'315',start:'',end:'',loop:false};
function Embed(){
 const [fields,setFields]=useState(blank),[result,setResult]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const change=(k:keyof typeof fields,v:string|boolean)=>{setFields(s=>({...s,[k]:v}));setResult('');setError('');setNotice('');};
 function run(e:FormEvent){e.preventDefault();setNotice('');setError('');setResult('');
  try{setResult(embedSnippet(fields.url,fields.title,fields.width,fields.height,fields.start,fields.end,fields.loop));}
  catch(e){setError(message(e));}
 }
 function clear(preset=false){setFields(preset?{...blank,url:'https://www.youtube.com/watch?v=AbCdEF_12-X',title:'Training section',start:'90',end:'120'}:blank);setResult('');setError('');setNotice('');}
 return <><form onSubmit={run}>
  <label>YouTube video URL<input type="text" inputMode="url" maxLength={2048} spellCheck={false} autoComplete="off" value={fields.url} onChange={e=>change('url',e.target.value)}/></label>
  <label>Player title<input type="text" maxLength={240} value={fields.title} onChange={e=>change('title',e.target.value)}/></label>
  <div className="p34-fields">{([['width','Width (px)'],['height','Height (px)'],['start','Start (seconds, optional)'],['end','End (seconds, optional)']] as const).map(([k,label])=><label key={k}>{label}<input inputMode="numeric" maxLength={5} value={fields[k]} onChange={e=>change(k,e.target.value)}/></label>)}</div>
  <label className="p34-check"><input type="checkbox" checked={fields.loop} onChange={e=>change('loop',e.target.checked)}/> Loop this video</label>
  <p>Build the snippet without loading YouTube. A page that publishes the iframe will contact YouTube; we cannot verify that a video exists or allows embedding.</p>
  <div className="p34-actions"><button type="submit">Generate embed code</button><button type="button" onClick={()=>clear(true)}>Try sample</button><button type="button" onClick={()=>clear()}>Clear</button></div>
  {error&&<p role="alert">{error}</p>}
 </form>
 {result&&<section className="p34-panel" aria-label="Generated code"><h2>Embed code</h2><label>HTML snippet<textarea aria-label="HTML snippet" value={result} readOnly rows={5} spellCheck={false}/></label>
 <div className="p34-actions"><button type="button" onClick={()=>{const fallback=()=>setNotice('Select and copy the snippet, or download it.');if(navigator.clipboard)void navigator.clipboard.writeText(result).then(()=>setNotice('Copied.'),fallback);else fallback();}}>Copy HTML</button><button type="button" onClick={()=>download(result+'\n','text/plain;charset=utf-8','youtube-embed.txt')}>Download snippet</button></div>
 {notice&&<p role="status">{notice}</p>}</section>}</>;
}

export function PracticalB34Workspace({slug,title,description}:{slug:PracticalB34Slug;title:string;description:string}){
 const ready=useSyncExternalStore(subscribeToHydration,hydrated,serverRender);
 return <section className="everyday-shell practical-b34" aria-busy={!ready}>
  <header><h1><StudioGlyph id={slug} size={38}/>{title}</h1><p>{description}</p><p>Runs on this device. Your entries are not uploaded.</p></header>
  <fieldset className="p34-controls" disabled={!ready}>{slug==='local-teleprompter'?<Prompter/>:slug==='music-manuscript-pdf'?<Staff/>:<Embed/>}</fieldset>
 </section>;
}
