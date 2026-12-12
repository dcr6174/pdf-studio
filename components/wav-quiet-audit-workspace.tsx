'use client';
import {StudioGlyph} from '@/components/studio-glyph';
import {useEffect,useRef,useState} from 'react';
import Link from '@/components/browser-link';
import {encodeWav} from '@/lib/wav-audio';
import {quietAuditMaxBytes,type auditWavQuiet} from '@/lib/wav-quiet-audit';
import {quietAuditGuides} from '@/lib/wav-quiet-audit-guides';
import workerUrl from '@/lib/wav-quiet-audit-worker.ts?worker&url';
import './wav-quiet-audit.css';

type Report=ReturnType<typeof auditWavQuiet>;
type Sample=(typeof quietAuditGuides)[number]['sample'];
const sampleAudio=(sample:Sample)=>{
 const samples=new Int16Array(sample.runs.reduce((sum,row)=>sum+row[0],0)*sample.channels);
 let at=0;
 for(const [frames,left,right] of sample.runs)for(let f=0;f<frames;f++){
  samples[at++]=left;
  if(sample.channels===2)samples[at++]=right??0;
 }
 return encodeWav({rate:sample.rate,channels:sample.channels,samples});
};
const seconds=(frames:number,rate:number)=>(frames/rate).toFixed(4)+' s';
export function WavQuietAuditWorkspace(){
 const picker=useRef<HTMLInputElement>(null),job=useRef<Worker|null>(null),generation=useRef(0);
 const [source,setSource]=useState<File|Sample|null>(null),[threshold,setThreshold]=useState('-45'),[minimum,setMinimum]=useState('500');
 const [report,setReport]=useState<Report|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>()=>{generation.current++;job.current?.terminate();},[]);
 function reset(){
  generation.current++;job.current?.terminate();job.current=null;setReport(null);setError('');setBusy(false);
 }
 async function scan(selected:File|Sample,settings:{thresholdDbfs:number;minimumMs:number}){
  reset();const id=generation.current;setBusy(true);
  function finish(result?:Report,message=''){
   if(id!==generation.current)return;
   job.current?.terminate();job.current=null;setReport(result??null);setError(message);setBusy(false);
  }
  try{
   if(selected instanceof File&&selected.size>quietAuditMaxBytes)throw Error('Choose a WAV up to 16 MiB.');
   const bytes=selected instanceof File?await selected.arrayBuffer():sampleAudio(selected);
   if(id!==generation.current)return;
   const worker=new Worker(workerUrl,{type:'module'});job.current=worker;
   worker.onmessage=({data}:MessageEvent<{report?:Report;error?:string}>)=>finish(data.report,data.error);
   worker.onerror=()=>finish(undefined,'Could not start the WAV checker. Reload to try again.');
   worker.postMessage({bytes,thresholdDbfs:settings.thresholdDbfs,minimumMs:settings.minimumMs},[bytes]);
  }catch(e){finish(undefined,e instanceof Error?e.message:'Could not read WAV.');}
 }
 function download(){
  if(!report)return;
  const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,...report},null,2)+'\n'],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='pdf-studio-wav-quiet-ranges.json';link.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),30000);
 }
 return <main className="quiet-audit-page">
  <Link className="quiet-audit-link" href="/media">← Media Studio</Link>
  <header className="quiet-audit-heading"><span>MEDIA STUDIO · NO UPLOADS</span><h1><StudioGlyph id="wav-quiet-audit" size={36}/>WAV Pause Finder</h1><p>Mark quiet passages inside a recording, without changing the audio.</p></header>
  <div className="quiet-audit-grid">
   <form className="quiet-audit-panel" onSubmit={e=>{e.preventDefault();if(source&&threshold.trim()&&minimum.trim())void scan(source,{thresholdDbfs:Number(threshold),minimumMs:Number(minimum)});}}>
    <h2>1. Set up the scan</h2>
    <input ref={picker} type="file" accept=".wav,audio/wav" hidden aria-label="WAV file" onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file){reset();setSource(file);}}}/>
    <button className="quiet-audit-picker" type="button" onClick={()=>picker.current?.click()}><strong>Choose a WAV file</strong><span>Mono or stereo PCM16 · up to 16 MiB</span></button>
    {source&&<p className="quiet-audit-source">{source instanceof File?source.name:source.label}</p>}
    <div className="quiet-audit-fields"><label>Quiet threshold (dBFS)<input type="number" value={threshold} min={-90} max={-1} step={1} required onChange={e=>{reset();setThreshold(e.target.value);}}/></label>
    <label>Minimum duration (ms)<input type="number" value={minimum} min={100} max={120000} step={1} required onChange={e=>{reset();setMinimum(e.target.value);}}/></label></div>
    <button className="quiet-audit-button quiet-audit-primary" disabled={!source||busy} type="submit">Find quiet passages</button>
    {busy&&<button className="quiet-audit-button" type="button" onClick={reset}>Cancel scan</button>}
    <div className="quiet-audit-samples" aria-label="Synthetic examples">{quietAuditGuides.map(({slug,sample})=><button className="quiet-audit-button" type="button" key={slug} onClick={()=>{setSource(sample);setThreshold(String(sample.thresholdDbfs));setMinimum(String(sample.minimumMs));void scan(sample,sample);}}>{sample.label}</button>)}</div>
   </form>
   <section className="quiet-audit-panel" aria-busy={busy}><h2>2. Review the ranges</h2>
    <p role="status">{busy?'Checking waveform samples…':report?report.allFramesQuiet?'The whole file is below this threshold. No internal ranges.':report.ranges.length+' internal quiet '+(report.ranges.length===1?'range':'ranges')+' found.':'Choose a WAV or try an example.'}</p>
    {error&&<p role="alert" className="quiet-audit-error">{error}</p>}
    {!!report?.ranges.length&&<><table><caption>Times from the start of the WAV</caption><thead><tr><th scope="col">Start</th><th scope="col">End</th><th scope="col">Length</th></tr></thead><tbody>{report.ranges.slice(0,20).map(r=><tr key={r.startFrame}><td>{seconds(r.startFrame,report.sampleRate)}</td><td>{seconds(r.endFrameExclusive,report.sampleRate)}</td><td>{seconds(r.durationFrames,report.sampleRate)}</td></tr>)}</tbody></table>
    {report.ranges.length>20&&<p>Showing the first 20 ranges; download all ranges below.</p>}</>}
    {report&&<button className="quiet-audit-button quiet-audit-primary" type="button" onClick={download}>Download JSON report</button>}
    <p>Every channel must stay at or below the threshold. Leading and trailing quiet are excluded, and a single louder sample can split a range. Use the exact frame positions in the report and listen before editing.</p>
   </section>
  </div>
  <nav className="quiet-audit-panel quiet-audit-guides" aria-label="Pause finder worked guides"><h2>Worked guides</h2>{quietAuditGuides.map(g=><p key={g.slug}><Link className="quiet-audit-link" href={'/media/guides/'+g.slug}>{g.title}</Link></p>)}</nav>
 </main>;
}
