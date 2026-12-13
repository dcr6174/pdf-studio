'use client';
import {StudioGlyph} from './studio-glyph';
import {useEffect,useId,useRef,useState} from 'react';
import {foldedNameTents,seededGroups,mountingMarks,type PracticalB41Slug} from '@/lib/practical-b41';
import {practicalB41Samples} from '@/lib/practical-b41-samples';
import './practical-b26.css';

type Values={source:string;paper:string;count:string;seed:string;span:string;left:string;right:string};
const defaults:Values={source:'',paper:'A4',count:'',seed:'',span:'',left:'',right:''};
type Result={summary:string;text?:string;pdf?:Uint8Array};
export function PracticalB41Workspace({slug,title,description}:{slug:PracticalB41Slug;title:string;description:string}){
 const [ready,setReady]=useState(false),[fields,setFields]=useState(defaults),[error,setError]=useState(''),[busy,setBusy]=useState(false),[result,setResult]=useState<Result|null>(null);
 const heading=useId(),sourceId=useId(),paperId=useId(),epoch=useRef(0);
 const tents=slug==='printable-folded-name-tents',groups=slug==='seeded-group-divider';
 useEffect(()=>{const active=epoch;const frame=requestAnimationFrame(()=>setReady(true));return()=>{cancelAnimationFrame(frame);active.current++;};},[]);
 function invalidate(){epoch.current++;setResult(null);setError('');setBusy(false);}
 function edit(key:keyof Values,value:string){invalidate();setFields(v=>({...v,[key]:value}));}
 async function run(){
  invalidate();const request=epoch.current;setBusy(true);
  try{
   let data:Result;
   if(tents){
    const r=await foldedNameTents(fields.source,fields.paper);
    data={summary:r.count+' tents across '+r.pages+(r.pages===1?' page':' pages'),pdf:r.bytes};
   }else if(groups){
    const r=seededGroups(fields.source,fields.count,fields.seed);
    data={summary:r.participants+' participants in '+r.groups.length+' groups',
     text:r.groups.map((g,i)=>'Group '+(i+1)+': '+g.join(', ')).join('\n')};
   }else{
    const r=mountingMarks(fields.span,fields.left,fields.right,fields.count);
    data={summary:r.positions.length+' marks · '+r.nominalGap+' mm nominal gap',
     text:r.positions.map((value,i)=>'Mark '+(i+1)+': '+value+' mm').join('\n')};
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
  <fieldset aria-label={title} disabled={!ready}>
   <form className="p26-stack" onSubmit={e=>{e.preventDefault();void run();}}>
    <div className="p26-actions">{practicalB41Samples[slug].map(({name,...values})=><button type="button" key={name} onClick={()=>{invalidate();setFields({...defaults,...values});}}>{name}</button>)}</div>
    {(tents||groups)&&<div><label htmlFor={sourceId}>{tents?'Names for the tents':'Participant names'}</label><textarea id={sourceId} rows={6} maxLength={4000} spellCheck={false} value={fields.source} onChange={e=>edit('source',e.target.value)}/></div>}
    {tents?<><div className="p26-fields"><div><label htmlFor={paperId}>Paper size</label><select id={paperId} value={fields.paper} onChange={e=>edit('paper',e.target.value)}><option>A4</option><option>Letter</option></select></div></div><p>Enter one name per line, up to 40. The PDF font supports Latin text and common accents. Print single-sided at Actual Size, cut the solid outlines and fold the dashed centre lines.</p></>:
     groups?<><div className="p26-fields">
     <label>Number of groups<input inputMode="numeric" maxLength={2} value={fields.count} onChange={e=>edit('count',e.target.value)}/></label>
     <label>Shuffle seed<input inputMode="numeric" maxLength={10} value={fields.seed} onChange={e=>edit('seed',e.target.value)}/></label>
    </div><p>Use 2–60 distinct names, one per line. The seed makes a split repeatable. Group sizes differ by at most one; skills and preferences are not used.</p></>:
     <><div className="p26-fields">
     <label>Full span (mm)<input inputMode="decimal" maxLength={10} value={fields.span} onChange={e=>edit('span',e.target.value)}/></label>
     <label>Start setback (mm)<input inputMode="decimal" maxLength={10} value={fields.left} onChange={e=>edit('left',e.target.value)}/></label>
     <label>End setback (mm)<input inputMode="decimal" maxLength={10} value={fields.right} onChange={e=>edit('right',e.target.value)}/></label>
     <label>Number of marks<input inputMode="numeric" maxLength={3} value={fields.count} onChange={e=>edit('count',e.target.value)}/></label>
    </div><p>Enter millimetres with up to three decimal places. Every position is measured from the same start edge. This is a layout aid, not fastening or load guidance.</p></>}
    <div className="p26-actions"><button type="submit" disabled={busy}>{tents?'Create name tents':groups?'Build groups':'Plan marks'}</button><button type="button" onClick={()=>{invalidate();setFields(defaults);}}>Reset</button></div>
   </form>
   {error&&<p role="alert">{error}</p>}
   {result&&<section aria-label="Result"><p role="status">{result.summary}</p>{result.text&&<pre>{result.text}</pre>}
    <button type="button" onClick={()=>save(result)}>{result.pdf?'Download PDF':'Download text report'}</button></section>}
  </fieldset>
 </section>;
}
