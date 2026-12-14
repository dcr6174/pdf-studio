'use client';
import {useEffect,useRef,useState,type KeyboardEvent} from 'react';
import {screenPanels,screenNoteLimit,screenPanelInterval,screenObservationSample,screenObservationReport} from '@/lib/screen-uniformity';
import styles from './screen-uniformity.module.css';

export function ScreenUniformity({title,description}:{title:string;description:string}){
  const [panel,setPanel]=useState(0);
  const [showControls,setShowControls]=useState(true);
  const [full,setFull]=useState(false);
  const [message,setMessage]=useState('');
  const [notes,setNotes]=useState('');
  const [saved,setSaved]=useState('');
  const lastChange=useRef(0);
  const dialog=useRef<HTMLDialogElement>(null);
  const stage=useRef<HTMLDivElement>(null);
  const inspect=useRef<HTMLButtonElement>(null);
  const toggle=useRef<HTMLButtonElement>(null);
  const launcher=useRef<HTMLButtonElement>(null);

  useEffect(()=>{
    const update=()=>setFull(document.fullscreenElement===stage.current);
    document.addEventListener('fullscreenchange',update);
    return ()=>document.removeEventListener('fullscreenchange',update);
  },[]);

  function start(index:number,button:HTMLButtonElement,at:number){
    const element=dialog.current;
    if(!element||element.open)return;
    launcher.current=button;lastChange.current=at;
    setPanel(index);setShowControls(true);setMessage('');
    element.showModal();inspect.current?.focus();
  }
  function change(index:number,now:number){
    if(now-lastChange.current<screenPanelInterval)return;
    lastChange.current=now;setPanel(index);
  }
  async function close(){
    const element=dialog.current;
    if(document.fullscreenElement===stage.current){
      try{await document.exitFullscreen();}catch{/* Native Escape is still available. */}
    }
    element?.close();
  }
  function restore(){
    setFull(false);launcher.current?.focus({preventScroll:true});
  }
  function reveal(){
    setShowControls(true);requestAnimationFrame(()=>inspect.current?.focus());
  }
  function hide(){
    setShowControls(false);requestAnimationFrame(()=>toggle.current?.focus());
  }
  function key(event:KeyboardEvent<HTMLDialogElement>){
    if(event.altKey||event.ctrlKey||event.metaKey||!showControls)return;
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
      event.preventDefault();
      if(!event.repeat)change((panel+screenPanels.length+(event.key==='ArrowLeft'?-1:1))%screenPanels.length,event.timeStamp);
    }
  }
  async function toggleFull(){
    const element=stage.current;if(!element||!dialog.current?.open)return;
    setMessage('');
    try{
      if(document.fullscreenElement===element)await document.exitFullscreen();
      else {
        if(!document.fullscreenEnabled||typeof element.requestFullscreen!=='function')throw Error('Not available');
        await element.requestFullscreen();
      }
    }catch{
      if(dialog.current?.open)setMessage('Fullscreen isn’t available here. You can still use this test in the browser.');
    }
  }
  function download(){
    const contents=screenObservationReport(notes);
    const url=URL.createObjectURL(new Blob([contents],{type:'text/plain;charset=utf-8'}));
    const link=document.createElement('a');link.href=url;link.download='pdf-studio-screen-observations.txt';
    document.body.appendChild(link);link.click();link.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),30000);setSaved('Observation text downloaded.');
  }

  return <section className={styles.workspace} aria-label={title}>
    <header className={styles.header}><p className={styles.eyebrow}>DISPLAY CHECK</p><h1>{title}</h1><p>{description}</p></header>
    <section className={styles.card}>
      <h2>What are you looking for?</h2>
      <div className={styles.choices}>
        <article><div className={styles.swatches} aria-hidden="true"><i/><i/><i/></div><h3>A dot that stays put</h3><p>Compare red, green and blue. Look for the same spot on each background.</p>
          <button type="button" onClick={e=>start(4,e.currentTarget,e.timeStamp)}>Start color check</button></article>
        <article><div className={styles.swatches+' '+styles.neutrals} aria-hidden="true"><i/><i/><i/></div><h3>Uneven brightness</h3><p>Compare the corners and center on neutral gray, then try a darker gray.</p>
          <button type="button" onClick={e=>start(0,e.currentTarget,e.timeStamp)}>Start gray check</button></article>
      </div>
      <p className={styles.hint}>Colors change only when you choose them. Use your normal brightness. This is a visual check, not a pixel detector or repair tool.</p>
    </section>
    <section className={styles.card}>
      <h2>Save what you noticed</h2>
      <p className={styles.hint}>Optional. Notes stay in this tab until you clear them or leave the page. Download a copy if you want to keep them.</p>
      <label className={styles.note}>Observations
        <textarea rows={4} maxLength={screenNoteLimit} value={notes} placeholder="Example: a faint bright spot near the upper left on dark gray" onChange={e=>{setNotes(e.target.value);setSaved('');}}/>
      </label>
      <div className={styles.actions}>
        {!notes && <button type="button" onClick={()=>{setNotes(screenObservationSample);setSaved('Example loaded.');}}>Load example</button>}
        <button type="button" className={styles.primary} disabled={!notes.trim()} onClick={download}>Download notes</button>
        <button type="button" disabled={!notes} onClick={()=>{setNotes('');setSaved('Notes cleared.');}}>Clear notes</button>
      </div>
      <p className={styles.status} role="status">{saved}</p>
    </section>
    <dialog ref={dialog} className={styles.viewer} aria-label="Manual screen check" onClose={restore} onKeyDown={key}>
      <div ref={stage} className={styles.stage} data-testid="screen-test-stage"><div className={styles.surface} data-testid="screen-test-surface" style={{backgroundColor:screenPanels[panel].color}}/>
      {showControls ? <div className={styles.controls}>
        <div className={styles.controlTop}><p role="status"><strong>{screenPanels[panel].name}</strong> · {panel+1} of {screenPanels.length}</p>
          <button type="button" onClick={()=>void close()}>Done</button></div>
        <div className={styles.palette} aria-label="Choose a test color" role="group">
          {screenPanels.map((p,i)=><button key={p.name} type="button" aria-pressed={panel===i} onClick={e=>change(i,e.timeStamp)}>{p.name}</button>)}
        </div>
        <div className={styles.actions}>
          <button ref={inspect} type="button" onClick={hide}>Hide controls</button>
          <button type="button" onClick={()=>void toggleFull()}>{full?'Exit fullscreen':'Use fullscreen'}</button>
        </div>
        <p className={styles.status} role="status">{message}</p>
      </div> : <button className={styles.reveal} ref={toggle} type="button" onClick={reveal}>Show controls</button>}
      </div>
    </dialog>
  </section>;
}
