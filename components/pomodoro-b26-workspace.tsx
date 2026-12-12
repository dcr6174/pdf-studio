'use client';

import Link from '@/components/browser-link';
import {ArrowLeft,LockKeyhole} from 'lucide-react';
import {useEffect,useState} from 'react';
import {UtilityMark} from './utility-mark';
import {pomodoroConfig,pomodoroDefaults,pomodoroPause,pomodoroReset,pomodoroStart,pomodoroTick,pomodoroTime} from '@/lib/pomodoro-b26';
import './everyday-tools.css';

const fields=[['focus','Focus (minutes)',120],['short','Short break (minutes)',60],['long','Long break (minutes)',120],['rounds','Focus rounds before long break',12]] as const;
const initial=pomodoroConfig(pomodoroDefaults);
export function PomodoroB26Workspace({title,description}:{title:string;description:string}){
 const [form,setForm]=useState(pomodoroDefaults),[config,setConfig]=useState(initial),[state,setState]=useState(()=>pomodoroReset(initial)),[error,setError]=useState('');
 const running=state.deadline!==null;
 useEffect(()=>{
  if(!running)return;
  const update=()=>setState(current=>pomodoroTick(current,config,performance.now()));
  const job=window.setInterval(update,200);
  document.addEventListener('visibilitychange',update);
  return ()=>{window.clearInterval(job);document.removeEventListener('visibilitychange',update);};
 },[config,running]);
 function apply(){
  try{const next=pomodoroConfig(form);setConfig(next);setState(pomodoroReset(next));setError('');}
  catch(e){setError(e instanceof Error?e.message:'Check the timer settings.');}
 }
 const dirty=fields.some(([id])=>Number(form[id])!==config[id]||!/^[0-9]{1,3}$/.test(form[id]));
 return <section className="everyday-workspace" aria-labelledby="utility-title">
  <Link className="everyday-back" href="/utilities"><ArrowLeft size={19} aria-hidden="true"/> All utilities</Link>
  <header className="everyday-workspace-head"><div><p className="everyday-eyebrow">Focus / Utility</p><UtilityMark slug="pomodoro-timer" title={title} category="Productivity"/><h1 id="utility-title">{title}</h1><p>{description}</p></div><span className="everyday-local"><LockKeyhole size={16} aria-hidden="true"/> Runs on this device</span></header>
  <div className="everyday-editor">
   <div className="everyday-pane">
    <div className="everyday-pane-header"><h2>Session settings</h2></div>
    <div className="everyday-pane-content">
     <fieldset className="file-utility-settings" disabled={running}><legend>Focus and breaks</legend>
      {fields.map(([id,label,max])=><label key={id} htmlFor={'pomodoro-'+id}>{label}<input id={'pomodoro-'+id} type="number" inputMode="numeric" min={1} max={max} step={1} value={form[id]} onChange={e=>{setForm({...form,[id]:e.target.value});setError('');}}/></label>)}
     </fieldset>
     {error&&<p role="alert" className="everyday-error">{error}</p>}
    </div>
    <div className="everyday-pane-actions"><button type="button" className="everyday-button" disabled={running} onClick={apply}>Apply settings</button></div>
   </div>
   <div className="everyday-pane">
    <div className="everyday-pane-header"><h2>Session timer</h2></div>
    <div className="everyday-pane-content">
     <p role="status">{state.phase} · {running?'Running':'Ready or paused'} · {state.completed} focus session(s) completed.</p>
     <p role="timer" aria-label="Time remaining" style={{fontSize:'clamp(2rem,7vw,4rem)',fontVariantNumeric:'tabular-nums'}}>{pomodoroTime(state.remaining)}</p>
     <p>Each session stops at zero. Start the next phase whenever you are ready.</p>
     {dirty&&<p>Apply your new settings before starting.</p>}
    </div>
    <div className="everyday-pane-actions">
     <button type="button" className="everyday-button everyday-run" disabled={running||dirty} onClick={()=>setState(s=>pomodoroStart(s,performance.now()))}>Start</button>
     <button type="button" className="everyday-button" disabled={!running} onClick={()=>setState(s=>pomodoroPause(s,config,performance.now()))}>Pause</button>
     <button type="button" className="everyday-button" onClick={()=>{setState(pomodoroReset(config));setError('');}}>Reset</button>
    </div>
   </div>
  </div>
  <p className="everyday-privacy">No account, notifications, sound or saved session history. Reopening the page starts a new timer; the visible countdown catches up when the tab wakes.</p>
 </section>;
}
