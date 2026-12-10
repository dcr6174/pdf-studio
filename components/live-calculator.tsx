import {indiaSalaryTax2026,type Utility} from '@/lib/everyday-tools';
type Slider={min:number;max:number;step:number};
type Config={sliders:(Slider|null)[];label:string;currency?:boolean;note?:string};
const slider=(min:number,max:number,step:number):Slider=>({min,max,step});
const money=slider(0,1000000,1000),rate=slider(0,30,.1),months=slider(1,360,1);
export const liveCalculatorConfig:Record<string,Config>={
 'sip-calculator':{sliders:[slider(0,100000,500),rate,months],label:'Estimated future value',currency:true,note:'Monthly contributions at month-end; constant hypothetical return. Actual investment returns can vary.'},
 'emi-calculator':{sliders:[slider(0,10000000,10000),rate,months],label:'Monthly EMI',currency:true,note:'Fixed-rate amortizing loan; excludes fees and prepayments.'},
 'gst-inclusive':{sliders:[money,slider(0,40,.5)],label:'Price including GST',currency:true,note:'Enter the rate applicable to your transaction. This is not a GST rate lookup.'},
 'gst-exclusive':{sliders:[money,slider(0,40,.5)],label:'Price before GST',currency:true,note:'Enter the rate applicable to your transaction.'},
 'income-tax-india-2026-27':{sliders:[slider(0,5075000,25000),null],label:'Estimated annual tax',currency:true,note:'TY 2026–27 (April 2026–March 2027), resident individual, new regime, ordinary salary only. Excludes capital gains, other special-rate income, surcharge, arrears and TDS credits. Enter only eligible additional new-regime deductions; verify independently before filing.'},
 'rd-calculator':{sliders:[slider(0,100000,500),rate,months],label:'Estimated maturity',currency:true,note:'Month-end deposits with monthly compounding; actual bank RD terms may differ.'},
 'cagr-calculator':{sliders:[slider(1000,1000000,1000),slider(1000,1000000,1000),slider(1,30,1)],label:'Annual growth (%)'},
 'inflation-calculator':{sliders:[money,rate,slider(0,30,1)],label:'Estimated future price',currency:true},
 'purchasing-power':{sliders:[money,rate,slider(0,30,1)],label:'Value in today’s rupees',currency:true},
 'daily-interest-estimate':{sliders:[money,rate],label:'Estimated daily interest',currency:true,note:'Simple interest divided by 365, before tax. Actual bank crediting conventions may differ.'},
 'fd-calculator':{sliders:[money,rate,months,null],label:'Estimated maturity',currency:true,note:'Before taxes; assumes interest compounds at the selected frequency and a whole number of periods.'},
 'bmi-calculator':{sliders:[slider(30,200,.5),slider(100,220,1)],label:'Body mass index',note:'Adult screening measure only. Not suitable for children or pregnancy, and not a diagnosis.'},
 'take-home-salary':{sliders:[slider(0,300000,1000),slider(0,100000,500),slider(0,100000,500)],label:'Monthly take-home pay',currency:true,note:'Uses the deductions you enter; no automatic tax, PF or other statutory calculations.'},
 'discount-calculator':{sliders:[money,slider(0,100,1)],label:'Final price',currency:true},
 'simple-interest':{sliders:[money,rate,slider(0,30,1)],label:'Interest earned',currency:true},
 'compound-interest':{sliders:[money,rate,slider(0,30,1)],label:'Final amount',currency:true},
 'percentage-calculator':{sliders:[slider(0,100,.5),money],label:'Result'},
 'split-bill':{sliders:[slider(0,50000,100),slider(1,50,1)],label:'Per person',currency:true},
};
const currency=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2});
const paise=(value:number)=>Math.round((value+Number.EPSILON*Math.abs(value))*100);
const decimal=new Intl.NumberFormat('en-IN',{maximumFractionDigits:4});
type Slice={label:string;value:number};
export function LiveCalculatorResult({slug,tool,parts}:{slug:string;tool:Utility;parts:string[]}){
 const config=liveCalculatorConfig[slug];if(!config)return null;
 let result:number|undefined,problem='';
 const p=parts.map(Number);
 if(parts.length===config.sliders.length&&parts.every(x=>/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(x.trim()))){
  try{const raw=tool.run(parts.join(' '));if(typeof raw!=='string'||!Number.isFinite(Number(raw)))throw Error('Result is outside the supported range.');result=Number(raw);}catch(e){problem=e instanceof Error?e.message:'Check your values.';}
 }
 const format=(v:number)=>config.currency?currency.format(v):decimal.format(v);
 let slices:Slice[]=[];
 if(result!==undefined){
  const [a,b,m]=p;
  if(slug==='sip-calculator'||slug==='rd-calculator')slices=[{label:'Total contributions',value:a*m},{label:'Estimated growth',value:result-a*m}];
  else if(slug==='emi-calculator')slices=[{label:'Principal',value:a},{label:'Total interest',value:result*m-a}];
  else if(slug==='fd-calculator'||slug==='compound-interest')slices=[{label:'Principal',value:a},{label:'Interest',value:result-a}];
  else if(slug==='gst-inclusive'||slug==='gst-exclusive'){
   const base=paise(slug==='gst-inclusive'?a:result),total=paise(slug==='gst-inclusive'?result:a);
   slices=[{label:'Base amount',value:base/100},{label:'GST',value:(total-base)/100}];
  }
  else if(slug==='take-home-salary')slices=[{label:'Take-home pay',value:result},{label:'Tax',value:b},{label:'Other deductions',value:m}];
  else if(slug==='discount-calculator')slices=[{label:'Final price',value:result},{label:'Savings',value:a-result}];
  else if(slug==='simple-interest')slices=[{label:'Principal',value:a},{label:'Interest',value:result}];
 }
 slices=slices.map(s=>({...s,value:Math.max(0,s.value)})).filter(s=>Number.isFinite(s.value));
 const total=slices.reduce((n,s)=>n+s.value,0);
 const tax=slug==='income-tax-india-2026-27'&&result!==undefined?indiaSalaryTax2026(p[0],p[1]):null;
 return <div className="everyday-live-result">
  <p className="everyday-live-kicker"><span aria-hidden="true"/> Live estimate</p>
  <p className="everyday-live-label">{config.label}</p>
  <output className="everyday-live-number" aria-live="polite">{result===undefined?'—':format(result)}</output>
  {problem&&<p className="everyday-live-problem" role="status">{problem}</p>}
  {slices.length>0&&total>0&&<><div className="everyday-breakdown-bar" aria-hidden="true">{slices.map((s,i)=><span key={s.label} data-part={i} style={{width:(s.value/total*100)+'%'}}/>)}</div><dl className="everyday-breakdown">{slices.map((s,i)=><div key={s.label}><dt><i data-part={i} aria-hidden="true"/>{s.label}</dt><dd>{format(s.value)}</dd></div>)}{slug==='emi-calculator'&&<div><dt>Total repayment</dt><dd>{format(total)}</dd></div>}{slug.startsWith('gst-')&&<div><dt>Price including GST</dt><dd>{format(total)}</dd></div>}</dl></>}
  {tax&&<dl className="everyday-breakdown">{([['Standard deduction',tax.standard],['Other eligible deductions',tax.otherEligibleDeduction],['Taxable income',tax.taxable],['Slab tax before relief',tax.slabTax],['Rebate',tax.rebate],['Marginal relief',tax.marginalRelief],['Health & education cess',tax.cess],['Average monthly tax',tax.monthlyTax]] as const).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{format(value)}</dd></div>)}</dl>}
  {config.note&&<p className="everyday-live-note">{config.note}</p>}
  {slug==='income-tax-india-2026-27'&&<p className="everyday-live-note">Rules: Income-tax Act 2025, sections 19, 156 and 202; Finance Act 2026. <a href="https://www.incometax.gov.in/iec/foportal/help/all-topics/e-filing-services/income-and-tax-estimator-um" target="_blank" rel="noopener noreferrer">Official tax estimator guidance</a>.</p>}
 </div>;
}
