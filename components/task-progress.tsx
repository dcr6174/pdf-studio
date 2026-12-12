'use client';
import {useEffect,useState} from 'react';
import {LiquidProgress} from '@/components/liquid-progress';
import {taskProgressLabel} from '@/lib/task-progress-label';
import './task-progress.css';
export function TaskProgress({tool,progress,onStop,detail}:{detail?:string;tool:string;progress:number;onStop:()=>void}){
 const [started]=useState(()=>Date.now()),[elapsed,setElapsed]=useState(0);
 useEffect(()=>{const timer=setInterval(()=>setElapsed((Date.now()-started)/1000),1000);return()=>clearInterval(timer);},[started]);

 const measured=Number.isFinite(progress)&&progress>0&&progress<=100;
 return <section className="task-progress-screen" aria-label="Document processing"><LiquidProgress value={measured?progress:undefined}/><div role="status" aria-live="polite"><h1>{tool==='workflow'?'Running your workflow':taskProgressLabel(tool)}</h1>{detail&&<p className="processing-detail">{detail}</p>}</div><p className="task-progress-eta" role="timer">{elapsed>=5?Math.trunc(elapsed)+' seconds elapsed':'Preparing your result'}</p><div><p>Your files stay on this device. Please keep this page open.</p></div><button type="button" className="secondary" onClick={onStop}>Stop processing</button><small>Your originals are retained. Processing stops at the next safe step.</small></section>;
}
