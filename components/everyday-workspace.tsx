'use client';
import {useRef,useState} from 'react';
import Link from '@/components/browser-link';
import {getEverydayTool,runEverydayTool} from '@/lib/everyday-tools';
import './everyday-tools.css';

export function EverydayWorkspace({slug}:{slug:string}){
 const tool=getEverydayTool(slug);
 const [input,setInput]=useState(''),[output,setOutput]=useState(''),[error,setError]=useState(''),[done,setDone]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const request=useRef(0);
 if(!tool)return null;
 function change(s:string){request.current++;setInput(s);setOutput('');setDone(false);setError('');setNotice('');setBusy(false);}
 async function process(){const current=++request.current;setBusy(true);setError('');setNotice('');setDone(false);setOutput('');try{const result=await runEverydayTool(slug,input);if(request.current===current){setOutput(result);setDone(true);}}catch(e){if(request.current===current)setError(e instanceof Error?e.message:'Could not process input.');}finally{if(request.current===current)setBusy(false);}}
 async function copy(){try{await navigator.clipboard.writeText(output);setNotice('Copied.');}catch{setNotice('Clipboard unavailable. Select the result to copy manually.');}}
 function download(){const url=URL.createObjectURL(new Blob([output],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='pdf-studio-'+slug+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 return <section className="everyday-workspace">
  <Link href="/utilities">← All utilities</Link>
  <p className="everyday-eyebrow">{tool.category} · On-device processing</p>
  <h1>{tool.title}</h1><p>{tool.description}</p>
  <div className="everyday-editor">
   <div><label htmlFor="everyday-input">{tool.label}</label><textarea id="everyday-input" maxLength={200000} value={input} onChange={e=>change(e.target.value)} placeholder={tool.sample}/><div className="everyday-actions"><button type="button" onClick={()=>change(tool.sample)}>Try sample</button><button type="button" onClick={()=>change('')}>Clear</button><button className="primary" type="button" disabled={busy} onClick={()=>void process()}>{busy?'Processing…':'Run tool'}</button></div></div>
   <div><label htmlFor="everyday-output">Result</label><textarea id="everyday-output" value={output} readOnly placeholder="Your result appears here"/><div className="everyday-actions"><button type="button" disabled={!done} onClick={()=>void copy()}>Copy result</button><button type="button" disabled={!done} onClick={download}>Download text</button></div></div>
  </div>
  {error&&<p role="alert" className="everyday-error">{error}</p>}<p role="status">{notice||(done?'Result ready.':'')}</p>
  {slug==='json-to-csv'&&<p className="everyday-privacy">CSV values are preserved. If your spreadsheet treats cells as formulas, import untrusted data as text.</p>}
  {slug==='jwt-decoder'&&<p className="everyday-privacy">Decoding does not verify authenticity. Do not use decoded claims as proof of identity or permission.</p>}
  <p className="everyday-privacy">Input and output are processed in this browser. Calculators provide estimates; check important results independently.</p>
 </section>;
}
