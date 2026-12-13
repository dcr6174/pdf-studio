'use client';
import {Archive,Download,Plus,Search,Upload} from 'lucide-react';
import {useEffect,useRef,useState} from 'react';
import {downloadLocal} from '@/lib/download-local';
import {emptyPantryDraft,pantryBackup,pantryDateLabel,pantryLimits,pantryLists,pantryRecord,pantrySample,pantryStorageKey,pantryToday,parsePantryBackup,type PantryDraft,type PantryFilter,type PantryItem} from '@/lib/pantry-use-first';
import './pantry-use-first-workspace.css';

export function PantryUseFirstWorkspace({title,description}:{title:string;description:string}){
 const [items,setItems]=useState<PantryItem[]>([]),[draft,setDraft]=useState<PantryDraft>(emptyPantryDraft);
 const [editing,setEditing]=useState(''),[confirmRemove,setConfirmRemove]=useState('');
 const [filter,setFilter]=useState<PantryFilter>('all'),[search,setSearch]=useState('');
 const [ready,setReady]=useState(false),[today,setToday]=useState(''),[storage,setStorage]=useState(true);
 const [error,setError]=useState(''),[notice,setNotice]=useState(''),[pending,setPending]=useState<PantryItem[]|null>(null);
 const picker=useRef<HTMLInputElement>(null),nameInput=useRef<HTMLInputElement>(null),importVersion=useRef(0);
 const [reading,setReading]=useState(false);
 useEffect(()=>{
  const frame=requestAnimationFrame(()=>{
   const day=()=>setToday(pantryToday());day();
   try{const raw=localStorage.getItem(pantryStorageKey);if(raw)setItems(parsePantryBackup(raw));}
   catch{setStorage(false);setError('Your saved list could not be opened. Use a backup if you have one.');}
   setReady(true);
  });
  const tick=()=>setToday(pantryToday());
  window.addEventListener('focus',tick);
  const interval=window.setInterval(tick,60_000);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('focus',tick);window.clearInterval(interval);};
 },[]);
 function commit(next:PantryItem[],message:string){
  setItems(next);setError('');
  try{localStorage.setItem(pantryStorageKey,pantryBackup(next));setStorage(true);setNotice(message);}
  catch{setStorage(false);setNotice('');setError('Could not save to this browser. Download a backup before leaving.');}
 }
 function resetDraft(){setEditing('');setDraft(emptyPantryDraft);}
 function submit(event:React.FormEvent){
  event.preventDefault();
  try{
   if(!editing&&items.length>=pantryLimits.items)throw Error('This list holds up to 200 items. Remove one before adding another.');
   const row=pantryRecord(editing||crypto.randomUUID(),draft);
   commit(editing?items.map(x=>x.id===editing?row:x):[...items,row],editing?'Changes saved.':'Item added.');
   resetDraft();setConfirmRemove('');setSearch('');setFilter(row.quantity===0?'out':'all');nameInput.current?.focus();
  }catch(e){setError(e instanceof Error?e.message:'Check the values and try again.');}
 }
 function startEdit(row:PantryItem){
  setEditing(row.id);setConfirmRemove('');setError('');setDraft({...row,quantity:String(row.quantity)});nameInput.current?.focus();
 }
 async function readBackup(file:File){
  const version=++importVersion.current;
  setError('');setPending(null);setReading(true);
  try{
   if(file.size>pantryLimits.backupBytes)throw Error('Choose a pantry backup no larger than 128 KB.');
   const text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
   const next=parsePantryBackup(text);
   if(version===importVersion.current)setPending(next);
  }catch(e){if(version===importVersion.current)setError(e instanceof Error?e.message:'Could not read that backup.');}
  finally{if(version===importVersion.current)setReading(false);}
 }
 async function save(){
  try{setNotice(await downloadLocal(new Blob([pantryBackup(items)],{type:'application/json;charset=utf-8'}),'pdf-studio-pantry-backup.json'));}
  catch{setError('Could not start the backup download.');}
 }
 const all=pantryLists(items,'all',search),dated=pantryLists(items,'use-first',search),out=pantryLists(items,'out',search);
 const visible=filter==='all'?all:filter==='use-first'?dated:out;
 return <section className="pantry-use-first">
  <div className="pantry-heading"><Archive aria-hidden="true"/><div><h1>{title}</h1><p>{description}</p></div></div>
  <div className="pantry-layout">
   <form className="pantry-card" onSubmit={submit} noValidate aria-labelledby="pantry-form-heading">
    <h2 id="pantry-form-heading">{editing?'Edit item':'Add a pantry item'}</h2>
    <fieldset disabled={!ready} className="pantry-fields">
     <legend className="pantry-visually-hidden">Pantry item details</legend>
     <label className="pantry-full">Item name<input ref={nameInput} required maxLength={64} placeholder="e.g. Oats" value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label>
     <label>Quantity<input inputMode="decimal" maxLength={7} value={draft.quantity} onChange={e=>setDraft({...draft,quantity:e.target.value})}/></label>
     <label>Unit (optional)<input maxLength={20} placeholder="e.g. bags" value={draft.unit} onChange={e=>setDraft({...draft,unit:e.target.value})}/></label>
     <label className="pantry-full">Location (optional)<input maxLength={40} placeholder="e.g. Top shelf" value={draft.location} onChange={e=>setDraft({...draft,location:e.target.value})}/></label>
     <label className="pantry-full">Use-first date (optional)<input type="date" min="1900-01-01" max="2199-12-31" value={draft.date} onChange={e=>setDraft({...draft,date:e.target.value})}/></label>
    </fieldset>
    <p>Use 0 to keep an item on the list when you run out.</p>
    <div className="pantry-actions">
     <button type="submit" className="pantry-primary" disabled={!ready}><Plus size={17} aria-hidden="true"/>{editing?'Save changes':'Add item'}</button>
     {editing?<button type="button" onClick={resetDraft}>Cancel edit</button>:items.length===0&&<button type="button" disabled={!ready} onClick={()=>{commit(pantrySample,'Sample added.');setFilter('all');setSearch('');}}>Try sample</button>}
    </div>
    {error&&<p role="alert">{error}</p>}
    <p role="status">{notice}</p>
   </form>
   <section className="pantry-card pantry-inventory" aria-labelledby="pantry-list-heading">
    <div className="pantry-list-heading"><h2 id="pantry-list-heading">Your pantry</h2><span>{items.length} {items.length===1?'item':'items'}</span></div>
    <label className="pantry-search"><Search size={17} aria-hidden="true"/><input aria-label="Search by item or location" type="search" maxLength={64} placeholder="Search item or location" value={search} onChange={e=>setSearch(e.target.value)}/></label>
    <div className="pantry-actions pantry-filters" role="group" aria-label="Show pantry items">
     <button type="button" aria-pressed={filter==='all'} onClick={()=>setFilter('all')}>All items</button>
     <button type="button" aria-pressed={filter==='use-first'} onClick={()=>setFilter('use-first')}>Use first ({dated.length})</button>
     <button type="button" aria-pressed={filter==='out'} onClick={()=>setFilter('out')}>Out of stock ({out.length})</button>
    </div>
    {visible.length>0?<ul className="pantry-items">{visible.map(item=><li key={item.id} className="pantry-item">
     <div className="pantry-item-body"><strong>{item.name}</strong><span>{item.location||'No location'}</span></div>
     <div className="pantry-item-meta"><span>{item.quantity}{item.unit?' '+item.unit:''}</span>{item.date&&<span><time dateTime={item.date}>{item.date}</time>{today?' · '+pantryDateLabel(item.date,today):''}</span>}</div>
     <div className="pantry-actions">
      {confirmRemove===item.id?<><button type="button" aria-label={'Confirm remove '+item.name} onClick={()=>{commit(items.filter(x=>x.id!==item.id),'Item removed.');if(editing===item.id)resetDraft();setConfirmRemove('');}}>Confirm removal</button><button type="button" onClick={()=>setConfirmRemove('')}>Keep item</button></>:<>
       <button type="button" aria-label={'Edit '+item.name} onClick={()=>startEdit(item)}>Edit</button>
       {item.quantity!==0&&<button type="button" aria-label={'Mark '+item.name+' out of stock'} onClick={()=>{commit(items.map(x=>x.id===item.id?{...x,quantity:0}:x),'Marked out of stock.');if(editing===item.id)resetDraft();}}>Mark out</button>}
       <button type="button" aria-label={'Remove '+item.name} onClick={()=>setConfirmRemove(item.id)}>Remove</button>
      </>}
     </div>
    </li>)}</ul>:<div className="pantry-empty"><p>{!ready?'Opening your list…':!items.length?'Your list is empty. Add something you have at home.':search?'No items match your search.':filter==='use-first'?'No in-stock items have a use-first date.':'No out-of-stock items.'}</p></div>}
    <div className="pantry-actions pantry-backup">
     <button type="button" disabled={!ready||!items.length} onClick={()=>void save()}><Download size={16} aria-hidden="true"/>Download backup</button>
     <button type="button" disabled={!ready||reading} onClick={()=>picker.current?.click()}><Upload size={16} aria-hidden="true"/>{reading?'Reading backup…':'Restore backup'}</button>
     <input ref={picker} hidden type="file" accept=".json,application/json" onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(file)void readBackup(file);}}/>
    </div>
    {pending&&<section className="pantry-confirm" aria-label="Review pantry backup"><p>Backup has {pending.length} {pending.length===1?'item':'items'}. Replacing removes the current {items.length} {items.length===1?'item':'items'} from this browser.</p><div className="pantry-actions"><button type="button" className="pantry-primary" onClick={()=>{commit(pending,'Backup restored.');setPending(null);resetDraft();setConfirmRemove('');setSearch('');setFilter('all');}}>Replace list</button><button type="button" onClick={()=>setPending(null)}>Cancel restore</button></div></section>}
   </section>
  </div>
  <p className="pantry-foot">{storage?'Saved in this browser only. Clearing site data removes the list.':'Saving is unavailable for now. Keep a backup.'} Dates are your own notes, not food safety advice.</p>
 </section>;
}
