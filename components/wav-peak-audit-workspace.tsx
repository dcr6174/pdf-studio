'use client';
import {StudioGlyph} from '@/components/studio-glyph';
import {useEffect,useRef,useState} from 'react';
import Link from '@/components/browser-link';
import {encodeWav} from '@/lib/wav-audio';
import {peakAuditGuides} from '@/lib/wav-peak-audit-guides';
import {peakAuditMaxBytes,type auditWavPeaks} from '@/lib/wav-peak-audit';
import workerUrl from '@/lib/wav-peak-audit-worker.ts?worker&url';
import './wav-peak-audit.css';

type Report=ReturnType<typeof auditWavPeaks>;
const db=(value:number|null)=>value===null?'Silent':(Math.abs(value)<.005?'0.00':value.toFixed(2))+' dBFS';
export function WavPeakAuditWorkspace(){
  const input=useRef<HTMLInputElement>(null),worker=useRef<Worker|null>(null),sequence=useRef(0);
  const [report,setReport]=useState<Report|null>(null),[working,setWorking]=useState(false),[error,setError]=useState('');
  useEffect(()=>()=>{sequence.current++;worker.current?.terminate();},[]);
  async function open(file:File){
    const ticket=++sequence.current;worker.current?.terminate();worker.current=null;
    setReport(null);setError('');setWorking(true);
    function done(result?:Report,message=''){
      if(ticket!==sequence.current)return;
      worker.current?.terminate();worker.current=null;
      setWorking(false);setReport(result??null);setError(message);
    }
    try{
      if(file.size>peakAuditMaxBytes)throw Error('Choose a WAV file of 16 MiB or smaller.');
      const bytes=await file.arrayBuffer();if(ticket!==sequence.current)return;
      const job=new Worker(workerUrl,{type:'module'});worker.current=job;
      job.onmessage=({data}:MessageEvent<{report?:Report;error?:string}>)=>done(data.report,data.error);
      job.onerror=()=>done(undefined,'The audit could not start. Reload this page and try again.');
      job.postMessage(bytes,[bytes]);
    }catch(err){done(undefined,err instanceof Error?err.message:'Could not open WAV.');}
  }
  function download(){
    if(!report)return;
    const file=new Blob([JSON.stringify({version:1,...report},null,2)+'\n'],{type:'application/json'});
    const url=URL.createObjectURL(file),link=document.createElement('a');
    link.href=url;link.download='pdf-studio-wav-peak-audit.json';link.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),30_000);
  }
  return <main className="peak-audit-page"><Link className="peak-audit-back" href="/media">← Media Studio</Link>
    <header className="peak-audit-heading"><div><p className="peak-audit-eyebrow">PDF STUDIO / MEDIA STUDIO</p><h1><StudioGlyph id="wav-peak-audit" size={36}/>WAV Peak &amp; Clipping Audit</h1><p>Check each WAV channel for sample peaks and hits at the digital limits. The original never leaves your device.</p></div><span className="peak-audit-local">No uploads</span></header>
    <div className="peak-audit-grid"><section className="peak-audit-panel"><h2>1. Choose a WAV</h2>
      <input ref={input} type="file" accept=".wav,audio/wav" hidden aria-label="Choose a WAV file" onChange={event=>{const file=event.target.files?.[0];event.target.value='';if(file)void open(file);}}/>
      <button type="button" className="peak-audit-drop" onClick={()=>input.current?.click()}><strong>Choose a WAV file</strong><span>16-bit PCM · 16 MiB max · mono or stereo</span></button>
      <p>Try a built-in sample:</p>
      <div className="peak-audit-samples">{peakAuditGuides.map(({sample})=><button key={sample.name} className="peak-audit-primary" type="button" onClick={()=>void open(new File([encodeWav({rate:sample.rate,channels:sample.channels,samples:Int16Array.from(sample.samples)})],'sample.wav',{type:'audio/wav'}))}>{sample.name}</button>)}</div>
      <p>The rail codes are the smallest and largest signed PCM16 samples. A rail run is a stretch of consecutive samples at the same rail.</p>
    </section><section className="peak-audit-panel" aria-busy={working}><h2>2. Read the audit</h2>
      <p role="status">{working?'Auditing WAV…':report?'Audit ready.':'Open a WAV to see the audit.'}</p>
      {error&&<p role="alert" className="peak-audit-error">{error}</p>}
      {report&&<><p>{report.sampleRate.toLocaleString('en-US')} Hz · {report.frames.toLocaleString('en-US')} frames</p>{report.channels.map(c=><section key={c.channel}>
        <h3>{c.channel} channel</h3>
        <dl><dt>Sample peak</dt><dd>{db(c.peakDbfs)}</dd><dt>RMS level</dt><dd>{db(c.rmsDbfs)}</dd><dt>Rail samples</dt><dd>{c.railSamples}</dd><dt>Rail runs</dt><dd>{c.railRuns}</dd><dt>Longest same-rail run</dt><dd>{c.longestRunSamples} samples</dd><dt>First rail hit</dt><dd>{c.firstRailSeconds===null?'None':c.firstRailSeconds.toFixed(6)+' s'}</dd></dl>
      </section>)}<button type="button" className="peak-audit-primary" onClick={download}>Download JSON report</button></>}
      <p>Rail hits are clues, not proof of distortion. No hits do not rule out earlier clipping. This is not true peak, loudness in LUFS, or an audio repair tool.</p>
    </section></div>
    <nav className="peak-audit-panel" aria-label="WAV peak audit guides" style={{marginTop:18}}><h2>Worked examples</h2>{peakAuditGuides.map(g=><p key={g.slug}><Link className="peak-audit-back" href={'/media/guides/'+g.slug}>{g.title}</Link></p>)}</nav>
  </main>;
}
