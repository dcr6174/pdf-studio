'use client';
import {StudioGlyph} from './studio-glyph';
import {useEffect,useId,useRef,useState} from 'react';
import {knockoutBracket,staggeredLayout,serviceTimeline,type PracticalB42Slug} from '@/lib/practical-b42';
import {practicalB42Samples} from '@/lib/practical-b42-samples';
import './practical-b26.css';

const defaults={source:'',paper:'A4',span:'',tile:'',joint:'',rows:'',pattern:'Half module',desks:'1'};
type Inputs=typeof defaults;
type Result={summary:string;report?:string;pdf?:Uint8Array};
export function PracticalB42Workspace({slug,title,description}:{slug:PracticalB42Slug;title:string;description:string}){
 const [ready,setReady]=useState(false),[fields,setFields]=useState(defaults),[error,setError]=useState(''),[busy,setBusy]=useState(false),[result,setResult]=useState<Result|null>(null);
 const id=useId(),epoch=useRef(0),bracket=slug==='printable-knockout-bracket',tiles=slug==='staggered-tile-dry-layout';
 useEffect(()=>{const active=epoch;const frame=requestAnimationFrame(()=>setReady(true));return()=>{cancelAnimationFrame(frame);active.current++;};},[]);
 function invalidate(){epoch.current++;setResult(null);setError('');setBusy(false);}
 function edit(key:keyof Inputs,value:string){invalidate();setFields(v=>({...v,[key]:value}));}
 async function run(){
  invalidate();const request=epoch.current;setBusy(true);
  try{
   let data:Result;
   if(bracket){
    const r=await knockoutBracket(fields.source,fields.paper);
    data={summary:r.entrants+' entrants · '+r.matches+' matches',pdf:r.bytes};
   }else if(tiles){
    const r=staggeredLayout(fields.span,fields.tile,fields.joint,fields.rows,fields.pattern);
    data={summary:r.length+' rows · '+r.reduce((n,row)=>n+row.segments.length,0)+' pieces',
     report:r.map((row,i)=>'Row '+(i+1)+' · offset '+row.offset+' mm: '+(row.segments.join(', ')||'no pieces')+' mm · '+row.full+' full · edge gaps '+row.startGap+' / '+row.endGap+' mm').join('\n')};
   }else{
    const r=serviceTimeline(fields.source,fields.desks);
    data={summary:r.waited+' waiting · '+r.maxWait+' min longest wait · finish '+r.finish+' min',
     report:r.jobs.map(j=>j.name+' · desk '+j.desk+' · arrival '+j.arrival+' · start '+j.start+' · end '+j.end+' · wait '+j.wait+' min').join('\n')};
   }
   if(epoch.current===request)setResult(data);
  }catch(err){if(epoch.current===request)setError(err instanceof Error?err.message:'Check the entries and try again.');}
  finally{if(epoch.current===request)setBusy(false);}
 }
 function save(data:Result){
  const blob=data.pdf?new Blob([Uint8Array.from(data.pdf).buffer],{type:'application/pdf'}):
   new Blob([data.summary+'\n'+data.report+'\n'],{type:'text/plain;charset=utf-8'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='pdf-studio-'+slug+(data.pdf?'.pdf':'.txt');a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
 }
 const field=(key:keyof Inputs,name:string,numeric=false)=><div><label htmlFor={id+key}>{name}</label><input id={id+key} inputMode={numeric?'numeric':'decimal'} maxLength={10} value={fields[key]} onChange={e=>edit(key,e.target.value)}/></div>;
 return <section className="p26" aria-labelledby={id+'title'}>
  <header><p>ON YOUR DEVICE</p><h1 id={id+'title'}><StudioGlyph id={slug} size={38}/>{title}</h1><p>{description}</p></header>
  <fieldset aria-label={title} disabled={!ready}>
   <form className="p26-stack" onSubmit={e=>{e.preventDefault();void run();}}>
    <div className="p26-actions">{practicalB42Samples[slug].map(({name,...values})=><button type="button" key={name} onClick={()=>{invalidate();setFields({...defaults,...values});}}>{name}</button>)}</div>
    {!tiles&&<div><label htmlFor={id+'source'}>{bracket?'Entrant labels':'Arrival and service list'}</label><textarea id={id+'source'} rows={6} maxLength={4000} spellCheck={false} value={fields.source} onChange={e=>edit('source',e.target.value)}/></div>}
    {bracket?<><div className="p26-fields"><div><label htmlFor={id+'paper'}>Paper size</label><select id={id+'paper'} value={fields.paper} onChange={e=>edit('paper',e.target.value)}><option>A4</option><option value="Letter">US Letter</option></select></div></div><p>Enter 4, 8 or 16 distinct labels in first-round order, one per line. Use short Latin names or common accents. No automatic seeding or byes.</p></>:
     tiles?<><div className="p26-fields">
     {field('span','Row span (mm)')}{field('tile','Tile length (mm)')}{field('joint','Joint width (mm)')}{field('rows','Rows',true)}
     <div><label htmlFor={id+'pattern'}>Offset pattern</label><select id={id+'pattern'} value={fields.pattern} onChange={e=>edit('pattern',e.target.value)}><option>Half module</option><option>Third module</option></select></div>
    </div><p>Offsets include the joint. Use up to 24 straight rows. Lengths are rounded to 0.01 mm. No border trims, cut loss, material ordering or installation guidance.</p></>:
     <><div className="p26-fields">{field('desks','Number of desks',true)}</div>
     <p>Enter one job per line: Label | arrival minute | service minutes. List arrivals in order; ties follow the list. Desks are identical with no breaks or interruptions.</p></>}
    <div className="p26-actions"><button type="submit" disabled={busy}>{bracket?'Create bracket':tiles?'Plan tile rows':'Build timeline'}</button><button type="button" onClick={()=>{invalidate();setFields(defaults);}}>Reset</button></div>
   </form>
   {error&&<p role="alert">{error}</p>}
   {result&&<section aria-label="Result"><p role="status">{result.summary}</p>{result.report&&<pre>{result.report}</pre>}
    <button type="button" onClick={()=>save(result)}>{result.pdf?'Download PDF':'Download text report'}</button></section>}
  </fieldset>
 </section>;
}
