'use client';
import {unavailableFile,chooseAgain} from '@/lib/local-file-read';
import {PlaybackControls} from './playback-controls';
import {StudioGlyph} from '@/components/studio-glyph';
import {MediaField} from './media-field';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,Download,Film,LockKeyhole,UploadCloud} from 'lucide-react';
import Link from '@/components/browser-link';
import BrowserImage from '@/components/browser-image';
import {getVideoTool,defaultVideoValues,isVideoTransform} from '@/lib/video-tools';
import {openLocalVideo,processVideo,type VideoSource,type VideoResult} from '@/lib/video-frame-engine';
import {videoSpatialGuides} from '@/lib/video-spatial-guides';
import './audio-studio.css';
import './video-studio.css';

type Output=VideoResult&{url?:string};
export function VideoWorkspace({slug}:{slug:string}){
 const original=useRef<HTMLVideoElement>(null),processed=useRef<HTMLVideoElement>(null);
 const tool=getVideoTool(slug),spatial=isVideoTransform(slug),silent=spatial||slug==='video-trim';
 const contactSheet=slug==='video-contact-sheet', canTrySample=silent||contactSheet;
 const guides=videoSpatialGuides.filter(g=>g.tool===slug);
 const [source,setSource]=useState<VideoSource|null>(null),[output,setOutput]=useState<Output|null>(null),[values,setValues]=useState<Record<string,string>>(()=>tool?defaultVideoValues(tool):{});
 const [sampleLoading,setSampleLoading]=useState(false);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[progress,setProgress]=useState<{done:number;total:number}|null>(null);
 const input=useRef<HTMLInputElement>(null),active=useRef<{controller:AbortController|null;sampleController:AbortController|null;source:VideoSource|null;url:string|null}>({controller:null,sampleController:null,source:null,url:null});
 useEffect(()=>{const owned=active.current;return()=>{owned.controller?.abort();owned.sampleController?.abort();owned.source?.close();if(owned.url)URL.revokeObjectURL(owned.url);owned.source=null;owned.url=null;};},[]);
 if(!tool)return null;
 const clearOutput=()=>{if(active.current.url)URL.revokeObjectURL(active.current.url);active.current.url=null;setOutput(null);setNotice('');};
 function stop(){active.current.controller?.abort();active.current.controller=null;setBusy(false);setProgress(null);}
 function reset(){stop();active.current.source?.close();active.current.source=null;setSource(null);clearOutput();setError('');setValues(defaultVideoValues(tool!));}
 async function load(file:File|undefined,isSample=false){
  if(!file||busy)return;
  clearOutput();active.current.source?.close();active.current.source=null;setSource(null);
  const controller=new AbortController();active.current.controller=controller;setBusy(true);setError('');setNotice('');
  try{const opened=await openLocalVideo(file,controller.signal);
   if(controller.signal.aborted){opened.close();return;}
   active.current.source=opened;setSource(opened);clearOutput();
   const defaults=defaultVideoValues(tool!);
   if(slug==='video-to-gif')defaults.duration=String(Math.min(2,opened.info.duration));
   if(slug==='video-trim'){defaults.start=isSample&&opened.info.duration>=2.1?'1.1':'0';defaults.duration=String(Math.min(.8,opened.info.duration));}
   if(spatial)defaults.duration=String(Math.min(1,opened.info.duration));
   setValues(defaults);
  }catch(e){if(!controller.signal.aborted)setError(unavailableFile(e)?chooseAgain:e instanceof Error?e.message:'Video could not be opened.');}
  finally{if(active.current.controller===controller){active.current.controller=null;setBusy(false);}}
 }
 async function sample(){
  if(busy||sampleLoading)return;
  const request=new AbortController();active.current.sampleController=request;setSampleLoading(true);setError('');
  try{const r=await fetch(spatial?'/samples/video-spatial/landscape.webm':'/samples/pdf-studio-trim-demo-v1.webm',{signal:request.signal});if(!r.ok)throw Error('The sample could not be opened. Try your own video.');const clip=await r.blob();if(request.signal.aborted)return;await load(new File([clip],'Color motion sample.webm',{type:'video/webm'}),true);}
  catch(e){if(!request.signal.aborted)setError(unavailableFile(e)?chooseAgain:e instanceof Error?e.message:'Sample could not be opened.');}
  finally{if(active.current.sampleController===request){active.current.sampleController=null;if(!request.signal.aborted)setSampleLoading(false);}}
 }
 async function run(){
  if(!source||busy)return;
  const controller=new AbortController();active.current.controller=controller;setBusy(true);setError('');clearOutput();setProgress(null);
  try{
   const result=await processVideo(source,slug,values,controller.signal,(done,total)=>{if(!controller.signal.aborted)setProgress({done,total});});
   if(controller.signal.aborted)return;
   const url=URL.createObjectURL(result.blob??new Blob([result.summary],{type:'text/plain;charset=utf-8'}));active.current.url=url;
   setOutput({...result,url});setNotice('Result ready.');
  }catch(e){if(!controller.signal.aborted)setError(unavailableFile(e)?chooseAgain:e instanceof Error?e.message:'Video processing failed.');}
  finally{if(active.current.controller===controller){active.current.controller=null;setBusy(false);setProgress(null);}}
 }
 function update(key:string,value:string){clearOutput();setError('');setValues(v=>({...v,[key]:value}));}
 return <main className="audio-page video-page">
  <Link className="audio-back" href="/media"><ArrowLeft size={18} aria-hidden="true"/> Media Studio</Link>
  <header className="audio-heading"><div><p className="audio-eyebrow">MEDIA STUDIO / VIDEO</p><StudioGlyph id={tool.slug} category="media" size={46}/><h1>{tool.title}</h1><p>{tool.description}</p></div><span className="audio-local"><LockKeyhole size={16} aria-hidden="true"/> On your device</span></header>
  <div className="audio-grid">
   <section className="audio-panel"><h2>01 · Original video</h2>
    <input ref={input} type="file" hidden accept="video/*,.mp4,.webm,.mov" onChange={e=>{void load(e.target.files?.[0]);e.target.value='';}}/>
    <button type="button" className="audio-drop" disabled={busy||sampleLoading} onClick={()=>input.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!sampleLoading)void load(e.dataTransfer.files[0]);}}><UploadCloud size={28} aria-hidden="true"/><strong>{source?'Choose another video':'Choose or drop a video'}</strong><span>Browser-supported video · up to 64 MiB</span></button>
    {source&&<><p className="audio-filename"><Film size={16} aria-hidden="true"/>{source.info.name}</p><video ref={original} className="video-preview" aria-label="Original video" controls playsInline preload="metadata" src={source.url}/><PlaybackControls key={'play-'+source.url} player={original} other={processed} name="Original"/><p className="audio-meta">{source.info.width} × {source.info.height} px · {source.info.duration.toFixed(3)} seconds · {(source.info.bytes/1048576).toFixed(2)} MiB</p></>}
    <div className="audio-actions">{canTrySample&&<button type="button" disabled={busy||sampleLoading} onClick={()=>void sample()}>{sampleLoading?'Loading sample…':'Try sample'}</button>}<button type="button" disabled={busy||sampleLoading||!source} onClick={reset}>Clear</button></div>
    {tool.fields.length>0&&<div className="audio-fields">{tool.fields.map(f=>f.choices?<label key={f.id}>{f.label}<select value={values[f.id]} disabled={busy} onChange={e=>update(f.id,e.target.value)}>{f.choices.map(angle=><option key={angle} value={angle}>{angle}°</option>)}</select></label>:<MediaField key={f.id} field={f} value={values[f.id]??''} disabled={busy} onChange={value=>update(f.id,value)}/>)}</div>}
    <button type="button" className="audio-primary" disabled={!source||busy||sampleLoading} onClick={()=>void run()}>{busy?'Processing…':silent?'Create silent clip':contactSheet?'Create contact sheet':'Run tool'}</button>
    {busy&&<div className="audio-actions"><button type="button" onClick={()=>{stop();setNotice('Operation cancelled.');}}>Cancel</button></div>}
    {progress&&<div className="video-progress"><progress aria-label={silent?'Clip export progress':'Frames processed'} value={progress.done} max={progress.total}/><p>{silent?'Keep this tab visible during export.':progress.done+' / '+progress.total+' frames'}</p></div>}
    {error&&<p role="alert" className="audio-error">{error}</p>}
   </section>
   <section className="audio-panel" aria-busy={busy}><h2>02 · Result</h2>
    {output?<><p role="status">{output.summary}</p>{output.kind==='video'&&output.url&&<><video ref={processed} className="video-preview" aria-label="Exported silent clip" controls playsInline preload="metadata" src={output.url}/><PlaybackControls key={'play-'+output.url} player={processed} other={original} name="Result"/></>}
    {output.kind==='image'&&output.url&&<><BrowserImage className="video-result" src={output.url} alt={contactSheet?'Contact sheet with timestamped video thumbnails':'Processed video frame output'}/><p className="audio-meta">{output.width} × {output.height} pixels</p></>}
     <a className="audio-primary audio-download" href={output.url} download={output.filename??'pdf-studio-video-information.txt'}><Download size={18} aria-hidden="true"/> Download {output.filename?.endsWith('.gif')?'GIF':output.kind==='image'?'PNG':output.kind==='video'?'WebM':'report'}</a></>:<div className="audio-empty"><Film size={32} aria-hidden="true"/><p>Your result will appear here.</p></div>}
    {notice&&<p role="status">{notice}</p>}
   </section>
  </div>
  <p className="audio-footnote">Files stay on your device. Decoding depends on the codecs supported by your browser. {silent?'Clips are exported in real time, muted, and limited to 0.5–20 seconds and at most 1,280 pixels on the longest edge. Keep this tab visible. Dimensions are rounded down to even numbers.':contactSheet?'The PNG shows evenly spaced frames from across your video, with each time printed below its thumbnail.':slug==='video-to-gif'?'GIF exports are silent, limited to 8 seconds, and use a reduced color palette.':''} No original video is changed.</p>
  {guides.length>0&&<nav className="audio-panel" aria-label="Worked video guides"><h2>Worked guides</h2><ul>{guides.map(g=><li key={g.slug}><Link href={'/media/guides/'+g.slug}>{g.title}</Link></li>)}</ul></nav>}
 </main>;
}
