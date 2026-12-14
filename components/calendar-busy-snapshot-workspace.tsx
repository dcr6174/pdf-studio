'use client';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {
  BUSY_SAMPLES,busyText,CALENDAR_BYTES_LIMIT,readBusyCalendar,stampBusyTime,takeBusySnapshot,
  type BusyCalendar,type BusyInterval,
} from '@/lib/calendar-busy-snapshot';
import styles from './calendar-busy-snapshot.module.css';

const PREVIEW_PAGE=30;
type Result={rows:BusyInterval[];text:string;from:string;through:string};

export function CalendarBusySnapshot({title,description}:{title:string;description:string}){
  const picker=useRef<HTMLInputElement>(null);
  const ticket=useRef(0);
  const [calendar,setCalendar]=useState<BusyCalendar|null>(null);
  const [loaded,setLoaded]=useState('');
  const [from,setFrom]=useState('');
  const [through,setThrough]=useState('');
  const [result,setResult]=useState<Result|null>(null);
  const [page,setPage]=useState(0);
  const [reading,setReading]=useState(false);
  const [error,setError]=useState('');
  const [status,setStatus]=useState('');
  const [showText,setShowText]=useState(false);
  const shareBox=useRef<HTMLTextAreaElement>(null);
  const sampleMenu=useRef<HTMLDetailsElement>(null);
  const resultTitle=useRef<HTMLHeadingElement>(null);
  useEffect(()=>()=>{ticket.current++;},[]);

  function invalidate(){
    ticket.current++;
    setResult(null);setPage(0);setStatus('');setError('');setShowText(false);
  }
  function reset(){
    ticket.current++;invalidate();setCalendar(null);setLoaded('');setReading(false);setFrom('');setThrough('');
  }
  function show(calendar:BusyCalendar,start:string,end:string){
    const rows=takeBusySnapshot(calendar,start,end);
    setResult({rows,text:busyText(rows,start,end),from:start,through:end});
    setStatus(rows.length===1?'One busy block ready.':rows.length+' busy blocks ready.');
    setPage(0);
    window.requestAnimationFrame(()=>resultTitle.current?.focus());
  }
  async function open(file:File){
    reset();const id=++ticket.current;
    if(!file.size || file.size>CALENDAR_BYTES_LIMIT || !/\.ics$/i.test(file.name)){
      setError('Choose a nonempty .ics file no larger than 512 KiB.');return;
    }
    setReading(true);
    try{
      const parsed=readBusyCalendar(new Uint8Array(await file.arrayBuffer()));
      if(ticket.current!==id)return;
      setCalendar(parsed);setLoaded(file.name);
      setStatus('Calendar opened. Choose the range to include.');
    }catch(problem){
      if(ticket.current===id)setError((problem as Error).message);
    }finally{if(ticket.current===id)setReading(false);}
  }
  function sample(index:number){
    reset();const item=BUSY_SAMPLES[index];
    if(sampleMenu.current)sampleMenu.current.open=false;
    try{
      const parsed=readBusyCalendar(new TextEncoder().encode(item.body));
      setCalendar(parsed);setLoaded(item.name);setFrom(item.from);setThrough(item.through);
      show(parsed,item.from,item.through);
    }catch(problem){setError((problem as Error).message);}
  }
  function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(!calendar)return;invalidate();
    try{show(calendar,from,through);}catch(problem){setError((problem as Error).message);}
  }
  async function copy(){
    if(!result)return;
    const saved=ticket.current;
    try{
      await navigator.clipboard.writeText(result.text);
      if(saved===ticket.current)setStatus('Copied only the busy times and date range.');
    }catch{
      if(saved!==ticket.current)return;
      setShowText(true);setStatus('Select the text below to copy it manually.');
      window.requestAnimationFrame(()=>{shareBox.current?.focus();shareBox.current?.select();});
    }
  }
  function download(){
    if(!result)return;
    const url=URL.createObjectURL(new Blob([result.text],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='pdf-studio-busy-times-utc.txt';
    document.body.appendChild(a);a.click();a.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),30000);
    setStatus('Downloaded a text file with only the busy times and date range.');
  }
  const pages=Math.max(1,Math.ceil((result?.rows.length??0)/PREVIEW_PAGE));
  const visible=result?.rows.slice(page*PREVIEW_PAGE,(page+1)*PREVIEW_PAGE)??[];

  return <section className={styles.workspace} aria-label={title}>
    <header className={styles.intro}><span>PRIVATE CALENDAR EXPORT</span><h1>{title}</h1><p>{description}</p></header>
    <div className={styles.grid}>
      <div className={styles.panel}>
        <h2>Open a calendar</h2>
        <p>Use an .ics export with non-repeating events and explicit UTC start and end times. Your file stays on this device.</p>
        <input hidden ref={picker} type="file" accept=".ics,text/calendar" onChange={event=>{
          const file=event.currentTarget.files?.[0];event.currentTarget.value='';if(file)void open(file);
        }}/>
        <div className={styles.actions}>
          <button className={styles.primary} type="button" onClick={()=>picker.current?.click()}>{calendar?'Replace file':'Choose an .ics file'}</button>
          {(reading||calendar||error) && <button type="button" onClick={reset}>{reading?'Cancel opening':'Clear calendar'}</button>}
        </div>
        {reading && <p role="status">Opening the calendar…</p>}
        {calendar && <div className={styles.loaded}>
          <strong dir="auto">{loaded}</strong>
          <span>{calendar.events} events in file · {calendar.notBlocking} marked free or cancelled</span>
        </div>}
        <details ref={sampleMenu}><summary>Try a sample</summary>
          <div className={styles.actions}>{BUSY_SAMPLES.map((item,i)=>
            <button type="button" key={item.name} onClick={()=>sample(i)}>{item.name}</button>
          )}</div>
        </details>
        <details><summary>Supported calendars</summary>
          <p>Only stand-alone events with UTC times ending in Z. Repeats, named or floating time zones, all-day busy dates and invitation updates are rejected rather than silently omitted.</p>
          <p>This is a snapshot of the chosen file, not a check of your full availability. Times can still reveal patterns.</p>
        </details>
      </div>
      <div className={styles.panel}>
        <h2>Choose your dates</h2>
        <p>Both dates are inclusive, in UTC. Choose up to 31 days.</p>
        <form className={styles.form} onSubmit={submit}>
          <div className={styles.fields}>
            <label>From date (UTC)<input aria-label="From date (UTC)" type="date" min="1900-01-01" max="2199-12-31" value={from} disabled={!calendar} onChange={event=>{setFrom(event.target.value);invalidate();}}/></label>
            <label>Through date (UTC)<input aria-label="Through date (UTC)" type="date" min="1900-01-01" max="2199-12-31" value={through} disabled={!calendar} onChange={event=>{setThrough(event.target.value);invalidate();}}/></label>
          </div>
          <div className={styles.actions}><button className={styles.primary} disabled={!calendar} type="submit">Make busy-time snapshot</button></div>
        </form>
      </div>
    </div>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    <p className={styles.status} role="status">{status}</p>
    {result && <div className={styles.panel}>
      <div className={styles.resultHead}>
        <h2 ref={resultTitle} tabIndex={-1}>Busy times (UTC)</h2>
        <div className={styles.actions}><button type="button" onClick={()=>void copy()}>Copy times</button>
          <button type="button" className={styles.primary} onClick={download}>Download text</button></div>
      </div>
      <p>{result.from} through {result.through} · {result.rows.length} {result.rows.length===1?'block':'blocks'}</p>
      {!result.rows.length ? <p>No busy times in this file for the selected dates.</p> :
        <ol className={styles.list}>{visible.map(t=><li key={t.start}>
          <span><strong>Start</strong><time dateTime={new Date(t.start).toISOString()}>{stampBusyTime(t.start)}</time></span>
          <span><strong>End</strong><time dateTime={new Date(t.end).toISOString()}>{stampBusyTime(t.end)}</time></span>
        </li>)}</ol>}
      {pages>1 && <nav className={styles.actions} aria-label="Busy-time result pages">
        <button type="button" disabled={page<=0} onClick={()=>setPage(page-1)}>Previous</button>
        <span>Page {page+1} of {pages}</span><button type="button" disabled={page>=pages-1} onClick={()=>setPage(page+1)}>Next</button>
      </nav>}
      {showText && <label>Text to copy<textarea rows={5} ref={shareBox} readOnly value={result.text}/></label>}
      <p className={styles.note}>No titles, locations, meeting links, attendees or original event IDs are included.</p>
    </div>}
  </section>;
}
