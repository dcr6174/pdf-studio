'use client';
import {useEffect,useRef,useState,type DragEvent} from 'react';
import {Upload,Loader2,ClipboardCheck,Download,X} from 'lucide-react';
import {StudioGlyph} from '@/components/studio-glyph';
import {audioInspectorLimit,type AudioReport} from '@/lib/audio-inspector';
import type {AudioCheckSection} from '@/lib/audio-file-check';
import {encodeWav} from '@/lib/wav-audio';
import {stereoAuditGuides} from '@/lib/wav-stereo-audit-guides';
import workerURL from '@/lib/audio-inspector-worker.ts?worker&url';
import './audio-studio.css';
import './audio-inspector.css';

const formatBytes=(bytes:number)=>bytes<1048576?(bytes/1024).toFixed(1)+' KB':(bytes/1048576).toFixed(1)+' MB';

export function AudioInspectorWorkspace(){
 const input=useRef<HTMLInputElement>(null),active=useRef<Worker|null>(null),sequence=useRef(0),downloadUrl=useRef('');
 const [report,setReport]=useState<AudioReport|null>(null),[checks,setChecks]=useState<AudioCheckSection[]|null>(null),[checkSummary,setCheckSummary]=useState('');
 const [name,setName]=useState(''),[size,setSize]=useState(0),[error,setError]=useState(''),[loading,setLoading]=useState(false),[drag,setDrag]=useState(false),[copied,setCopied]=useState(false);
 useEffect(()=>()=>{sequence.current++;active.current?.terminate();if(downloadUrl.current)URL.revokeObjectURL(downloadUrl.current);},[]);
 async function open(file:File){
  const ticket=++sequence.current;
  active.current?.terminate();active.current=null;
  setReport(null);setChecks(null);setCheckSummary('');setError('');setName(file.name);setSize(file.size);setLoading(true);setCopied(false);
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
  event.preventDefault();setDrag(false);
  const file=event.dataTransfer.files?.[0];
  if(file)void open(file);
 }
 function sample(index:number){
  const guide=stereoAuditGuides[index];
  void open(new File([encodeWav({rate:8000,channels:2,samples:Int16Array.from(guide.sample.samples)})],'stereo-example.wav',{type:'audio/wav'}));
 }
 function download(){
  if(!report)return;
  if(downloadUrl.current)URL.revokeObjectURL(downloadUrl.current);
  downloadUrl.current=URL.createObjectURL(new Blob([JSON.stringify({fileName:name,...report,checks:checks??[]},null,2)+'\n'],{type:'application/json'}));
  const a=document.createElement('a');a.href=downloadUrl.current;a.download='pdf-studio-audio-report.json';a.click();
 }
 async function copy(){
  if(!report)return;
  try{await navigator.clipboard.writeText(checkSummary||report.codec);setCopied(true);setTimeout(()=>setCopied(false),1600);}catch{setError('Copying was blocked by the browser. Select the report text and copy it.');}
 }
 const facts=report?[
  ['Format',report.format],['Codec',report.codec],['Duration',report.duration.toFixed(3)+' s'],
  ['Sample rate',report.sampleRate.toLocaleString('en-US')+' Hz'],['Channels',String(report.channels)],
  ...(report.bitDepth?[['Bit depth',report.bitDepth+' bit']]:[]),
  [report.format==='MP3'?'Average audio bitrate':'Audio bitrate',(report.bitrate/1000).toFixed(1)+' kbps'],
  ['File size',report.bytes.toLocaleString('en-US')+' bytes'],
  [report.format==='MP3'?'MPEG frames':'Sample frames',report.frames.toLocaleString('en-US')]
 ]:[];
 return <div className="check-workspace">
  <input ref={input} type="file" accept=".wav,.mp3,audio/wav,audio/mpeg" aria-label="Choose your audio" hidden onChange={event=>{const file=event.currentTarget.files?.[0];event.currentTarget.value='';if(file)void open(file);}}/>
  {!name
   ?<>
    <button type="button" className={'dropzone tool-drop np-drop'+(drag?' is-drag':'')} onClick={()=>input.current?.click()} onDragOver={event=>{event.preventDefault();setDrag(true);}} onDragLeave={()=>setDrag(false)} onDrop={drop}>
     <StudioGlyph id="audio-inspector" size={76}/>
     <h2>Choose your audio</h2>
     <p>Drag and drop here, or choose from your device.</p>
     <span className="primary"><Upload size={19} aria-hidden="true"/>Choose file</span>
     <small>WAV or MP3 · Stays on your device</small>
    </button>
    <p className="check-sample-row">{stereoAuditGuides.map((guide,index)=><button type="button" className="secondary" key={guide.slug} onClick={()=>sample(index)}>{guide.sample.label}</button>)}</p>
   </>
   :<>
    <section className="np-card" aria-busy={loading}>
     <div className="check-file-row"><StudioGlyph id="audio-inspector" size={40}/><div className="np-file-info"><b title={name}>{name}</b><span>{formatBytes(size)}</span>
      <button type="button" className="secondary np-clear" disabled={loading} onClick={()=>{sequence.current++;active.current?.terminate();setReport(null);setChecks(null);setName('');setError('');}}><X size={15}/>Choose another file</button></div></div>
     {loading&&<p className="pdf-inspector-status" role="status"><Loader2 size={18} className="np-spin"/>Reading the file and its stored properties…</p>}
     {error&&<p className="native-error np-error" role="alert">{error}</p>}
    </section>
    {report&&<section className="np-card check-result" aria-label="Result">
     <div className="check-result-head"><h2>Result</h2></div>
     <dl className="check-facts">{facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
     <h3 className="check-subhead">Readable tags</h3>
     {Object.keys(report.tags).length>0
      ?<dl className="check-facts">{Object.entries(report.tags).map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
      :<p className="check-note">No supported text tags found.</p>}
     {report.warnings.length>0&&<ul className="check-warnings">{report.warnings.map(warning=><li key={warning}>{warning}</li>)}</ul>}
     {checks&&<><h3 className="check-subhead">Stored-property checks</h3><pre className="check-report">{checkSummary}</pre></>}
     <div className="check-result-actions">
      <button type="button" className="secondary" onClick={()=>void copy()}>{copied?<><ClipboardCheck size={16}/>Copied</>:<><ClipboardCheck size={16}/>Copy report</>}</button>
      <button type="button" className="secondary" onClick={download}><Download size={16}/>Download report</button>
     </div>
     <p className="check-note">The report can include the filename and tags. Review it before sharing.</p>
    </section>}
   </>}
 </div>;
}
