'use client';
import {StudioGlyph} from './studio-glyph';
import {useEffect,useId,useState} from 'react';
import {mmText,raterAgreement,roundRobin,stockCuts,type PracticalB39Slug} from '@/lib/practical-b39';
import {practicalB39Samples} from '@/lib/practical-b39-samples';
import './practical-b26.css';
const percentage=(value:number)=>(value*100).toFixed(2)+'%';
const settings={
 'round-robin-round-planner':{label:'Participant names',hint:'One name per line. Each pair meets once. Odd groups get one bye per round. No venues, home-away rules or times are assigned.',button:'Build rounds'},
 'linear-stock-cut-planner':{label:'Lengths and optional quantities',hint:'One length per line, such as 600, or 600 x 2. Each piece reserves one cut allowance. The longest-first plan may not use the fewest stock lengths. Trim ends and defects are not included.',button:'Plan cuts'},
 'two-rater-agreement-report':{label:'Two labels for each item',hint:'Put one item on each line and separate the two labels with |. Case matters. Rows must be aligned. Both raters are treated equally; this does not measure correctness.',button:'Compare ratings'},
};
type Result={kind:'rounds',value:ReturnType<typeof roundRobin>}|{kind:'cuts',value:ReturnType<typeof stockCuts>}|{kind:'ratings',value:ReturnType<typeof raterAgreement>};
function reportText(result:Result){
 const header=(title:string,rows:string[])=>[title,...rows].join('\n');
 if(result.kind==='rounds'){
  const plan=result.value;
  return header(plan.rounds.length+' rounds · '+plan.matches+' matches',plan.rounds.map(row=>'Round '+row.round+': '+row.matches.map(([a,b])=>a+' vs '+b).join('; ')+(row.bye?'; bye: '+row.bye:'')));
 }
 if(result.kind==='cuts'){
  const plan=result.value;
  return header(plan.boards.length+' stock lengths · '+plan.pieces+' pieces',[
   'Minimum by total length: '+plan.minimumByLength+' · cut allowance used: '+mmText(plan.totalAllowance)+' · offcuts: '+mmText(plan.totalRemaining),
   ...plan.boards.map((row,i)=>'Stock '+(i+1)+': '+row.pieces.map(p=>mmText(p.length)+' (#'+p.id+')').join(', ')+' · offcut '+mmText(row.remaining)),
  ]);
 }
 const plan=result.value;
 return header(plan.matches+' of '+plan.count+' matched',[
  'Observed agreement: '+percentage(plan.observed),'Expected from each rater’s label totals: '+percentage(plan.expected),
  'Cohen’s kappa: '+(plan.kappa===null?'undefined (expected agreement is 100%)':plan.kappa.toFixed(3)),
  ...plan.totals.map(t=>t.name+': A '+t.left+', B '+t.right+', matched '+t.matched),
 ]);
}
export function PracticalB39Workspace({slug,title,description}:{slug:PracticalB39Slug,title:string,description:string}){
 const [ready,setReady]=useState(false),[source,setSource]=useState(''),[stock,setStock]=useState(''),[cut,setCut]=useState('0');
 const [result,setResult]=useState<Result|null>(null),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const heading=useId(),hintId=useId(),sourceId=useId(),form=settings[slug];
 useEffect(()=>{const frame=requestAnimationFrame(()=>setReady(true));return()=>cancelAnimationFrame(frame);},[]);
 const clear=()=>{setResult(null);setError('');setNotice('');};
 function edit(set:(v:string)=>void,v:string){set(v);clear();}
 function run(){
  clear();
  try{
   if(slug==='round-robin-round-planner')setResult({kind:'rounds',value:roundRobin(source)});
   else if(slug==='linear-stock-cut-planner')setResult({kind:'cuts',value:stockCuts(source,stock,cut)});
   else setResult({kind:'ratings',value:raterAgreement(source)});
  }catch(err){setError(err instanceof Error?err.message:'Check the entries and try again.');}
 }
 function download(text:string){
  const url=URL.createObjectURL(new Blob([text+'\n'],{type:'text/plain;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='pdf-studio-'+slug+'.txt';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
  setNotice('Report download started.');
 }
 return <section className="p26" aria-labelledby={heading}>
  <header><p>ON YOUR DEVICE</p><h1 id={heading}><StudioGlyph id={slug} size={38}/>{title}</h1><p>{description}</p></header>
  <fieldset aria-label={title} disabled={!ready} data-ready={ready}>
   <form className="p26-stack" onSubmit={e=>{e.preventDefault();run();}}>
    <div className="p26-actions">{practicalB39Samples[slug].map(sample=><button type="button" key={sample.name} onClick={()=>{
     setSource(sample.source);setStock(sample.stock??'');setCut(sample.cut??'0');clear();
    }}>{sample.name}</button>)}</div>
    {slug==='linear-stock-cut-planner'&&<div className="p26-fields">
     <label>Stock length (mm)<input value={stock} inputMode="decimal" maxLength={9} onChange={e=>edit(setStock,e.target.value)}/></label>
     <label>Allowance per cut (mm)<input value={cut} inputMode="decimal" maxLength={9} onChange={e=>edit(setCut,e.target.value)}/></label>
    </div>}
    <div><label htmlFor={sourceId}>{form.label}</label><textarea id={sourceId} value={source} rows={6} maxLength={32000} aria-describedby={hintId} spellCheck={false} onChange={e=>edit(setSource,e.target.value)}/></div>
    <p id={hintId}>{form.hint}</p>
    <div className="p26-actions"><button type="submit">{form.button}</button><button type="button" onClick={()=>{setSource('');setStock('');setCut('0');clear();}}>Reset</button></div>
   </form>
   {error&&<p role="alert">{error}</p>}
   {result&&<section aria-label="Calculated report"><p role="status">Report ready.</p><pre>{reportText(result)}</pre>
    <button type="button" onClick={()=>download(reportText(result))}>Download text report</button>{notice&&<p role="status">{notice}</p>}</section>}
  </fieldset>
 </section>;
}
