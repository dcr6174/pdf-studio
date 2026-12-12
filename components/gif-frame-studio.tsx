'use client';
import {StudioGlyph} from '@/components/studio-glyph';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,Download,Film,FlaskConical,LockKeyhole} from 'lucide-react';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {frameName,frameRange,gifFramePNG,gifLimits,openGIF,paintGIF,zipGIF,type OpenGIF} from '@/lib/gif-frames';
import './design-canvas-studio.css';

type Source=OpenGIF&{name:string};
function offer(blob:Blob,name:string){
 const href=URL.createObjectURL(blob),link=document.createElement('a');link.href=href;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(href),1500);
}
export function GIFFrameStudio(){
 const [source,setSource]=useState<Source|null>(null),[index,setIndex]=useState(0),[duration,setDuration]=useState<number|null>(null),[start,setStart]=useState('1'),[end,setEnd]=useState('1'),[loading,setLoading]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const picker=useRef<HTMLInputElement>(null),canvas=useRef<HTMLCanvasElement>(null),active=useRef<Source|null>(null),generation=useRef(0),operation=useRef<AbortController|null>(null);
 useEffect(()=>()=>{generation.current++;operation.current?.abort();active.current?.decoder.close();active.current=null;},[]);
 useEffect(()=>{
  const c=canvas.current;
  if(!source||!c)return;
  let mounted=true;
  const preview=document.createElement('canvas');
  void paintGIF(source,index,preview,true).then(ms=>{
   if(!mounted)return;
   c.width=preview.width;c.height=preview.height;
   c.getContext('2d')?.drawImage(preview,0,0);setDuration(ms);
  }).catch(e=>{if(mounted)setError(e instanceof Error?e.message:'Could not preview this frame.');}).finally(()=>{preview.width=preview.height=0;});
  return()=>{mounted=false;};
 },[source,index]);
 async function select(file:File|Promise<File>){
  if(operation.current)return;
  const id=++generation.current;setLoading(true);setError('');setNotice('');setDuration(null);
  try{
   const f=await file;
   if(id!==generation.current)return;
   const next=await openGIF(f);
   if(id!==generation.current){next.decoder.close();return;}
   active.current?.decoder.close();
   const value={...next,name:f.name.replace(/[\u0000-\u001f\u007f]/g,'').slice(0,96)||'Chosen GIF'};
   active.current=value;setSource(value);setIndex(0);setStart('1');setEnd(String(Math.min(next.count,gifLimits.group)));setNotice(`${next.count} frame${next.count===1?'':'s'} ready.`);
  }catch(e){if(id===generation.current){active.current?.decoder.close();active.current=null;setSource(null);setError(e instanceof Error?e.message:'Could not read this GIF.');}}
  finally{if(id===generation.current)setLoading(false);}
 }
 function sample(){
  if(loading||busy)return;
  void select(fetch('/samples/pdf-studio-gif-frames-v1.gif').then(async res=>{
   if(!res.ok)throw Error('Could not open the sample GIF.');
   return new File([await res.blob()],'Sample: three color cards',{type:'image/gif'});
  }));
 }
 function choose(i:number){setIndex(i);setDuration(null);setError('');setNotice('');}
 async function download(group:boolean){
  if(!source||loading||operation.current)return;
  const cancel=new AbortController();operation.current=cancel;setBusy(true);setError('');setNotice(group?'Building frame ZIP…':'Preparing PNG…');
  try{
   if(group){const indices=frameRange(Number(start),Number(end),source.count);
    const zip=await zipGIF(source,indices,n=>setNotice(`Exporting ${n} of ${indices.length} frames…`),cancel.signal);
    offer(zip,'pdf-studio-gif-frames.zip');
   }else{
    const png=await gifFramePNG(source,index);cancel.signal.throwIfAborted();offer(png.blob,frameName(index));
   }
   setNotice('Download started.');
  }catch(e){if(cancel.signal.aborted)setNotice('Export cancelled.');else{setNotice('');setError(e instanceof Error?e.message:'Could not export the GIF frames.');}}
  finally{operation.current=null;setBusy(false);}
 }
 return <SiteFrame><main className="design-studio">
  <Link className="design-back" href="/lab/image-studio"><ArrowLeft size={17} aria-hidden="true"/> All image tools</Link>
  <header className="design-hero"><div><p>PDF Studio / Image tools</p><h1><StudioGlyph id="gif-frame-extractor" size={36}/>GIF Frame Extractor</h1><p>Pause on a GIF frame, export it as PNG, or download a range of frames with a timing list.</p></div><span><LockKeyhole size={16} aria-hidden="true"/> On this device</span></header>
  <div className="design-stage">
   <section className="design-preview" aria-label="GIF frame preview"><header><h2>Frame preview</h2><span>{source?`${source.width} × ${source.height} px · ${index+1} of ${source.count}${duration==null?'':` · ${duration} ms`}`:''}</span></header><div className="design-canvas-wrap">{source?<canvas role="img" aria-label="Selected GIF frame" ref={canvas}/>:<p>Choose a GIF or try the sample.</p>}</div></section>
   <section className="design-controls" aria-label="GIF export controls"><div className="design-control-heading"><h2>Choose your frames</h2><button className="design-secondary" type="button" disabled={loading||busy} onClick={sample}><FlaskConical size={16} aria-hidden="true"/> Try sample</button></div>
    <input hidden ref={picker} type="file" accept="image/gif,.gif" aria-label="Choose GIF file" disabled={busy} onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';if(f)void select(f);}}/>
    <button type="button" className="design-picker" disabled={loading||busy} onClick={()=>picker.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!busy&&e.dataTransfer.files[0])void select(e.dataTransfer.files[0]);}}><Film size={21} aria-hidden="true"/><span><strong>{loading?'Opening GIF…':source?'Replace GIF':'Choose GIF'}</strong><small>{source?.name??'GIF only · up to 8 MiB and 300 frames'}</small></span></button>
    {source&&<><label>Preview frame<select value={index} disabled={loading||busy} onChange={e=>choose(Number(e.target.value))}>{Array.from({length:source.count},(_,i)=><option key={i} value={i}>Frame {i+1}</option>)}</select></label>
     <button className="design-download" type="button" disabled={loading||busy} onClick={()=>void download(false)}><Download size={17} aria-hidden="true"/> Download this frame</button>
     <div className="design-inputs"><label>First frame<input type="number" min={1} max={source.count} value={start} disabled={loading||busy} onChange={e=>setStart(e.target.value)}/></label><label>Last frame<input type="number" min={1} max={source.count} value={end} disabled={loading||busy} onChange={e=>setEnd(e.target.value)}/></label></div>
     <div className="design-actions"><button className="design-secondary" type="button" disabled={loading||busy} onClick={()=>void download(true)}>Download frame ZIP</button>{busy&&<button type="button" className="design-secondary" onClick={()=>operation.current?.abort()}>Cancel export</button>}</div></>}
    <p className="design-hint">The ZIP includes up to 40 frames and their playback durations. Requires a browser that supports GIF frame decoding.</p>
    {error&&<p role="alert" className="design-error">{error}</p>}<p role="status" className="design-status">{notice}</p>
   </section>
  </div><nav className="design-related" aria-label="GIF help"><Link href="/lab/guides/gif-frame-extractor">Extract GIF frames →</Link><Link href="/lab/guides/read-gif-frame-timing">Read a GIF timing list →</Link><Link href="/media/video-to-gif">Turn video into a GIF →</Link></nav>
 </main></SiteFrame>;
}
