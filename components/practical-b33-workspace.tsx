'use client';
import {StudioGlyph} from './studio-glyph';
import {useId,useState,type FormEvent} from 'react';
import {availabilityZones,criticalPathB33,truthTableB33,zoneAvailabilityB33,type PracticalB33Slug} from '@/lib/practical-b33';
import './practical-b31.css';
import './practical-b33.css';
const sets={
 'critical-path-planner':{label:'Task dependency rows',button:'Plan dependencies',hint:'Enter 2–40 rows: task ID | duration in whole minutes | comma-separated prerequisite IDs (or -). Scheduling starts at minute zero, assumes unlimited workers, and ignores calendars.',sample:'A | 2 | -\nB | 4 | A\nC | 3 | A\nD | 1 | B,C'},
 'boolean-truth-table':{label:'Boolean expression',button:'Build truth table',hint:'Use up to six case-sensitive variable names. Operators are uppercase, with precedence NOT, AND, XOR, then OR. Parentheses override precedence. Rows start with all zeros.',sample:'A XOR B'},
 'time-zone-availability-overlap':{label:'Dated availability rows',button:'Find overlap',hint:'Enter 2–6 rows: name | zone | start | end. Each date uses YYYY-MM-DDTHH:mm in that person’s zone. Use 2000–2099 and windows of at most 48 hours. Ambiguous or skipped local times are rejected.',sample:'New York | America/New_York | 2026-03-09T09:00 | 2026-03-09T12:00\nLondon | Europe/London | 2026-03-09T13:00 | 2026-03-09T17:00\nKolkata | Asia/Kolkata | 2026-03-09T18:00 | 2026-03-09T21:00'},
};
type Result={kind:'paths';data:ReturnType<typeof criticalPathB33>}|{kind:'truth';data:ReturnType<typeof truthTableB33>}|{kind:'zones';data:ReturnType<typeof zoneAvailabilityB33>};
export function PracticalB33Workspace({slug,title,description}:{slug:PracticalB33Slug;title:string;description:string}){
 const item=sets[slug],id=useId();
 const [input,setInput]=useState(''),[result,setResult]=useState<Result|null>(null),[error,setError]=useState('');
 function run(s:string){try{
  setResult(slug==='critical-path-planner'?{kind:'paths',data:criticalPathB33(s)}:slug==='boolean-truth-table'?{kind:'truth',data:truthTableB33(s)}:{kind:'zones',data:zoneAvailabilityB33(s)});setError('');
 }catch(e){setResult(null);setError(e instanceof Error?e.message:'Check the entries and try again.');}}
 function change(s:string){setInput(s);setError('');setResult(null);}
 function submit(e:FormEvent){e.preventDefault();run(input);}
 function download(){if(!result)return;const u=URL.createObjectURL(new Blob([JSON.stringify(result.data,null,2)+'\n'],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='pdf-studio-'+slug+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
 return <section className="everyday-shell practical-b31 practical-b33">
  <header><h1><StudioGlyph id={slug} size={38}/>{title}</h1><p>{description}</p><p>Runs on this device. Your entries are not uploaded.</p></header>
  <form onSubmit={submit}>
   <label htmlFor={id}>{item.label}{slug==='boolean-truth-table'?<input id={id} aria-label={item.label} type="text" value={input} maxLength={256} spellCheck={false} autoComplete="off" onChange={e=>change(e.target.value)}/>:<textarea id={id} aria-label={item.label} value={input} maxLength={4096} rows={6} spellCheck={false} onChange={e=>change(e.target.value)}/>}</label>
   <p>{item.hint}</p>
   {slug==='time-zone-availability-overlap'&&<details><summary>Supported time zones</summary><p>{availabilityZones.join(', ')}.</p></details>}
   <div className="p31-actions"><button type="submit">{item.button}</button><button type="button" onClick={()=>{setInput(item.sample);run(item.sample);}}>Try sample</button><button type="button" onClick={()=>change('')}>Clear</button></div>
   {error&&<p role="alert">{error}</p>}
  </form>
  {result&&<section className="p31-result" aria-label="Results"><h2>Result</h2>
   {result.kind==='paths'&&<><p role="status">Total duration: {result.data.duration} minutes.</p><p>Critical links: {result.data.criticalEdges.map(([a,b])=>a+' → '+b).join(', ')||'none'}.</p>
    <ul className="p33-cards">{result.data.tasks.map(t=><li key={t.id}><strong>{t.id}</strong><span>Earliest {t.earliestStart}–{t.earliestFinish}; latest {t.latestStart}–{t.latestFinish}; slack {t.slack} min.</span></li>)}</ul></>}
   {result.kind==='truth'&&<><p role="status">{result.data.rows.length} rows for {result.data.variables.length} variables.</p>
    <div className="p33-table" role="region" aria-label="Scrollable truth table" tabIndex={0}><table><caption>Boolean results (0 is false, 1 is true)</caption><thead><tr>{result.data.variables.map(v=><th key={v} scope="col">{v}</th>)}<th scope="col">Result</th></tr></thead><tbody>{result.data.rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></div></>}
   {result.kind==='zones'&&<>{result.data.minutes>0?<><p role="status">{result.data.minutes} minutes together: {result.data.startUtc} to {result.data.endUtc}.</p><ul className="p33-cards">{result.data.local.map(r=><li key={r.name}><strong>{r.name} ({r.zone})</strong><span>{r.start} to {r.end}</span></li>)}</ul></>:<p role="status">No shared time in the entered windows.</p>}</>}
   <button type="button" onClick={download}>Download JSON</button>
  </section>}
 </section>;
}
