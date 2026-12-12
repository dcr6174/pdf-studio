'use client';
import {StudioGlyph} from '@/components/studio-glyph';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,Download,LockKeyhole,UploadCloud} from 'lucide-react';
import Link from '@/components/browser-link';
import {MAX_WAVEFORM_FRAMES,type WaveBand} from '@/lib/audio-waveform';
import {waveformGuides} from '@/lib/waveform-guides';
import workerURL from '@/lib/audio-waveform-worker.ts?worker&url';
import './audio-studio.css';
import './waveform-workspace.css';
type Trace={bands:WaveBand[][];filename:string;playback:string;seconds:number};
const colors={ocean:'#155e75',berry:'#9d174d',ink:'#0f172a'};
const rate=24000;
function draw(canvas:HTMLCanvasElement,trace:Trace,palette:keyof typeof colors,transparent:boolean){
 const context=canvas.getContext('2d');if(!context)return;
 const width=1040,height=trace.bands.length===1?240:384,left=52,right=24,top=22,bottom=36;
 canvas.width=width;canvas.height=height;
 if(!transparent){context.fillStyle='#fff';context.fillRect(0,0,width,height);}
 const plotWidth=width-left-right, bandHeight=(height-top-bottom)/trace.bands.length;
 context.font='13px sans-serif';context.lineWidth=1;
 for(let tick=0;tick<=4;tick++){
  const x=left+tick*plotWidth/4;context.strokeStyle='#94a3b8';context.beginPath();context.moveTo(x,top);context.lineTo(x,height-bottom);context.stroke();
  context.fillStyle='#334155';context.textAlign=tick===4?'right':'left';
  context.fillText((trace.seconds*tick/4).toFixed(trace.seconds<10?2:1)+' s',x,height-12);
 }
 for(const [index,bands] of trace.bands.entries()){
  const mid=top+(index+.5)*bandHeight, amplitude=bandHeight*.39;
  context.strokeStyle='#94a3b8';context.beginPath();context.moveTo(left,mid+.5);context.lineTo(width-right,mid+.5);context.stroke();
  context.fillStyle='#334155';context.textAlign='left';context.fillText(trace.bands.length===1?'Mono':index===0?'Left':'Right',8,mid+4);
  context.strokeStyle=colors[palette];context.beginPath();
  bands.forEach(({min,max},i)=>{
   const x=left+(i+.5)*plotWidth/bands.length,y=mid-max*amplitude;
   context.moveTo(x,y);context.lineTo(x,Math.max(y+1,mid-min*amplitude));
  });context.stroke();
 }
}
export function WaveformWorkspace(){
 const picker=useRef<HTMLInputElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const task=useRef({id:0,worker:null as Worker|null,url:''});
 const [trace,setTrace]=useState<Trace|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [palette,setPalette]=useState<keyof typeof colors>('ocean'),[transparent,setTransparent]=useState(false);
 useEffect(()=>{const t=task.current;return()=>{t.id++;t.worker?.terminate();if(t.url)URL.revokeObjectURL(t.url);};},[]);
 useEffect(()=>{if(trace&&canvas.current)draw(canvas.current,trace,palette,transparent);},[trace,palette,transparent]);
 function clear(){
  const t=task.current;t.id++;t.worker?.terminate();t.worker=null;if(t.url)URL.revokeObjectURL(t.url);t.url='';
  setTrace(null);setBusy(false);setError('');
 }
 async function load(file:File|undefined){
  if(!file)return;clear();
  const t=task.current,id=t.id;
  if(!file.size||file.size>24*1024*1024){setError('Choose an audio file up to 24 MiB.');return;}
  setBusy(true);
  const fail=(message:string)=>{if(t.id===id){clear();setError(message);}};
  try{
   const decoder=new OfflineAudioContext(2,1,rate);
   const decoded=await decoder.decodeAudioData(await file.arrayBuffer());if(t.id!==id)return;
   if(decoded.numberOfChannels>2||!decoded.length||decoded.length>MAX_WAVEFORM_FRAMES){fail('Use a mono or stereo clip under about 7 minutes.');return;}
   const worker=new Worker(new URL(workerURL,window.location.origin),{type:'module'});t.worker=worker;
   worker.onmessage=({data}:MessageEvent<{bands:WaveBand[][]}|{error:string}>)=>{
    if(t.id!==id)return;
    if('error' in data){fail(data.error);return;}
    t.url=URL.createObjectURL(file);worker.terminate();t.worker=null;
    setTrace({bands:data.bands,filename:file.name,playback:t.url,seconds:decoded.duration});setBusy(false);
   };
   worker.onerror=()=>fail('The waveform worker could not start. Reload and try again.');
   worker.onmessageerror=()=>fail('The waveform result could not be read.');
   const channels=Array.from({length:decoded.numberOfChannels},(_,i)=>decoded.getChannelData(i).slice());
   worker.postMessage(channels,channels.map(c=>c.buffer));
  }catch{fail('This browser could not decode the audio. Try a WAV or MP3 copy.');}
 }
 function save(){
  canvas.current?.toBlob(blob=>{
   if(!blob){setError('The waveform could not be saved. Try again.');return;}
   const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='pdf-studio-waveform.png';a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  },'image/png');
 }
 return <main className="audio-page">
  <Link className="audio-back" href="/media"><ArrowLeft size={18} aria-hidden="true"/> Media Studio</Link>
  <header className="audio-heading"><div><p className="audio-eyebrow">MEDIA STUDIO / AUDIO</p><StudioGlyph id={'audio-waveform'} category="media" size={46}/><h1>Audio Waveform Viewer</h1><p>See where sound rises or falls, then save the waveform as a PNG.</p></div><span className="audio-local"><LockKeyhole size={16} aria-hidden="true"/> On your device</span></header>
  <div className="audio-grid wave-workspace">
   <section className="audio-panel"><h2>1. Choose audio</h2>
    <input hidden ref={picker} type="file" accept="audio/*,.wav,.mp3,.m4a,.ogg,.flac,.opus" onChange={e=>{void load(e.target.files?.[0]);e.target.value='';}}/>
    <button className="audio-drop" type="button" onClick={()=>picker.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void load(e.dataTransfer.files[0]);}}><UploadCloud size={24} aria-hidden="true"/><strong>Choose or drop an audio file</strong><span>Mono or stereo · 24 MiB · up to about 7 minutes</span></button>
    <div className="audio-actions">{(trace||busy)&&<button type="button" onClick={clear}>{busy?'Cancel':'Clear audio'}</button>}</div>
    {trace&&<><p>{trace.filename} · {trace.seconds.toFixed(2)} s</p><audio src={trace.playback} controls preload="metadata" aria-label="Source audio"/></>}
    {busy&&<p role="status">Reading your audio on this device…</p>}{error&&<p role="alert" className="audio-error">{error}</p>}
   </section>
   <section className="audio-panel" aria-busy={busy}><h2>2. Preview and export</h2>
    {trace?<><canvas ref={canvas} className="wave-canvas" role="img" aria-label={trace.bands.length===2?'Two waveform rows: left and right channels':'Mono audio waveform over time'}/>
    <div className="audio-fields"><label>Waveform color<select value={palette} onChange={e=>setPalette(e.target.value as keyof typeof colors)}><option value="ocean">Ocean</option><option value="berry">Berry</option><option value="ink">Ink</option></select></label><label className="wave-transparency"><input type="checkbox" checked={transparent} onChange={e=>setTransparent(e.target.checked)}/> Transparent background</label></div>
    <button type="button" className="audio-primary" onClick={save}><Download size={18} aria-hidden="true"/> Download PNG</button></>:<p>Your waveform will appear here.</p>}
    <p className="audio-footnote">The trace shows approximate amplitude over time, not loudness or frequencies. Formats depend on your browser. Your audio is never uploaded.</p>
   </section>
  </div>
  <section><h2>How to use the waveform</h2>{waveformGuides.map(g=><p key={g.slug}><Link className="audio-back" href={'/media/guides/'+g.slug}>{g.title}</Link></p>)}</section>
 </main>;
}
