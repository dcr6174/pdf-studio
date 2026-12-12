'use client';
import {StudioGlyph} from '@/components/studio-glyph';
import {useEffect,useRef,useState} from 'react';
import Link from '@/components/browser-link';
import {audioTempoGuides} from '@/lib/audio-tempo-guides';
import {openTempoWav,renderTempoWav,tempoMaxBytes,tempoRates} from '@/lib/audio-tempo';
import './tempo-workspace.css';

export function AudioTempoWorkspace(){
 const input=useRef<HTMLInputElement>(null),revision=useRef(0),url=useRef('');
 const [source,setSource]=useState<ReturnType<typeof openTempoWav>|null>(null);
 const [name,setName]=useState(''),[tempo,setTempo]=useState(1.25),[working,setWorking]=useState(false),[error,setError]=useState('');
 const [result,setResult]=useState<{url:string;seconds:number;clipped:number}|null>(null);
 useEffect(()=>()=>{revision.current++;if(url.current)URL.revokeObjectURL(url.current);},[]);
 function resetResult(){if(url.current)URL.revokeObjectURL(url.current);url.current='';setResult(null);}
 async function open(file:File){const job=++revision.current;setWorking(true);setName(file.name);setSource(null);setError('');resetResult();try{
   if(file.size>tempoMaxBytes)throw Error('Choose a WAV file of 8 MiB or smaller.');
   const bytes=await file.arrayBuffer();
   if(job===revision.current)setSource(openTempoWav(bytes));
  }catch(err){if(job===revision.current)setError(err instanceof Error?err.message:'Could not open the WAV.');}
  finally{if(job===revision.current)setWorking(false);}
 }
 async function render(){if(!source||working)return;const job=++revision.current;setWorking(true);setError('');resetResult();try{
  const output=await renderTempoWav(source,tempo);
  if(job===revision.current){
   url.current=URL.createObjectURL(new Blob([output.bytes],{type:'audio/wav'}));
   setResult({url:url.current,seconds:output.seconds,clipped:output.clipped});
  }
 }catch(err){if(job===revision.current)setError(err instanceof Error?err.message:'Could not change the tempo.');}
 finally{if(job===revision.current)setWorking(false);}
 }
 const before=source?source.samples.length/source.channels/source.rate:0;
 return <main className="tempo-page"><Link className="tempo-back" href="/media">← Media Studio</Link>
  <header className="tempo-heading"><div><p className="tempo-eyebrow">PDF STUDIO / MEDIA STUDIO</p><h1><StudioGlyph id="audio-tempo" size={36}/>Change Audio Tempo</h1><p>Make a WAV faster or slower without changing its musical key. Nothing is uploaded.</p></div><span className="tempo-local">No uploads</span></header>
  <div className="tempo-grid"><section className="tempo-panel"><h2>1. Open and set tempo</h2>
   <input ref={input} hidden type="file" accept=".wav,audio/wav" aria-label="Choose a WAV file" disabled={working} onChange={event=>{const file=event.target.files?.[0];event.target.value='';if(file)void open(file);}}/>
   <button type="button" className="tempo-drop" disabled={working} onClick={()=>input.current?.click()}><strong>Choose a WAV file</strong><span>16-bit PCM · 8 MiB max · 16–48 kHz · mono or stereo</span></button>
   {name&&<p>{name}</p>}
   <div className="tempo-fields"><label>Tempo<select aria-label="Tempo" value={tempo} onChange={event=>{setTempo(Number(event.target.value));resetResult();setError('');}} disabled={working}>{tempoRates.map(rate=><option key={rate} value={rate}>{rate}× {rate<1?'slower':rate>1?'faster':'unchanged'}</option>)}</select></label></div>
   {source&&<p>{before.toFixed(2)} s original → about {(before/tempo).toFixed(2)} s output</p>}
   <button type="button" className="tempo-primary" disabled={!source||working} onClick={()=>void render()}>Create WAV</button>
  </section><section className="tempo-panel" aria-busy={working}><h2>2. Listen and download</h2>
   <p role="status">{working?'Working on your WAV…':result?'WAV ready.':'Create a WAV to preview and download it here.'}</p>
   {error&&<p className="tempo-error" role="alert">{error}</p>}
   {result&&<><audio controls src={result.url} aria-label="Preview processed WAV"/><p>Output: {result.seconds.toFixed(2)} s</p>{result.clipped>0&&<p>{result.clipped.toLocaleString()} samples exceeded the PCM range and were clipped.</p>}<a className="tempo-download tempo-primary" href={result.url} download="pdf-studio-tempo.wav">Download WAV</a></>}
   <p>Best for modest tempo changes. Strong percussion and dense mixes can sound softer or change texture. Embedded metadata is not copied.</p>
  </section></div>
  <nav className="tempo-panel" aria-label="Audio Tempo guides" style={{marginTop:18}}><h2>Try a worked example</h2>{audioTempoGuides.map(guide=><p key={guide.slug}><Link className="tempo-back" href={'/media/guides/'+guide.slug}>{guide.title}</Link></p>)}</nav>
 </main>;
}
