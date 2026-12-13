'use client';
import { useEffect,useMemo,useRef,useState,useSyncExternalStore } from 'react';
import { Captions,Download,FilePlus2,Play,ShieldCheck,Undo2,Redo2 } from 'lucide-react';
import { downloadLocal } from '@/lib/download-local';
import {
  captionPreview,captionStamp,captionWarnings,newCaptionHistory,editCaption as validateCaption,
  EDITOR_MAX_CUES,EDITOR_MAX_SRT_BYTES,EDITOR_MAX_TEXT,EDITOR_MAX_TIME,EDITOR_PREVIEW_MAX_BYTES,
  goBackCaptionEdit,goForwardCaptionEdit,localPreviewType,makeCaptionSrt,orderCaptionProject,
  parseCaptionTime,readCaptionProject,recordCaptionEdit,type TimedCaption,
} from '@/lib/timed-caption-editor';
import { timedCaptionExamples } from '@/lib/timed-caption-examples';
import './timed-caption-workspace.css';

type Example=keyof typeof timedCaptionExamples;
type Replace={kind:'sample';example:Example}|{kind:'file';file:File}|{kind:'clear'};
const subscribe=()=>()=>{};
const fresh={id:0,start:'00:00:00,000',end:'00:00:02,000',body:'',positioning:''};
const pageSize=24;
const errText=(e:unknown)=>e instanceof Error?e.message:'That action did not complete. Try again.';

export function TimedCaptionWorkspace({title,description}:{title:string;description:string}) {
  const [history,setHistory]=useState(newCaptionHistory);
  const [draft,setDraft]=useState(fresh);
  const [dirty,setDirty]=useState(false);
  const [pos,setPos]=useState(0);
  const [seek,setSeek]=useState('00:00:00,000');
  const [duration,setDuration]=useState<number|undefined>();
  const [video,setVideo]=useState<{url:string}|null>(null);
  const [busy,setBusy]=useState('');
  const [warning,setWarning]=useState('');
  const [error,setError]=useState('');
  const [status,setStatus]=useState('');
  const [confirmation,setConfirmation]=useState<Replace|null>(null);
  const [page,setPage]=useState(0);
  const player=useRef<HTMLVideoElement>(null);
  const captionInput=useRef<HTMLTextAreaElement>(null);
  const active=useRef<AbortController|null>(null);
  const videoUrl=useRef<string|null>(null);
  const nextId=useRef(1);
  const hydrated=useSyncExternalStore(subscribe,()=>true,()=>false);
  useEffect(()=>()=>{active.current?.abort();if(videoUrl.current)URL.revokeObjectURL(videoUrl.current);},[]);
  const rows=useMemo(()=>orderCaptionProject(history.current),[history]);
  const warnings=useMemo(()=>captionWarnings(rows,duration),[rows,duration]);
  const activeText=useMemo(()=>captionPreview(rows,pos),[rows,pos]);
  const pageCount=Math.max(1,Math.ceil(rows.length/pageSize));
  const currentPage=Math.min(page,pageCount-1);
  const at=(ms:number)=>{const clean=Math.max(0,Math.min(EDITOR_MAX_TIME,Math.round(ms)));setPos(clean);setSeek(captionStamp(clean));};
  const jump=(ms:number)=>{
    if(player.current&&duration!==undefined)player.current.currentTime=Math.min(ms,duration)/1000;
    at(duration===undefined?ms:Math.min(ms,duration));
  };
  function replaceVideo(blob:Blob|null){
    if(videoUrl.current)URL.revokeObjectURL(videoUrl.current);
    const u=blob?URL.createObjectURL(blob):null;
    videoUrl.current=u;setVideo(u?{url:u}:null);setDuration(undefined);setWarning('');at(0);
  }
  async function perform(label:string,run:(signal:AbortSignal)=>Promise<void>) {
    if(active.current)return;
    const controller=new AbortController();active.current=controller;
    setError('');setStatus('');setBusy(label);
    try{await run(controller.signal);}catch(e){if(!controller.signal.aborted)setError(errText(e));}
    finally{if(active.current===controller){active.current=null;setBusy('');}}
  }
  function startNew(ms=0) {
    const start=Math.min(ms,EDITOR_MAX_TIME-1);
    setDraft({...fresh,start:captionStamp(start),end:captionStamp(Math.min(start+2000,EDITOR_MAX_TIME))});
    setDirty(false);
  }
  function setProject(rows:TimedCaption[]){
    setHistory(newCaptionHistory(rows));nextId.current=rows.reduce((m,x)=>Math.max(m,x.id),0)+1;
    setPage(0);startNew();
  }
  async function openFile(file:File,signal:AbortSignal){
    if(file.size>EDITOR_MAX_SRT_BYTES)throw Error('Choose a UTF-8 SRT file up to 1 MiB.');
    let raw:string;
    try{raw=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());}
    catch{throw Error('This file is not readable UTF-8. Save it as UTF-8 SRT and try again.');}
    signal.throwIfAborted();
    const imported=readCaptionProject(raw);
    setProject(imported);setStatus('Opened '+imported.length+' captions.');
  }
  function replace(action:Replace){
    const changed=dirty||history.current.length>0||history.past.length>0;
    if(changed){setConfirmation(action);return;}
    apply(action);
  }
  function apply(action:Replace){
    setConfirmation(null);
    if(action.kind==='clear'){setProject([]);replaceVideo(null);setError('');setStatus('Editor cleared.');return;}
    if(action.kind==='file'){void perform('Reading SRT…',signal=>openFile(action.file,signal));return;}
    void perform('Opening example…',async signal=>{
      const sample=timedCaptionExamples[action.example];
      const rows=readCaptionProject(sample.source);
      const response='video' in sample?await fetch(sample.video,{signal,credentials:'same-origin'}):null;
      if(response&&!response.ok)throw Error('The example video is unavailable. Try again or use a local clip.');
      const clip=response?await response.blob():null;
      signal.throwIfAborted();
      if(clip&&!localPreviewType(new Uint8Array(await clip.slice(0,4096).arrayBuffer())))throw Error('The example video could not be opened.');
      signal.throwIfAborted();replaceVideo(clip);setProject(rows);
      setStatus('Example ready. Select a caption to edit or add one.');
    });
  }
  function loadVideo(file:File){
    void perform('Opening local video…',async signal=>{
      if(file.size>EDITOR_PREVIEW_MAX_BYTES)throw Error('Choose a video up to 100 MiB.');
      const kind=localPreviewType(new Uint8Array(await file.slice(0,4096).arrayBuffer()));
      signal.throwIfAborted();
      if(!kind)throw Error('Choose a supported local MP4 or WebM video. Playlists are not supported.');
      replaceVideo(file.slice(0,file.size,kind));setStatus('Local video opened for preview.');
    });
  }
  function select(row:TimedCaption) {
    if(dirty&&!window.confirm('Discard unsaved changes to this cue?'))return;
    setDraft({id:row.id,start:captionStamp(row.start),end:captionStamp(row.end),body:row.body,positioning:row.positioning});
    setDirty(false);setError('');jump(row.start);requestAnimationFrame(()=>captionInput.current?.focus());
  }
  function saveCue(){
    try{
      if(!draft.id&&rows.length>=EDITOR_MAX_CUES)throw Error('The editor supports up to 800 cues.');
      const cue=validateCaption(draft.id||nextId.current,draft,draft.positioning);
      if(!draft.id)nextId.current++;
      const updated=draft.id?rows.map(row=>row.id===cue.id?cue:row):[...rows,cue];
      setHistory(h=>recordCaptionEdit(h,updated));setPage(Math.floor(orderCaptionProject(updated).findIndex(row=>row.id===cue.id)/pageSize));
      setDraft({id:cue.id,start:captionStamp(cue.start),end:captionStamp(cue.end),body:cue.body,positioning:cue.positioning});
      setDirty(false);setError('');setStatus('Caption saved.');
    }catch(e){setError(errText(e));}
  }
  function removeCue(){
    if(dirty&&!window.confirm('Remove this cue and discard its unsaved changes?'))return;
    setHistory(h=>recordCaptionEdit(h,h.current.filter(row=>row.id!==draft.id)));
    startNew(pos);setError('');setStatus('Caption removed. Use Undo to restore it.');
  }
  function replay(redone:boolean){
    if(dirty&&!window.confirm('Discard the unsaved changes to this cue?'))return;
    setHistory(redone?goForwardCaptionEdit:goBackCaptionEdit);startNew();setError('');setStatus(redone?'Change redone.':'Change undone.');
  }
  function amend(key:'start'|'end'|'body',value:string){setDirty(true);setDraft(d=>({...d,[key]:value}));}
  function goToPosition(){try{jump(parseCaptionTime(seek));setError('');}catch(e){setError(errText(e));}}
  async function saveFile(){
    if(dirty){setError('Save or discard your current cue changes before downloading.');return;}
    try{
      const out=makeCaptionSrt(rows);
      setStatus(await downloadLocal(new Blob([out],{type:'application/x-subrip;charset=utf-8'}),'captions-pdf-studio.srt'));
      setError('');
    }catch(e){setError(errText(e));}
  }
  const locked=!hydrated||!!busy||!!confirmation;
  return <section className="tc-editor">
    <div className="tc-hero"><span className="tc-icon"><Captions size={25} aria-hidden="true"/></span><div><h1>{title}</h1><p>{description}</p></div></div>
    <div className="tc-toolbar" aria-label="Project options">
      <label className="tc-file"><FilePlus2 size={16} aria-hidden="true"/>Open SRT<input type="file" accept=".srt,text/plain" disabled={locked} onClick={e=>{e.currentTarget.value='';}} onChange={e=>{const file=e.target.files?.[0];if(file)replace({kind:'file',file});}}/></label>
      <button type="button" disabled={locked} onClick={()=>replace({kind:'sample',example:'subtitle-proof'})}>Try a bilingual SRT</button>
      <button type="button" disabled={locked} onClick={()=>replace({kind:'sample',example:'video-cue'})}>Try adding a cue to a video</button>
      <button type="button" disabled={locked||(!rows.length&&!history.past.length&&!dirty&&!video)} onClick={()=>replace({kind:'clear'})}>Clear project</button>
    </div>
    {confirmation&&<div className="tc-confirm" role="group" aria-label="Confirm replacing project">
      <p>{confirmation.kind==='clear'?'Clear this editor? Download your SRT first if you need a copy.':'Replace the current captions? Download your SRT first if you need a copy.'}</p>
      <button type="button" onClick={()=>apply(confirmation)}>{confirmation.kind==='clear'?'Clear editor':'Replace captions'}</button>
      <button type="button" onClick={()=>setConfirmation(null)}>Keep editing</button>
    </div>}
    <div className="tc-status">
      <p role="status">{busy||status}</p>{error&&<p role="alert">{error}</p>}
      {busy&&<button type="button" onClick={()=>{active.current?.abort();setStatus('Action cancelled.');}}>Cancel loading</button>}
    </div>
    <div className="tc-grid">
      <div className="tc-card tc-preview" aria-labelledby="tc-preview-title">
        <h2 id="tc-preview-title"><Play size={17} aria-hidden="true"/>Preview and playhead</h2>
        <div className="tc-small-row">
          <label className="tc-file">{video?'Replace video':'Add a local video'}<input type="file" accept=".mp4,.webm,video/mp4,video/webm" disabled={locked} onClick={e=>{e.currentTarget.value='';}} onChange={e=>{const file=e.target.files?.[0];if(file)loadVideo(file);}}/></label>
          {video&&<button type="button" disabled={locked} onClick={()=>replaceVideo(null)}>Remove video</button>}
        </div>
        {!video&&<p className="tc-muted">Video is optional. You can step through the captions by time.</p>}
        {video&&<video key={video.url} aria-label="Local video preview" ref={player} src={video.url} controls playsInline preload="metadata"
          onLoadedMetadata={e=>{const seconds=e.currentTarget.duration;setDuration(Number.isFinite(seconds)?Math.min(EDITOR_MAX_TIME,Math.round(seconds*1000)):undefined);}}
          onTimeUpdate={e=>setPos(Math.min(EDITOR_MAX_TIME,Math.round(e.currentTarget.currentTime*1000)))}
          onError={()=>setWarning('This video could not play in your browser. You can still edit captions without it.')}/>}
        {warning&&<p role="alert">{warning}</p>}
        <div className="tc-small-row tc-seek">
          <label>Preview time<input value={seek} onChange={e=>setSeek(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')goToPosition();}} placeholder="00:00:00,000"/></label>
          <button type="button" onClick={goToPosition}>Go to time</button>
          {video&&<button type="button" onClick={()=>setSeek(captionStamp(pos))}>Read playhead</button>}
        </div>
        <div className="tc-caption-preview">
          <span>At {captionStamp(pos)}</span>
          {activeText.length?activeText.map((line,i)=><p key={i}>{line}</p>):<p>No caption at this time.</p>}
        </div>
      </div>
      <div className="tc-card tc-fields" aria-labelledby="tc-form-title">
        <h2 id="tc-form-title">{draft.id?'Edit caption':'Add a caption'}</h2>
        <p className="tc-muted">Use 00:00:02,500 for 2½ seconds.</p>
        <div className="tc-time-fields">
          <div><label>Start time<input value={draft.start} onChange={e=>amend('start',e.target.value)} disabled={locked}/></label><button type="button" disabled={locked} onClick={()=>amend('start',captionStamp(pos))}>Use playhead as start</button></div>
          <div><label>End time<input value={draft.end} onChange={e=>amend('end',e.target.value)} disabled={locked}/></label><button type="button" disabled={locked} onClick={()=>amend('end',captionStamp(pos))}>Use playhead as end</button></div>
        </div>
        <label>Caption text<textarea ref={captionInput} rows={3} value={draft.body} maxLength={EDITOR_MAX_TEXT} disabled={locked} onChange={e=>amend('body',e.target.value)} /></label>
        <div className="tc-small-row">
          <button type="button" className="tc-primary" disabled={locked} onClick={saveCue}>Save cue</button>
          {!!draft.id&&<button type="button" disabled={locked} onClick={removeCue}>Remove cue</button>}
          <button type="button" disabled={locked} onClick={()=>{if(!dirty||window.confirm('Discard the unsaved cue changes?'))startNew(pos);}}>New cue</button>
        </div>
      </div>
      <div className="tc-card tc-track" aria-labelledby="tc-track-title">
        <div className="tc-track-head"><h2 id="tc-track-title">{rows.length?rows.length+' captions':'Caption track'}</h2>
          <div className="tc-small-row">
            <button type="button" disabled={locked||!history.past.length} onClick={()=>replay(false)}><Undo2 size={15} aria-hidden="true"/>Undo</button>
            <button type="button" disabled={locked||!history.future.length} onClick={()=>replay(true)}><Redo2 size={15} aria-hidden="true"/>Redo</button>
            <button type="button" className="tc-primary" disabled={locked||!rows.length} onClick={()=>void saveFile()}><Download size={16} aria-hidden="true"/>Download SRT</button>
          </div>
        </div>
        {!rows.length?<p className="tc-muted">Open an SRT or save your first cue above.</p>:<ul className="tc-rows">{rows.slice(currentPage*pageSize,(currentPage+1)*pageSize).map((row,i)=><li key={row.id}>
          <button type="button" disabled={locked} aria-pressed={row.id===draft.id} aria-label={'Edit caption '+(currentPage*pageSize+i+1)} onClick={()=>select(row)}>
            <span>{captionStamp(row.start)} to {captionStamp(row.end)}</span><strong>{row.body}</strong>
            {warnings.some(w=>w.id===row.id)&&<small>{warnings.filter(w=>w.id===row.id).map(w=>w.kind==='overlap'?'Overlaps another cue':'Ends after video').join(' · ')}</small>}
          </button>
        </li>)}</ul>}
        {pageCount>1&&<div className="tc-small-row"><button type="button" disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}>Previous captions</button><p>Page {currentPage+1} of {pageCount}</p><button type="button" disabled={currentPage+1>=pageCount} onClick={()=>setPage(currentPage+1)}>More captions</button></div>}
      </div>
    </div>
    <p className="tc-privacy"><ShieldCheck size={17} aria-hidden="true"/> Your files stay on this device.</p>
    <p className="tc-muted">Supports UTF-8 SRT up to 1 MiB and 800 cues. Video preview supports compatible MP4 and WebM files up to 100 MiB. The SRT is sorted and renumbered on export. It does not change the video or show positioned styling in the preview.</p>
  </section>;
}
