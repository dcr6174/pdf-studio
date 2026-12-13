'use client';

import {useEffect, useRef, useState, useSyncExternalStore} from 'react';
import {ClipboardCheck, Download, FileCheck2, ShieldCheck} from 'lucide-react';
import {attachmentRoles, applicationChecklist, applicationCheckCsv, blankApplicationRules, type AttachmentRole, type FileObservation, type RuleDraft} from '@/lib/application-upload-check';
import {downloadLocal} from '@/lib/download-local';
import './application-upload-workspace.css';

type Slots = Record<AttachmentRole,File | null>;
type CheckResults = ReturnType<typeof applicationChecklist>;
type Example = 'separate-limits' | 'pdf-page-limit';
const empty: Slots = {photo:null,signature:null,'supporting PDF':null};
const labels: Record<AttachmentRole,string> = {photo:'Photo',signature:'Signature','supporting PDF':'Supporting PDF'};
const captions: Record<Example,string> = {'separate-limits':'Try separate image limits','pdf-page-limit':'Try a PDF page limit'};
const subscribe = () => () => {};

function imageFixture(width: number, height: number, format: 'image/png' | 'image/jpeg', signature: boolean) {
  return new Promise<File>((resolve,reject)=>{
    const canvas = document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d');
    if(!ctx){reject(Error('Could not draw the sample image.'));return;}
    ctx.fillStyle='#f1f5f8';ctx.fillRect(0,0,width,height);
    ctx.strokeStyle='#29364d';ctx.lineWidth=3;
    ctx.beginPath();
    if(signature){
      ctx.moveTo(20,height*.7);ctx.quadraticCurveTo(50,12,57,height*.74);ctx.bezierCurveTo(78,25,108,height-9,138,35);ctx.lineTo(width*.85,height*.64);
    } else {
      ctx.arc(width*.5,height*.36,width*.19,0,2*Math.PI);
      ctx.moveTo(width*.13,height*.85);ctx.quadraticCurveTo(width*.5,height*.53,width*.87,height*.85);
    }
    ctx.stroke();
    canvas.toBlob(blob=>{
      canvas.width=0;canvas.height=0;
      if(!blob){reject(Error('Could not create the sample attachment.'));return;}
      const ext=format==='image/png'?'png':'jpg';
      resolve(new File([blob],(signature?'sample-signature.':'sample-photo.')+ext,{type:format}));
    },format,.86);
  });
}
async function applicationExample(example: Example) {
  const [photo,signature]=await Promise.all([
    imageFixture(400,500,'image/jpeg',false),
    imageFixture(example==='separate-limits'?270:250,100,'image/png',true),
  ]);
  const draft=blankApplicationRules();
  Object.assign(draft.photo,{formats:'JPEG',width:'400',height:'500',maxBytes:'204800'});
  Object.assign(draft.signature,{formats:'PNG',width:'250',height:'100',maxBytes:'45056'});
  const slots: Slots={photo,signature,'supporting PDF':null};
  if(example==='pdf-page-limit'){
    const {PDFDocument}=await import('pdf-lib');
    const pdf=await PDFDocument.create(); pdf.addPage();pdf.addPage();
    slots['supporting PDF']=new File([new Uint8Array(await pdf.save())],'two-pages.pdf',{type:'application/pdf'});
    Object.assign(draft['supporting PDF'],{required:true,maxBytes:'250000',maxPages:'1'});
  }
  return {draft,slots};
}

export function ApplicationUploadWorkspace({title,description}: {title:string;description:string}) {
  const [rules,setRules]=useState(blankApplicationRules);
  const [files,setFiles]=useState<Slots>(empty);
  const [result,setResult]=useState<CheckResults|null>(null);
  const [busy,setBusy]=useState('');
  const [error,setError]=useState('');
  const [status,setStatus]=useState('');
  const [confirm,setConfirm]=useState<Example | 'clear' | null>(null);
  const [changed,setChanged]=useState(false);
  const current=useRef<AbortController|null>(null);
  const review=useRef<HTMLElement>(null);
  const hydrated=useSyncExternalStore(subscribe,()=>true,()=>false);
  useEffect(()=>()=>current.current?.abort(),[]);
  const filled=attachmentRoles.filter(role=>!!files[role]).length;
  function invalidate() {setChanged(true);setResult(null);setStatus('');setError('');}
  function changeRule(role:AttachmentRole, field:keyof RuleDraft, value:string|boolean) {
    invalidate();
    setRules(existing=>({...existing,[role]:{...existing[role],[field]:value}}));
  }
  function changeFile(role:AttachmentRole,file:File|null) {
    invalidate();setFiles(existing=>({...existing,[role]:file}));
  }
  async function run(message:string,work:(signal:AbortSignal)=>Promise<void>) {
    if(current.current)return;
    const controller=new AbortController();
    current.current=controller;
    setStatus('');setError('');setBusy(message);
    try{await work(controller.signal);}catch(e){if(!controller.signal.aborted)setError(e instanceof Error?e.message:'Could not check the attachments.');}
    finally{if(current.current===controller){current.current=null;setBusy('');}}
  }
  async function runCheck(selected:Slots,selectedRules:typeof rules,signal:AbortSignal) {
    const observations:Record<AttachmentRole,FileObservation|null>={photo:null,signature:null,'supporting PDF':null};
    applicationChecklist(selectedRules,observations);
    let inspectApplicationFile: typeof import('@/lib/application-upload-inspection-client')['inspectApplicationFile']|undefined;
    for(const role of attachmentRoles){
      const file=selected[role];
      if(!file)continue;
      signal.throwIfAborted();
      inspectApplicationFile??=(await import('@/lib/application-upload-inspection-client')).inspectApplicationFile;
      try{observations[role]=await inspectApplicationFile(file,signal);}
      catch(e){signal.throwIfAborted();observations[role]={bytes:file.size,issue:e instanceof Error?e.message:'Unable to check this file.'};}
    }
    signal.throwIfAborted();
    return applicationChecklist(selectedRules,observations);
  }
  function showResult(next:CheckResults){
    setResult(next);
    setStatus(next.some(row=>row.status==='needs attention')?'Review the flagged slots.':next.some(row=>row.observed)?'The selected files meet the rules you entered.':'No files selected.');
    requestAnimationFrame(()=>review.current?.focus());
  }
  function startCheck(){
    void run('Checking attachments…',async signal=>showResult(await runCheck(files,rules,signal)));
  }
  function loadExample(example:Example) {
    void run('Preparing examples…',async signal=>{
      const {draft,slots}=await applicationExample(example);
      signal.throwIfAborted();
      setBusy('Checking sample attachments…');
      const next=await runCheck(slots,draft,signal);
      signal.throwIfAborted();
      setRules(draft);setFiles(slots);setChanged(true);showResult(next);
    });
  }
  function replace(action:Example | 'clear'){
    if(changed){setConfirm(action);return;}
    if(action!=='clear')loadExample(action);
  }
  function acceptReplace(){
    if(!confirm)return;
    const action=confirm;setConfirm(null);
    if(action==='clear'){setRules(blankApplicationRules());setFiles(empty);setResult(null);setError('');setStatus('Checklist cleared.');setChanged(false);}
    else loadExample(action);
  }
  async function download(){
    if(!result)return;
    try{setStatus(await downloadLocal(new Blob(['\uFEFF',applicationCheckCsv(result)],{type:'text/csv;charset=utf-8'}),'application-upload-check-pdf-studio.csv'));}
    catch{setError('Could not download the checklist. Retry the download.');}
  }
  return <section className="appcheck">
    <header className="appcheck-hero"><ClipboardCheck size={32} aria-hidden="true"/><div><h1>{title}</h1><p>{description}</p></div></header>
    <div className="appcheck-grid">
      <div className="appcheck-editor">
        <fieldset className="appcheck-fields" disabled={!hydrated||!!busy||!!confirm}>
          <p className="appcheck-intro">Choose your files, add the limits from your form, then select <strong>Check attachments</strong>.</p>
          <div className="appcheck-actions">{Object.entries(captions).map(([key,label])=><button type="button" key={key} onClick={()=>replace(key as Example)}>{label}</button>)}</div>
          {attachmentRoles.map((role,i)=><section className="appcheck-role" key={role} aria-label={labels[role]}>
            <h2>{i+1}. {labels[role]}</h2>
            <label className="appcheck-file"><span>{files[role]?'Replace':'Choose'} {labels[role].toLowerCase()}</span><input type="file" onClick={e=>{e.currentTarget.value='';}} accept={role==='supporting PDF'?'.pdf,application/pdf':'.png,.jpg,.jpeg,image/png,image/jpeg'} onChange={e=>changeFile(role,e.target.files?.[0]??null)}/></label>
            {files[role]&&<div className="appcheck-selected"><span>{files[role].name}</span><button type="button" aria-label={'Remove '+labels[role].toLowerCase()} onClick={()=>changeFile(role,null)}>Remove</button></div>}
            <details>
              <summary>Rules for {labels[role].toLowerCase()}</summary>
              <div className="appcheck-rule-grid">
                <label className="appcheck-required"><input type="checkbox" checked={rules[role].required} onChange={e=>changeRule(role,'required',e.target.checked)}/>Required attachment</label>
                {role!=='supporting PDF'&&<label>Allowed format<select value={rules[role].formats} onChange={e=>changeRule(role,'formats',e.target.value)}><option>JPEG or PNG</option><option>JPEG</option><option>PNG</option></select></label>}
                <label>Maximum file size (bytes)<input value={rules[role].maxBytes} inputMode="numeric" maxLength={10} placeholder="No rule entered" onChange={e=>changeRule(role,'maxBytes',e.target.value)}/><small>For example, 100 KiB is 102,400 bytes.</small></label>
                {role==='supporting PDF'?<label>Maximum pages<input value={rules[role].maxPages} inputMode="numeric" maxLength={6} placeholder="No limit entered" onChange={e=>changeRule(role,'maxPages',e.target.value)}/></label>:<>
                  <label>Exact width (px)<input value={rules[role].width} inputMode="numeric" maxLength={6} placeholder="No rule entered" onChange={e=>changeRule(role,'width',e.target.value)}/></label>
                  <label>Exact height (px)<input value={rules[role].height} inputMode="numeric" maxLength={6} placeholder="No rule entered" onChange={e=>changeRule(role,'height',e.target.value)}/></label>
                </>}
              </div>
            </details>
          </section>)}
          <div className="appcheck-actions"><button type="button" className="appcheck-primary" onClick={startCheck}><FileCheck2 size={18} aria-hidden="true"/>Check attachments</button><button type="button" disabled={!changed} onClick={()=>replace('clear')}>Clear</button></div>
        </fieldset>
        {error&&<p className="appcheck-error" role="alert">{error}</p>}
        {confirm&&<div className="appcheck-confirm" role="group" aria-label="Confirm replacing attachments">
          <p>{confirm==='clear'?'Clear the selected files and rules?':'Replace the selected files and rules with sample attachments?'}</p>
          <button type="button" onClick={acceptReplace}>{confirm==='clear'?'Clear checklist':'Replace with sample'}</button><button type="button" onClick={()=>setConfirm(null)}>Keep editing</button>
        </div>}
      </div>
      <aside className="appcheck-review" ref={review} tabIndex={-1} aria-labelledby="appcheck-review-title">
        <h2 id="appcheck-review-title">Checklist results</h2>
        <p>{filled} of 3 attachment slots filled.</p>
        {result&&<ul className="appcheck-result">{result.map(row=><li key={row.role}>
          <strong>{labels[row.role]}</strong>
          <span className="appcheck-badge" data-status={row.status}>{row.status[0].toUpperCase()+row.status.slice(1)}</span>
          {row.observed&&<small>{[row.observed.format,row.observed.bytes+' bytes',row.observed.width&&row.observed.height?row.observed.width+' × '+row.observed.height+' px':null,row.observed.pages?row.observed.pages+' pages':null].filter(Boolean).join(' · ')}</small>}
          {row.reasons.length>0&&<ul>{row.reasons.map(reason=><li key={reason}>{reason}</li>)}</ul>}
        </li>)}</ul>}
        {busy&&<button type="button" onClick={()=>{current.current?.abort();setStatus('Check cancelled. Your files and rules are unchanged.');}}>Cancel check</button>}
        {result&&<button type="button" onClick={()=>void download()}><Download size={17} aria-hidden="true"/>Download checklist CSV</button>}
        <p role="status">{busy||status}</p>
        <p><ShieldCheck size={17} aria-hidden="true"/>Files are checked on this device.</p>
        <p>Use the limits from your form. This checks file headers, stored image dimensions, bytes and readable PDF pages up to 16 MiB per file. It does not check image content, orientation on display or portal acceptance.</p>
      </aside>
    </div>
  </section>;
}
