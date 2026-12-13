'use client';
import {StudioGlyph} from './studio-glyph';
import {useEffect,useId,useRef,useState} from 'react';
import {bakersFormula,clockText,printerCheckSheet,raceCheckpoints,type PracticalB40Slug} from '@/lib/practical-b40';
import {practicalB40Samples} from '@/lib/practical-b40-samples';
import './practical-b26.css';

type Values={paper:string;orientation:string;unit:string;distance:string;interval:string;duration:string;source:string;mass:string};
const defaults:Values={paper:'A4',orientation:'Portrait',unit:'km',distance:'',interval:'',duration:'',source:'',mass:''};
type Result={summary:string;text?:string;pdf?:Uint8Array};
export function PracticalB40Workspace({slug,title,description}:{slug:PracticalB40Slug;title:string;description:string}){
 const [ready,setReady]=useState(false),[fields,setFields]=useState(defaults),[error,setError]=useState(''),[busy,setBusy]=useState(false),[result,setResult]=useState<Result|null>(null);
 const heading=useId(),ingredients=useId(),paperId=useId(),orientationId=useId(),unitId=useId(),epoch=useRef(0);
 const printer=slug==='printer-scale-margin-check-sheet',race=slug==='race-pace-checkpoint-planner';
 useEffect(()=>{const activeEpoch=epoch;const frame=requestAnimationFrame(()=>setReady(true));return()=>{cancelAnimationFrame(frame);activeEpoch.current++;};},[]);
 function invalidate(){epoch.current++;setResult(null);setError('');setBusy(false);}
 function edit(key:keyof Values,value:string){invalidate();setFields(v=>({...v,[key]:value}));}
 async function run(){
  invalidate();const request=epoch.current;setBusy(true);
  try{
   let data:Result;
   if(printer){
    const sheet=await printerCheckSheet(fields.paper,fields.orientation);
    data={summary:fields.paper+' '+fields.orientation+' · '+sheet.width+' × '+sheet.height+' mm · two 100 mm rulers',pdf:sheet.bytes};
   }else if(race){
    const out=raceCheckpoints(fields.distance,fields.interval,fields.duration,fields.unit);
    data={summary:out.checkpoints.length+' checkpoints at uniform pace',
     text:out.checkpoints.map(c=>c.distance+' '+out.unit+' · '+clockText(c.seconds)+(c.finish?' · Finish':'')).join('\n')};
   }else{
    const out=bakersFormula(fields.source,fields.mass);
    data={summary:'Total: '+out.grams.toFixed(1)+' g',
     text:out.ingredients.map(i=>i.name+' · '+i.percentage+'% · '+i.grams.toFixed(1)+' g').join('\n')};
   }
   if(epoch.current===request)setResult(data);
  }catch(err){if(epoch.current===request)setError(err instanceof Error?err.message:'Check the entries and try again.');}
  finally{if(epoch.current===request)setBusy(false);}
 }
 function save(data:Result){
  const blob=data.pdf?new Blob([Uint8Array.from(data.pdf).buffer],{type:'application/pdf'}):
   new Blob([data.summary+'\n'+data.text+'\n'],{type:'text/plain;charset=utf-8'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='pdf-studio-'+slug+(data.pdf?'.pdf':'.txt');a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
 }
 return <section className="p26" aria-labelledby={heading}>
  <header><p>ON YOUR DEVICE</p><h1 id={heading}><StudioGlyph id={slug} size={38}/>{title}</h1><p>{description}</p></header>
  <fieldset aria-label={title} disabled={!ready} data-ready={ready}>
   <form className="p26-stack" onSubmit={e=>{e.preventDefault();void run();}}>
    <div className="p26-actions">{practicalB40Samples[slug].map(({name,...values})=><button type="button" key={name} onClick={()=>{invalidate();setFields({...defaults,...values});}}>{name}</button>)}</div>
    {printer?<><div className="p26-fields">
     <div><label htmlFor={paperId}>Paper size</label><select id={paperId} value={fields.paper} onChange={e=>edit('paper',e.target.value)}><option>A4</option><option>Letter</option></select></div>
     <div><label htmlFor={orientationId}>Orientation</label><select id={orientationId} value={fields.orientation} onChange={e=>edit('orientation',e.target.value)}><option>Portrait</option><option>Landscape</option></select></div>
    </div><p>Print at Actual Size or 100%, then check the paper with a ruler. This page cannot read or change a printer. The 1–20 mm marks are a visual check, not a device specification.</p></>:race?<><div className="p26-fields">
     <div><label htmlFor={unitId}>Distance unit</label><select id={unitId} value={fields.unit} onChange={e=>edit('unit',e.target.value)}><option value="km">Kilometres</option><option value="mi">Miles</option></select></div>
     <label>Course distance<input inputMode="decimal" maxLength={12} value={fields.distance} onChange={e=>edit('distance',e.target.value)} /></label>
     <label>Checkpoint interval<input inputMode="decimal" maxLength={12} value={fields.interval} onChange={e=>edit('interval',e.target.value)} /></label>
     <label>Target finish (h:mm:ss)<input maxLength={8} placeholder="0:30:00" value={fields.duration} onChange={e=>edit('duration',e.target.value)} /></label>
    </div><p>Uniform pace only, up to 100 checkpoints. Distances can have three decimals. The finish is always listed, even when the last interval is shorter.</p></>:<>
     <label>Target batch weight (g)<input inputMode="decimal" maxLength={7} value={fields.mass} onChange={e=>edit('mass',e.target.value)}/></label>
     <div><label htmlFor={ingredients}>Ingredients and percentages</label><textarea id={ingredients} rows={5} maxLength={2000} spellCheck={false} value={fields.source} onChange={e=>edit('source',e.target.value)} /></div>
     <p>One ingredient per line, such as Flour | 100. Put flour first and enter the remaining percentages relative to it. Amounts are rounded to 0.1 g while preserving the target total.</p>
    </>}
    <div className="p26-actions"><button type="submit" disabled={busy}>{printer?'Create check sheet':race?'Build checkpoints':'Scale formula'}</button><button type="button" onClick={()=>{invalidate();setFields(defaults);}}>Reset</button></div>
   </form>
   {error&&<p role="alert">{error}</p>}
   {result&&<section aria-label="Result"><p role="status">{result.summary}</p>{result.text&&<pre>{result.text}</pre>}
    <button type="button" onClick={()=>save(result)}>{result.pdf?'Download PDF':'Download text report'}</button></section>}
  </fieldset>
 </section>;
}
