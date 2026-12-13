'use client';
import {Bell,Lock,Pause,Play,RotateCcw,Timer} from 'lucide-react';
import {useCallback,useEffect,useRef,useState} from 'react';
import {countdownDuration,formatCountdown,maxCountdownMs,remainingCountdown} from '@/lib/countdown-timer';
import './countdown-timer.css';

type Mode='idle'|'running'|'paused'|'finished';
const presets=[1,5,10];
export function CountdownTimer({title,description}:{title:string;description:string}){
 const [minutes,setMinutes]=useState('5'),[seconds,setSeconds]=useState('0'),[mode,setMode]=useState<Mode>('idle');
 const [ms,setMs]=useState(300000),[total,setTotal]=useState(300000),[error,setError]=useState('');
 const [sound,setSound]=useState(false),[soundNote,setSoundNote]=useState('');
 const deadline=useRef<number|null>(null);
 const bell=useRef<AudioContext|null>(null);

 const chime=useCallback(()=>{
  const ctx=bell.current;
  if(!ctx||ctx.state!=='running')return;
  try {
   const osc=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime;
   osc.frequency.setValueAtTime(660,now);osc.frequency.setValueAtTime(880,now+.15);
   gain.gain.setValueAtTime(.001,now);gain.gain.linearRampToValueAtTime(.085,now+.025);gain.gain.exponentialRampToValueAtTime(.001,now+.42);
   osc.connect(gain);gain.connect(ctx.destination);osc.start(now);osc.stop(now+.43);
   osc.onended=()=>{osc.disconnect();gain.disconnect();};
  }catch{/* The visible timer still completes. */}
 },[]);
 const update=useCallback(()=>{
  if(deadline.current===null)return;
  const left=remainingCountdown(deadline.current,Date.now());
  setMs(left);
  if(!left){deadline.current=null;setMode('finished');if(sound)chime();}
 },[sound,chime]);
 useEffect(()=>{
  if(mode!=='running')return;
  const interval=window.setInterval(update,200);
  document.addEventListener('visibilitychange',update);
  return()=>{window.clearInterval(interval);document.removeEventListener('visibilitychange',update);};
 },[mode,update]);
 useEffect(()=>()=>{if(bell.current)void bell.current.close().catch(()=>{});},[]);

 function edit(m:string,s:string){
  deadline.current=null;setMode('idle');setError('');
  setMinutes(m);setSeconds(s);
  try{const span=countdownDuration(m,s);setMs(span);setTotal(span);}catch{setMs(0);setTotal(0);}
 }
 function start(){
  let span=ms;
  try{if(mode!=='paused')span=countdownDuration(minutes,seconds);}
  catch(cause){setError(cause instanceof Error?cause.message:'Enter a valid duration.');return;}
  setError('');setSoundNote('');
  if(sound){
   try{
    const ctx=bell.current??new AudioContext();
    bell.current=ctx;
    if(ctx.state!=='running')void ctx.resume().catch(()=>setSoundNote('Sound is unavailable. The visible timer still works.'));
   }catch{setSoundNote('Sound is unavailable. The visible timer still works.');}
  }
  if(mode!=='paused')setTotal(span);
  deadline.current=Date.now()+span;setMs(span);setMode('running');
 }
 function pause(){
  if(deadline.current===null)return;
  const left=remainingCountdown(deadline.current,Date.now());
  if(!left){update();return;}
  deadline.current=null;setMs(left);setMode('paused');
 }
 function extend(){
  const now=Date.now();
  const active=deadline.current;
  const left=active===null?ms:remainingCountdown(active,now);
  if(active!==null&&!left){update();return;}
  const add=30000;
  if(left+add>maxCountdownMs)return;
  if(active!==null)deadline.current=now+left+add;
  setMs(left+add);setTotal(t=>t+add);
 }
 const active=mode==='running'||mode==='paused';
 const shown=formatCountdown(ms);
 return <section className="countdown-workspace">
  <header><Timer aria-hidden="true"/><div><h1>{title}</h1><p>{description}</p></div></header>
  <div className="countdown-grid">
   <section className="countdown-face" aria-label="Timer display">
    <p role="status">{mode==='finished'?'Time is up.':mode==='running'?'Running':mode==='paused'?'Paused':'Ready'}</p>
    <output role="timer" aria-label="Time remaining" aria-live="off">{shown}</output>
    <progress max={total||1} value={Math.min(total,ms)} aria-label="Time remaining"/>
    <div className="countdown-actions">{mode==='running'?<button className="countdown-primary" type="button" onClick={pause}><Pause aria-hidden="true" size={18}/>Pause</button>:<button className="countdown-primary" type="button" onClick={start}><Play aria-hidden="true" size={18}/>{mode==='paused'?'Resume':mode==='finished'?'Start again':'Start timer'}</button>}
     <button type="button" onClick={()=>edit(minutes,seconds)}><RotateCcw aria-hidden="true" size={17}/>Reset</button>
     {active&&<button type="button" onClick={extend} disabled={ms>maxCountdownMs-30000}>Add 30 seconds</button>}
    </div>
    {error&&<p role="alert">{error}</p>}
   </section>
   <section className="countdown-controls" aria-label="Set duration">
    <h2>Set duration</h2>
    <div className="countdown-inputs">
     <label>Minutes<input inputMode="numeric" maxLength={2} value={minutes} disabled={active} onChange={e=>edit(e.target.value,seconds)}/></label>
     <label>Seconds<input inputMode="numeric" maxLength={2} value={seconds} disabled={active} onChange={e=>edit(minutes,e.target.value)}/></label>
    </div>
    <div className="countdown-presets" aria-label="Quick durations">{presets.map(m=><button type="button" key={m} disabled={active} onClick={()=>edit(String(m),'0')}>{m} min</button>)}</div>
    <label className="countdown-sound"><input type="checkbox" checked={sound} disabled={active} onChange={e=>setSound(e.target.checked)}/><Bell aria-hidden="true" size={17}/>Play a sound at zero</label>
    {soundNote&&<p role="status">{soundNote}</p>}
    <p>Maximum duration: 99:59. Keep this tab open. A sleeping or muted device may delay or silence the alarm. The timer checks the clock when you return.</p>
   </section>
  </div>
  <p className="countdown-private"><Lock size={16} aria-hidden="true"/>Runs in this tab. No sign-in, notifications, or saved history.</p>
 </section>;
}
