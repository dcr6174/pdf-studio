'use client';
import {useEffect,useRef,useState} from 'react';
import {buildSupportReport,DEFAULT_REPORT_SELECTION,layoutRows,reportStatus,type ReportSelection,type SupportSnapshot} from '@/lib/browser-support-report';
import styles from './browser-support-report.module.css';

export function BrowserSupportReport({title,description}:{title:string;description:string}){
  const [snapshot,setSnapshot]=useState<SupportSnapshot|null>(null);
  const [selected,setSelected]=useState<ReportSelection>(DEFAULT_REPORT_SELECTION);
  const [running,setRunning]=useState(false);
  const [status,setStatus]=useState('');
  const [error,setError]=useState('');
  const [preview,setPreview]=useState(false);
  const run=useRef<AbortController|null>(null);
  const revision=useRef(0);
  const heading=useRef<HTMLHeadingElement>(null);
  const textBox=useRef<HTMLTextAreaElement>(null);
  useEffect(()=>()=>{run.current?.abort();revision.current++;},[]);

  async function start(){
    run.current?.abort();
    const job=new AbortController();run.current=job;revision.current++;
    setRunning(true);setSnapshot(null);setError('');setStatus('');setPreview(false);
    try{
      const {testBrowser}=await import('@/lib/browser-support-probes');
      if(job.signal.aborted)return;
      const checked=await testBrowser(job.signal);
      if(job.signal.aborted)return;
      setSnapshot(checked);setStatus('Browser check finished. Review the sections before sharing.');
      window.requestAnimationFrame(()=>heading.current?.focus());
    }catch{
      if(!job.signal.aborted)setError('This browser check did not finish. Try running it again.');
    }finally{if(!job.signal.aborted)setRunning(false);}
  }
  function clear(){
    run.current?.abort();revision.current++;setRunning(false);setSnapshot(null);setPreview(false);
    setSelected(DEFAULT_REPORT_SELECTION);setError('');setStatus(running?'Browser check cancelled.':'Browser report cleared.');
  }
  const any=selected.layout||selected.graphics||selected.local;
  const report=snapshot&&any?buildSupportReport(snapshot,selected):'';
  function flip(key:keyof ReportSelection,checked:boolean){
    revision.current++;setSelected(previous=>({...previous,[key]:checked}));setStatus('');setPreview(false);
  }
  async function copy(){
    const id=revision.current;
    try{
      await navigator.clipboard.writeText(report);
      if(id===revision.current)setStatus('Selected sections copied.');
    }catch{
      if(id!==revision.current)return;
      setPreview(true);setStatus('Select the report text below to copy it manually.');
      window.requestAnimationFrame(()=>{textBox.current?.focus();textBox.current?.select();});
    }
  }
  function download(){
    const url=URL.createObjectURL(new Blob([report],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='pdf-studio-browser-support.txt';
    document.body.appendChild(a);a.click();a.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),30000);
    setStatus('Downloaded just the selected sections.');
  }
  const layout=snapshot?layoutRows(snapshot.viewport):[];
  return <section className={styles.workspace} aria-label={title}>
    <header className={styles.intro}><span>ON YOUR DEVICE</span><h1>{title}</h1><p>{description}</p></header>
    <section className={styles.panel}>
      <h2>Check this tab</h2>
      <p>See the dimensions your browser reports and run small graphics and file-processing checks. No camera, microphone or location access is requested.</p>
      <div className={styles.actions}>
        <button className={styles.primary} type="button" disabled={running} onClick={()=>void start()}>{running?'Checking…':snapshot?'Run again':'Run browser check'}</button>
        {(running||snapshot) && <button type="button" onClick={clear}>{running?'Cancel check':'Clear report'}</button>}
      </div>
    </section>
    {error && <p className={styles.error} role="alert">{error}</p>}
    <p className={styles.status} role="status">{status}</p>
    {snapshot && <section className={styles.panel}>
      <div className={styles.heading}><h2 ref={heading} tabIndex={-1}>Your browser report</h2></div>
      <p>Uncheck any section you don’t want to include. These results describe this tab at test time, not everything your device supports.</p>
      <div className={styles.grid}>
        <article>
          <label className={styles.check}><input type="checkbox" checked={selected.layout} onChange={event=>flip('layout',event.target.checked)}/>Display and input</label>
          <dl>{layout.map(([name,value])=><div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
        </article>
        <article>
          <label className={styles.check}><input type="checkbox" checked={selected.graphics} onChange={event=>flip('graphics',event.target.checked)}/>Graphics</label>
          <dl><div><dt>Canvas 2D</dt><dd>{reportStatus(snapshot.graphics.canvas)}</dd></div>
            <div><dt>WebGL context</dt><dd>{reportStatus(snapshot.graphics.webgl)}</dd></div></dl>
          <p>A blocked context does not identify the cause.</p>
        </article>
        <article>
          <label className={styles.check}><input type="checkbox" checked={selected.local} onChange={event=>flip('local',event.target.checked)}/>Local processing</label>
          <dl><div><dt>Read a small local file</dt><dd>{reportStatus(snapshot.local.file)}</dd></div>
            <div><dt>Background worker</dt><dd>{reportStatus(snapshot.local.worker)}</dd></div>
            <div><dt>WebAssembly</dt><dd>{reportStatus(snapshot.local.wasm)}</dd></div></dl>
        </article>
      </div>
      {!any && <p>Choose at least one section to share.</p>}
      <div className={styles.actions}>
        <button type="button" disabled={!any} onClick={()=>setPreview(!preview)} aria-expanded={preview}>{preview?'Hide preview':'Preview text'}</button>
        <button type="button" disabled={!any} onClick={()=>void copy()}>Copy report</button>
        <button type="button" className={styles.primary} disabled={!any} onClick={download}>Download text</button>
      </div>
      {preview && <label>Report text<textarea ref={textBox} readOnly rows={7} value={report}/></label>}
      <p className={styles.privacy}>Nothing is uploaded. The report has no IP address, browser ID, GPU model or device identifier.</p>
    </section>}
  </section>;
}
