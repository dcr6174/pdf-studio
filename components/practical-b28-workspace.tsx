'use client';
import {StudioGlyph} from './studio-glyph';
import {useEffect,useId,useState} from 'react';
import {clockZones,clocksAt,eventDistance,fixedInstant,isPracticalB28,viewportPixels,viewportUnits} from '@/lib/practical-b28';
import './practical-b26.css';

const dateProps={type:'datetime-local',min:'1900-01-01T00:00',max:'2099-12-31T23:59',step:1};
const message=(e:unknown)=>e instanceof Error?e.message:'Check your settings and try again.';
const secondNow=()=>Math.floor(Date.now()/1000)*1000;
function useClock(active:boolean){
 const [now,setNow]=useState<number|null>(null);
 useEffect(()=>{
  if(!active)return;
  const sync=()=>setNow(secondNow());
  const initial=setTimeout(sync,0),timer=setInterval(sync,250);
  document.addEventListener('visibilitychange',sync);
  return()=>{clearTimeout(initial);clearInterval(timer);document.removeEventListener('visibilitychange',sync);};
 },[active]);
 return now;
}
function EventCountdown(){
 const [target,setTarget]=useState(''),[offset,setOffset]=useState('Z'),[reference,setReference]=useState('');
 const [run,setRun]=useState<{target:number;reference:number|null}|null>(null),[error,setError]=useState('');
 const now=useClock(run!==null&&run.reference===null);
 const comparison=run?.reference??now;
 const result=run&&comparison!==null?eventDistance(run.target,comparison):null;
 function edit(set:(v:string)=>void,v:string){set(v);setRun(null);setError('');}
 return <form className="p26-stack" onSubmit={e=>{e.preventDefault();try{setRun({target:fixedInstant(target,offset.trim()),reference:reference?fixedInstant(reference,'Z'):null});setError('');}catch(err){setRun(null);setError(message(err));}}}>
  <div className="p26-fields">
   <label>Event date and time<input {...dateProps} value={target} onChange={e=>edit(setTarget,e.target.value)}/></label>
   <label>Event UTC offset<input value={offset} maxLength={6} spellCheck={false} autoComplete="off" onChange={e=>edit(setOffset,e.target.value)}/></label>
  </div>
  <p>Use Z for UTC or an offset like +05:30. For local events, enter the offset in effect on the event date yourself.</p>
  <details><summary>Compare with a fixed time instead</summary><div className="p26-fields"><label>Comparison time (UTC)<input {...dateProps} value={reference} onChange={e=>edit(setReference,e.target.value)}/></label></div></details>
  <div className="p26-actions"><button type="submit">Show countdown</button><button type="button" onClick={()=>{setTarget('');setOffset('Z');setReference('');setRun(null);setError('');}}>Reset</button></div>
  {error&&<p role="alert">{error}</p>}
  {result&&<div aria-label="Countdown result"><p role="status">{result.direction}{run?.reference===null?' · device clock':' · fixed comparison'}</p><output role="timer" aria-live="off" style={{fontSize:'clamp(1.25rem,6vw,2.5rem)',fontVariantNumeric:'tabular-nums'}}>{result.display}</output></div>}
  <p>Days are 24 hours. No alarm, background notification or saved event.</p>
 </form>;
}
const defaultZones=['Asia/Kolkata','Europe/London','America/New_York'];
function WorldClock(){
 const [zones,setZones]=useState(defaultZones),[field,setField]=useState(''),[reference,setReference]=useState<number|null>(null),[error,setError]=useState('');
 const now=useClock(reference===null), selected=zones.filter(Boolean);
 const at=reference??now;
 let rows:ReturnType<typeof clocksAt>=[], clockError='';
 try{if(at!==null)rows=clocksAt(selected,at);}catch(e){clockError=message(e);}
 return <div className="p26-stack">
  <div className="p26-fields">{zones.map((value,index)=><label key={index}>Clock {index+1}<select aria-label={'Clock '+(index+1)} value={value} onChange={e=>{const v=e.target.value;setZones(current=>current.map((z,i)=>i===index?v:z));}}>
   {index>0&&<option value="">None</option>}{clockZones.map(([id,city])=><option key={id} value={id} disabled={zones.includes(id)&&value!==id}>{city}</option>)}
  </select></label>)}</div>
  <details><summary>Compare at a fixed UTC time</summary>
   <form className="p26-stack" onSubmit={e=>{e.preventDefault();try{setReference(fixedInstant(field,'Z'));setError('');}catch(err){setReference(null);setError(message(err));}}}>
    <div className="p26-fields"><label>Compare at (UTC)<input {...dateProps} value={field} onChange={e=>{setField(e.target.value);setReference(null);setError('');}}/></label></div>
    <div className="p26-actions"><button type="submit">Use fixed time</button><button type="button" onClick={()=>{setField('');setReference(null);setError('');}}>Use live time</button></div>
   </form>
  </details>
  <p role="status">{reference===null?'Live device time':'Fixed UTC comparison'}</p>
  {(error||clockError)&&<p role="alert">{error||clockError}</p>}
  <ul aria-label="Selected clocks" aria-live="off">{rows.map(row=><li key={row.zone}><strong>{row.city}</strong> <time dateTime={row.date+'T'+row.clock} style={{fontVariantNumeric:'tabular-nums'}}>{row.date} · {row.clock}</time></li>)}</ul>
  <div className="p26-actions"><button type="button" onClick={()=>{setZones(defaultZones);setField('');setReference(null);setError('');}}>Reset clocks</button></div>
  <p>Dates and daylight saving follow this browser’s time-zone data. The live view uses your device clock, not a time server.</p>
 </div>;
}
function Viewport(){
 const [width,setWidth]=useState('390'),[height,setHeight]=useState('844'),[amount,setAmount]=useState('80'),[unit,setUnit]=useState('vw');
 const [result,setResult]=useState<ReturnType<typeof viewportPixels>|null>(null),[error,setError]=useState('');
 function edit(set:(v:string)=>void,v:string){set(v);setResult(null);setError('');}
 return <form className="p26-stack" onSubmit={e=>{e.preventDefault();try{setResult(viewportPixels(width,height,amount,unit));setError('');}catch(err){setResult(null);setError(message(err));}}}>
  <div className="p26-fields">
   <label>Viewport width (px)<input inputMode="numeric" value={width} maxLength={5} onChange={e=>edit(setWidth,e.target.value)}/></label>
   <label>Viewport height (px)<input inputMode="numeric" value={height} maxLength={5} onChange={e=>edit(setHeight,e.target.value)}/></label>
   <label>Amount<input inputMode="decimal" value={amount} maxLength={9} onChange={e=>edit(setAmount,e.target.value)}/></label>
   <label>Viewport unit<select aria-label="Viewport unit" value={unit} onChange={e=>edit(setUnit,e.target.value)}>{viewportUnits.map(u=><option key={u}>{u}</option>)}</select></label>
  </div>
  <div className="p26-actions"><button type="submit">Calculate pixels</button><button type="button" onClick={()=>{setWidth('390');setHeight('844');setAmount('80');setUnit('vw');setResult(null);setError('');}}>Reset</button></div>
  {error&&<p role="alert">{error}</p>}
  {result&&<div><output aria-label="Pixel result">{result.pixels}px</output><p>Calculated from {result.basis}px × {amount} ÷ 100.</p></div>}
  <p>Use the CSS viewport size, not the screen’s physical pixels. vw uses width, vh uses height, vmin uses the shorter side and vmax uses the longer side. Does not estimate mobile browser bars or dynamic viewport units.</p>
 </form>;
}
export function PracticalB28Workspace({slug,title,description}:{slug:string;title:string;description:string}){
 const [ready,setReady]=useState(false),titleId=useId();
 useEffect(()=>{const frame=requestAnimationFrame(()=>setReady(true));return()=>cancelAnimationFrame(frame);},[]);
 if(!isPracticalB28(slug))return null;
 return <section className="p26" aria-labelledby={titleId}><header><p>ON YOUR DEVICE</p><h1 id={titleId}><StudioGlyph id={slug} size={38}/>{title}</h1><p>{description}</p></header><fieldset aria-label={title} disabled={!ready} data-ready={ready}>{slug==='event-countdown'?<EventCountdown/>:slug==='world-clock'?<WorldClock/>:<Viewport/>}</fieldset></section>;
}
