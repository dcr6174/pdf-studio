'use client';
import {StudioGlyph} from '@/components/studio-glyph';
import {useEffect,useRef,useState,type DragEvent} from 'react';
import {ArrowLeft,Download,LockKeyhole,UploadCloud} from 'lucide-react';
import Link from '@/components/browser-link';
import {audioInspectorLimit,type AudioReport} from '@/lib/audio-inspector';
import type {AudioCheckSection} from '@/lib/audio-file-check';
import {encodeWav} from '@/lib/wav-audio';
import {stereoAuditGuides} from '@/lib/wav-stereo-audit-guides';
import {audioInspectorGuides} from '@/lib/audio-inspector-guides';
import workerURL from '@/lib/audio-inspector-worker.ts?worker&url';
import './audio-studio.css';
import './audio-inspector.css';
export function AudioInspectorWorkspace(){
  const input=useRef<HTMLInputElement>(null),active=useRef<Worker|null>(null),sequence=useRef(0),downloadUrl=useRef('');
  const [report,setReport]=useState<AudioReport|null>(null),[checks,setChecks]=useState<AudioCheckSection[]|null>(null),[checkSummary,setCheckSummary]=useState(''),[name,setName]=useState(''),[error,setError]=useState(''),[loading,setLoading]=useState(false);
  useEffect(()=>()=>{sequence.current++;active.current?.terminate();if(downloadUrl.current)URL.revokeObjectURL(downloadUrl.current);},[]);
  async function open(file:File){
    const ticket=++sequence.current;
    active.current?.terminate();active.current=null;
    setReport(null);setChecks(null);setCheckSummary('');setError('');setName(file.name);setLoading(true);
    function finish(result?:AudioReport,problem?:string,stored?:AudioCheckSection[],summary?:string){
      if(ticket!==sequence.current)return;
      active.current?.terminate();active.current=null;
      setReport(result??null);setChecks(stored??null);setCheckSummary(summary??'');setError(problem??'');setLoading(false);
    }
    if(file.size>audioInspectorLimit){finish(undefined,'Choose a file 32 MiB or smaller.');return;}
    try{
      const bytes=await file.arrayBuffer();if(ticket!==sequence.current)return;
      const worker=new Worker(workerURL,{type:'module'});active.current=worker;
      worker.onmessage=({data}:MessageEvent<{report?:AudioReport;error?:string;checks?:AudioCheckSection[];checkSummary?:string}>)=>finish(data.report,data.error,data.checks,data.checkSummary);
      worker.onerror=()=>finish(undefined,'The inspector could not start. Reload the page and try again.');
      worker.postMessage(bytes,[bytes]);
    }catch{finish(undefined,'Could not open this file. Choose a supported WAV or MP3 and try again.');}
  }
  function drop(event:DragEvent<HTMLButtonElement>){
    event.preventDefault();const file=event.dataTransfer.files[0];if(file)void open(file);
  }
  function download(){
    if(!report)return;
    if(downloadUrl.current)URL.revokeObjectURL(downloadUrl.current);
    downloadUrl.current=URL.createObjectURL(new Blob([JSON.stringify({fileName:name,...report,checks:checks??[]},null,2)+'\n'],{type:'application/json'}));
    const a=document.createElement('a');a.href=downloadUrl.current;a.download='pdf-studio-audio-report.json';a.click();
  }
  const fields=report?[
    ['Format',report.format],['Codec',report.codec],['Duration',report.duration.toFixed(3)+' s'],
    ['Sample rate',report.sampleRate.toLocaleString('en-US')+' Hz'],['Channels',String(report.channels)],
    ...(report.bitDepth?[['Bit depth',report.bitDepth+' bit']]:[]),
    [report.format==='MP3'?'Average audio bitrate':'Audio bitrate',(report.bitrate/1000).toFixed(1)+' kbps'],
    ['File size',report.bytes.toLocaleString('en-US')+' bytes'],[report.format==='MP3'?'MPEG frames':'Sample frames',report.frames.toLocaleString('en-US')],
  ]:[];
  return <main className="audio-page inspector-page"><Link className="audio-back" href="/media"><ArrowLeft size={18} aria-hidden="true"/> Media Studio</Link>
    <header className="audio-heading"><div><p className="audio-eyebrow">PDF STUDIO / MEDIA STUDIO</p><StudioGlyph id={'audio-inspector'} category="media" size={46}/><h1>Audio Inspector</h1><p>Check a WAV or MP3 file’s format, duration, sample rate and tags, plus the PCM16 checks that need no setting: peak and clipping, stereo correlation, DC bias and sample bit use. Nothing is uploaded or edited.</p></div><span className="audio-local"><LockKeyhole size={16} aria-hidden="true"/> No uploads</span></header>
    <div className="audio-grid"><section className="audio-panel" aria-labelledby="inspector-open"><h2 id="inspector-open">1. Open audio</h2>
      <input hidden ref={input} type="file" accept=".wav,.mp3,audio/wav,audio/mpeg" aria-label="Choose WAV or MP3" onChange={event=>{const file=event.currentTarget.files?.[0];if(file)void open(file);event.currentTarget.value='';}}/>
      <button type="button" className="audio-drop" onClick={()=>input.current?.click()} onDragOver={event=>event.preventDefault()} onDrop={drop}><UploadCloud size={24} aria-hidden="true"/><strong>Choose WAV or MP3</strong><span>or drop one file here · up to 32 MiB</span></button>
      <div className="inspector-samples">{stereoAuditGuides.map(g=><button type="button" className="inspector-sample" key={g.slug} onClick={()=>void open(new File([encodeWav({rate:8000,channels:2,samples:Int16Array.from(g.sample.samples)})],'stereo-example.wav',{type:'audio/wav'}))}>{g.sample.label}</button>)}</div>
      {name&&<p className="audio-filename">{name}</p>}
      <p>Supports standard PCM and float WAV, plus MPEG Layer III audio. The stored-property checks read PCM16 WAV samples up to 16 MiB; other files still get the format report. It does not play, convert or change your file.</p>
      {error&&<p className="audio-error" role="alert">{error}</p>}
    </section>
    <section className="audio-panel" aria-labelledby="inspector-result" aria-busy={loading}><h2 id="inspector-result">2. Read the report</h2>
      <p role="status">{loading?'Inspecting your file…':report?'Report ready.':'Choose a file to see its properties here.'}</p>
      {report&&<>
        <dl className="inspector-fields">{fields.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        <h3>Readable tags</h3>
        {Object.keys(report.tags).length>0?<dl className="inspector-fields">{Object.entries(report.tags).map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>:<p>No supported text tags found.</p>}
        {report.warnings.length>0&&<ul className="inspector-warnings">{report.warnings.map(w=><li key={w}>{w}</li>)}</ul>}
        {checks&&<><h3>Stored-property checks</h3><pre className="inspector-checks">{checkSummary}</pre></>}
        <button className="audio-primary" type="button" onClick={download}><Download size={18} aria-hidden="true"/> Download JSON report</button>
        <p>The report can include the filename and tags. Review it before sharing.</p>
      </>}
    </section></div>
    <nav className="audio-panel inspector-guides" aria-label="Audio Inspector guides"><h2>Learn to read your report</h2>{audioInspectorGuides.map(g=><Link key={g.slug} className="audio-back" href={'/media/guides/'+g.slug}>{g.title}</Link>)}</nav>
  </main>;
}
