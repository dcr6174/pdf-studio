'use client';
import {useEffect,useRef,useState} from 'react';
import {blankPet,blankPetSheet,petSheetDetails,petSheetExample,servingUnits,verifyPetSheet,type PetRow,type PetSheet} from '@/lib/pet-sitter-sheet';
import styles from './pet-sitter.module.css';

export function PetSitterWorkspace({title,description}:{title:string;description:string}){
  const [sheet,setSheet]=useState<PetSheet>(blankPetSheet);
  const [removed,setRemoved]=useState<{row:PetRow;index:number}|null>(null);
  const [error,setError]=useState('');
  const [status,setStatus]=useState('');
  const [busy,setBusy]=useState(false);
  const revision=useRef(0);
  const visitInput=useRef<HTMLInputElement>(null);
  const downloadButton=useRef<HTMLButtonElement>(null);
  const preview=petSheetDetails(sheet);
  useEffect(()=>()=>{revision.current++;},[]);
  function replace(next:PetSheet){
    revision.current++;
    setSheet(next);setBusy(false);setError('');setStatus('');
  }
  function pet(index:number,change:Partial<PetRow>){
    replace({...sheet,pets:sheet.pets.map((row,i)=>i===index?{...row,...change}:row)});
  }
  function remove(index:number){
    setRemoved({row:sheet.pets[index],index});replace({...sheet,pets:sheet.pets.filter((_,i)=>i!==index)});
    setStatus('Pet removed. You can undo this.');
  }
  function restore(){
    if(!removed||sheet.pets.length>=3)return;
    const pets=[...sheet.pets];pets.splice(removed.index,0,removed.row);
    setRemoved(null);replace({...sheet,pets});setStatus('Pet restored.');
  }
  function example(kind:'meals'|'contact'){
    setRemoved(null);replace(petSheetExample(kind));setStatus('Fictional example loaded.');
  }
  function clear(){
    setRemoved(null);replace(blankPetSheet());setStatus('Sheet cleared.');visitInput.current?.focus();
  }
  function contact(side:'owner'|'backup',change:Partial<PetSheet['owner']>){
    replace({...sheet,[side]:{...sheet[side],...change}});
  }
  async function save(){
    if(busy)return;
    const id=++revision.current;
    setStatus('');setError('');setBusy(true);
    try{
      verifyPetSheet(sheet);
      const {petSitterPdf}=await import('@/lib/pet-sitter-pdf');
      if(id!==revision.current)return;
      const bytes=await petSitterPdf(sheet);
      if(id!==revision.current)return;
      const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
      const a=document.createElement('a');a.href=url;a.download='pdf-studio-pet-sitter-handoff.pdf';
      document.body.appendChild(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),30000);
      setStatus('Your one-page PDF was downloaded.');
    }catch(e){
      if(id===revision.current)setError(e instanceof Error?e.message:'The sheet could not be saved.');
    }finally{if(id===revision.current)setBusy(false);}
  }

  return <section className={styles.workspace} aria-label={title}>
    <header className={styles.header}><p className={styles.eyebrow}>CARE HANDOFF</p><h1>{title}</h1><p>{description}</p></header>
    <div className={styles.toolbar}>
      <button type="button" onClick={()=>example('meals')}>Try two pets</button>
      <button type="button" onClick={()=>example('contact')}>Try a backup contact</button>
      <button type="button" onClick={clear}>Clear all</button>
      <a href="#pet-sheet-review">Go to review</a>
    </div>
    <div className={styles.layout}>
      <section className={styles.panel} aria-label="Edit instructions" id="pet-sheet-edit">
        <h2>Fill in the handoff</h2>
        <p>Write the instructions you already use. The tool doesn’t suggest amounts or schedules.</p>
        <label>Visit dates or days <input ref={visitInput} maxLength={80} value={sheet.visit} onChange={e=>replace({...sheet,visit:e.target.value})} placeholder="Friday evening to Sunday noon"/></label>
        {sheet.pets.map((row,i)=><fieldset key={i}><legend>Pet {i+1}</legend>
          <label>Name or nickname <input maxLength={35} value={row.name} onChange={e=>pet(i,{name:e.target.value})}/></label>
          <label>Feeding times <input maxLength={40} value={row.times} onChange={e=>pet(i,{times:e.target.value})} placeholder="08:00 and 18:00"/></label>
          <div className={styles.fields}>
            <label>Amount per feeding <input maxLength={10} value={row.amount} onChange={e=>pet(i,{amount:e.target.value})} placeholder="1/2"/></label>
            <label>Unit <select value={row.unit} onChange={e=>pet(i,{unit:e.target.value as PetRow['unit']})}>{servingUnits.map(unit=><option key={unit}>{unit}</option>)}</select></label>
          </div>
          <label>Food and where it is <input maxLength={85} value={row.food} onChange={e=>pet(i,{food:e.target.value})}/></label>
          <label>Routine notes <textarea rows={2} maxLength={130} value={row.routine} onChange={e=>pet(i,{routine:e.target.value})}/></label>
          {sheet.pets.length>1&&<button type="button" onClick={()=>remove(i)}>Remove pet {i+1}</button>}
        </fieldset>)}
        <div className={styles.actions}>
          <button type="button" disabled={sheet.pets.length>=3} onClick={()=>replace({...sheet,pets:[...sheet.pets,blankPet()]})}>Add a pet</button>
          {removed&&<button type="button" disabled={sheet.pets.length>=3} onClick={restore}>Undo removal</button>}
        </div>
        <label>Who handles the next care task? <textarea rows={2} maxLength={130} value={sheet.next} onChange={e=>replace({...sheet,next:e.target.value})} placeholder="Sam takes over Sunday at noon and handles the next meal."/></label>
        <h3>Contacts to print</h3>
        <p>Only checked contact fields go in the PDF. Notes print as written. Don’t put passwords, access codes or home addresses on a shared sheet.</p>
        {(['owner','backup'] as const).map(side=><fieldset key={side}>
          <legend>{side==='owner'?'Owner':'Backup contact'}</legend>
          <label className={styles.check}><input type="checkbox" checked={sheet[side].included} onChange={e=>contact(side,{included:e.target.checked})}/>Include {side==='owner'?'the owner':'the backup'} on the sheet</label>
          <label>Contact name <input maxLength={35} value={sheet[side].name} onChange={e=>contact(side,{name:e.target.value})}/></label>
          <label>Phone or email <input maxLength={72} value={sheet[side].reach} onChange={e=>contact(side,{reach:e.target.value})}/></label>
        </fieldset>)}
      </section>
      <section className={styles.panel} aria-label="Review and download" id="pet-sheet-review">
        <h2>What the sitter will see</h2>
        <a className={styles.editLink} href="#pet-sheet-edit">Back to editing</a>
        {preview.visit&&<p>{preview.visit}</p>}
        <div className={styles.cards}>{preview.pets.map((row,i)=><article key={i}>
          <h3>{row.name||'Pet '+(i+1)}</h3>
          <p>{row.times||'Add feeding times'}</p>
          <p><strong>{row.amount?row.amount+' '+row.unit:'Add an amount'}</strong> per feeding, for this pet only</p>
          {row.food&&<p>{row.food}</p>}{row.routine&&<p>{row.routine}</p>}
        </article>)}</div>
        {preview.next&&<p><strong>Next handoff:</strong> {preview.next}</p>}
        {preview.contacts.length?<><h3>Who to call</h3><ol>{preview.contacts.map(c=><li key={c.label}><strong>{c.label}:</strong> {c.name||'Add name'}{c.reach&&' · '+c.reach}</li>)}</ol></>:<p>No contacts are selected for printing.</p>}
        <label>Paper size <select value={sheet.paper} onChange={e=>replace({...sheet,paper:e.target.value as PetSheet['paper']})}><option value="A4">A4</option><option value="Letter">US Letter</option></select></label>
        <p className={styles.hint}>One-page PDF, made on this device. PDF text supports Latin script and common punctuation. Nothing is uploaded or sent to the sitter.</p>
        <div className={styles.actions}><button ref={downloadButton} type="button" disabled={busy} className={styles.primary} onClick={()=>void save()}>{busy?'Creating PDF…':'Download handoff PDF'}</button>
          {busy&&<button type="button" onClick={()=>{revision.current++;setBusy(false);setStatus('PDF creation cancelled.');requestAnimationFrame(()=>downloadButton.current?.focus());}}>Cancel export</button>}</div>
        {error&&<p role="alert" className={styles.error}>{error}</p>}
        <p role="status" className={styles.status}>{status}</p>
      </section>
    </div>
  </section>;
}
