'use client';
import {useRef,useState} from 'react';
import {auditFilenames,filenameGuides,maxNameInput,maxNames} from '@/lib/filename-collision-audit';
const first=30;

export function FilenameAuditWorkspace(){
 const picker=useRef<HTMLInputElement>(null);
 const [input,setInput]=useState(''),[error,setError]=useState(''),[status,setStatus]=useState(''),[result,setResult]=useState<ReturnType<typeof auditFilenames>|null>(null);
 function change(value:string){setInput(value);setResult(null);setError('');setStatus('');}
 function run(value:string){
  setResult(null);setStatus('');setError('');
  try{const next=auditFilenames(value);setResult(next);setStatus('Audit finished: '+next.checked+' names checked.');}
  catch(e){setError(e instanceof Error?e.message:'Could not check these names.');}
 }
 function download(){
  if(!result)return;
  const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)+'\n'],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='pdf-studio-filename-audit.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setStatus('Report download started.');
 }
 return <section aria-labelledby="filename-input-heading">
  <form className="filename-panel" onSubmit={e=>{e.preventDefault();run(input);}}>
   <h2 id="filename-input-heading">Enter filenames or choose files</h2>
   <p id="filename-input-help">One filename per line. Include the extension, leave out folders and use up to 5,000 names. Choosing files reads only their names.</p>
   <label htmlFor="filename-input">Filenames</label>
   <textarea id="filename-input" value={input} maxLength={maxNameInput} aria-describedby="filename-input-help" spellCheck={false} autoCapitalize="off" autoCorrect="off" onChange={e=>change(e.target.value)}/>
   <input type="file" hidden multiple ref={picker} onChange={e=>{
    const control=e.currentTarget,files=control.files;
    if(files?.length){
     if(files.length>maxNames){change('');setError('Choose up to 5,000 files.');}
     else if(Array.from(files).some(file=>/[\n\r]/.test(file.name))){change('');setError('A selected name contains a line break. Remove that file from the selection to continue.');}
     else{const names=Array.from(files,file=>file.name).join('\n');if(names.length>maxNameInput){change('');setError('The selected names exceed 250,000 characters.');}else change(names);}
    }
    control.value='';
   }}/>
   <div className="filename-actions">
    <button type="button" onClick={()=>picker.current?.click()}>Choose files</button>
    <button type="button" onClick={()=>{const value=filenameGuides[1].source;change(value);run(value);}}>Try sample</button>
    <button type="button" disabled={!input&&!result&&!error} onClick={()=>change('')}>Clear</button>
    <button className="filename-primary" type="submit" disabled={!input}>Audit filenames</button>
   </div>
   {error&&<p role="alert">{error}</p>}
   <p role="status">{status}</p>
  </form>
  {result&&<div className="filename-panel">
   <h2>Audit results</h2>
   <p>{result.checked} names checked · {result.collisions.length} collision {result.collisions.length===1?"group":"groups"} · {result.warnings.length} names with warnings</p>
   <p>{!result.collisions.length&&!result.warnings.length?'No issues found under these rules. ':''}Other apps, drives and file systems can apply different rules. Nothing is renamed or deleted.</p>
   {result.collisions.length>0&&<><h3>Potential collisions</h3><ol>{result.collisions.slice(0,first).map(group=><li key={group.key}><bdi>{group.key}</bdi>: {group.members.slice(0,8).map(entry=><span key={entry.line}> <bdi>{JSON.stringify(entry.name)}</bdi> (line {entry.line})</span>)}{group.members.length>8&&' and '+(group.members.length-8)+' more'}</li>)}</ol></>}
   {result.warnings.length>0&&<><h3>Names to review</h3><ul>{result.warnings.slice(0,first).map(entry=><li key={entry.line}><bdi>{JSON.stringify(entry.name)}</bdi> (line {entry.line}): {entry.reasons.join(' ')}</li>)}</ul></>}
   {(result.collisions.length>first||result.warnings.length>first||result.collisions.some(group=>group.members.length>8))&&<p>Preview is limited. Download the full report to see every result.</p>}
   <p>The JSON report contains filenames. Review it before sharing.</p>
   <button type="button" onClick={download}>Download report</button>
  </div>}
 </section>;
}
