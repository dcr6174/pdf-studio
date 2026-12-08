'use client';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import Link from '@/components/browser-link';
import {Search,UploadCloud,X,FileText} from 'lucide-react';
import {tools,type Tool} from '@/lib/tools';
import {pdfHref} from '@/lib/home-catalog';
import {toolIcons} from '@/lib/tool-icons';
import {searchToolsDetailed} from '@/lib/tool-search';
import {activateHandoff,HANDOFF_READY,handoffForPath,notifyHandoffReady,putHandoff,takeHandoff} from '@/lib/file-handoff';
import {filesFromClipboard,isEditableTarget} from '@/lib/paste';

const dropActions=['compress','split','merge','rotate','sign','edit','word','jpg','organize','numbers','encrypt','ocr'];
export function HomePdfIntake({onNavigate}:{onNavigate:(id:string)=>void}) {
 const fileInput=useRef<HTMLInputElement>(null);
 const [file,setFile]=useState<File|null>(null),[drag,setDrag]=useState(false),[dropError,setDropError]=useState('');
 const [toolQuery,setToolQuery]=useState('');
 const transferRef=useRef({choice:0});
 const pick=useCallback((list:FileList|File[]|null)=>{const f=list?.[0];if(!f)return;if(!/\.pdf$/i.test(f.name)&&f.type!=='application/pdf'){setDropError('That is not a PDF. Choose a .pdf file.');return;}transferRef.current.choice++;setDropError('');setFile(f);},[]);
 useEffect(()=>{
  const paste=(e:ClipboardEvent)=>{
   if(e.defaultPrevented||isEditableTarget(e.target)||(e.target instanceof Element&&e.target.closest('[role=dialog]')))return;
   const pdf=filesFromClipboard(e.clipboardData).find(f=>/\.pdf$/i.test(f.name)||f.type==='application/pdf');
   if(!pdf)return;
   e.preventDefault();pick([pdf]);
  };
  document.addEventListener('paste',paste,true);
  return()=>document.removeEventListener('paste',paste,true);
 },[pick]);
 const sendFile=async(t:Tool)=>{
  const transfer=transferRef.current;
  const choice=++transfer.choice;
  try{
   if(file){
    const ticket=await putHandoff(file,pdfHref(t));
    if(choice!==transfer.choice)return;
    activateHandoff(ticket);
   }
  }catch{/* the tool will ask for the file */}
  if(choice===transfer.choice){onNavigate(t.id);notifyHandoffReady();}
 };
 const sendTo=(e:React.MouseEvent<HTMLAnchorElement>,t:Tool)=>{if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();void sendFile(t);};
 useEffect(()=>{
  const transfer=transferRef.current;
  let active=true;
  const receive=()=>{
   if(window.location.pathname!=='/')return;
   const ticket=handoffForPath('/');
   const choice=transfer.choice;
   if(ticket)void takeHandoff(ticket).then(staged=>{if(active&&choice===transfer.choice&&staged)setFile(staged);}).catch(()=>undefined);
  };
  receive();
  window.addEventListener(HANDOFF_READY,receive);
  return()=>{active=false;transfer.choice++;window.removeEventListener(HANDOFF_READY,receive);};
 },[]);
 const toolResults=useMemo(()=>toolQuery.trim()?searchToolsDetailed(toolQuery).tools.filter(t=>!dropActions.includes(t.id)):[],[toolQuery]);
 return <div className={'hx-drop'+(drag?' is-drag':'')+(file?' has-file':'')} onDragOver={e=>{e.preventDefault();setDrag(true);}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();e.stopPropagation();setDrag(false);pick(e.dataTransfer.files);}}>
    <input ref={fileInput} type="file" accept=".pdf,application/pdf" hidden onChange={e=>{pick(e.target.files);e.target.value='';}}/>
    {!file?<>
     <span className="hx-drop-icon" aria-hidden="true"><UploadCloud size={26}/></span>
     <span className="upload-copy"><b>Start with a PDF</b>
     <span className="hx-drop-sub">Drop or paste a file to choose your next step.</span></span>
     <button type="button" className="hx-choose-pdf" onClick={()=>fileInput.current?.click()}>Choose PDF</button>
    </>:<>
     <div className="hx-file"><span className="hx-drop-icon" aria-hidden="true"><FileText size={22}/></span><span className="hx-file-name"><b title={file.name}>{file.name}</b><span>{file.size>=1048576?(file.size/1048576).toFixed(1)+' MB':Math.max(1,Math.round(file.size/1024))+' KB'}</span></span><button type="button" className="hx-file-x" aria-label="Remove this file" onClick={()=>{transferRef.current.choice++;setFile(null);setToolQuery('');}}><X size={18}/></button></div>
     <span className="hx-drop-sub">What would you like to do?</span>
     <div className="hx-actions">{dropActions.map(id=>{const t=tools.find(t=>t.id===id);if(!t)return null;const Icon=toolIcons[t.id]??FileText;return <Link key={id} href={pdfHref(t)} onClick={e=>void sendTo(e,t)}><Icon size={18} aria-hidden="true"/>{t.name}</Link>;})}</div>
     <div className="hx-toolfind"><Search size={16} aria-hidden="true"/><input value={toolQuery} onChange={e=>setToolQuery(e.target.value)} placeholder="Find another tool…" aria-label="Find another tool for this file" onKeyDown={e=>{if(e.key==='Enter'&&toolResults.length){e.preventDefault();void sendFile(toolResults[0]);}}}/></div>
     {toolQuery.trim()!==''&&<div className="hx-toolfind-results">{toolResults.slice(0,6).map(t=>{const Icon=toolIcons[t.id]??FileText;return <Link key={t.id} href={pdfHref(t)} onClick={e=>void sendTo(e,t)}><Icon size={16} aria-hidden="true"/>{t.name}</Link>;})}{!toolResults.length&&<span className="hx-toolfind-empty">No tools found.</span>}</div>}
    </>}

    {dropError&&<span className="hx-drop-error" role="alert">{dropError}</span>}
   </div>;
}
