'use client';
import {StudioGlyph} from './studio-glyph';
import {useCallback,useEffect,useRef,useState,type CSSProperties} from 'react';
import {durationTotal,glassDefault,glassCss,glassSettings,noiseDefault,noiseReport,noiseRate,noiseSamples,noiseSettings,noiseWav,type PracticalB26} from '@/lib/practical-b26';
import './practical-b26.css';
const errorText=(e:unknown)=>e instanceof Error?e.message:'Check the values and try again.';
function download(file:string,mime:string,bytes:BlobPart){
 const href=URL.createObjectURL(new Blob([bytes],{type:mime})),a=document.createElement('a');a.href=href;a.download=file;a.click();window.setTimeout(()=>URL.revokeObjectURL(href),1000);
}
function Duration(){
 const [source,edit]=useState('1h 30m\n2:20:00'),[result,setResult]=useState<ReturnType<typeof durationTotal>|null>(null),[error,setError]=useState('');
 return <div className="p26-stack">
  <label htmlFor="p26-durations">Time amounts, one per line</label><textarea id="p26-durations" maxLength={12000} rows={5} value={source} onChange={e=>{edit(e.target.value);setResult(null);setError('');}}/>
  <p>Use 1h 30m, 02:20:00, or PT2H20M. These are lengths of time, not clock readings or calendar dates.</p>
  <div className="p26-actions"><button type="button" onClick={()=>{try{setResult(durationTotal(source));setError('');}catch(e){setResult(null);setError(errorText(e));}}}>Add durations</button>
   <button type="button" disabled={!result} onClick={()=>{if(result)download('pdf-studio-duration-total.txt','text/plain',result.clock+'\n'+result.iso+'\n'+result.seconds+' seconds\n');}}>Download result</button></div>
  {error&&<p role="alert">{error}</p>}
  {result&&<dl aria-live="polite"><dt>Total hours:minutes:seconds</dt><dd>{result.clock}</dd><dt>ISO 8601 duration</dt><dd>{result.iso}</dd><dt>Total seconds</dt><dd>{result.seconds}</dd></dl>}
 </div>;
}
function Glass(){
 const [form,setForm]=useState(glassDefault),[scene,setScene]=useState('Color blocks'),[plain,setPlain]=useState(false);
 let config:ReturnType<typeof glassSettings>|null=null,error='';
 try{config=glassSettings(form);}catch(e){error=errorText(e);}
 const style=config?{'--p26-glass-fallback':config.fallback,'--p26-glass-tint':config.rgba,'--p26-glass-blur':config.blur+'px','--p26-glass-radius':config.radius+'px'} as CSSProperties:undefined;
 return <div className="p26-stack">
  <div className="p26-fields">{([
   ['tint','Tint color','color'],['fallback','Opaque fallback color','color'],['opacity','Tint opacity (%)','number'],['blur','Backdrop blur (px)','number'],['radius','Corner radius (px)','number'],
  ] as const).map(([key,label,type])=><label key={key}>{label}<input type={type} value={form[key]} onChange={e=>setForm(s=>({...s,[key]:e.target.value}))}/></label>)}
  <label>Preview background<select aria-label="Preview background" value={scene} onChange={e=>setScene(e.target.value)}><option>Color blocks</option><option>Dark stripes</option></select></label></div>
  <label className="p26-check"><input type="checkbox" checked={plain} onChange={e=>setPlain(e.target.checked)}/> Preview opaque fallback</label>
  {error&&<p role="alert">{error}</p>}
  {config&&<><div className="p26-preview" data-scene={scene} aria-label="Panel preview">
   <div className="p26-glass" style={style} data-fallback={plain}><span>Frosted panel</span></div>
  </div><pre aria-label="Generated CSS">{glassCss(form)}</pre></>}
  <button type="button" disabled={!config} onClick={()=>download('pdf-studio-frosted-panel.css','text/css',glassCss(form))}>Download CSS</button>
  <p>Backdrop filtering needs a browser that supports it. The solid fallback remains otherwise. Check your own foreground contrast.</p>
 </div>;
}
function Noise(){
 const [form,setForm]=useState(noiseDefault),[playing,setPlaying]=useState(false),[err,setErr]=useState('');
 const context=useRef<AudioContext|null>(null);
 const release=useCallback(()=>{const c=context.current;context.current=null;if(c)void c.close().catch(()=>{});},[]);
 const stop=useCallback(()=>{release();setPlaying(false);},[release]);
 useEffect(()=>{
  const hidden=()=>{if(document.hidden)stop();};window.addEventListener('blur',stop);document.addEventListener('visibilitychange',hidden);
  return()=>{window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',hidden);release();};
 },[release,stop]);
 let report='',formError='';try{report=noiseReport(form);}catch(e){formError=errorText(e);}
 function edit(field:keyof typeof form,value:string){stop();setErr('');setForm(s=>({...s,[field]:value}));}
 async function preview(){
  stop();setErr('');let active:AudioContext|null=null;
  try{
   const recipe=noiseSettings(form);active=new AudioContext();context.current=active;setPlaying(true);
   await active.resume();if(context.current!==active)return;
   const data=noiseSamples(recipe),buf=active.createBuffer(1,data.length,noiseRate);buf.getChannelData(0).set(data);
   const source=active.createBufferSource();source.buffer=buf;source.connect(active.destination);source.onended=()=>{if(context.current===active)stop();};source.start();
  }catch(e){if(active&&context.current!==active)return;stop();setErr(errorText(e));}
 }
 function exportFile(){try{download('pdf-studio-audio-noise.wav','audio/wav',noiseWav(noiseSamples(noiseSettings(form))));setErr('');}catch(e){setErr(errorText(e));}}
 return <div className="p26-stack">
  <div className="p26-fields"><label>Noise color<select aria-label="Noise color" value={form.color} onChange={e=>edit('color',e.target.value)}><option>White</option><option>Brown</option></select></label>
   <label>Duration (seconds)<input type="number" min={1} max={15} value={form.seconds} onChange={e=>edit('seconds',e.target.value)}/></label>
   <label>Seed<input inputMode="numeric" value={form.seed} maxLength={10} onChange={e=>edit('seed',e.target.value)}/></label></div>
  <p>Start with device volume low. Playback is optional and stops when you leave the window. Not a hearing test.</p>
  {(formError||err)&&<p role="alert">{formError||err}</p>}
  <p role="status">{report} {playing?'Preview playing.':'Preview stopped.'}</p>
  <div className="p26-actions"><button type="button" disabled={!report||playing} onClick={()=>void preview()}>Preview noise</button><button type="button" disabled={!playing} onClick={stop}>Stop</button><button type="button" disabled={!report} onClick={exportFile}>Download WAV</button></div>
 </div>;
}
export function PracticalB26Workspace({slug,title,description}:{slug:PracticalB26;title:string;description:string}){
 const [ready,setReady]=useState(false);useEffect(()=>{const frame=requestAnimationFrame(()=>setReady(true));return()=>cancelAnimationFrame(frame);},[]);
 return <section className="p26"><header><p>ON YOUR DEVICE</p><h1><StudioGlyph id={slug} size={36}/>{title}</h1><p>{description}</p></header>
  <fieldset aria-label={title} disabled={!ready}>{slug==='duration-calculator'?<Duration/>:slug==='css-frosted-glass'?<Glass/>:<Noise/>}</fieldset></section>;
}
