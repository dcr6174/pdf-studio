'use client';
import {useEffect,useRef,useState} from 'react';
import {checkPhotoBatch,photoOrder,type OrderedPhoto,type PhotoInspection} from '@/lib/chronological-photo-core';
import styles from './chronological-photo.module.css';

function PhotoRows({rows,start=1}:{rows:OrderedPhoto[];start?:number}){
  return <ol className={styles.order} aria-label="Photo copy order" start={start}>{rows.map(row=><li key={row.index}>
    <span><strong>{row.target}</strong><small>From file {row.index+1}: <bdi>{row.name}</bdi></small></span>
    <time dateTime={row.capture.replace(' ','T')}>{row.capture}</time>
  </li>)}</ol>;
}

export function ChronologicalPhotos({title,description}:{title:string;description:string}){
  const [photos,setPhotos]=useState<PhotoInspection[]>([]);
  const [files,setFiles]=useState<File[]>([]);
  const [stage,setStage]=useState<'inspect'|'archive'|null>(null);
  const [progress,setProgress]=useState(0);
  const [total,setTotal]=useState(0);
  const [sameClock,setSameClock]=useState(false);
  const [skipAccepted,setSkipAccepted]=useState(false);
  const [error,setError]=useState('');
  const [status,setStatus]=useState('');
  const fileInput=useRef<HTMLInputElement>(null);
  const choose=useRef<HTMLButtonElement>(null);
  const heading=useRef<HTMLHeadingElement>(null);
  const operation=useRef<AbortController|null>(null);
  const output=photoOrder(photos);

  useEffect(()=>()=>operation.current?.abort(),[]);
  function begin(kind:'inspect'|'archive'){
    operation.current?.abort();
    const controller=new AbortController();
    operation.current=controller;setStage(kind);setProgress(0);setError('');setStatus('');
    return controller;
  }
  function clear(){
    operation.current?.abort();operation.current=null;
    setPhotos([]);setFiles([]);setProgress(0);setTotal(0);setStage(null);
    setSameClock(false);setSkipAccepted(false);setError('');setStatus('Photos cleared.');
    choose.current?.focus();
  }
  function cancel(){
    operation.current?.abort();operation.current=null;
    setStatus(stage==='archive'?'ZIP creation cancelled. Your preview is still available.':'Photo reading cancelled.');
    setStage(null);setProgress(0);
    choose.current?.focus();
  }
  async function inspect(getFiles:()=>Promise<File[]>){
    const controller=begin('inspect');
    setPhotos([]);setFiles([]);setSameClock(false);setSkipAccepted(false);setTotal(0);
    try{
      const input=await getFiles();
      controller.signal.throwIfAborted();checkPhotoBatch(input);setTotal(input.length);
      const {inspectPhotoBatch}=await import('@/lib/chronological-photo-io');
      controller.signal.throwIfAborted();
      const rows=await inspectPhotoBatch(input,controller.signal,setProgress);
      if(controller.signal.aborted)return;
      setPhotos(rows);setFiles(input);setStatus('Photo order preview ready.');
      requestAnimationFrame(()=>heading.current?.focus());
    }catch(e){
      if(!controller.signal.aborted)setError(e instanceof Error?e.message:'This selection could not be checked.');
    }finally{if(!controller.signal.aborted)setStage(null);}
  }
  function example(kind:'order'|'missing'){
    void inspect(async()=>{const {photoExample}=await import('@/lib/chronological-photo-examples');return photoExample(kind);});
  }
  const canDownload=output.ordered.length>0&&(output.ordered.length===1||sameClock)&&(!output.skipped.length||skipAccepted);
  async function download(){
    if(!canDownload||stage)return;
    const controller=begin('archive');
    try{
      const {buildPhotoArchive}=await import('@/lib/chronological-photo-io');
      const blob=await buildPhotoArchive(files,output.ordered,controller.signal,setProgress);
      if(controller.signal.aborted)return;
      const url=URL.createObjectURL(blob);const link=document.createElement('a');
      link.href=url;link.download='pdf-studio-chronological-photos.zip';
      document.body.appendChild(link);link.click();link.remove();
      window.setTimeout(()=>URL.revokeObjectURL(url),30000);
      setStatus('Downloaded a ZIP with '+output.ordered.length+(output.ordered.length===1?' photo copy.':' photo copies.'));
    }catch(e){
      if(!controller.signal.aborted)setError(e instanceof Error?e.message:'The ZIP could not be prepared.');
    }finally{if(!controller.signal.aborted)setStage(null);}
  }
  return <section className={styles.workspace} aria-label={title}>
    <header className={styles.header}><p className={styles.eyebrow}>PHOTO ORGANIZER</p><h1>{title}</h1><p>{description}</p></header>
    <section className={styles.panel}>
      <h2>Choose JPEG photos</h2>
      <p>Pick up to 40 JPG or JPEG files, up to 6 MB each and 48 MB total. Only the stored camera capture date is used, not the date you copied the file.</p>
      <input className={styles.file} type="file" multiple accept=".jpg,.jpeg,image/jpeg" ref={fileInput} aria-label="JPEG photo files" onChange={e=>{
        const input=Array.from(e.target.files??[]);e.target.value='';
        if(input.length)void inspect(async()=>input);
      }}/>
      <div className={styles.actions}>
        <button ref={choose} type="button" className={styles.primary} onClick={()=>fileInput.current?.click()}>Choose photos</button>
        <button type="button" onClick={()=>example('order')}>Try mixed photo order</button>
        <button type="button" onClick={()=>example('missing')}>Try a missing date</button>
        {!!photos.length&&<button type="button" onClick={clear}>Clear photos</button>}
      </div>
      {stage&&<div className={styles.actions}>
        <p role="status">{stage==='inspect'?(total?'Checking '+progress+' of '+total+' files…':'Loading photos…'):'Preparing ZIP: '+progress+'%'}</p>
        <button type="button" onClick={cancel}>{stage==='archive'?'Cancel ZIP':'Cancel check'}</button>
      </div>}
      {error&&<p role="alert" className={styles.error}>{error}</p>}
    </section>
    <p className={styles.status} role="status">{status}</p>
    {!!photos.length&&<>
      <section className={styles.panel}>
        <h2 tabIndex={-1} ref={heading}>Preview the order</h2>
        <div className={styles.summary}><span><strong>{output.ordered.length}</strong> to copy</span><span><strong>{output.skipped.length}</strong> skipped</span></div>
        {output.ordered.length>0?<><p>Earliest stored time first. Photos with the same second stay in selection order.</p>
          <PhotoRows rows={output.ordered.slice(0,6)}/>
          {output.ordered.length>6&&<details className={styles.skipped}><summary>Show {output.ordered.length-6} more planned copies</summary>
            <PhotoRows rows={output.ordered.slice(6)} start={7}/></details>}</>:<p>No photos with a supported capture date. Nothing will be downloaded.</p>}
        {output.skipped.length>0&&<details className={styles.skipped} open={output.skipped.length<=5}><summary>Why files were skipped</summary>
          <ul>{output.skipped.map(row=><li key={row.index}><strong><bdi>{row.name}</bdi></strong><span>{row.reason}</span></li>)}</ul>
        </details>}
      </section>
      {!!output.ordered.length&&<section className={styles.panel}>
        <h2>Download new photo copies</h2>
        <p>Files are not uploaded or altered. The ZIP gives the copies new names, but keeps all original photo metadata, including any location data. Capture times don’t prove when a photo was taken.</p>
        {output.ordered.length>1&&<label className={styles.check}><input type="checkbox" checked={sameClock} onChange={e=>setSameClock(e.target.checked)}/>The camera clocks are comparable. This tool does not adjust time zones.</label>}
        {!!output.skipped.length&&<label className={styles.check}><input type="checkbox" checked={skipAccepted} onChange={e=>setSkipAccepted(e.target.checked)}/>Download only the dated photos and leave the skipped files out.</label>}
        <button type="button" className={styles.primary} disabled={!canDownload||!!stage} onClick={()=>void download()}>Download photo ZIP</button>
      </section>}
    </>}
  </section>;
}
