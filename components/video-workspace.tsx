'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,Download,Film,LockKeyhole,UploadCloud} from 'lucide-react';
import Link from '@/components/browser-link';
import BrowserImage from '@/components/browser-image';
import {getVideoTool,defaultVideoValues} from '@/lib/video-tools';
import {openLocalVideo,processVideo,type VideoSource,type VideoResult} from '@/lib/video-frame-engine';
import './audio-studio.css';
import './video-studio.css';

type Output=VideoResult&{url?:string};
export function VideoWorkspace({slug}:{slug:string}){
 const tool=getVideoTool(slug);
 const [source,setSource]=useState<VideoSource|null>(null),[output,setOutput]=useState<Output|null>(null),[values,setValues]=useState<Record<string,string>>(()=>tool?defaultVideoValues(tool):{});
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[progress,setProgress]=useState<{done:number;total:number}|null>(null);
 const input=useRef<HTMLInputElement>(null),active=useRef<{controller:AbortController|null;source:VideoSource|null;url:string|null}>({controller:null,source:null,url:null});
 useEffect(()=>{const owned=active.current;return()=>{owned.controller?.abort();owned.source?.close();if(owned.url)URL.revokeObjectURL(owned.url);owned.source=null;owned.url=null;};},[]);
 if(!tool)return null;
 const clearOutput=()=>{if(active.current.url)URL.revokeObjectURL(active.current.url);active.current.url=null;setOutput(null);setNotice('');};
 function stop(){active.current.controller?.abort();active.current.controller=null;setBusy(false);setProgress(null);}
 function reset(){stop();active.current.source?.close();active.current.source=null;setSource(null);clearOutput();setError('');setValues(defaultVideoValues(tool!));}
 async function load(file:File|undefined){
  if(!file||busy)return;
  const controller=new AbortController();active.current.controller=controller;setBusy(true);setError('');setNotice('');
  try{const opened=await openLocalVideo(file,controller.signal);
   if(controller.signal.aborted){opened.close();return;}
   active.current.source?.close();active.current.source=opened;setSource(opened);clearOutput();
   const defaults=defaultVideoValues(tool!);
   if(slug==='video-to-gif')defaults.duration=String(Math.min(2,opened.info.duration));
   setValues(defaults);
  }catch(e){if(!controller.signal.aborted)setError(e instanceof Error?e.message:'Video could not be opened.');}
  finally{if(active.current.controller===controller){active.current.controller=null;setBusy(false);}}
 }
 async function run(){
  if(!source||busy)return;
  const controller=new AbortController();active.current.controller=controller;setBusy(true);setError('');clearOutput();setProgress(null);
  try{
   const result=await processVideo(source,slug,values,controller.signal,(done,total)=>{if(!controller.signal.aborted)setProgress({done,total});});
   if(controller.signal.aborted)return;
   const url=URL.createObjectURL(result.blob??new Blob([result.summary],{type:'text/plain;charset=utf-8'}));active.current.url=url;
   setOutput({...result,url});setNotice('Result ready.');
  }catch(e){if(!controller.signal.aborted)setError(e instanceof Error?e.message:'Video processing failed.');}
  finally{if(active.current.controller===controller){active.current.controller=null;setBusy(false);setProgress(null);}}
 }
 function update(key:string,value:string){clearOutput();setError('');setValues(v=>({...v,[key]:value}));}
 return <main className="audio-page video-page">
  <Link className="audio-back" href="/media"><ArrowLeft size={18} aria-hidden="true"/> Media Studio</Link>
  <header className="audio-heading"><div><p className="audio-eyebrow">MEDIA STUDIO / VIDEO</p><h1>{tool.title}</h1><p>{tool.description}</p></div><span className="audio-local"><LockKeyhole size={16} aria-hidden="true"/> On your device</span></header>
  <div className="audio-grid">
   <section className="audio-panel"><h2>01 · Original video</h2>
    <input ref={input} type="file" hidden accept="video/*,.mp4,.webm,.mov" onChange={e=>{void load(e.target.files?.[0]);e.target.value='';}}/>
    <button type="button" className="audio-drop" disabled={busy} onClick={()=>input.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void load(e.dataTransfer.files[0]);}}><UploadCloud size={28} aria-hidden="true"/><strong>{source?'Choose another video':'Choose or drop a video'}</strong><span>Browser-supported video · up to 64 MiB</span></button>
    {source&&<><p className="audio-filename"><Film size={16} aria-hidden="true"/>{source.info.name}</p><video className="video-preview" aria-label="Original video" controls playsInline preload="metadata" src={source.url}/><p className="audio-meta">{source.info.width} × {source.info.height} px · {source.info.duration.toFixed(3)} seconds · {(source.info.bytes/1048576).toFixed(2)} MiB</p></>}
    <div className="audio-actions"><button type="button" disabled={busy||!source} onClick={reset}>Clear</button></div>
    {tool.fields.length>0&&<div className="audio-fields">{tool.fields.map(f=><label key={f.id}>{f.label}<input type="number" value={values[f.id]??''} min={f.min} max={f.max} step={f.step} disabled={busy} onChange={e=>update(f.id,e.target.value)}/></label>)}</div>}
    <button type="button" className="audio-primary" disabled={!source||busy} onClick={()=>void run()}>{busy?'Processing…':'Run tool'}</button>
    {busy&&<div className="audio-actions"><button type="button" onClick={()=>{stop();setNotice('Operation cancelled.');}}>Cancel</button></div>}
    {progress&&<div className="video-progress"><progress aria-label="Frames processed" value={progress.done} max={progress.total}/><p>{progress.done} / {progress.total} frames</p></div>}
    {error&&<p role="alert" className="audio-error">{error}</p>}
   </section>
   <section className="audio-panel" aria-busy={busy}><h2>02 · Result</h2>
    {output?<><p role="status">{output.summary}</p>{output.kind==='image'&&output.url&&<><BrowserImage className="video-result" src={output.url} alt="Processed video frame output"/><p className="audio-meta">{output.width} × {output.height} pixels</p></>}
     <a className="audio-primary audio-download" href={output.url} download={output.filename??'pdf-studio-video-information.txt'}><Download size={18} aria-hidden="true"/> Download {output.filename?.endsWith('.gif')?'GIF':output.kind==='image'?'PNG':'report'}</a></>:<div className="audio-empty"><Film size={32} aria-hidden="true"/><p>Your result will appear here.</p></div>}
    {notice&&<p role="status">{notice}</p>}
   </section>
  </div>
  <p className="audio-footnote">Files stay on your device. Decoding depends on the codecs supported by your browser. GIF exports are silent, limited to 8 seconds, and use a reduced color palette. No original video is changed.</p>
 </main>;
}
