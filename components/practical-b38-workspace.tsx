'use client';
import {StudioGlyph} from './studio-glyph';

import {useRef,useState,useSyncExternalStore,type FormEvent} from 'react';
import {downloadLocal} from '@/lib/download-local';
import {fractionSheet,coordinateGraph,paperSize,matchingSheet,type Paper,type PracticalB38Slug} from '@/lib/practical-b38';
import {printDefaults,practicalB38Samples,type PrintForm} from '@/lib/practical-b38-samples';
import './practical-b37.css';
import './practical-b38.css';

const subscribe=()=>()=>{};
type Result=({kind:'math';data:ReturnType<typeof fractionSheet>}|{kind:'match';data:ReturnType<typeof matchingSheet>}|{kind:'graph';data:ReturnType<typeof coordinateGraph>})&{paper:Paper};
const kinds={'fraction-strip-practice-sheet':'math','printable-paired-term-matching-worksheet':'match','printable-coordinate-graph-paper':'graph'} as const;
export function PracticalB38Workspace({slug,title,description}:{slug:PracticalB38Slug;title:string;description:string}){
 const kind=kinds[slug], ready=useSyncExternalStore(subscribe,()=>true,()=>false);
 const [form,setForm]=useState(printDefaults),[result,setResult]=useState<Result|null>(null),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const version=useRef(0);
 function change(next:PrintForm){version.current++;setForm(next);setResult(null);setError('');setNotice('');setBusy(false);}
 function build(e:FormEvent){
  e.preventDefault();setResult(null);setError('');setNotice('');
  try{
   const paper=paperSize(form.paper);
   setResult(kind==='math'?{kind,paper,data:fractionSheet(form.fractions)}:kind==='match'?{kind,paper,data:matchingSheet(form.pairs,form.seed)}:{kind,paper,data:coordinateGraph(paper,form.spacing,form.interval)});
  }catch(err){setError(err instanceof Error?err.message:'Check the inputs.');}
 }
 async function save(key=false){
  if(!result||busy)return;
  const v=++version.current;setBusy(true);setNotice('Preparing PDF…');
  try{
   const pdf=await import('@/lib/practical-b38-pdf');
   const bytes=result.kind==='math'?await pdf.fractionPdf(result.data,result.paper,key):result.kind==='match'?await pdf.matchingPdf(result.data,result.paper,key):await pdf.graphPdf(result.data);
   if(v!==version.current)return;
   const message=await downloadLocal(new Blob([new Uint8Array(bytes)],{type:'application/pdf'}),'pdf-studio-'+slug+(key?'-answer-key':'')+'.pdf');
   if(v===version.current)setNotice(message);
  }catch{if(v===version.current)setNotice('Could not download the PDF. Try again.');}
  finally{if(v===version.current)setBusy(false);}
 }
 const edit=(key:keyof PrintForm,val:string)=>change({...form,[key]:val});
 return <div className="everyday-workspace p37 p38">
  <header><h1><StudioGlyph id={slug} size={38}/>{title}</h1><p>{description}</p></header>
  <p className="p37-privacy">Inputs and PDFs stay in your browser. Print at Actual Size (100%), not Fit to Page.</p>
  <form aria-busy={!ready} onSubmit={build}><fieldset disabled={!ready}><legend>Print settings</legend>
   <div className="p37-actions">{practicalB38Samples[slug].map(s=><button type="button" key={s.name} onClick={()=>change({...printDefaults,...s.values})}>{s.name}</button>)}</div>
   <label>Paper size<select value={form.paper} onChange={e=>edit('paper',e.currentTarget.value)}><option>A4</option><option value="Letter">US Letter</option></select></label>
   {kind==='math'&&<>
    <label>Fractions<textarea aria-label="Fractions" rows={5} maxLength={120} value={form.fractions} onChange={e=>edit('fractions',e.currentTarget.value)} placeholder={'1/2\n2/4'}/></label>
    <p>Enter one fraction per line (1–8 rows), from zero to one, with denominators 2–24. Each row has the same total width.</p>
   </>}
   {kind==='match'&&<>
    <label>Term pairs<textarea aria-label="Term pairs" rows={5} maxLength={540} value={form.pairs} onChange={e=>edit('pairs',e.currentTarget.value)}/></label>
    <label>Shuffle seed<input inputMode="numeric" maxLength={4} value={form.seed} onChange={e=>edit('seed',e.currentTarget.value)}/></label>
    <p>Enter 2–8 unique pairs, one per line: Left term | Right term. Use up to 28 basic Latin letters, digits or common punctuation per side. The same seed and entries repeat the same order.</p>
   </>}
   {kind==='graph'&&<>
    <label>Grid spacing (mm)<input inputMode="numeric" maxLength={3} value={form.spacing} onChange={e=>edit('spacing',e.currentTarget.value)}/></label>
    <label>Major interval (squares)<input inputMode="numeric" maxLength={2} value={form.interval} onChange={e=>edit('interval',e.currentTarget.value)}/></label>
    <p>Choose square spacing from 4–12 mm and label every 2–5 squares. Both axes cross at zero.</p>
   </>}
   <div className="p37-actions"><button type="submit">Build sheet</button><button type="button" onClick={()=>change(printDefaults)}>Reset</button></div>
  </fieldset></form>
  {error&&<p className="p37-error" role="alert">{error}</p>}
  <p role="status">{notice||(result?'Ready to download.':'')}</p>
  {result&&<section className="p37-result" aria-label="Result">
   <h2>Sheet preview</h2>
   {result.kind==='math'&&<ol className="p38-math">{result.data.map((p,i)=><li key={i}>{p.numerator}/{p.denominator} · {p.denominator} equal parts</li>)}</ol>}
   {result.kind==='match'&&<div className="p38-match"><ol>{result.data.left.map(term=><li key={term}>{term}</li>)}</ol><ol type="A">{result.data.right.map(term=><li key={term}>{term}</li>)}</ol></div>}
   {result.kind==='graph'&&<p>{result.data.spacing} mm squares; x from −{result.data.halfX} to {result.data.halfX}, y from −{result.data.halfY} to {result.data.halfY}.</p>}
   <div className="p37-actions"><button type="button" disabled={busy} onClick={()=>void save()}>{result.kind!=='graph'?'Download worksheet PDF':'Download PDF'}</button>{result.kind!=='graph'&&<button type="button" disabled={busy} onClick={()=>void save(true)}>Download answer key PDF</button>}</div>
  </section>}
 </div>;
}
