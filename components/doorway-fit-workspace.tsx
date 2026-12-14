'use client';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {DoorOpen,Download,LockKeyhole,Ruler} from 'lucide-react';
import {downloadLocal} from '@/lib/download-local';
import {blankDoorway,blankPassage,doorwayFitLimit,doorwaySample,fitMeasure,fitStateLabel,formatFitChecklist,modelNote,planDoorwayFit,type DoorwayDraft,type FitPlan,type FitUnit,type Passage} from '@/lib/doorway-fit-planner';
import styles from './doorway-fit.module.css';

const axisLabel={width:'Original width',height:'Original height',length:'Original length'};
type Opening=Passage&{id:number};
type Draft=Omit<DoorwayDraft,'openings'>&{openings:Opening[]};
type Update={field:'length'|'width'|'height'|'unit';value:string};
const initial=():Draft=>({...blankDoorway(),openings:[{...blankPassage(),id:0}]});

export function DoorwayFitWorkspace({title,description}:{title:string;description:string}){
 const [draft,setDraft]=useState<Draft>(initial);
 const [result,setResult]=useState<FitPlan|null>(null);
 const [removed,setRemoved]=useState<{opening:Opening;index:number}|null>(null);
 const [error,setError]=useState('');
 const [message,setMessage]=useState('');
 const [saving,setSaving]=useState(false);
 const heading=useRef<HTMLHeadingElement>(null);
 const name=useRef<HTMLInputElement>(null);
 const nextId=useRef(1);
 const last=useRef(0);
 const mounted=useRef(true);
 useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false;};},[]);
 function change(next:Draft){
  last.current++;setDraft(next);setResult(null);setError('');setMessage('');setSaving(false);
 }
 function update({field,value}:Update){
  if(field==='unit'){change({...draft,unit:value as FitUnit});return;}
  change({...draft,[field]:value});
 }
 function passage(id:number,fields:Partial<Passage>){
  change({...draft,openings:draft.openings.map(o=>o.id===id?{...o,...fields}:o)});
 }
 function add(){
  if(draft.openings.length>=doorwayFitLimit)return;
  const id=nextId.current++;
  change({...draft,openings:[...draft.openings,{...blankPassage(draft.openings.length),id}]});
  setMessage('Opening added.');
  window.requestAnimationFrame(()=>document.getElementById('door-fit-name-'+id)?.focus());
 }
 function remove(opening:Opening,index:number){
  setRemoved({opening,index});
  change({...draft,openings:draft.openings.filter(o=>o.id!==opening.id)});setMessage('Opening removed. You can undo this.');
 }
 function undo(){
  if(!removed||draft.openings.length>=doorwayFitLimit)return;
  const openings=[...draft.openings];openings.splice(removed.index,0,removed.opening);
  change({...draft,openings});setRemoved(null);setMessage('Opening restored.');
  window.requestAnimationFrame(()=>document.getElementById('door-fit-name-'+removed.opening.id)?.focus());
 }
 function clear(){setRemoved(null);change(initial());setMessage('Measurements cleared.');name.current?.focus();}
 function sample(kind:'shared'|'different'){
  const example=doorwaySample(kind);
  setRemoved(null);change({...example,openings:example.openings.map(o=>({...o,id:nextId.current++}))});
  setMessage('Example loaded. Check measured openings.');
 }
 function run(e:FormEvent){
  e.preventDefault();setError('');setMessage('');
  try{
   const plan=planDoorwayFit(draft);setResult(plan);
   const rev=last.current;
   window.requestAnimationFrame(()=>{if(rev===last.current)heading.current?.focus();});
  }catch(e){setResult(null);setError(e instanceof Error?e.message:'Check your measurements.');}
 }
 async function save(){
  if(!result||saving)return;
  setSaving(true);setMessage('');setError('');
  const rev=last.current;
  try{
   const msg=await downloadLocal(new Blob([formatFitChecklist(result)],{type:'text/plain;charset=utf-8'}),'pdf-studio-doorway-fit-checklist.txt');
   if(rev===last.current&&mounted.current)setMessage(msg);
  }catch{if(rev===last.current&&mounted.current)setMessage('Could not download the checklist. Try again.');}
  finally{if(rev===last.current&&mounted.current)setSaving(false);}
 }

 const u=result?.unit??draft.unit;
 const value=(n:number)=>fitMeasure(n)+' '+u;
 const measureText=result?(result.top.state==='clear'?'One orientation clears every opening':
  result.top.state==='exact'?'One orientation matches with no extra room':
  result.allIndividuallyPossible?'Each opening matches, but not in one orientation':'No single orientation fits these measurements'):'Review your measurements';

 return <section className={styles.workspace} aria-label={title}>
  <header className={styles.hero}><p className={styles.kicker}><Ruler size={17} aria-hidden='true'/> MEASURE BEFORE MOVING</p><h1>{title}</h1><p>{description}</p></header>
  <div className={styles.layout}>
   <form className={styles.panel} noValidate onSubmit={run}>
    <h2>1. Measure the item</h2>
    <label>Unit for all measurements<select value={draft.unit} onChange={e=>update({field:'unit',value:e.target.value})}>
     <option value='cm'>Centimeters (cm)</option><option value='in'>Inches (in)</option>
    </select></label>
    <p className={styles.hint}>Use one unit throughout. Changing the unit does not convert the numbers.</p>
    <div className={styles.three}>
     <label>Item length<input ref={name} inputMode='decimal' maxLength={7} value={draft.length} onChange={e=>update({field:'length',value:e.target.value})} required/></label>
     <label>Item width<input inputMode='decimal' maxLength={7} value={draft.width} onChange={e=>update({field:'width',value:e.target.value})} required/></label>
     <label>Item height<input inputMode='decimal' maxLength={7} value={draft.height} onChange={e=>update({field:'height',value:e.target.value})} required/></label>
    </div>
    <h2>2. Measure each clear opening</h2>
    <p className={styles.hint}>Use the tightest clear width and height. Include fixed obstructions in what you measure.</p>
    {draft.openings.map((opening,index)=><fieldset key={opening.id}>
     <legend>Opening {index+1}</legend>
     <label>Opening name<input id={'door-fit-name-'+opening.id} maxLength={48} value={opening.label} onChange={e=>passage(opening.id,{label:e.target.value})}/></label>
     <div className={styles.three}>
      <label>Clear width<input aria-label={'Opening '+(index+1)+' clear width'} inputMode='decimal' maxLength={7} value={opening.width} onChange={e=>passage(opening.id,{width:e.target.value})} required/></label>
      <label>Clear height<input aria-label={'Opening '+(index+1)+' clear height'} inputMode='decimal' maxLength={7} value={opening.height} onChange={e=>passage(opening.id,{height:e.target.value})} required/></label>
      <label>Reserve per side<input aria-label={'Opening '+(index+1)+' reserve per side'} inputMode='decimal' maxLength={7} value={opening.reserve} onChange={e=>passage(opening.id,{reserve:e.target.value})}/></label>
     </div>
     <p className={styles.hint}>Reserve is subtracted from both sides of the width and from the top and bottom.</p>
     {draft.openings.length>1&&<button aria-label={'Remove opening '+(index+1)} type='button' onClick={()=>remove(opening,index)}>Remove opening</button>}
    </fieldset>)}
    <div className={styles.actions}>
     <button type='button' onClick={add} disabled={draft.openings.length>=doorwayFitLimit}>Add opening</button>
     {removed&&<button type='button' onClick={undo} disabled={draft.openings.length>=doorwayFitLimit}>Undo removal</button>}
    </div>
    {error&&<p role='alert' className={styles.error}>{error}</p>}
    {!result&&message&&<p role='status' className={styles.hint}>{message}</p>}
    <div className={styles.actions}>
     <button type='submit' className={styles.primary}>Check measured openings</button>
     <button type='button' onClick={clear}>Clear all</button>
    </div>
    <div className={styles.actions}>
     <button type='button' onClick={()=>sample('shared')}>Try a shared fit</button>
     <button type='button' onClick={()=>sample('different')}>Try different orientations</button>
    </div>
   </form>
   <section className={styles.panel} aria-labelledby='door-fit-result'>
    <h2 id='door-fit-result' tabIndex={-1} ref={heading}>{measureText}</h2>
    {result?<><div className={styles.summary}>
     <p><strong>{result.top.state==='blocked'?'Closest tested orientation':'Best tested orientation'}</strong></p>
     <p>{axisLabel[result.top.across]} across · {axisLabel[result.top.up]} up · {axisLabel[result.top.along]} along the path</p>
     <p>{value(result.top.projectedWidth)} across × {value(result.top.projectedHeight)} up</p>
     <p><strong>{result.top.margin<0?'Largest shortfall':'Smallest leftover span'}: {value(Math.abs(result.top.margin))}</strong> at {result.top.limiting.label}, after reserve.</p>
    </div>
    <ol className={styles.results} aria-label='Opening measurements and fit'>
     {result.top.checks.map((c,index)=><li key={index}>
      <h3><DoorOpen size={18} aria-hidden='true'/>{c.opening.label}</h3>
      <p>{fitStateLabel[c.state]} · {result.each[index].possible} {result.each[index].possible===1?'orientation matches':'orientations match'} this opening alone</p>
      <dl><div><dt>Width leftover</dt><dd>{value(c.widthRemaining)}</dd></div><div><dt>Height leftover</dt><dd>{value(c.heightRemaining)}</dd></div></dl>
     </li>)}
    </ol>
    <details><summary>Compare all tested orientations</summary>
     <ul>{result.options.map(o=><li key={o.across+'-'+o.up}>{value(o.projectedWidth)} across × {value(o.projectedHeight)} up: {fitStateLabel[o.state]}</li>)}</ul>
    </details>
    <button type='button' className={styles.primary} onClick={save} disabled={saving}><Download size={17} aria-hidden='true'/> Download checklist</button>
    {message&&<p role='status'>{message}</p>}
    </>:<p>Check whether one rectangular orientation matches every opening, not just each opening by itself.</p>}
    <p className={styles.hint}>{modelNote}</p>
    <p className={styles.private}><LockKeyhole size={15} aria-hidden='true'/> Measurements stay on this device.</p>
   </section>
  </div>
 </section>;
}
