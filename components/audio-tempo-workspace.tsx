'use client';
import {StudioGlyph} from '@/components/studio-glyph';
import {useEffect,useRef,useState} from 'react';
import Link from '@/components/browser-link';
import {audioTempoGuides} from '@/lib/audio-tempo-guides';
import {renderTempoWav,tempoRates} from '@/lib/audio-tempo';
import {openTempoInput,tempoInputFormats} from '@/lib/audio-tempo-input';
import './tempo-workspace.css';

type AudioMode='tempo'|'pitch';
const pitchSteps=Array.from({length:25},(_,i)=>i-12);

export function AudioTempoWorkspace(){
 const input=useRef<HTMLInputElement>(null),revision=useRef(0),url=useRef('');
 const [source,setSource]=useState<Awaited<ReturnType<typeof openTempoInput>>|null>(null);
 const [mode,setMode]=useState<AudioMode>('tempo'),[pitch,setPitch]=useState(0);
 const [name,setName]=useState(''),[tempo,setTempo]=useState(1.25),[working,setWorking]=useState(false),[error,setError]=useState('');
 const [result,setResult]=useState<{url:string;seconds:number;clipped:number}|null>(null);
 useEffect(()=>()=>{revision.current++;if(url.current)URL.revokeObjectURL(url.current);},[]);
 function resetResult(){if(url.current)URL.revokeObjectURL(url.current);url.current='';setResult(null);}
 async function open(file:File){const job=++revision.current;setWorking(true);setName(file.name);setSource(null);setError('');resetResult();try{
   const decoded=await openTempoInput(file);
   if(job===revision.current)setSource(decoded);
  }catch(err){if(job===revision.current)setError(err instanceof Error?err.message:'Could not open the audio.');}
  finally{if(job===revision.current)setWorking(false);}
 }
 async function render(){if(!source||working)return;const job=++revision.current;setWorking(true);setError('');resetResult();try{
  const output=await renderTempoWav(source,mode==='tempo'?tempo:1,mode==='pitch'?pitch:0);
  if(job===revision.current){
   url.current=URL.createObjectURL(new Blob([output.bytes],{type:'audio/wav'}));
   setResult({url:url.current,seconds:output.seconds,clipped:output.clipped});
  }
 }catch(err){if(job===revision.current)setError(err instanceof Error?err.message:'Could not apply the audio adjustment.');}
 finally{if(job===revision.current)setWorking(false);}
 }
 const activeRate=mode==='tempo'?tempo:1;
 const before=source?source.samples.length/source.channels/source.rate:0;
 return <main className="tempo-page"><Link className="tempo-back" href="/media">← Media Studio</Link>
  <header className="tempo-heading"><div><p className="tempo-eyebrow">PDF STUDIO / MEDIA STUDIO</p><h1><StudioGlyph id="audio-tempo" size={36}/>Change Audio Tempo</h1><p>Adjust audio speed without shifting its key, or change its pitch without changing its length. Export a WAV without uploading your audio.</p></div><span className="tempo-local">No uploads</span></header>
  <div className="tempo-grid"><section className="tempo-panel"><h2>1. Open and adjust</h2>
   <input ref={input} hidden type="file" accept={tempoInputFormats} aria-label="Choose an audio file" disabled={working} onChange={event=>{const file=event.target.files?.[0];event.target.value='';if(file)void open(file);}}/>
   <button type="button" className="tempo-drop" disabled={working} onClick={()=>input.current?.click()}><strong>Choose an audio file</strong><span>WAV, MP3, M4A or Ogg/Opus · Up to 8 MiB</span></button>
   <p>Mono or stereo, 0.25–90 seconds. Compressed formats depend on your browser.</p>
   {name&&<p style={{overflowWrap:"anywhere"}}>{name}</p>}
   <div className="tempo-fields"><label>Adjustment<select aria-label="Adjustment" value={mode} onChange={event=>{setMode(event.target.value as AudioMode);resetResult();setError('');}} disabled={working}><option value="tempo">Tempo · keep pitch</option><option value="pitch">Pitch · keep duration</option></select></label>
   {mode==='tempo'?<label>Tempo<select aria-label="Tempo" value={tempo} onChange={event=>{setTempo(Number(event.target.value));resetResult();setError('');}} disabled={working}>{tempoRates.map(rate=><option key={rate} value={rate}>{rate}× {rate<1?'slower':rate>1?'faster':'unchanged'}</option>)}</select></label>:<label>Pitch shift (semitones)<select aria-label="Pitch shift (semitones)" value={pitch} onChange={event=>{setPitch(Number(event.target.value));resetResult();setError('');}} disabled={working}>{pitchSteps.map(steps=><option key={steps} value={steps}>{steps===0?'0 · unchanged':steps>0?'+'+steps:steps}{Math.abs(steps)===12?' · octave':''}</option>)}</select></label>}</div>
   {source&&<p>{before.toFixed(2)} s original → about {(before/activeRate).toFixed(2)} s output</p>}
   <button type="button" className="tempo-primary" disabled={!source||working} onClick={()=>void render()}>Create WAV</button>
  </section><section className="tempo-panel" aria-busy={working}><h2>2. Listen and download</h2>
   <p role="status">{working?'Working on your audio…':result?'WAV ready.':'Create a WAV to preview and download it here.'}</p>
   {error&&<p className="tempo-error" role="alert">{error}</p>}
   {result&&<><audio controls src={result.url} aria-label="Preview processed WAV"/><p>Output: {result.seconds.toFixed(2)} s</p>{result.clipped>0&&<p>{result.clipped.toLocaleString()} samples exceeded the PCM range and were clipped.</p>}<a className="tempo-download tempo-primary" href={result.url} download={mode==='tempo'?'pdf-studio-tempo.wav':'pdf-studio-pitch.wav'}>Download WAV</a></>}
   <p>Best for modest tempo or pitch changes. Strong percussion and dense mixes can sound softer or change texture. Embedded metadata is not copied.</p>
  </section></div>
  <section className="tempo-panel" style={{marginTop:18}}><h2>Try a pitch shift</h2><p>Choose Pitch · keep duration and set +12 to raise a note one octave. A two-second 440 Hz A should sound near 880 Hz in a two-second result. Use a tuner on a steady note and compare the original and output before sharing.</p></section>
  <nav className="tempo-panel" aria-label="Audio Tempo guides" style={{marginTop:18}}><h2>Try a worked example</h2>{audioTempoGuides.map(guide=><p key={guide.slug}><Link className="tempo-back" href={'/media/guides/'+guide.slug}>{guide.title}</Link></p>)}</nav>
 </main>;
}
