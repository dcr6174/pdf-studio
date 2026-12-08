'use client';

import {useRef,useState} from 'react';
import {ArrowLeft,Clipboard,Download,LockKeyhole,RotateCcw} from 'lucide-react';
import Link from '@/components/browser-link';
import {getEverydayTool} from '@/lib/everyday-tools';
import {calculatorBreakdown,calculatorValue,inr,type IndiaCalculatorSlug} from '@/lib/india-calculator-results';
import './everyday-tools.css';
import './india-calculator.css';

type Field={label:string;unit:string;min:number;max:number;sliderMax?:number;step?:number};
const money=(label:string,max:number,sliderMax?:number,step=500):Field=>({label,unit:'₹',min:0,max,sliderMax,step});
const rate=(label:string):Field=>({label,unit:'%',min:0,max:100,sliderMax:30,step:.1});
const term:Field={label:'Term in months',unit:'months',min:1,max:600,sliderMax:360,step:1};
const settings:Record<IndiaCalculatorSlug,{title:string;fields:Field[];note:string}> = {
 'sip-calculator':{title:'SIP calculator',fields:[money('Monthly investment',10000000,50000),rate('Assumed annual return'),term],note:'Assumes you invest at the end of each month and returns compound monthly at a constant rate. Investment returns can vary and are not guaranteed. Excludes fees and taxes.'},
 'emi-calculator':{title:'EMI calculator',fields:[money('Loan amount',1000000000,10000000,1000),rate('Annual interest rate'),term],note:'Assumes a fixed rate, monthly payments and interest on the reducing balance. Fees and prepayments are not included. The repayment total uses the unrounded EMI, so the lender’s figures may differ.'},
 'gst-inclusive':{title:'Add GST calculator',fields:[money('Price before GST',1000000000),{label:'GST rate',unit:'%',min:0,max:100}],note:'This calculator applies the rate you enter. Example buttons aren’t a tax-rate lookup; check the correct rate for your goods or services.'},
 'gst-exclusive':{title:'Remove GST calculator',fields:[money('Price including GST',1000000000),{label:'GST rate',unit:'%',min:0,max:100}],note:'This calculator applies the rate you enter. Example buttons aren’t a tax-rate lookup; check the correct rate for your goods or services.'},
};
function readableTerm(n:number){
 const years=Math.floor(n/12), months=n%12;
 return [years?`${years} ${years===1?'year':'years'}`:'',months?`${months} ${months===1?'month':'months'}`:''].filter(Boolean).join(' ');
}
export function IndiaCalculator({slug:initialSlug}:{slug:IndiaCalculatorSlug}){
 const [slug,setSlug]=useState(initialSlug);
 const tool=getEverydayTool(slug)!;
 const config=settings[slug], example=tool.sample.split(/\s+/), gst=slug.startsWith('gst-');
 const [draft,setDraft]=useState<string[]>(()=>example), [notice,setNotice]=useState('');
 const resultBlock=useRef<HTMLDivElement>(null);
 const fields=config.fields.map((field,i)=>calculatorValue(draft[i]??'',field.min,field.max,field.unit==='months'));
 const values=fields.map(field=>field.n??0);
 let result:ReturnType<typeof calculatorBreakdown>|undefined,error='';
 if(fields.every(field=>field.n!==undefined)){
  try{
   // The established registry calculator is synchronous for these four slugs.
   const number=tool.run(values.join(' '));
   if(typeof number==='string')result=calculatorBreakdown(slug,values[0],values[2]??0,number);
   else error='Could not calculate an estimate.';
  }catch(e){error=e instanceof Error?e.message:'Could not calculate an estimate.';}
 }
 const text=result?[config.title,result.name+': '+inr.format(result.value),...result.rows.map(row=>row.name+': '+inr.format(row.value))].join('\n'):'';
 const change=(i:number,value:string)=>{setDraft(old=>old.map((part,j)=>i===j?value:part));setNotice('');};
 const reset=()=>{setDraft(example);setNotice('');};
 async function copy(){
  try{await navigator.clipboard.writeText(text);setNotice('Breakdown copied.');}
  catch{const selection=window.getSelection();if(!selection||!resultBlock.current)return;const range=document.createRange();range.selectNodeContents(resultBlock.current);selection.removeAllRanges();selection.addRange(range);setNotice('Breakdown selected. Copy it using your device.');}
 }
 function download(){
  const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='pdf-studio-'+slug+'.txt';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  setNotice('Download started.');
 }
 return <section className="everyday-workspace india-calculator" aria-labelledby="utility-title">
  <Link className="everyday-back" href="/utilities"><ArrowLeft size={19} aria-hidden="true"/> All utilities</Link>
  <header className="everyday-workspace-head">
   <div><p className="everyday-eyebrow">India calculators</p><h1 id="utility-title">{config.title}</h1><p>{tool.description}</p></div>
   <span className="everyday-local"><LockKeyhole size={16} aria-hidden="true"/> Runs on this device</span>
  </header>
  {gst&&<div className="india-mode" role="group" aria-label="GST calculation mode">
   <button type="button" className="everyday-button" aria-pressed={slug==='gst-inclusive'} onClick={()=>{setSlug('gst-inclusive');setNotice('');}}>Add GST</button>
   <button type="button" className="everyday-button" aria-pressed={slug==='gst-exclusive'} onClick={()=>{setSlug('gst-exclusive');setNotice('');}}>Remove GST</button>
  </div>}
  <div className="india-calculator-layout">
   <div className="india-live" aria-live="polite" aria-atomic="true">
    <h2 id="calculator-result">{result?.name??'Your estimate'}</h2>
    <p className="india-total">{result?inr.format(result.value):'Not ready'}</p>
    <p>{error||(!result?'Check your numbers.':'Updates as you change the numbers')}</p>
   </div>
   <section className="everyday-pane india-inputs" aria-labelledby="calculator-inputs">
    <div className="everyday-pane-header"><h2 id="calculator-inputs">Your numbers</h2><button type="button" className="everyday-button everyday-sample" onClick={reset}><RotateCcw size={16} aria-hidden="true"/> Reset example</button></div>
    <div className="everyday-pane-content">
     {config.fields.map((field,i)=>{
      const id='india-calc-field-'+i, issue=fields[i].message,n=fields[i].n;
      const sliderMax=Math.max(field.sliderMax??0,Number.isFinite(n)?Number(n):0);
      // Native range values snap to step. Use a finer step when the typed value
      // falls between coarse ticks so the numeric input and slider still agree.
      const fineStep=Number.isInteger(n)?1:.01;
      const sliderStep=n!==undefined&&field.step&&Math.abs((n-field.min)/field.step-Math.round((n-field.min)/field.step))>1e-7?fineStep:field.step;
      return <div className="india-field" key={field.label}>
       <label htmlFor={id}>{field.label}</label>
       <div className="india-number"><input id={id} type="text" inputMode={field.unit==='months'?'numeric':'decimal'} maxLength={24} autoComplete="off" aria-invalid={!!issue} aria-describedby={id+'-unit'+(issue?' '+id+'-error':'')} value={draft[i]} onChange={e=>change(i,e.currentTarget.value)}/><span id={id+'-unit'}>{field.unit}</span></div>
       {field.sliderMax&&<input className="india-range" type="range" aria-label={'Adjust '+field.label.toLowerCase()} aria-valuetext={n===undefined?undefined:field.unit==='months'?readableTerm(n):field.unit==='₹'?inr.format(n):n+' percent'} min={field.min} max={sliderMax} step={sliderStep} value={n??field.min} onChange={e=>change(i,e.currentTarget.value)}/>}
       {field.unit==='months'&&n!==undefined&&<small>{readableTerm(n)}</small>}
       {gst&&i===1&&<div className="india-presets" aria-label="Example GST rates" role="group">{[0,5,18,40].map(preset=><button type="button" className="everyday-button" aria-pressed={n===preset} key={preset} onClick={()=>change(i,String(preset))}>{preset}%</button>)}</div>}
       {issue&&<small className="india-field-error" id={id+'-error'}>{issue}</small>}
      </div>;
     })}
    </div>
   </section>
   <section className="everyday-pane india-result" aria-label="Estimate breakdown">
    <div className="india-breakdown" ref={resultBlock}>
     {result&&<>
      {result.share!==undefined&&<div className="india-proportion" aria-hidden="true"><span style={{inlineSize:(result.share*100)+'%'}}/></div>}
      <dl>{result.rows.map((row,i)=><div key={row.name} className={i===2?'india-row-total':undefined}><dt>{row.name}</dt><dd>{inr.format(row.value)}</dd></div>)}</dl>
     </>}
    </div>
    <div className="everyday-pane-actions">
     <button type="button" className="everyday-button" disabled={!result} onClick={()=>void copy()}><Clipboard size={16} aria-hidden="true"/> Copy result</button>
     <button type="button" className="everyday-button" disabled={!result} onClick={download}><Download size={16} aria-hidden="true"/> Download breakdown</button>
    </div>
    {notice&&<p className="india-notice" role="status">{notice}</p>}
   </section>
  </div>
  <p className="everyday-privacy">Estimate only. {config.note} Your numbers aren't uploaded.</p>
  <nav className="everyday-related" aria-label="Related calculators"><h2>More calculators</h2>{Object.entries(settings).filter(([key])=>key!==slug).map(([key,item])=><Link key={key} href={'/utilities/'+key}>{item.title}</Link>)}</nav>
 </section>;
}
