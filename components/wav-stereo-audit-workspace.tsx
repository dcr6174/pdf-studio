'use client';
import {StudioGlyph} from '@/components/studio-glyph';
import {useEffect,useRef,useState} from 'react';
import Link from '@/components/browser-link';
import {stereoAuditGuides} from '@/lib/wav-stereo-audit-guides';
import {encodeWav} from '@/lib/wav-audio';
import {maxStereoAuditBytes,type auditStereoWav} from '@/lib/wav-stereo-audit';
import workerUrl from '@/lib/wav-stereo-audit-worker.ts?worker&url';
import './wav-stereo-audit.css';

type Report=ReturnType<typeof auditStereoWav>;
const db=(v:number|null)=>v===null?'Silent':v.toFixed(2)+' dBFS';
export function WavStereoAuditWorkspace(){
 const input=useRef<HTMLInputElement>(null),job=useRef<Worker|null>(null),revision=useRef(0);
 const [report,setReport]=useState<Report|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>()=>{revision.current++;job.current?.terminate();},[]);
 async function open(source:File|ArrayBuffer){
  const ticket=++revision.current;job.current?.terminate();job.current=null;
  setReport(null);setError('');setBusy(true);
  function finish(result?:Report,problem=''){
   if(ticket!==revision.current)return;
   job.current?.terminate();job.current=null;
   setReport(result??null);setError(problem);setBusy(false);
  }
  try{
   if(source instanceof File&&source.size>maxStereoAuditBytes)throw Error('Choose a stereo WAV of 16 MiB or smaller.');
   const bytes=source instanceof File?await source.arrayBuffer():source;
   if(ticket!==revision.current)return;
   const worker=new Worker(workerUrl,{type:'module'});job.current=worker;
   worker.onmessage=({data}:MessageEvent<{report?:Report;error?:string}>)=>finish(data.report,data.error);
   worker.onerror=()=>finish(undefined,'Could not start the stereo check. Reload and try again.');
   worker.postMessage(bytes,[bytes]);
  }catch(e){finish(undefined,e instanceof Error?e.message:'Could not open this WAV.');}
 }
 function download(){
  if(!report)return;
  const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,...report},null,2)+'\n'],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='pdf-studio-wav-stereo-audit.json';a.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),30000);
 }
 return <main className="stereo-audit-page"><Link className="stereo-audit-back" href="/media">← Media Studio</Link>
 <header className="stereo-audit-heading"><div><p className="stereo-audit-eyebrow">PDF STUDIO / MEDIA STUDIO</p><h1><StudioGlyph id="wav-stereo-audit" size={36}/>WAV Stereo &amp; Mono Check</h1><p>Check how the left and right channels combine before sending a stereo file to mono playback. Your audio stays on your device.</p></div><span className="stereo-audit-local">No uploads</span></header>
 <div className="stereo-audit-grid"><section className="stereo-audit-panel"><h2>1. Choose stereo WAV</h2>
 <input ref={input} type="file" accept=".wav,audio/wav" hidden aria-label="Choose a stereo WAV" onChange={event=>{const f=event.target.files?.[0];event.target.value='';if(f)void open(f);}}/>
 <button type="button" className="stereo-audit-drop" onClick={()=>input.current?.click()}><strong>Choose a stereo WAV</strong><span>16-bit PCM · 16 MiB max · no upload</span></button>
 <div className="stereo-audit-samples">{stereoAuditGuides.map(g=><button type="button" className="stereo-audit-primary" key={g.slug} onClick={()=>void open(encodeWav({rate:8000,channels:2,samples:Int16Array.from(g.sample.samples)}))}>{g.sample.label}</button>)}</div>
 </section><section className="stereo-audit-panel" aria-busy={busy}><h2>2. Read the result</h2>
 <p role="status">{busy?'Checking left and right channels…':report?'Stereo report ready.':'Choose a WAV or try an example.'}</p>
 {error&&<p className="stereo-audit-error" role="alert">{error}</p>}
 {report&&<><dl><dt>Correlation (−1 to +1)</dt><dd>{report.correlation===null?'Not available: at least one channel is constant':report.correlation.toFixed(3)}</dd>
 <dt>Left RMS</dt><dd>{db(report.leftRmsDbfs)}</dd><dt>Right RMS</dt><dd>{db(report.rightRmsDbfs)}</dd>
 <dt>Combined-channel RMS reference</dt><dd>{db(report.stereoRmsDbfs)}</dd><dt>Averaged mono RMS</dt><dd>{db(report.monoRmsDbfs)}</dd>
 <dt>Change vs combined-channel reference</dt><dd>{report.foldState==='complete-cancellation'?'Complete cancellation':report.monoChangeDb===null?'No input signal':report.monoChangeDb.toFixed(2)+' dB'}</dd></dl>
 <button type="button" className="stereo-audit-primary" onClick={download}>Download JSON report</button></>}
 <p>Measures the whole clip using (Left + Right) ÷ 2. Negative correlation is a clue, not proof of a fault. This is not LUFS, true peak, or a phase repair.</p>
 </section></div>
 <nav className="stereo-audit-panel" aria-label="Stereo and mono worked examples" style={{marginTop:18}}><h2>Worked examples</h2>{stereoAuditGuides.map(g=><p key={g.slug}><Link className="stereo-audit-back" href={'/media/guides/'+g.slug}>{g.title}</Link></p>)}</nav>
 </main>;
}
