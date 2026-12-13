"use client";
import {StudioGlyph} from './studio-glyph';

import {useRef,useState,useSyncExternalStore} from 'react';
import {emergencyContactCard,groupedHeaderTable,weeklyRota,type PracticalB36Slug} from '@/lib/practical-b36';
import {practicalB36Samples as samples} from '@/lib/practical-b36-samples';
import './practical-b36.css';

const subscribe=()=>()=>{};
type Form={main:string;detail:string;lang:string;body:string};
type Result={kind:'table';data:ReturnType<typeof groupedHeaderTable>}|{kind:'rota';data:ReturnType<typeof weeklyRota>}|{kind:'card';data:ReturnType<typeof emergencyContactCard>};
const which={
 'grouped-header-html-table':'table',
 'weekly-availability-rota':'rota',
 'printable-emergency-contact-card':'card',
} as const;
const titleFor={table:'Build table',rota:'Plan rota',card:'Build card'};
const defaults=(kind:Result['kind']):Form=>({main:kind==='rota'?'Mon,Tue,Wed,Thu,Fri,Sat,Sun':'',detail:kind==='rota'?'3':kind==='card'?'wallet':'',lang:'en',body:''});
function download(text:string,isRota:boolean,filename:string){
 const url=URL.createObjectURL(new Blob([text],{type:isRota?'text/plain;charset=utf-8':'text/html;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download=filename;a.click();
 setTimeout(()=>URL.revokeObjectURL(url),1500);
}
export function PracticalB36Workspace({slug,title,description}:{slug:PracticalB36Slug;title:string;description:string}){
 const kind=which[slug], ready=useSyncExternalStore(subscribe,()=>true,()=>false);
 const [form,setForm]=useState<Form>(()=>defaults(kind)),[result,setResult]=useState<Result|null>(null),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const generation=useRef(0);
 function replace(next:Form){generation.current++;setForm(next);setResult(null);setError('');setNotice('');}
 function change<K extends keyof Form>(name:K,value:Form[K]){replace({...form,[name]:value});}
 function run(){
  generation.current++;setError('');setNotice('');
  try{
   if(kind==='table')setResult({kind,data:groupedHeaderTable(form.main,form.detail,form.body)});
   else if(kind==='rota')setResult({kind,data:weeklyRota(form.body,form.main,form.detail)});
   else setResult({kind,data:emergencyContactCard(form.main,form.body,form.detail,form.lang)});
  }catch(e){setResult(null);setError(e instanceof Error?e.message:'Check the input and try again.');}
 }
 function save(){
  if(!result)return;
  const name=result.kind==='table'?'pdf-studio-grouped-header-table.html':result.kind==='rota'?'pdf-studio-weekly-rota.txt':'pdf-studio-contact-card.html';
  download(result.kind==='rota'?result.data.output:result.data.html,result.kind==='rota',name);
 }
 async function copy(){
  if(!result)return;
  const token=++generation.current;
  try{await navigator.clipboard.writeText(result.kind==='rota'?result.data.output:result.data.html);if(token===generation.current)setNotice('Copied to clipboard.');}
  catch{if(token===generation.current)setNotice('Clipboard unavailable. You can still use the download.');}
 }
 const label=kind==='table'?'Table caption':kind==='rota'?'Days to cover':'Heading';
 return <section className="everyday-shell practical-b36" aria-busy={!ready}>
  <header><h1><StudioGlyph id={slug} size={38}/>{title}</h1><p>{description}</p></header>
  <form onSubmit={e=>{e.preventDefault();run();}}>
   <fieldset disabled={!ready} className="p36-fields">
    <legend>Set up your {kind==='rota'?'rota':kind}</legend>
    <label>{label}<input value={form.main} maxLength={100} onChange={e=>change('main',e.currentTarget.value)}/></label>
    {kind==='table'&&<label>Column groups<textarea rows={3} value={form.detail} maxLength={12000} spellCheck={false} onChange={e=>change('detail',e.currentTarget.value)}/><small>One group per line: Group | First column | Second column. Use two to four groups.</small></label>}
    {kind==='rota'&&<label>Maximum per person<select value={form.detail} onChange={e=>change('detail',e.currentTarget.value)}>{[1,2,3,4,5,6,7].map(n=><option key={n} value={n}>{n}</option>)}</select><small>Use comma-separated day names, such as Mon,Wed,Fri. Each selected day needs one person.</small></label>}
    {kind==='card'&&<div className="p36-pair">
     <label>Card size<select value={form.detail} onChange={e=>change('detail',e.currentTarget.value)}><option value="wallet">Wallet (86 × 54 mm target)</option><option value="a6">Large (A6 target)</option></select></label>
     <label>Card language<select value={form.lang} onChange={e=>change('lang',e.currentTarget.value)}>{[['en','English'],['te','Telugu'],['hi','Hindi'],['es','Spanish'],['ar','Arabic'],['ur','Urdu'],['und','Mixed or unspecified']].map(([code,name])=><option key={code} value={code}>{name}</option>)}</select></label>
    </div>}
    <label>{kind==='table'?'Data rows':kind==='rota'?'People and availability':'Contact fields'}<textarea rows={6} value={form.body} maxLength={12000} spellCheck={false} onChange={e=>change('body',e.currentTarget.value)}/><small>
     {kind==='table'?'One row per line: Row heading | Value | Value. Use | to separate cells.':kind==='rota'?'One person per line: Name | Mon,Tue,Fri, or Name | all. Unlisted days are unavailable.':'One field per line: Label | Value. Enter short lines and include only details you intend to share.'}
    </small></label>
    <div className="p36-actions">
     {samples[kind].map(example=><button key={example.label} type="button" onClick={()=>replace({main:example.main,detail:example.detail,body:example.body,lang:'lang' in example?example.lang:'en'})}>{example.label}</button>)}
     <button type="button" onClick={()=>replace(defaults(kind))}>Clear</button>
     <button className="p36-primary" type="submit">{titleFor[kind]}</button>
    </div>
   </fieldset>
  </form>
  {error&&<p role="alert" className="p36-error">{error}</p>}
  <p role="status">{notice||(result?'Result ready.':'')}</p>
  {result&&<section aria-label="Result" className="p36-result">
   <h2>Preview</h2>
   {result.kind==='table'&&<div className="p36-scroll" role="region" tabIndex={0} aria-label="Scrollable table preview">
    <table><caption>{result.data.caption}</caption><colgroup span={1}/>{result.data.groups.map((g,i)=><colgroup key={i} span={g.leaves.length}/>)}
     <thead><tr><th scope="col" rowSpan={2}>Row</th>{result.data.groups.map((g,i)=><th key={i} id={'p36-group-'+i} scope="colgroup" colSpan={g.leaves.length}>{g.label}</th>)}</tr>
     <tr>{result.data.columns.map(({name,g,c})=><th key={g+'-'+c} id={'p36-col-'+g+'-'+c} scope="col" headers={'p36-group-'+g}>{name}</th>)}</tr></thead>
     <tbody>{result.data.rows.map((r,i)=><tr key={i}><th scope="row" id={'p36-row-'+i}>{r.name}</th>{r.cells.map((value,j)=>{const {g,c}=result.data.columns[j];return <td key={j} headers={'p36-row-'+i+' p36-group-'+g+' p36-col-'+g+'-'+c}>{value}</td>;})}</tr>)}</tbody>
    </table>
   </div>}
   {result.kind==='rota'&&<><ol className="p36-rota">{result.data.entries.map(r=><li key={r.day}><strong>{r.day}</strong> <span>{r.name}</span></li>)}</ol><h3>Assignments per person</h3><p>{result.data.loads.map(r=>r.name+': '+r.count).join(' · ')}</p><p>Among plans that fit, this minimizes the sum of squared assignment counts. For equal scores, earlier names take earlier days.</p></>}
   {result.kind==='card'&&<><article className="p36-contact" lang={form.lang} aria-label="Contact card preview"><h3 dir="auto">{result.data.heading}</h3><dl>{result.data.fields.map(f=><div key={f.label}><dt dir="auto">{f.label}</dt><dd dir="auto">{f.value}</dd></div>)}</dl></article><p>Open the downloaded HTML in a browser and use Print at Actual Size. Check the preview before trimming. Long text and fallback fonts can make the card taller. This card does not call, notify or validate a number.</p></>}
   <div className="p36-actions">
    {result.kind!=='card'&&<button type="button" onClick={()=>void copy()}>{result.kind==='table'?'Copy table HTML':'Copy rota'}</button>}
    <button type="button" className="p36-primary" onClick={save}>{result.kind==='table'?'Download table HTML':result.kind==='rota'?'Download rota TXT':'Download printable HTML'}</button>
   </div>
  </section>}
  <p>{kind==='card'?'Your contact details stay in this page and the file you save. Nothing is stored or sent by the tool.':kind==='table'?'The table is created on your device. It has explicit row, group and column associations; test it in context with your assistive technology.':'This is a single-week draft. No calendars, reminders or sign-ins. Availability and names stay on this page.'}</p>
 </section>;
}
