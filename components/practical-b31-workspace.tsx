'use client';
import {StudioGlyph} from './studio-glyph';
import {useId,useState,type FormEvent} from 'react';
import {columns31,figures31,layout31,segment31} from '@/lib/practical-b31';
import './practical-b31.css';
type Data=Record<string,string>;
const fields={
 layout:[['start','Starting columns'],['first','First breakpoint (px)'],['after','Columns at first breakpoint'],['second','Second breakpoint (px, optional)'],['end','Columns at second breakpoint (optional)'],['gap','Gap (px)']],
 figures:[['number','Decimal number'],['places','Significant figures']],
 segment:[['ax','A x'],['ay','A y'],['bx','B x'],['by','B y'],['cx','C x'],['cy','C y'],['dx','D x'],['dy','D y']],
} as const;
const samples={layout:{start:'1',first:'480',after:'2',gap:'12'},figures:{number:'0.009995',places:'3'},segment:{ax:'0',ay:'0',bx:'4',by:'4',cx:'0',cy:'3',dx:'5',dy:'0'}};
const explanations={
 layout:'Start with one or two breakpoint rules. The CSS uses a named inline-size container; put .cq-grid inside .cq-shell. Width in the preview is modeled in CSS pixels.',
 figures:'Enter an ordinary decimal or e-notation and 1–30 figures. This tool uses half-to-even ties. A plain integer ending in zeros does not specify their precision. Added zeros show your requested format, not improved measurement precision.',
 segment:'Use integer coordinates between −1,000,000 and 1,000,000. An endpoint counts as an intersection. Equal endpoints represent a point. The diagram is approximate; report coordinates are exact.',
};
type Result={kind:'layout';value:ReturnType<typeof layout31>}|{kind:'figures';value:ReturnType<typeof figures31>}|{kind:'segment';value:ReturnType<typeof segment31>};
function download(name:string,type:string,value:string){
 const href=URL.createObjectURL(new Blob([value],{type})),a=document.createElement('a');
 a.href=href;a.download='pdf-studio-'+name;a.click();setTimeout(()=>URL.revokeObjectURL(href),1000);
}
function Diagram({value}:{value:ReturnType<typeof segment31>}){
 const points=value.lines;
 const l=Math.min(...points.map(p=>p.x)),r=Math.max(...points.map(p=>p.x)),t=Math.max(...points.map(p=>p.y)),b=Math.min(...points.map(p=>p.y));
 const scale=Math.min(292/Math.max(1,r-l),132/Math.max(1,t-b));
 function xy(p:{x:number;y:number}){return [160+(p.x-(l+r)/2)*scale,80- (p.y-(t+b)/2)*scale];}
 function line(a:{x:number;y:number},b1:{x:number;y:number},klass:string){
  const [x1,y1]=xy(a),[x2,y2]=xy(b1);
  return <line x1={x1} y1={y1} x2={x2} y2={y2} className={klass}/>;
 }
 return <svg className="p31-plot" role="img" aria-label="Approximate plot of the two line segments" viewBox="0 0 320 160">
  {line(points[0],points[1],'p31-segment-a')}{line(points[2],points[3],'p31-segment-b')}
  {points.map((p,i)=>{const [x,y]=xy(p);return <circle key={i} cx={x} cy={y} r="3" className={i<2?'p31-segment-a':'p31-segment-b'}/>;})}
  {value.kind==='overlap'&&line(value.highlight[0],value.highlight[1],'p31-highlight')}
  {value.kind==='point'&&<circle cx={xy(value.marker)[0]} cy={xy(value.marker)[1]} r="6" className="p31-highlight"/>}
 </svg>;
}
export function PracticalB31Workspace({slug,title,description}:{slug:string;title:string;description:string}){
 const kind=slug==='css-container-query-builder'?'layout':slug==='significant-figures-rounding'?'figures':'segment';
 const id=useId();
 const [entries,setEntries]=useState<Data>({}),[result,setResult]=useState<Result|null>(null),[error,setError]=useState(''),[width,setWidth]=useState(480);
 const [widthDraft,setWidthDraft]=useState('480');
 function calculate(data:Data){
  try{
   setResult(kind==='layout'?{kind,value:layout31(data)}:kind==='figures'?{kind,value:figures31(data.number,data.places)}:{kind,value:segment31(data)});
   setError('');
  }catch(e){setResult(null);setError(e instanceof Error?e.message:'Check your entries.');}
 }
 function submit(e:FormEvent){e.preventDefault();calculate(entries);}
 function updateWidth(s:string){
  setWidthDraft(s);
  if(/^\d{3,4}$/.test(s)&&Number(s)>=160&&Number(s)<=1200)setWidth(Number(s));
 }
 const cols=result?.kind==='layout'?columns31(result.value.rules,width):1;
 const format=(p:{x:string;y:string})=>`(${p.x}, ${p.y})`;
 return <section className="everyday-shell practical-b31">
  <header><h1><StudioGlyph id={slug} size={38}/>{title}</h1><p>{description}</p><p>Runs on this device. Your entries are not uploaded.</p></header>
  <form onSubmit={submit}>
   <div className="p31-fields">{fields[kind].map(([key,label])=><label key={key} htmlFor={id+key}>{label}
    <input id={id+key} spellCheck={false} autoComplete="off" type="text" inputMode={key==='number'?'text':kind==='segment'?'decimal':'numeric'} maxLength={key==='number'?96:12} value={entries[key]??''} onChange={e=>{const value=e.target.value;setEntries(v=>({...v,[key]:value}));setResult(null);setError('');}}/>
   </label>)}</div>
   <p>{explanations[kind]}</p>
   <div className="p31-actions">
    <button type="submit">{kind==='layout'?'Build layout':kind==='figures'?'Round number':'Check intersection'}</button>
    <button type="button" onClick={()=>{setEntries(samples[kind]);calculate(samples[kind]);}}>Try sample</button>
    <button type="button" onClick={()=>{setEntries({});setResult(null);setError('');setWidth(480);setWidthDraft('480');}}>Clear</button>
   </div>
   {error&&<p role="alert">{error}</p>}
  </form>
  {result&&<div className="p31-result" aria-label="Results"><h2>Result</h2>
   {result.kind==='layout'&&<>
    <label htmlFor={id+'width'}>Preview container width (px, 160–1200)
     <input id={id+'width'} type="text" inputMode="numeric" maxLength={4} value={widthDraft} onChange={e=>updateWidth(e.target.value)} onBlur={()=>setWidthDraft(String(width))}/>
    </label>
    <p role="status">{width}px container: {cols} {cols===1?'column':'columns'}</p>
    <div className="p31-preview" aria-label="Scrollable width preview" role="region" tabIndex={0}>
     <div className="p31-preview-grid" style={{width,gridTemplateColumns:`repeat(${cols}, minmax(0, 1fr))`,gap:result.value.gap}}>
      {Array.from({length:8},(_,i)=><span key={i}>{i+1}</span>)}
     </div>
    </div>
    <label htmlFor={id+'css'}>Generated CSS<textarea aria-label="Generated CSS" id={id+'css'} rows={8} value={result.value.css} readOnly/></label>
   </>}
   {result.kind==='figures'&&<>
    <p role="status">Rounded: {result.value.rounded}</p>
    <p>{result.value.zero?'Zero has no first nonzero digit to normalize.':`${result.value.places} displayed significant figures.`}{result.value.tie?' Exact half: the retained digit is even.':''}{result.value.ambiguous?' Plain integer trailing zeros had unspecified precision.':''}{result.value.padded?' Displayed zeros do not add measurement precision.':''}</p>
   </>}
   {result.kind==='segment'&&<>
    <p role="status">{result.value.kind==='none'?'No intersection.':result.value.kind==='point'?`One intersection: ${format(result.value.point)}`:`Overlap: ${result.value.overlap.map(format).join(' to ')}`}</p>
    <Diagram value={result.value}/>
   </>}
   <button type="button" onClick={()=>download(result.kind==='layout'?'container-queries.css':result.kind==='figures'?'significant-figures.json':'segment-intersection.json',result.kind==='layout'?'text/css':'application/json',result.kind==='layout'?result.value.css:JSON.stringify(result.value,null,2)+'\n')}>{result.kind==='layout'?'Download CSS':'Download JSON'}</button>
  </div>}
 </section>;
}
