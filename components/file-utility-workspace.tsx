'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,Clipboard,Download,FileUp,FlaskConical,LockKeyhole,RotateCcw} from 'lucide-react';
import Link from '@/components/browser-link';
import {defaultFileValues,fileCountLabel,fileTools,getFileTool,runFileTool,validFileCount,type FileResult} from '@/lib/file-tools';
import './everyday-tools.css';

export function FileUtilityWorkspace({slug}:{slug:string}){
 const tool=getFileTool(slug);
 const [options,setOptions]=useState<Record<string,string>>(()=>tool?defaultFileValues(tool):{});
 const [files,setFiles]=useState<File[]>([]),[result,setResult]=useState<FileResult|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const input=useRef<HTMLInputElement>(null),output=useRef<HTMLTextAreaElement>(null),request=useRef(0);
 useEffect(()=>()=>{request.current++;},[]);
 if(!tool)return null;
 function reset(next:File[]=[]){request.current++;setFiles(next);setResult(null);setError('');setNotice('');setBusy(false);}
 function choose(next:File[]){reset(next);}
 async function process(next:File[],values=options){
  const current=++request.current;setBusy(true);setError('');setNotice('');setResult(null);
  try{const value=await runFileTool(slug,next,values);if(current===request.current)setResult(value);}
  catch(e){if(current===request.current)setError(e instanceof Error?e.message:'Could not process the files.');}
  finally{if(current===request.current)setBusy(false);}
 }
 async function copy(){
  if(!result)return;const current=request.current;
  try{await navigator.clipboard.writeText(result.summary);if(current===request.current)setNotice('Report copied.');}
  catch{if(current===request.current){output.current?.focus();output.current?.select();setNotice('Report selected. Copy it manually.');}}
 }
 function download(){
  if(!result)return;
  const blob=result.download??new Blob([result.summary],{type:'text/plain;charset=utf-8'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=result.filename??'pdf-studio-'+slug+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setNotice('Download started.');
 }
 return <section className="everyday-workspace" aria-labelledby="utility-title">
  <Link className="everyday-back" href="/utilities"><ArrowLeft size={19} aria-hidden="true"/> All utilities</Link>
  <header className="everyday-workspace-head"><div><p className="everyday-eyebrow">Files / Utility</p><h1 id="utility-title">{tool.title}</h1><p>{tool.description}</p></div><span className="everyday-local"><LockKeyhole size={16} aria-hidden="true"/> Runs on this device</span></header>
  <form className="everyday-editor" onSubmit={e=>{e.preventDefault();if(validFileCount(tool,files.length)&&!busy)void process(files);}}>
   <div className="everyday-pane"><div className="everyday-pane-header"><span className="everyday-step" aria-hidden="true">01</span><h2>Choose {fileCountLabel(tool)}</h2><button type="button" className="everyday-button everyday-sample" onClick={()=>{const next=tool.sample(),defaults=defaultFileValues(tool);setOptions(defaults);reset(next);void process(next,defaults);}}><FlaskConical size={16} aria-hidden="true"/> Try sample</button></div>
    <div className="everyday-pane-content">
     <input ref={input} type="file" multiple={(tool.maxCount??tool.count)>1} hidden onChange={e=>{const selected=Array.from(e.target.files??[]);if(selected.length)choose(selected);e.target.value='';}}/>
     <button type="button" className="everyday-file-picker" onClick={()=>input.current?.click()}><FileUp size={28} aria-hidden="true"/><strong>{files.length?'Replace files':(tool.maxCount??tool.count)>1?'Select files':'Select file'}</strong><span>Up to {tool.maxBytes/1048576} MiB per file{tool.maxBatchBytes?' · '+tool.maxBatchBytes/1048576+' MiB total':''}</span></button>
     {files.length>0&&<ul className="everyday-file-list">{files.map((f,i)=><li key={i}><strong>{f.name}</strong><span>{f.size.toLocaleString()} bytes</span></li>)}</ul>}
     {files.length>0&&!validFileCount(tool,files.length)&&<p>Select {fileCountLabel(tool)} together.</p>}
     {!!tool.fields?.length&&<fieldset className="file-utility-settings"><legend>Requirements</legend>{tool.fields.map(f=>{
      const change=(value:string)=>{setOptions({...options,[f.id]:value});reset(files);};
      return <label key={f.id}>{f.label}{f.choices?<select value={options[f.id]??''} onChange={e=>change(e.target.value)}>{f.choices.map(value=><option key={value}>{value}</option>)}</select>:<input type="number" min={f.min} max={f.max} step="1" required value={options[f.id]??''} onChange={e=>change(e.target.value)}/>}</label>;
     })}</fieldset>}
     {error&&<p role="alert" className="everyday-error">{error}</p>}
    </div><div className="everyday-pane-actions"><button type="button" className="everyday-button" disabled={!files.length&&!error} onClick={()=>reset()}><RotateCcw size={16} aria-hidden="true"/> Clear</button><button type="submit" className="everyday-button everyday-run" disabled={busy||!validFileCount(tool,files.length)}>{busy?'Processing…':'Run tool'} <ArrowRight size={18} aria-hidden="true"/></button></div>
   </div>
   <div className="everyday-pane everyday-output" aria-busy={busy}><div className="everyday-pane-header"><span className="everyday-step" aria-hidden="true">02</span><h2><label htmlFor="file-utility-output">Result</label></h2></div><div className="everyday-pane-content"><textarea id="file-utility-output" ref={output} readOnly value={result?.summary??''} placeholder="Your result will appear here."/></div><div className="everyday-pane-actions"><button type="button" className="everyday-button" disabled={!result} onClick={()=>void copy()}><Clipboard size={16} aria-hidden="true"/> Copy report</button><button type="button" className="everyday-button" disabled={!result} onClick={download}><Download size={16} aria-hidden="true"/> {result?.download?'Download file':'Download report'}</button></div></div>
  </form>
  <p role="status" className="everyday-notice">{notice||(result?'Result ready.':'')}</p>
  <p className="everyday-privacy">Files are read locally. No file content or filename is uploaded. A matching signature or checksum does not establish whether a file is safe.</p>
  <nav className="everyday-related" aria-label="Related file utilities"><h2>More file tools</h2>{fileTools.filter(t=>t.slug!==slug).slice(0,3).map(t=><Link key={t.slug} href={'/utilities/'+t.slug}>{t.title} <ArrowRight size={16} aria-hidden="true"/></Link>)}</nav>
 </section>;
}
