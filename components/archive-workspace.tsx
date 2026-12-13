'use client';

import {StudioGlyph} from '@/components/studio-glyph';
import {useEffect,useRef,useState} from 'react';
import {Archive,ArrowUp,ArrowDown,X,Download,FilePlus2,Folder,LockKeyhole} from 'lucide-react';
import Link from '@/components/browser-link';
import {archiveLimits,archiveTools,type ArchiveSlug} from '@/lib/archive-tools';
import type {ZipContents,ZipEntry} from '@/lib/local-archive';
import './archive-tools.css';

const fmt=(bytes:number)=>bytes>=1024*1024?(bytes/(1024*1024)).toFixed(1)+' MiB':bytes>=1024?(bytes/1024).toFixed(1)+' KiB':bytes+' bytes';
function saveFile(blob:Blob,name:string){
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3_000);
}
function whyNot(entry:ZipEntry){
 if(entry.directory)return 'Folder';
 if(entry.flags&0x2041)return 'Encrypted';
 if(entry.method!==0&&entry.method!==8)return 'Unsupported compression';
 if(entry.size>archiveLimits.single)return 'Over 32 MiB';
 return '';
}

export function ArchiveWorkspace({slug}:{slug:ArchiveSlug}){
 const t=archiveTools.find(t=>t.slug===slug)!;
 const browse=slug==='browse-zip',rename=slug==='batch-rename';
 const [files,setFiles]=useState<File[]>([]),[zip,setZip]=useState<ZipContents|null>(null),[busy,setBusy]=useState(false);
 const [error,setError]=useState(''),[status,setStatus]=useState(''),[prefix,setPrefix]=useState('document'),[start,setStart]=useState('1');
 const picker=useRef<HTMLInputElement>(null),revision=useRef(0);
 useEffect(()=>()=>{revision.current++;},[]);
 const [filter,setFilter]=useState('');
 const entries=zip?.entries.filter(entry=>entry.name.toLowerCase().includes(filter.trim().toLowerCase()))??[];
 function editList(index:number,by:number){
  const next=[...files];
  const [item]=next.splice(index,1);
  if(by)next.splice(index+by,0,item);
  setFiles(next);setError('');setStatus('');
 }
 const total=files.reduce((sum,f)=>sum+f.size,0);
 const seq=Number(start);
 const width=Math.max(2,String(seq+files.length-1).length);

 async function choose(list:File[]){
  if(!list.length||busy)return;
  const current=++revision.current;
  setError('');setStatus('');setZip(null);setFiles([]);setFilter('');
  if(browse){
   if(list.length!==1){setError('Choose one ZIP file.');return;}
   setBusy(true);
   try{
    const {inspectZip}=await import('@/lib/local-archive');
    const opened=await inspectZip(list[0]);
    if(current===revision.current){setZip(opened);setStatus(opened.entries.length+' entries found.');}
   }catch(e){if(current===revision.current)setError(e instanceof Error?e.message:'Could not open this ZIP.');}
   finally{if(current===revision.current)setBusy(false);}
  }else if(list.length>archiveLimits.entries||list.some(f=>f.size>archiveLimits.single)||list.reduce((n,f)=>n+f.size,0)>archiveLimits.input){
   setError('Choose 1–300 files, up to 32 MiB per file and 64 MiB total.');
  }else{
   setFiles(list);setStatus(list.length+' files ready.');
  }
 }

 async function run(entry?:ZipEntry){
  const current=++revision.current;setBusy(true);setError('');setStatus('');
  try{
   const {createZip,renameFiles,extractEntry}=await import('@/lib/local-archive');
   if(entry&&zip){
    const blob=await extractEntry(zip,entry);
    if(current===revision.current)saveFile(blob,entry.name.split('/').at(-1)!);
   }else{
    const batch=rename?renameFiles(files,prefix,seq):files.map(file=>({file,name:file.name}));
    const blob=await createZip(batch);
    if(current===revision.current)saveFile(blob,rename?'pdf-studio-renamed-files.zip':'pdf-studio-files.zip');
   }
   if(current===revision.current)setStatus('Download started.');
  }catch(e){if(current===revision.current)setError(e instanceof Error?e.message:'The file could not be prepared.');}
  finally{if(current===revision.current)setBusy(false);}
 }

 return <main className="archive-page">
  <Link href="/archives" className="archive-back">← ZIP and file tools</Link>
  <header className="archive-head"><div><p className="archive-kicker">PDF Studio / Files</p><StudioGlyph id={t.slug} category="archives" size={46}/><h1>{t.title}</h1><p>{t.description}</p></div><span><LockKeyhole size={16} aria-hidden="true"/> No uploads</span></header>
  <section className="archive-intake" aria-label={browse?'Choose ZIP':'Choose files'} aria-busy={busy} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void choose(Array.from(e.dataTransfer.files));}}>
   <input ref={picker} type="file" hidden accept={browse?'.zip,application/zip':undefined} multiple={!browse} onChange={e=>{void choose(Array.from(e.target.files??[]));e.target.value='';}}/>
   <button className="archive-pick" type="button" onClick={()=>picker.current?.click()} disabled={busy}><FilePlus2 size={24} aria-hidden="true"/><strong>{browse?(zip?'Choose another ZIP':'Choose ZIP'):(files.length?'Choose different files':'Choose files')}</strong></button>
   <p>{browse?'Drop one ZIP up to 64 MiB and 300 entries.':'Drop up to 300 files. 32 MiB per file and 64 MiB total.'}</p>
  </section>
  {files.length>0&&<section className="archive-panel" aria-label="Selected files">
   <div className="archive-panel-head"><h2>{files.length} {files.length===1?'file':'files'}</h2><p>{fmt(total)} total</p></div>
   {rename&&<fieldset className="archive-options"><legend>Naming options</legend>
    <label>Filename prefix<input value={prefix} onChange={e=>setPrefix(e.target.value)} maxLength={120} disabled={busy}/></label>
    <label>Start at<input type="number" min={1} max={999999} step={1} value={start} onChange={e=>setStart(e.target.value)} disabled={busy}/></label>
   </fieldset>}
   <ul className="archive-list">{files.map((file,i)=>{
    const dot=file.name.lastIndexOf('.'),ext=dot>0?file.name.slice(dot):'';
    return <li key={i}><Archive size={18} aria-hidden="true"/><div><strong>{file.name}</strong>{rename&&start&&seq>=1&&seq<=999999&&Number.isInteger(seq)&&<small>{prefix.trim()}-{String(seq+i).padStart(width,'0')}{ext}</small>}</div><span>{fmt(file.size)}</span>
     <div className="zip-order">
      <button type="button" aria-label={'Move file '+(i+1)+' up'} disabled={busy||i===0} onClick={()=>editList(i,-1)}><ArrowUp size={16}/></button>
      <button type="button" aria-label={'Move file '+(i+1)+' down'} disabled={busy||i===files.length-1} onClick={()=>editList(i,1)}><ArrowDown size={16}/></button>
      <button type="button" aria-label={'Remove file '+(i+1)} disabled={busy} onClick={()=>editList(i,0)}><X size={16}/></button>
     </div></li>;
   })}</ul>
   <button className="archive-primary" type="button" disabled={busy} onClick={()=>void run()}><Download size={18} aria-hidden="true"/>{busy?'Preparing…':rename?'Download renamed files':'Download ZIP'}</button>
  </section>}
  {zip&&<section className="archive-panel" aria-label="Archive contents">
   <div className="archive-panel-head"><h2>{zip.file.name}</h2><p>{zip.entries.length} entries</p></div>
   {!zip.entries.length&&<p>This ZIP is empty.</p>}
    {!!zip.entries.length&&<label className="zip-find">Find a file<input type="search" value={filter} placeholder="Name or folder" onChange={e=>setFilter(e.target.value)}/><span role="status">{entries.length} of {zip.entries.length}</span></label>}
   <ul className="archive-list">{entries.map(entry=>{
    const issue=whyNot(entry),Icon=entry.directory?Folder:Archive;
    return <li key={entry.name}><Icon size={18} aria-hidden="true"/><div><strong>{entry.name}</strong><small>{issue||fmt(entry.size)}</small></div>{!issue&&<button type="button" className="archive-secondary" disabled={busy} onClick={()=>void run(entry)} aria-label={'Download '+entry.name}><Download size={16} aria-hidden="true"/> Download</button>}</li>;
   })}</ul>
  </section>}
  {error&&<p className="archive-error" role="alert">{error}</p>}<p className="archive-status" role="status">{status}</p>
  <p className="archive-note">{browse?'Downloads individual files from standard ZIPs. Password-protected ZIPs, ZIP64 and multi-part ZIPs are not supported.':rename?'Original files are unchanged. Renamed copies go into a ZIP.':'Files are stored without compression; the ZIP can be slightly larger than their combined size.'}</p>
  <nav className="archive-related" aria-label="Related ZIP tools">{archiveTools.filter(x=>x.slug!==slug).map(x=><Link href={'/archives/'+x.slug} key={x.slug}>{x.title} →</Link>)}</nav>
 </main>;
}
