'use client';
import {useEffect,useRef,useState} from 'react';
import {folderExamples,inspectFolder,MAX_FOLDER_FILES,type FolderMetadata} from '@/lib/folder-inspector';

type Report=ReturnType<typeof inspectFolder>;
const display=(value:number)=>value.toLocaleString('en-IN');
const byteText=(value:number)=>display(value)+' '+(value===1?'byte':'bytes');
const shown=20;
function Groups({title,rows,type}:{title:string;rows:Report['folders'];type:'folder'|'extension'}){
 const [all,setAll]=useState(false);
 const count=all?Math.min(rows.length,100):shown;
 return <section className="folder-panel">
  <h3>{title}</h3>
  <ul>{rows.slice(0,count).map(row=><li key={row.name}><bdi>{row.name==='/'?'Directly inside':row.name||'No extension'}</bdi><span>{display(row.files)} {row.files===1?'file':'files'} · {byteText(row.bytes)}</span></li>)}</ul>
  {rows.length>count&&<p>Showing {count} of {display(rows.length)} {type==='folder'?'groups':'extensions'}. The report includes every group.</p>}
  {rows.length>shown&&<button className="everyday-button" type="button" onClick={()=>setAll(!all)}>{all?'Show fewer':'Show up to 100'}</button>}
 </section>;
}
export function FolderInspector(){
 const picker=useRef<HTMLInputElement>(null);
 const [supported,setSupported]=useState<boolean|null>(null),[report,setReport]=useState<Report|null>(null),[error,setError]=useState(''),[status,setStatus]=useState(''),[version,setVersion]=useState(0);
 useEffect(()=>{const input=picker.current;if(input){const canPick='webkitdirectory' in input;input.toggleAttribute('webkitdirectory',canPick);setSupported(canPick);}},[]);
 function run(entries:ArrayLike<FolderMetadata>,sample=false){
  setError('');setStatus('');setReport(null);
  try{const next=inspectFolder(entries);setVersion(n=>n+1);setReport(next);setStatus((sample?'Example ready: ':'Folder inspected: ')+display(next.files)+(next.files===1?' file.':' files.'));}
  catch(e){setError(e instanceof Error?e.message:'Could not inspect this selection.');}
 }
 function download(){
  if(!report)return;
  const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)+'\n'],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='pdf-studio-folder-report.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);setStatus('Report download started.');
 }
 return <section aria-labelledby="folder-select-title">
  <div className="folder-panel">
   <h2 id="folder-select-title">Choose a folder to inspect</h2>
   <p id="folder-picker-help">Up to {display(MAX_FOLDER_FILES)} files. This reads names and sizes only, never the contents. Empty folders and files withheld by the browser do not appear.</p>
   <div className="folder-buttons">
    <input ref={picker} type="file" hidden aria-label="Choose a folder" onChange={e=>{const input=e.currentTarget;if(input.files)run(input.files);input.value='';}}/>
    <button className="everyday-button everyday-run" type="button" aria-describedby="folder-picker-help" disabled={supported!==true} onClick={()=>picker.current?.click()}>Choose folder</button>
    <button className="everyday-button" type="button" disabled={supported===null} onClick={()=>run(folderExamples[0].entries,true)}>Try a sample</button>
    {report&&<button className="everyday-button" type="button" onClick={()=>{setReport(null);setError('');setStatus('Report cleared.');}}>Clear</button>}
   </div>
   {supported===false&&<p role="status">Folder picking is unavailable here. Try a current desktop browser if your phone, file provider or in-app browser cannot choose a folder. The sample still works.</p>}
   {error&&<p role="alert">{error}</p>}
   <p role="status">{status}</p>
  </div>
  {report&&<section className="folder-results" aria-labelledby="folder-results-title">
   <div className="folder-panel">
    <h2 id="folder-results-title"><bdi>{report.root}</bdi></h2>
    <p><strong>{display(report.files)}</strong> {report.files===1?'file':'files'} · <strong>{byteText(report.totalBytes)}</strong></p>
    <p>Downloads a JSON report with folder and extension totals and the 10 largest relative file paths. Review names before sharing.</p>
    <button className="everyday-button" type="button" onClick={download}>Download report</button>
   </div>
   <div className="folder-grid" key={version}><Groups title="Top-level folders" rows={report.folders} type="folder"/><Groups title="File extensions" rows={report.extensions} type="extension"/></div>
   <section className="folder-panel"><h3>Largest files</h3><ul>{report.largest.map(file=><li key={file.path}><bdi>{file.path}</bdi><span>{byteText(file.bytes)}</span></li>)}</ul></section>
  </section>}
 </section>;
}
