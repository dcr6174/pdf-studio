'use client';
import {StudioGlyph} from './studio-glyph';
import {useEffect,useId,useState} from 'react';
import {bingoResult,cssRoleTokens,nextWord,seatPlan,type PracticalB43Slug} from '@/lib/practical-b43';
import {practicalB43Samples} from '@/lib/practical-b43-samples';
import './practical-b26.css';

const blank={source:'',extras:'',pool:'',rows:'',cols:''};
type Inputs=typeof blank;
type Output={summary:string;report:string;ext:'txt'|'css';colors?:string[][]};
export function PracticalB43Workspace({slug,title,description}:{slug:PracticalB43Slug;title:string;description:string}){
 const [ready,setReady]=useState(false),[fields,setFields]=useState(blank),[error,setError]=useState(''),[result,setResult]=useState<Output|null>(null);
 const id=useId(),bingo=slug==='word-bingo-call-and-check',seats=slug==='reserved-seat-plan';
 useEffect(()=>{const frame=requestAnimationFrame(()=>setReady(true));return()=>cancelAnimationFrame(frame);},[]);
 function clear(){setResult(null);setError('');}
 function edit(key:keyof Inputs,value:string){clear();setFields(v=>({...v,[key]:value}));}
 function run(){
  clear();
  try{
   let data:Output;
   if(bingo){
    const view=bingoResult(fields.source,fields.extras),wins=view.filter(v=>!v.missing.length);
    data={summary:wins.length?wins.length+' complete '+(wins.length===1?'line':'lines'):'No complete line',report:view.map(v=>v.line+': '+(v.missing.length?'missing '+v.missing.join(', '):'complete')).join('\n'),ext:'txt'};
   }else if(seats){
    const view=seatPlan(fields.source,fields.extras,fields.rows,fields.cols);
    data={summary:view.assigned+' assigned · '+view.reserved+' reserved · '+view.open+' open',report:view.seats.map(v=>v.seat+': '+v.label).join('\n'),ext:'txt'};
   }else{
    const view=cssRoleTokens(fields.source,fields.extras);
    data={summary:view.tests.filter(t=>t.normal).length+' of 4 pairs reach 4.5:1',report:view.tests.map(v=>v.theme+' '+v.role+': '+v.score.toFixed(2)+':1 · '+(v.normal?'reaches 4.5:1':'below 4.5:1')).join('\n')+'\n\n'+view.css,ext:'css',colors:[fields.source.trim().split(/\s+/),fields.extras.trim().split(/\s+/)]};
   }
   setResult(data);
  }catch(err){setError(err instanceof Error?err.message:'Check the entries and try again.');}
 }
 function call(){
  clear();
  try{const value=nextWord(fields.pool,fields.extras);edit('extras',value);}
  catch(err){setError(err instanceof Error?err.message:'Check the call words.');}
 }
 function save(data:Output){
  const content=data.ext==='css'?data.report.slice(data.report.indexOf(':root')):data.summary+'\n'+data.report+'\n';
  const blob=new Blob([content],{type:(data.ext==='css'?'text/css':'text/plain')+';charset=utf-8'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='pdf-studio-'+slug+'.'+data.ext;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
 }
 const field=(key:keyof Inputs,label:string,multi=true)=><div><label htmlFor={id+key}>{label}</label>{multi
  ?<textarea id={id+key} rows={key==='extras'?4:5} maxLength={5000} spellCheck={false} value={fields[key]} onChange={e=>edit(key,e.target.value)}/>
  :<input id={id+key} inputMode="numeric" maxLength={2} value={fields[key]} onChange={e=>edit(key,e.target.value)}/>}</div>;
 return <section className="p26" aria-labelledby={id+'title'}>
  <header><p>ON YOUR DEVICE</p><h1 id={id+'title'}><StudioGlyph id={slug} size={38}/>{title}</h1><p>{description}</p></header>
  <fieldset aria-label={title} disabled={!ready}>
   <form className="p26-stack" onSubmit={e=>{e.preventDefault();run();}}>
    <div className="p26-actions">{practicalB43Samples[slug].map(({name,...values})=><button type="button" key={name} onClick={()=>{clear();setFields({...blank,...values});}}>{name}</button>)}</div>
    {bingo?<><p>Use one row per line with | between words. Use 3 × 3 or 5 × 5 cells and * only for a free center. Enter one prior call per line, or draw from your optional word pool.</p>
     {field('source','Word card')}{field('extras','Called words')}{field('pool','Call word pool (optional)')}
     <button type="button" onClick={call}>Call next word</button>
     {fields.extras.trim()&&<p aria-live="polite">Last call: {fields.extras.trim().split(/\r?\n/).at(-1)}</p>}</>:
     seats?<><p>Enter one person per line. To reserve a seat, write Name | A2. Blocked seats go in their own list, one per line. Rows are labeled A–L.</p>
      <div className="p26-fields">{field('rows','Rows',false)}{field('cols','Seats per row',false)}</div>{field('source','Names and reservations')}{field('extras','Blocked seats (optional)')}</>:
     <><p>For each theme, enter four opaque HEX colors in order: background, body text, accent background, accent label. The report checks each named text pair only, not whole-page accessibility.</p>
      {field('source','Light theme colors')}{field('extras','Dark theme colors')}</>}
    <div className="p26-actions"><button type="submit">{bingo?'Check card':seats?'Build seat plan':'Build role tokens'}</button><button type="button" onClick={()=>{clear();setFields(blank);}}>Reset</button></div>
   </form>
   {error&&<p role="alert">{error}</p>}
   {result&&<section aria-label="Result"><p role="status">{result.summary}</p>
    {result.colors&&<div className="p26-actions">{result.colors.map(([background,color,accent,ink],i)=><div key={i} style={{background,color,padding:12,borderRadius:12}}>{i?'Dark':'Light'} theme <span style={{background:accent,color:ink,padding:'2px 6px',borderRadius:6}}>Accent label</span></div>)}</div>}
    <pre>{result.report}</pre>
    <button type="button" onClick={()=>save(result)}>{result.ext==='css'?'Download CSS':'Download text report'}</button></section>}
  </fieldset>
 </section>;
}
