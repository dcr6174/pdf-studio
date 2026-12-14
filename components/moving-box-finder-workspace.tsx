'use client';

import {useEffect, useRef, useState, type FormEvent} from 'react';
import {
  findMovingBoxes, loadMovingBackup, MAX_BOXES, MAX_MOVE_BACKUP_BYTES, MOVING_SAMPLE,
  movingLabelsHtml, MOVE_STAGES, MOVE_STAGE_LABEL, saveMovingBackup, validateMovingBox,
  type MoveStage, type MovingBox,
} from '@/lib/moving-box-finder';
import styles from './moving-box-finder.module.css';

const EMPTY: MovingBox = {code:'', room:'', contents:'', openFirst:false, stage:'packing'};
const PAGE_SIZE = 24;

export function MovingBoxFinder({title,description}:{title:string;description:string}) {
  const [boxes,setBoxes]=useState<MovingBox[]>([]);
  const [draft,setDraft]=useState(EMPTY);
  const [editingOpen,setEditingOpen]=useState(true);
  const [edit,setEdit]=useState<string|null>(null);
  const [dirty,setDirty]=useState(false);
  const [query,setQuery]=useState('');
  const [room,setRoom]=useState('');
  const [stage,setStage]=useState<MoveStage|''>('');
  const [first,setFirst]=useState(false);
  const [page,setPage]=useState(0);
  const [status,setStatus]=useState('');
  const [error,setError]=useState('');
  const [undo,setUndo]=useState<MovingBox|null>(null);
  const [pending,setPending]=useState<{boxes:MovingBox[]; reason:'clear'|'sample'|'backup'}|null>(null);
  const [reading,setReading]=useState(false);
  const backupPicker=useRef<HTMLInputElement>(null);
  const codeInput=useRef<HTMLInputElement>(null);
  const searchInput=useRef<HTMLInputElement>(null);
  const importTicket=useRef(0);
  const hasDraft = draft !== EMPTY;
  const needsSave = dirty || hasDraft || undo !== null;

  useEffect(() => {
    if (!needsSave) return;
    const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue='';};
    window.addEventListener('beforeunload',warn);
    return ()=>window.removeEventListener('beforeunload',warn);
  },[needsSave]);
  useEffect(() => () => {importTicket.current++;},[]);

  function resetFilters() {setQuery('');setRoom('');setStage('');setFirst(false);setPage(0);}
  function closeDraft() {setDraft(EMPTY);setEdit(null);}
  function swap(next: MovingBox[], reason:'clear'|'sample'|'backup') {
    importTicket.current++;setReading(false);
    setBoxes(next);setEditingOpen(!next.length);closeDraft();resetFilters();setUndo(null);setPending(null);setError('');
    setDirty(reason === 'sample');
    setStatus(reason==='sample'?'Three sample boxes added.':reason==='backup'?'Backup opened.':'Box list cleared.');
  }
  function requestSwap(next: MovingBox[], reason:'clear'|'sample'|'backup') {
    if (boxes.length || hasDraft || undo) {setPending({boxes:next,reason}); return;}
    swap(next,reason);
  }
  async function openBackup(file: File) {
    setError('');setStatus('');
    const id=++importTicket.current;
    if (!file.size || file.size>MAX_MOVE_BACKUP_BYTES || !/\.json$/i.test(file.name)) {
      setReading(false);setError('Choose a Moving Box Finder .json backup up to 768 KiB.');return;
    }
    setReading(true);
    try {
      const next=loadMovingBackup(await file.arrayBuffer());
      if (id===importTicket.current) setPending({boxes:next,reason:'backup'});
    } catch (problem) {
      if (id===importTicket.current) setError((problem as Error).message);
    } finally {if(id===importTicket.current) setReading(false);}
  }
  function onSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();setError('');setStatus('');
    try {
      const valid=validateMovingBox(draft);
      if (boxes.some(box=>box.code===valid.code && box.code!==edit)) throw new Error('That box code is already in use. Choose a different code.');
      if (edit === null && boxes.length>=MAX_BOXES) throw new Error('This move is full. You can track up to 250 boxes.');
      setBoxes(previous=>edit===null?[...previous,valid]:previous.map(box=>box.code===edit?valid:box));
      setDirty(true);closeDraft();resetFilters();
      setStatus(valid.code+(edit===null?' added.':' updated.'));
      codeInput.current?.focus();
    } catch (problem) {setError((problem as Error).message);}
  }
  function editBox(box:MovingBox) {
    if (hasDraft && edit!==box.code) {setError('Save or cancel the current draft before editing another box.');return;}
    setEditingOpen(true);setDraft(box);setEdit(box.code);setError('');
    window.requestAnimationFrame(()=>codeInput.current?.focus());
  }
  function download(text:string,name:string,type:string) {
    const link=document.createElement('a');
    const url=URL.createObjectURL(new Blob([text],{type}));
    link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  function backup() {
    try {
      download(saveMovingBackup(boxes),'pdf-studio-moving-boxes.json','application/json;charset=utf-8');
      setDirty(false);setStatus('Backup downloaded. It includes all saved boxes and their contents.');setError('');
    } catch(problem) {setError((problem as Error).message);}
  }
  const matching=findMovingBoxes(boxes,{query,room,stage,onlyFirst:first});
  const roomList=[...new Set(boxes.map(box=>box.room))].sort((a,b)=>a.localeCompare(b));
  const pageCount=Math.max(1,Math.ceil(matching.length/PAGE_SIZE));
  const visiblePage=Math.min(page,pageCount-1);
  const visible=matching.slice(visiblePage*PAGE_SIZE,(visiblePage+1)*PAGE_SIZE);
  const isFiltered=Boolean(query.trim()||room||stage||first);

  function labels() {
    try {
      download(movingLabelsHtml(matching),'pdf-studio-moving-labels.html','text/html;charset=utf-8');
      setStatus('Open the downloaded label file and use your browser’s Print command. Contents are not included.');setError('');
    } catch (problem) {setError((problem as Error).message);}
  }

  return <section className={styles.workspace} aria-label={title}>
    <header className={styles.intro}><span>PRIVATE MOVE PLANNER</span><h1>{title}</h1><p>{description}</p></header>
    <input hidden ref={backupPicker} type="file" accept="application/json,.json" onChange={event=>{
      const file=event.currentTarget.files?.[0];event.currentTarget.value='';if(file) void openBackup(file);
    }}/>
    <div className={styles.toolbar}>
      <div><strong>{boxes.length} {boxes.length===1?'box':'boxes'}</strong><span>{boxes.filter(box=>box.openFirst && box.stage!=='unpacked').length} to open first</span></div>
      <div className={styles.actions}>
        {!!boxes.length && <button type="button" onClick={()=>searchInput.current?.focus()}>Find boxes</button>}
        {!boxes.length && <button disabled={reading} type="button" onClick={()=>requestSwap([...MOVING_SAMPLE],'sample')}>Try sample</button>}
        <button type="button" disabled={reading||Boolean(pending)} onClick={()=>backupPicker.current?.click()}>{reading?'Reading backup…':'Open backup'}</button>
        {!!boxes.length && <button type="button" onClick={backup}>Save backup</button>}
      </div>
    </div>
    {pending && <div className={styles.confirm} role="group" aria-label="Confirm box list change">
      <strong>{pending.reason==='clear'?'Clear your move?':pending.reason==='backup'?'Open this backup?':'Replace this move with samples?'}</strong>
      <p>{pending.reason==='backup'?'This file contains '+pending.boxes.length+' boxes. ':''}
        {boxes.length || hasDraft || undo?'Continuing replaces the current list and any draft. Download a backup first if you need it.':''}</p>
      <div className={styles.actions}>
        <button type="button" onClick={()=>setPending(null)}>Cancel</button>
        <button className={styles.primary} type="button" onClick={()=>swap(pending.boxes,pending.reason)}>
          {pending.reason==='clear'?'Clear list':pending.reason==='backup'?'Open this backup':'Use sample list'}
        </button>
      </div>
    </div>}
    <div className={styles.grid}>
      <div className={styles.panel}>
        <div className={styles.editorTitle}>
          <h2>{edit?'Edit '+edit:'Add a box'}</h2>
          {!!boxes.length && !hasDraft && <button type="button" aria-expanded={editingOpen} onClick={()=>{
            setEditingOpen(!editingOpen);
            if(!editingOpen) window.requestAnimationFrame(()=>codeInput.current?.focus());
          }}>{editingOpen?'Hide form':'New box'}</button>}
        </div>
        {(editingOpen || !boxes.length || hasDraft) && <form className={styles.form} onSubmit={onSave}>
          <div className={styles.fields}>
            <label>Box code<input aria-label="Box code" ref={codeInput} maxLength={16} value={draft.code} placeholder="KIT-01" onChange={event=>setDraft({...draft,code:event.target.value})}/></label>
            <label>Room or destination<input aria-label="Room or destination" maxLength={48} value={draft.room} placeholder="Kitchen" onChange={event=>setDraft({...draft,room:event.target.value})}/></label>
          </div>
          <label>Contents <span>(optional)</span><textarea aria-label="Contents (optional)" rows={3} maxLength={400} value={draft.contents} placeholder="Kettle, mugs, measuring cups" onChange={event=>setDraft({...draft,contents:event.target.value})}/></label>
          <label>Box status<select aria-label="Box status" value={draft.stage} onChange={event=>setDraft({...draft,stage:event.target.value as MoveStage})}>
            {MOVE_STAGES.map(s=><option value={s} key={s}>{MOVE_STAGE_LABEL[s]}</option>)}
          </select></label>
          <label className={styles.check}><input type="checkbox" checked={draft.openFirst} onChange={event=>setDraft({...draft,openFirst:event.target.checked})}/>Open first</label>
          <div className={styles.actions}><button className={styles.primary} type="submit">{edit?'Save changes':'Add box'}</button>
            {hasDraft && <button type="button" onClick={()=>{closeDraft();setError('');}}>Cancel draft</button>}</div>
        </form>}
        {error && <p className={styles.error} role="alert">{error}</p>}
      </div>
      <div className={styles.panel}>
        <h2>Find a box</h2>
        {boxes.length ? <>
          <label>Search by item or box code<input aria-label="Search by item or box code" ref={searchInput} type="search" maxLength={120} value={query} placeholder="Try kettle or KIT-01" onChange={event=>{setQuery(event.target.value);setPage(0);}}/></label>
          <details><summary>Filter by room, status or priority</summary>
            <div className={styles.fields}>
              <label>Destination filter<select aria-label="Destination filter" value={room} onChange={event=>{setRoom(event.target.value);setPage(0);}}>
                <option value="">All destinations</option>{roomList.map(r=><option key={r}>{r}</option>)}
              </select></label>
              <label>Status filter<select aria-label="Status filter" value={stage} onChange={event=>{setStage(event.target.value as MoveStage|'');setPage(0);}}>
                <option value="">All statuses</option>{MOVE_STAGES.map(s=><option value={s} key={s}>{MOVE_STAGE_LABEL[s]}</option>)}
              </select></label>
            </div>
            <label className={styles.check}><input type="checkbox" checked={first} onChange={event=>{setFirst(event.target.checked);setPage(0);}}/>Show only boxes marked open first</label>
          </details>
          <div className={styles.actions}>
            {isFiltered && <button type="button" onClick={resetFilters}>Clear filters</button>}
            <button type="button" disabled={!matching.length} onClick={labels}>{isFiltered?'Download matching labels':'Download printable labels'}</button>
          </div>
          <p className={styles.count}>{matching.length} {matching.length===1?'box':'boxes'} found</p>
          {!visible.length && <p>No boxes match. Try a different search or clear filters.</p>}
          <ul className={styles.list}>
            {visible.map(box=><li key={box.code}>
              <div className={styles.rowTitle}><strong>{box.code}</strong><span>{box.room}</span></div>
              <div className={styles.badges}><span>{MOVE_STAGE_LABEL[box.stage]}</span>{box.openFirst && <span>Open first</span>}</div>
              {box.contents && <p dir="auto">{box.contents}</p>}
              <div className={styles.actions}>
                <button type="button" aria-label={'Edit '+box.code} onClick={()=>editBox(box)}>Edit</button>
                {box.stage==='arrived' && <button type="button" aria-label={'Unpack '+box.code} onClick={()=>{
                  setBoxes(previous=>previous.map(b=>b.code===box.code?{...b,stage:'unpacked'}:b));if(edit===box.code) setDraft({...draft,stage:'unpacked'});setDirty(true);setStatus(box.code+' marked unpacked.');
                }}>Unpack</button>}
                <button type="button" aria-label={'Remove '+box.code} onClick={()=>{
                  setBoxes(previous=>previous.filter(b=>b.code!==box.code));setUndo(box);if(edit===box.code) closeDraft();setDirty(true);setStatus(box.code+' removed.');
                }}>Remove</button>
              </div>
            </li>)}
          </ul>
          {pageCount>1 && <nav className={styles.actions} aria-label="Box list pages">
            <button type="button" disabled={visiblePage===0} onClick={()=>setPage(visiblePage-1)}>Previous</button>
            <span>Page {visiblePage+1} of {pageCount}</span>
            <button type="button" disabled={visiblePage===pageCount-1} onClick={()=>setPage(visiblePage+1)}>Next</button>
          </nav>}
        </> : <p>Add a numbered box to start. Search finds its contents later, even after you stack it away.</p>}
        {undo && <button type="button" disabled={boxes.length>=MAX_BOXES} onClick={()=>{
          if(boxes.some(box=>box.code===undo.code)) {setError('That box code is already in use. Change it before restoring.');return;}
          setBoxes(previous=>[...previous,undo]);setDirty(true);setUndo(null);resetFilters();setStatus(undo.code+' restored.');setError('');
        }}>Undo removal</button>}
      </div>
    </div>
    <p className={styles.status} role="status">{status}</p>
    <div className={styles.footer}>
      <p>Nothing is uploaded or saved automatically. Download a backup to keep working later. Printable labels leave out your contents.</p>
      {!!boxes.length && <button disabled={reading} type="button" onClick={()=>requestSwap([],'clear')}>Clear move</button>}
    </div>
  </section>;
}
