'use client';
import {StudioGlyph} from './studio-glyph';
import {useState,type CSSProperties,type FormEvent} from 'react';
import {adMetrics,buttonStates,sampling} from '@/lib/practical-b30';
import './practical-b30.css';
const fields={
 button:[['style','Button style','select',['solid','outline']],['fore','Text color','text'],['surface','Preview surface color','text'],['bg','Fill or border color','text'],['hover','Hover color','text'],['ring','Keyboard focus color','text'],['pad','Vertical padding (px)','numeric'],['wide','Horizontal padding (px)','numeric'],['radius','Corner radius (px)','numeric']],
 ad:[['spend','Spend','decimal'],['impressions','Impressions','numeric'],['clicks','Clicks','numeric']],
 draw:[['population','Population','numeric'],['marked','Marked items','numeric'],['draws','Items drawn','numeric'],['mode','Matching rule','select',['exact','at-least','at-most']],['target','Target marked count','numeric']],
} as const;
const examples={
 button:{style:'solid',fore:'#ffffff',surface:'#ffffff',bg:'#124078',hover:'#0e315d',ring:'#111111',pad:'12',wide:'20',radius:'12'},
 ad:{spend:'120.00',impressions:'8000',clicks:'160'},
 draw:{population:'12',marked:'3',draws:'4',mode:'exact',target:'1'},
};
const rules:Record<string,string>={exact:'Exactly','at-least':'At least','at-most':'At most',solid:'Solid',outline:'Outline'};
function download(name:string,type:string,value:string){
 const href=URL.createObjectURL(new Blob([value],{type})),a=document.createElement('a');
 a.href=href;a.download='pdf-studio-'+name;a.click();setTimeout(()=>URL.revokeObjectURL(href),1000);
}
type Result={kind:'button';value:ReturnType<typeof buttonStates>}|{kind:'ad';value:ReturnType<typeof adMetrics>}|{kind:'draw';value:ReturnType<typeof sampling>};
export function PracticalB30Workspace({slug,title,description}:{slug:string;title:string;description:string}){
 const kind=slug==='css-button-state-builder'?'button':slug==='ad-campaign-metrics'?'ad':'draw';
 const [values,setValues]=useState<Record<string,string>>({}),[result,setResult]=useState<Result|null>(null),[error,setError]=useState('');
 function calculate(input:Record<string,string>){
  try{setResult(kind==='button'?{kind,value:buttonStates(input)}:kind==='ad'?{kind,value:adMetrics(input)}:{kind,value:sampling(input)});setError('');}
  catch(e){setResult(null);setError(e instanceof Error?e.message:'Check your entries and try again.');}
 }
 function run(e:FormEvent){e.preventDefault();calculate(values);}
 function change(key:string,value:string){setValues(v=>({...v,[key]:value}));setResult(null);setError('');}
 const r=result?.value;
 const demo=result?.kind==='button'?result.value:null;
 return <section className="everyday-shell practical-b30">
  <header><h1><StudioGlyph id={slug} size={38}/>{title}</h1><p>{description}</p><p>Runs on this device. Your entries are not uploaded.</p></header>
  <form onSubmit={run}>
   <div className="p30-fields">{fields[kind].map(([key,label,mode,options])=><label key={key}>{label}{options?
    <select aria-label={label} value={values[key]??''} onChange={e=>change(key,e.target.value)} required><option value="">Choose…</option>{options.map(x=><option key={x} value={x}>{rules[x]}</option>)}</select>:
    <input type="text" inputMode={mode==='select'?'text':mode} spellCheck={false} maxLength={20} value={values[key]??''} onChange={e=>change(key,e.target.value)} required/>}</label>)}</div>
   <p>{kind==='button'?'Use colors such as #124078. Contrast compares supplied colors, not overall accessibility. Copy the CSS into your own project.':kind==='ad'?'Use one reporting period and currency, with at most one counted click per impression. This reports observed metrics only.':'Choose 1–500 equally likely items. Draw without returning items; the result uses exact counts and a rounded percentage.'}</p>
   <div className="p30-actions">
    <button type="submit">{kind==='button'?'Build button':'Calculate'}</button>
    <button type="button" onClick={()=>{setValues(examples[kind]);calculate(examples[kind]);}}>Try sample</button>
    <button type="button" onClick={()=>{setValues({});setResult(null);setError('');}}>Clear</button>
   </div>
   {error&&<p role="alert">{error}</p>}
  </form>
  {result&&<div className="p30-result" aria-label="Results"><h2>Result</h2>
   {demo&&<>
    <div className="p30-preview" style={{backgroundColor:demo.surface}}><button className="p30-demo" style={{'--p30-text':demo.fore,'--p30-fill':demo.outline?'transparent':demo.bg,'--p30-border':demo.bg,'--p30-hover':demo.hover,'--p30-ring':demo.ring,'--p30-y':demo.pad+'px','--p30-x':demo.wide+'px','--p30-radius':demo.radius+'px'} as CSSProperties} type="button">Preview button</button></div>
    <p role="status">Normal contrast {demo.normalContrast}:1 · Hover {demo.hoverContrast}:1 · Focus ring against preview surface {demo.ringContrast}:1</p>
    <label>Generated CSS<textarea rows={9} value={demo.css} readOnly/></label>
   </>}
   {result.kind==='ad'&&<p role="status">Cost per thousand: {result.value.costPerThousand} · Cost per click: {result.value.costPerClick??'Unavailable (no clicks)'} · Click-through: {result.value.clickThroughPercent}%</p>}
   {result.kind==='draw'&&<><p role="status">Probability: {result.value.fraction} ({result.value.percent}%)</p><p>Matching selections: {result.value.favorable} of {result.value.total}. Possible marked totals: {result.value.possibleMinimum}–{result.value.possibleMaximum}.</p></>}
   <button type="button" onClick={()=>download(demo?'button-states.css':kind==='ad'?'ad-campaign-metrics.json':'sampling-probability.json',demo?'text/css':'application/json',demo?demo.css:JSON.stringify(r,null,2)+'\n')}>{demo?'Download CSS':'Download JSON'}</button>
  </div>}
 </section>;
}
