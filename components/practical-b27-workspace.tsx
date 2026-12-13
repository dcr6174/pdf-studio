'use client';
import {StudioGlyph} from './studio-glyph';
import {useEffect,useState} from 'react';
import {cronPreview,elapsedWatch,formatWatch,isPracticalB27,lapsCsv,newWatch,spacingCss,spacingScale,tickWatch} from '@/lib/practical-b27';
import './practical-b26.css';
function save(name:string,type:string,text:string){
 const href=URL.createObjectURL(new Blob([text],{type})),anchor=document.createElement('a');
 anchor.href=href;anchor.download='pdf-studio-'+name;anchor.click();setTimeout(()=>URL.revokeObjectURL(href),1000);
}
const errorText=(e:unknown)=>e instanceof Error?e.message:'Try again with valid settings.';
function Cron(){
 const [expression,expr]=useState('30 9 * * 1-5'),[after,setAfter]=useState('2026-12-11T18:00'),[count,setCount]=useState('3');
 const [result,setResult]=useState<string[]|null>(null),[error,setError]=useState('');
 function edit(set:(s:string)=>void,value:string){set(value);setResult(null);setError('');}
 function run(){try{setResult(cronPreview(expression,after,count));setError('');}catch(e){setResult(null);setError(errorText(e));}}
 return <div className="p26-stack">
  <label>Cron expression<input value={expression} maxLength={180} spellCheck={false} autoCapitalize="none" onChange={e=>edit(expr,e.target.value)}/></label>
  <div className="p26-fields"><label>After this UTC minute<input type="datetime-local" value={after} onChange={e=>edit(setAfter,e.target.value)}/></label><label>Number of runs<input inputMode="numeric" maxLength={2} value={count} onChange={e=>edit(setCount,e.target.value)}/></label></div>
  <p>Five numeric Unix fields only. The start minute is excluded; the search looks up to 366 days ahead. Both restricted day fields match when either matches. When a day field starts with *, both day fields must match. Sunday is 0 or 7.</p>
  <div className="p26-actions"><button type="button" onClick={run}>Preview runs</button><button type="button" disabled={!result?.length} onClick={()=>{if(result?.length)save('cron-preview.csv','text/csv','utc_time\n'+result.join('\n')+'\n');}}>Download CSV</button></div>
  {error&&<p role="alert">{error}</p>}
  {result&&<div aria-label="Preview results"><p role="status">{result.length?result.length+' scheduled times found.':'No matching dates in the next 366 days.'}</p><ol>{result.map(t=><li key={t}><time dateTime={t}>{t}</time></li>)}</ol></div>}
 </div>;
}
function Watch(){
 const [watch,setWatch]=useState(newWatch),[at,setAt]=useState(0);
 const running=watch.started!==null,elapsed=elapsedWatch(watch,at),capped=elapsed>=360000000;
 useEffect(()=>{
  if(!running||capped)return;
  const timer=setInterval(()=>setAt(performance.now()),47);
  const sync=()=>setAt(performance.now());
  document.addEventListener('visibilitychange',sync);
  return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',sync);};
 },[running,capped]);
 function action(a:Parameters<typeof tickWatch>[2]){
  const now=performance.now();setAt(now);setWatch(w=>tickWatch(w,now,a));
 }
 return <div className="p26-stack">
  <p aria-label="Elapsed time" style={{fontVariantNumeric:'tabular-nums',fontSize:'clamp(1.5rem,7vw,3rem)',margin:'0'}}>{formatWatch(elapsed)}</p>
  <div className="p26-actions">
   <button type="button" disabled={capped} onClick={()=>action(running?'pause':'start')}>{running?'Pause':watch.total?'Resume':'Start'}</button>
   <button type="button" disabled={!running||capped||watch.laps.length>=100} onClick={()=>action('lap')}>Lap</button>
   <button type="button" onClick={()=>action('reset')}>Reset</button>
   <button type="button" disabled={!watch.laps.length} onClick={()=>save('stopwatch-laps.csv','text/csv',lapsCsv(watch.laps))}>Download laps CSV</button>
  </div>
  <p role="status">{capped?'Reached the 100-hour limit. Reset to time another task.':running?'Running.':watch.total?'Paused.':'Ready.'} {watch.laps.length} of 100 laps recorded.</p>
  {watch.laps.length>0&&<ol aria-label="Recorded laps">{watch.laps.map((ms,i)=><li key={ms}>Split {formatWatch(ms-(watch.laps[i-1]??0))} · Total {formatWatch(ms)}</li>)}</ol>}
  <p>This elapsed timer has no alarm. Reloading or closing the page clears the laps; use the CSV to keep them.</p>
 </div>;
}
function Scale(){
 const [step,setStep]=useState('4'),[root,setRoot]=useState('16'),[multipliers,setMultipliers]=useState('0 1 2 3 4');
 const [result,setResult]=useState<ReturnType<typeof spacingScale>|null>(null),[error,setError]=useState('');
 function edit(set:(s:string)=>void,value:string){set(value);setResult(null);setError('');}
 function run(){try{setResult(spacingScale(step,root,multipliers));setError('');}catch(e){setResult(null);setError(errorText(e));}}
 const css=result?spacingCss(result):'';
 return <div className="p26-stack">
  <div className="p26-fields">
   <label>Base increment (px)<input inputMode="numeric" maxLength={2} value={step} onChange={e=>edit(setStep,e.target.value)}/></label>
   <label>Root font size (px)<input inputMode="numeric" maxLength={2} value={root} onChange={e=>edit(setRoot,e.target.value)}/></label>
   <label>Multipliers<input maxLength={120} value={multipliers} onChange={e=>edit(setMultipliers,e.target.value)}/></label>
  </div>
  <p>Enter up to 16 different whole-number multipliers separated by spaces or commas. Rem values round to six places.</p>
  <div className="p26-actions"><button type="button" onClick={run}>Build spacing scale</button><button type="button" disabled={!css} onClick={()=>save('spacing-scale.css','text/css',css)}>Download CSS</button></div>
  {error&&<p role="alert">{error}</p>}
  {result&&<><ul aria-label="Spacing tokens">{result.map(({multiplier,px,rem})=><li key={multiplier}><code>--space-{multiplier}</code> · {px}px · {rem}rem<div aria-hidden="true" style={{background:'currentColor',height:5,marginBlock:6,width:'min(100%, '+px+'px)'}}/></li>)}</ul><pre>{css}</pre></>}
 </div>;
}
export function PracticalB27Workspace({slug,title,description}:{slug:string;title:string;description:string}){
 const [ready,setReady]=useState(false);
 useEffect(()=>{const frame=requestAnimationFrame(()=>setReady(true));return()=>cancelAnimationFrame(frame);},[]);
 if(!isPracticalB27(slug))return null;
 return <section className="p26"><header><p>ON YOUR DEVICE</p><h1><StudioGlyph id={slug} size={38}/>{title}</h1><p>{description}</p></header><fieldset aria-label={title} disabled={!ready}>{slug==='cron-expression-preview'?<Cron/>:slug==='lap-stopwatch'?<Watch/>:<Scale/>}</fieldset></section>;
}
