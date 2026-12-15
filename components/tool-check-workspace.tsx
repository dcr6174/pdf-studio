'use client';
import {useRef,useState,type DragEvent} from 'react';
import {Upload,Loader2,ClipboardCheck,Download,Check,X} from 'lucide-react';
import {StudioGlyph} from '@/components/studio-glyph';
import {getFileTool,runFileTool,type FileResult} from '@/lib/file-tools';
import './tool-check-workspace.css';

const formatBytes=(bytes:number)=>bytes<1024?bytes+' bytes':bytes<1048576?(bytes/1024).toFixed(1)+' KB':(bytes/1048576).toFixed(1)+' MB';

/**
 * One file in, one report out, in the same two cards as the standalone PDF tools.
 * Every check on these pages needs no setting, so the card carries no fields.
 */
export function ToolCheckWorkspace({slug,accept,dropTitle,dropNote,action='Run check',mode='file'}:{slug:string;accept:string;dropTitle:string;dropNote:string;action?:string;mode?:'file'|'text'}){
 const tool=getFileTool(slug);

 const input=useRef<HTMLInputElement>(null);
 const [file,setFile]=useState<File|null>(null),[result,setResult]=useState<FileResult|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[drag,setDrag]=useState(false),[copied,setCopied]=useState(false);
 if(!tool&&mode!=='text')return null;
 const spec=tool;
 const limit=spec?spec.maxBytes:2*1024*1024;
 function pick(next:File|null){
  setError('');setResult(null);setCopied(false);
  if(!next)return;
  if(next.size>limit){setError('Choose a file up to '+formatBytes(limit)+'.');return;}
  setFile(next);
 }
 async function run(){
  if(!file)return;
  setBusy(true);setError('');
  try{
   if(spec)setResult(await runFileTool(slug,[file],{}));
   else{
    const {runEverydayTool}=await import('@/lib/everyday-tools');
    setResult({summary:await runEverydayTool(slug,await file.text())});
   }
  }
  catch(failure){setError(failure instanceof Error&&failure.message?failure.message:'This file could not be checked.');}
  finally{setBusy(false);}
 }
 async function pickSample(){
  if(spec){const sample=spec.sample()[0];if(sample)pick(sample);return;}
  const {getEverydayTool}=await import('@/lib/everyday-tools');
  const sample=getEverydayTool(slug)?.sample;
  if(sample)pick(new File([sample],slug+'.csv',{type:'text/csv'}));
 }
 async function copy(){
  if(!result)return;
  try{await navigator.clipboard.writeText(result.summary);setCopied(true);setTimeout(()=>setCopied(false),1600);}catch{setError('Copying was blocked by the browser. Select the report text and copy it.');}
 }
 function download(){
  if(!result)return;
  const blob=result.download??new Blob([result.summary],{type:'text/plain'});
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download=result.filename??'pdf-studio-report.txt';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 function drop(event:DragEvent<HTMLButtonElement>){
  event.preventDefault();setDrag(false);
  const next=event.dataTransfer.files?.[0];
  if(next)pick(next);
 }
 return <div className="check-workspace">
  <input ref={input} type="file" accept={accept} aria-label={dropTitle} hidden onChange={event=>{const next=event.currentTarget.files?.[0]??null;event.currentTarget.value='';pick(next);}}/>
  {!file
   ?<>
    <button type="button" className={'dropzone tool-drop np-drop'+(drag?' is-drag':'')} onClick={()=>input.current?.click()} onDragOver={event=>{event.preventDefault();setDrag(true);}} onDragLeave={()=>setDrag(false)} onDrop={drop}>
     <StudioGlyph id={slug} size={76}/>
     <h2>{dropTitle}</h2>
     <p>Drag and drop here, or choose from your device.</p>
     <span className="primary"><Upload size={19} aria-hidden="true"/>Choose file</span>
     <small>{dropNote}</small>
    </button>
    <p className="check-sample-row"><button type="button" className="secondary" onClick={()=>void pickSample()}>Try sample</button></p>
   </>
   :<section className="np-card" aria-label="Your file">
    <div className="check-file-row">
     <StudioGlyph id={slug} size={40}/>
     <div className="np-file-info"><b title={file.name}>{file.name}</b><span>{formatBytes(file.size)}</span>
      <button type="button" className="secondary np-clear" disabled={busy} onClick={()=>{setFile(null);setResult(null);setError('');}}><X size={15}/>Choose another file</button>
     </div>
    </div>
    {error&&<p className="native-error np-error" role="alert">{error}</p>}
    <div className="np-actions"><button type="button" className="primary np-run" disabled={busy} onClick={()=>void run()}>{busy?<><Loader2 size={18} className="np-spin"/>Checking…</>:action}</button></div>
   </section>}
  {file&&error&&<p className="native-error np-error" role="alert">{error}</p>}
  {result&&<section className="np-card check-result" aria-label="Result">
   <div className="check-result-head"><Check size={20} aria-hidden="true"/><h2>Result</h2></div>
   <pre className="check-report">{result.summary}</pre>
   <div className="check-result-actions">
    <button type="button" className="secondary" onClick={()=>void copy()}>{copied?<><ClipboardCheck size={16}/>Copied</>:<><ClipboardCheck size={16}/>Copy report</>}</button>
    <button type="button" className="secondary" onClick={download}><Download size={16}/>Download report</button>
   </div>
   <p className="check-note">Files are read locally. No file content or filename is uploaded.</p>
  </section>}
 </div>;
}
