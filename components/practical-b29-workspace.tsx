'use client';
import {StudioGlyph} from './studio-glyph';
import {useEffect,useState} from 'react';
import {amount,commission,savings,targetSpacing} from '@/lib/practical-b29';
import './practical-b26.css';
import './practical-b29.css';

function save(slug:string,value:unknown){
 const href=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)+'\n'],{type:'application/json'})),a=document.createElement('a');
 a.href=href;a.download='pdf-studio-'+slug+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(href),1000);
}
const failure=(e:unknown)=>e instanceof Error?e.message:'Try again with valid input.';
type Entry={label:string;value:string;change:(s:string)=>void;mode?:'numeric'|'decimal'};
function Entry({label,value,change,mode='decimal'}:Entry){return <label>{label}<input inputMode={mode} value={value} maxLength={13} onChange={e=>change(e.target.value)}/></label>;}
function Actions({run,clear,result,slug}:{run:string;clear:()=>void;result:unknown;slug:string}){return <div className="p26-actions"><button type="submit">{run}</button><button type="button" onClick={clear}>Clear</button><button type="button" disabled={!result} onClick={()=>{if(result)save(slug,result);}}>Download result</button></div>;}
const tier=()=>({upTo:'',rate:''});
function Commission(){
 const [sales,S]=useState(''),[base,B]=useState('0'),[tiers,T]=useState([tier()]),[error,E]=useState('');
 const [result,R]=useState<ReturnType<typeof commission>|null>(null);
 function stale(){R(null);E('');}
 function edit(i:number,key:'upTo'|'rate',v:string){T(t=>t.map((p,j)=>i===j?{...p,[key]:v}:p));stale();}
 return <form className="p26-stack" onSubmit={e=>{e.preventDefault();try{R(commission(sales,base,tiers));E('');}catch(e){R(null);E(failure(e));}}}>
 <div className="p26-fields"><Entry label="Sales" value={sales} change={v=>{S(v);stale();}}/><Entry label="Base earnings" value={base} change={v=>{B(v);stale();}}/></div>
 <p>Amounts use the same currency. Each rate applies only to the sales inside its tier, and the final tier covers everything above the previous limit. No taxes or deductions.</p>
 {tiers.map((v,i)=><fieldset key={i} className="p29-box"><legend>Tier {i+1}{i===tiers.length-1?' · no upper limit':''}</legend><div className="p26-fields">{i<tiers.length-1&&<Entry label={'Tier '+(i+1)+' cumulative sales limit'} value={v.upTo} change={s=>edit(i,'upTo',s)}/>}<Entry label={'Tier '+(i+1)+' rate (%)'} value={v.rate} change={s=>edit(i,'rate',s)}/></div></fieldset>)}
 <div className="p26-actions"><button type="button" disabled={tiers.length>=8} onClick={()=>{T([...tiers,tier()]);stale();}}>Add tier</button><button type="button" disabled={tiers.length<2} onClick={()=>{T(tiers.slice(0,-1));stale();}}>Remove last tier</button></div>
 <Actions run="Calculate earnings" clear={()=>{S('');B('0');T([tier()]);stale();}} result={result} slug="tiered-sales-commission"/>
 {error&&<p role="alert">{error}</p>}
 {result&&<section aria-label="Commission breakdown"><p role="status">Commission {amount(result.earned)} · Combined earnings {amount(result.total)}</p><ol>{result.parts.map(({eligible,mark},i)=><li key={i}>Eligible sales {amount(eligible)} at {amount(mark)}%</li>)}</ol><p>The report stores amounts in hundredths and rates in basis points. Commission is rounded once, after adding the tiers.</p></section>}
 </form>;
}
function Savings(){
 const [mode,M]=useState<'months'|'deposit'>('months'),[goal,G]=useState(''),[start,S]=useState(''),[plan,P]=useState(''),[error,E]=useState('');
 const [result,R]=useState<ReturnType<typeof savings>|null>(null);
 function stale(){R(null);E('');}
 return <form className="p26-stack" onSubmit={e=>{e.preventDefault();try{R(savings(goal,start,plan,mode));E('');}catch(e){R(null);E(failure(e));}}}>
 <label>Plan type<select value={mode} onChange={e=>{M(e.target.value==='deposit'?'deposit':'months');P('');stale();}}><option value="months">Months to goal</option><option value="deposit">Monthly amount needed</option></select></label>
 <div className="p26-fields"><Entry label="Goal amount" value={goal} change={v=>{G(v);stale();}}/><Entry label="Saved now" value={start} change={v=>{S(v);stale();}}/><Entry label={mode==='months'?'Monthly addition':'Months available'} mode={mode==='months'?'decimal':'numeric'} value={plan} change={v=>{P(v);stale();}}/></div>
 <p>Assumes a fixed addition at the end of each month. It does not include interest, fees, changes in currency, or taxes.</p>
 <Actions run="Calculate savings plan" clear={()=>{M('months');G('');S('');P('');stale();}} result={result} slug="savings-goal-timeline"/>
 {error&&<p role="alert">{error}</p>}
 {result&&<section aria-label="Savings result"><p role="status">{result.reached?'Goal already reached.':result.months+' months · Monthly addition '+amount(result.contribution)}</p><p>Ending balance {amount(result.ending)} · Above goal {amount(result.extra)}</p>{mode==='months'&&!result.reached&&<p>Minimum final addition to hit the goal exactly: {amount(result.last)}</p>}<p>Download amounts are expressed in hundredths of the currency unit.</p></section>}
 </form>;
}
const blank=()=>({x:'',y:'',width:'',height:''});
function Spacing(){
 const [items,I]=useState([blank(),blank()]),[error,E]=useState('');
 const [result,R]=useState<ReturnType<typeof targetSpacing>|null>(null);
 function stale(){R(null);E('');}
 return <form className="p26-stack" onSubmit={e=>{e.preventDefault();try{R(targetSpacing(items));E('');}catch(e){R(null);E(failure(e));}}}>
 <p>Enter the top-left coordinates and the actual clickable width and height, all in CSS pixels from the same origin. This checks 24px minimum size and nearby circle geometry only, not accessibility compliance.</p>
 {items.map((v,i)=><fieldset key={i} className="p29-box"><legend>Target {i+1}</legend><div className="p26-fields">{([['x','X'],['y','Y'],['width','Width'],['height','Height']] as const).map(([k,label])=><Entry key={k} label={'Target '+(i+1)+' '+label} value={v[k]} mode="numeric" change={s=>{I(items.map((t,j)=>j===i?{...t,[k]:s}:t));stale();}}/>)}</div></fieldset>)}
 <div className="p26-actions"><button type="button" disabled={items.length>=16} onClick={()=>{I([...items,blank()]);stale();}}>Add target</button><button type="button" disabled={items.length<=2} onClick={()=>{I(items.slice(0,-1));stale();}}>Remove last target</button></div>
 <Actions run="Check spacing" clear={()=>{I([blank(),blank()]);stale();}} result={result} slug="touch-target-spacing-check"/>
 {error&&<p role="alert">{error}</p>}
 {result&&<section aria-label="Spacing results"><p role="status">{result.overlaps} overlaps · {result.touches} touches · {result.targets.filter(a=>a.small).length} undersized targets</p>
 <ul>{result.targets.map(t=><li key={t.t}>Target {t.t}: {t.width} × {t.height} CSS px · {t.small?'Undersized':'At least 24 × 24'}</li>)}</ul>
 {!!result.pairs.length&&<ol>{result.pairs.map((p,i)=><li key={i}>Targets {p.a} → {p.b} · {p.kind} · {p.state}: {Math.abs(p.gap).toFixed(2)} CSS px</li>)}</ol>}
 <p>A touch is exact contact, listed separately. The tool cannot determine exceptions for inline links, equivalent controls, browser controls, or essential presentation.</p></section>}
 </form>;
}
export function PracticalB29Workspace({slug,title,description}:{slug:string;title:string;description:string}){
 const [ready,setReady]=useState(false);
 useEffect(()=>{const f=requestAnimationFrame(()=>setReady(true));return()=>cancelAnimationFrame(f);},[]);
 return <section className="p26 p29" aria-busy={!ready}><h1><StudioGlyph id={slug} size={38}/>{title}</h1><p>{description}</p><fieldset disabled={!ready} className="p29-workspace"><legend className="p29-hidden">Tool controls</legend>
 {slug==='tiered-sales-commission'?<Commission/>:slug==='savings-goal-timeline'?<Savings/>:<Spacing/>}</fieldset><p>Runs in this browser. Your inputs are not uploaded.</p></section>;
}
