'use client';
import {downloadLocal} from '@/lib/download-local';
import {StudioGlyph} from '@/components/studio-glyph';
import {useState} from 'react';
import Link from '@/components/browser-link';
import {ArrowLeft,BookOpen,ChevronRight,Clipboard,Download,LockKeyhole,RotateCcw} from 'lucide-react';
import {calculatePlanning,getPlanningTool,planningDefaults,type PlanningResult} from '@/lib/planning-tools';
import {practicalPlanningGuides} from '@/lib/practical-planning-guides';
import {RelatedCalculators} from './planning-browse';
import './planning-studio.css';

export function PlanningWorkspace({slug}:{slug:string}){
 const tool=getPlanningTool(slug), guides=practicalPlanningGuides.filter(g=>g.tool===slug);
 const [values,setValues]=useState<Record<string,string>>(()=>tool?planningDefaults(tool):{});
 const [notice,setNotice]=useState('');
 if(!tool)return null;
 let result:PlanningResult|undefined,error='';
 try{result=calculatePlanning(slug,values);}catch(e){error=e instanceof Error?e.message:'Check your inputs.';}
 const text=result?[tool.title,result.label+': '+result.value,...result.details.map(d=>d.label+': '+d.value),result.note??''].filter(Boolean).join('\n'):'';
 const reset=()=>{setValues(planningDefaults(tool));setNotice('');};
 const download=()=>{void downloadLocal(new Blob([text],{type:'text/plain;charset=utf-8'}),'pdf-studio-'+slug+'.txt')
  .then(setNotice).catch(()=>setNotice('Could not save the result. Check your storage and try again.'));};
 return <main className="planning-page"><div className="plan-trail"><Link className="planning-back" href="/planning"><ArrowLeft size={16} aria-hidden="true"/> Planning tools</Link>
   <span className="planning-private"><LockKeyhole size={14} aria-hidden="true"/> On your device</span></div>
  <header className="plan-title"><StudioGlyph id={tool.slug} category="planning" size={50}/><div><p className="planning-eyebrow">{tool.category}</p><h1>{tool.title}</h1></div><p>{tool.description}</p></header>
  <div className="planning-grid"><section className="planning-panel"><div className="planning-panel-head"><h2>Your values</h2><button type="button" onClick={reset}><RotateCcw size={16} aria-hidden="true"/> Reset sample</button></div>
   <div className="planning-fields">{tool.fields.map(f=><label key={f.id}>{f.label}<input type={f.kind==='number'?'number':f.kind} min={f.kind==='date'?'1900-01-01':f.min} max={f.kind==='date'?'2200-12-31':f.max} step={f.kind==='number'?'any':undefined} inputMode={f.kind==='number'?'decimal':undefined} value={values[f.id]??''} onChange={e=>{setValues(v=>({...v,[f.id]:e.target.value}));setNotice('');}}/></label>)}</div>
  </section><section className="planning-panel planning-result" data-valid={!!result}><div className="planning-panel-head"><h2>Live result</h2>{result&&<span className="planning-live">Auto-updates</span>}</div>
   <div role="status" className="planning-output">{result?<><p>{result.label}</p><output className="planning-value">{result.value}</output><dl>{result.details.map(d=><div key={d.label}><dt>{d.label}</dt><dd>{d.value}</dd></div>)}</dl>{result.note&&<p className="planning-note">{result.note}</p>}</>:<p className="planning-error">{error}</p>}</div>
   <div className="planning-actions"><button type="button" disabled={!result} onClick={async()=>{try{await navigator.clipboard.writeText(text);setNotice('Copied result.');}catch{setNotice('Clipboard unavailable. Download the text instead.');}}}><Clipboard size={16} aria-hidden="true"/> Copy result</button><button className="planning-primary" type="button" disabled={!result} onClick={download}><Download size={16} aria-hidden="true"/> Download</button></div><p role="status" className="planning-note">{notice}</p>
  </section></div>
  <p className="planning-note">Calculations take place in your browser. Estimates depend on the assumptions and inputs shown.</p>
  {guides.length>0&&<nav className="planning-related" aria-label="Worked calculator guides"><h2>Try a worked example</h2><div className="plan-links">{guides.map(g=><Link key={g.slug} href={'/planning/guides/'+g.slug}><BookOpen size={19} aria-hidden="true"/><span>{g.title}</span><ChevronRight size={16} aria-hidden="true"/></Link>)}</div></nav>}
  <RelatedCalculators tool={tool}/>
 </main>;
}
