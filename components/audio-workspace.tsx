'use client';
import {unavailableFile,chooseAgain} from '@/lib/local-file-read';
import {PlaybackControls} from './playback-controls';
import {StudioGlyph} from '@/components/studio-glyph';
import {MediaField} from './media-field';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,Download,FileAudio,FlaskConical,LockKeyhole,UploadCloud} from 'lucide-react';
import Link from '@/components/browser-link';
import {defaultAudioValues,getAudioTool} from '@/lib/audio-tools';
import {decodeWav,encodeWav,MAX_WAV_BYTES,sampleWav,wavInfo,type WavAudio} from '@/lib/wav-audio';
import './audio-studio.css';
import type {WavJob,WavReply} from '@/lib/wav-edit-worker';
import workerURL from '@/lib/wav-edit-worker.ts?worker&url';

type Loaded={audio:WavAudio;name:string;url:string;info:ReturnType<typeof wavInfo>};
type Output=Omit<Loaded,'audio'>&{clipped:number;note?:string};
const errorText=(e:unknown)=>unavailableFile(e)?chooseAgain:e instanceof Error?e.message:'The audio could not be processed.';
const makeUrl=(audio:WavAudio)=>URL.createObjectURL(new Blob([encodeWav(audio)],{type:'audio/wav'}));
const db=(value:number|null)=>value===null?'Silent':value.toFixed(2)+' dBFS';
function Waveform({peaks}:{peaks:number[]}){return <svg className="audio-waveform" viewBox="0 0 256 72" role="img" aria-label="Audio waveform preview" preserveAspectRatio="none"><path d="M0 36H256" stroke="currentColor" opacity=".3"/>{peaks.map((p,i)=><rect key={i} x={i*4+.5} y={36-Math.max(1,p*34)} width={3} height={Math.max(2,p*68)} rx={1} fill="currentColor"/>)}</svg>;}

export function AudioWorkspace({slug}:{slug:string}){
 const original=useRef<HTMLAudioElement>(null),processed=useRef<HTMLAudioElement>(null);
 const tool=getAudioTool(slug);
 const [source,setSource]=useState<Loaded|null>(null),[output,setOutput]=useState<Output|null>(null);
 const [values,setValues]=useState<Record<string,string>>(()=>tool?defaultAudioValues(tool):{});
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const input=useRef<HTMLInputElement>(null),sequence=useRef({current:0}),urls=useRef(new Set<string>()),workerRef=useRef<{active:Worker|null}>({active:null});
 useEffect(()=>{const owned=urls.current, jobs=sequence.current,worker=workerRef.current;return()=>{jobs.current++;worker.active?.terminate();worker.active=null;for(const url of owned)URL.revokeObjectURL(url);owned.clear();};},[]);
 if(!tool)return null;
 function dispose(url:string|undefined){if(url){URL.revokeObjectURL(url);urls.current.delete(url);}}
 function clearOutput(){dispose(output?.url);setOutput(null);setNotice('');}
 function replaceSource(audio:WavAudio,name:string){
  const info=wavInfo(audio),url=makeUrl(audio);urls.current.add(url);
  dispose(source?.url);clearOutput();setSource({audio,name,url,info});
  const defaults=defaultAudioValues(tool!);
  if(slug==='wav-trim'){defaults.start='0';defaults.end=String(info.seconds);}
  if(slug==='wav-cut-section'){defaults.start=String(info.seconds/4);defaults.end=String(info.seconds/2);}
  if(slug==='wav-speed-pitch')defaults.speed=String(Math.min(1.25,192000/info.rate));
  if(slug==='wav-fade-in'||slug==='wav-fade-out')defaults.duration=String(Math.min(.5,info.seconds));
  setValues(defaults);
 }
 async function load(file:File|undefined){
  if(!file||busy)return;const id=++sequence.current.current;setBusy(true);setError('');setNotice('');
  try{if(file.size>MAX_WAV_BYTES)throw Error('Choose a WAV file of up to 32 MiB.');
   const bytes=await file.arrayBuffer();if(id!==sequence.current.current)return;
   replaceSource(decodeWav(bytes),file.name);
  }catch(e){if(id===sequence.current.current)setError(errorText(e));}
  finally{if(id===sequence.current.current)setBusy(false);}
 }
 function example(){if(busy)return;setError('');try{replaceSource(sampleWav(),'Example stereo.wav');setValues(defaultAudioValues(tool!));setNotice('Sample loaded: a two-second stereo test tone. Press Play to listen.');}catch(e){setError(errorText(e));}}
 function reset(){sequence.current.current++;dispose(source?.url);clearOutput();setSource(null);setValues(defaultAudioValues(tool!));setError('');setBusy(false);}
 function stopWorker(){workerRef.current.active?.terminate();workerRef.current.active=null;}
 function cancel(){sequence.current.current++;stopWorker();setBusy(false);setNotice('Operation cancelled.');}
 function run(){
  if(!source||busy)return;const id=++sequence.current.current;setBusy(true);setError('');clearOutput();
  const failed=(message:string)=>{if(id!==sequence.current.current)return;stopWorker();setError(message);setBusy(false);};
  try{
   const worker=new Worker(new URL(workerURL,window.location.origin),{type:'module'});
   workerRef.current.active=worker;
   worker.onmessage=(event:MessageEvent<WavReply>)=>{
    if(id!==sequence.current.current)return;
    const reply=event.data;
    if(!reply.ok){failed(reply.error);return;}
    stopWorker();
    try{const url=URL.createObjectURL(new Blob([reply.bytes],{type:'audio/wav'}));urls.current.add(url);setOutput({info:reply.info,url,name:'pdf-studio-'+slug+'.wav',clipped:reply.clipped,note:reply.note});setNotice('Audio ready. Preview or download your WAV file.');}
    catch(e){setError(errorText(e));}
    finally{setBusy(false);}
   };
   worker.onerror=()=>failed('Audio worker could not start or complete. Reload the page and retry.');
   worker.onmessageerror=()=>failed('Audio worker returned an unreadable result.');
   const job:WavJob={audio:source.audio,slug,values};worker.postMessage(job);
  }catch(e){failed(errorText(e));}
 }
 return <main className="audio-page">
  <Link className="audio-back" href="/media"><ArrowLeft size={18} aria-hidden="true"/> Media Studio</Link>
  <header className="audio-heading"><div><p className="audio-eyebrow">MEDIA STUDIO / WAV AUDIO</p><StudioGlyph id={tool.slug} category="media" size={46}/><h1>{tool.title}</h1><p>{tool.description}</p></div><span className="audio-local"><LockKeyhole size={16} aria-hidden="true"/> On your device</span></header>
  <div className="audio-grid">
   <section className="audio-panel"><h2>01 · Original audio</h2>
    <input ref={input} type="file" hidden accept=".wav,audio/wav,audio/x-wav" onChange={e=>{void load(e.target.files?.[0]);e.target.value='';}}/>
    <button type="button" className="audio-drop" disabled={busy} onClick={()=>input.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void load(e.dataTransfer.files[0]);}}><UploadCloud size={28} aria-hidden="true"/><strong>{source?'Choose another WAV':'Choose or drop a WAV'}</strong><span>PCM 16-bit · mono or stereo · up to 32 MiB</span></button>
    <div className="audio-actions"><button type="button" disabled={busy} onClick={example}><FlaskConical size={16} aria-hidden="true"/> Try sample</button><button type="button" disabled={!source||busy} onClick={reset}>Clear</button></div>
    {source&&<><p className="audio-filename"><FileAudio size={17} aria-hidden="true"/> {source.name}</p><Waveform peaks={source.info.peaks}/><audio ref={original} key={source.url} controls preload="auto" src={source.url} aria-label="Original audio" onError={()=>setError("Audio preview could not load. Try reloading or another WAV file.")}/><PlaybackControls key={'play-'+source.url} player={original} other={processed} name="Original"/><a className="audio-original-download" href={source.url} download={source.name}>Download original WAV</a><p className="audio-meta">{source.info.seconds.toFixed(3)} s · {source.info.rate.toLocaleString()} Hz · {source.info.channels===1?'Mono':'Stereo'} · Peak {db(source.info.peakDb)}</p></>}
    <form onSubmit={e=>{e.preventDefault();void run();}}><div className="audio-fields">{tool.fields.map(f=><MediaField key={f.id} field={{...f,max:f.id==='frequency'&&source?Math.min(f.max,source.info.rate/2):f.max}} value={values[f.id]??''} numberStep="any" disabled={busy} onChange={value=>{clearOutput();setError('');setValues(v=>({...v,[f.id]:value}));}}/>)}</div>
    <button className="audio-primary" type="submit" disabled={!source||busy}>{busy?'Processing…':'Process audio'}</button>{busy&&<div className="audio-actions"><button type="button" onClick={cancel}>Cancel operation</button></div>}</form>
   </section>
   <section className="audio-panel audio-output" aria-busy={busy}><h2>02 · Result</h2>
    {output?<><p className="audio-filename"><FileAudio size={17} aria-hidden="true"/> {output.name}</p><Waveform peaks={output.info.peaks}/><audio ref={processed} key={output.url} controls preload="auto" src={output.url} aria-label="Processed audio" onError={()=>setError("Result playback could not load. You can still download the WAV file.")}/><PlaybackControls key={'play-'+output.url} player={processed} other={original} name="Result"/><p className="audio-meta">{output.info.seconds.toFixed(3)} s · {output.info.rate.toLocaleString()} Hz · {output.info.channels===1?'Mono':'Stereo'} · Peak {db(output.info.peakDb)}</p>
    {output.clipped>0&&<p role="alert">Warning: {output.clipped.toLocaleString()} samples clipped. Adjust the settings to reduce distortion.</p>}{output.note&&<p>{output.note}</p>}
    <a className="audio-primary audio-download" href={output.url} download={output.name}><Download size={18} aria-hidden="true"/> Download WAV</a></>:<div className="audio-empty"><FileAudio size={36} aria-hidden="true"/><p>Your processed audio will appear here.</p></div>}
    {error&&<p role="alert" className="audio-error">{error}</p>}<p role="status">{notice}</p>
   </section>
  </div><p className="audio-footnote">All audio stays in this browser. This tool supports uncompressed little-endian 16-bit PCM WAV only. Output discards ancillary metadata. Sample rate is retained except when changing playback speed. Other codecs are not supported by this workspace.</p>
 </main>;
}
