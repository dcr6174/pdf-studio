'use client';
import {useEffect,useRef,useState} from 'react';
import {contactExampleExact,contactExampleShared,contactFileLimit,readContacts,reviewedContacts,type ContactReview} from '@/lib/contact-duplicate-review';
import styles from './contact-duplicate-review.module.css';

const pageSize=5;

export function ContactDuplicateReview({title,description}:{title:string;description:string}){
  const [review,setReview]=useState<ContactReview|null>(null);
  const [inputLabel,setInputLabel]=useState('');
  const [status,setStatus]=useState('');
  const [error,setError]=useState('');
  const [reading,setReading]=useState(false);
  const [selected,setSelected]=useState<Set<number>>(()=>new Set());
  const [copyReady,setCopyReady]=useState(false);
  const [exactPage,setExactPage]=useState(0);
  const [hintPage,setHintPage]=useState(0);
  const reader=useRef<FileReader|null>(null);
  const input=useRef<HTMLInputElement>(null);
  const heading=useRef<HTMLHeadingElement>(null);
  const pickButton=useRef<HTMLButtonElement>(null);
  const previewHeading=useRef<HTMLElement>(null);
  const previewButton=useRef<HTMLButtonElement>(null);

  useEffect(()=>()=>{reader.current?.abort();reader.current=null;},[]);

  function clear(message=''){
    const job=reader.current;reader.current=null;job?.abort();
    setReview(null);setSelected(new Set());setCopyReady(false);setExactPage(0);setHintPage(0);
    setStatus(message);setError('');setInputLabel('');setReading(false);
  }
  function open(bytes:Uint8Array,label:string){
    try{
      const data=readContacts(bytes);setReview(data);setInputLabel(label);
      setStatus('Review ready. No contacts selected.');
      requestAnimationFrame(()=>heading.current?.focus());
    }catch(e){setError(e instanceof Error?e.message:'This contact file could not be read.');}
  }
  function choose(file:File){
    clear();
    if(!/\.(?:vcf|vcard)$/i.test(file.name)||file.size>contactFileLimit||!file.size){
      setError('Choose a nonempty .vcf or .vcard file up to 2 MB.');return;
    }
    setReading(true);
    const job=new FileReader();reader.current=job;
    job.onload=()=>{
      if(reader.current!==job)return;
      reader.current=null;setReading(false);
      if(job.result instanceof ArrayBuffer)open(new Uint8Array(job.result),file.name);
      else setError('This contact file could not be read. Try choosing it again.');
    };
    job.onerror=()=>{
      if(reader.current!==job)return;
      reader.current=null;setReading(false);setError('This contact file could not be read. Try choosing it again.');
    };
    job.readAsArrayBuffer(file);
  }
  function loadExample(kind:'exact'|'shared'){
    clear();
    open(new TextEncoder().encode(kind==='exact'?contactExampleExact:contactExampleShared),kind==='exact'?'Exact-copy example':'Shared-number example');
  }
  const omitted=review?.exact.reduce((count,group)=>count+(selected.has(group.id)?group.cards.length-1:0),0)??0;
  function select(id:number,include:boolean){
    setSelected(previous=>{const result=new Set(previous);if(include)result.add(id);else result.delete(id);return result;});
    setCopyReady(false);setStatus('');
  }
  function download(){
    if(!review||!copyReady)return;
    const result=reviewedContacts(review,selected);
    const url=URL.createObjectURL(new Blob([result.text],{type:'text/vcard;charset=utf-8'}));
    const link=document.createElement('a');link.href=url;link.download='pdf-studio-reviewed-contacts.vcf';
    document.body.appendChild(link);link.click();link.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),30000);
    setStatus('Downloaded a new file with '+result.kept+(result.kept===1?' contact.':' contacts.')+' Your original is unchanged.');
  }

  return <section className={styles.workspace} aria-label={title}>
    <header className={styles.header}><p className={styles.eyebrow}>PRIVATE CONTACT CLEANUP</p><h1>{title}</h1><p>{description}</p></header>
    <section className={styles.panel}>
      <h2>Open a contacts export</h2>
      <p>Use a UTF-8 vCard 3.0 or 4.0 file up to 2 MB and 1,500 contacts. Nothing is uploaded or changed in your address book.</p>
      <input className={styles.fileInput} type="file" accept=".vcf,.vcard,text/vcard" ref={input} aria-label="Contacts export file" onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)choose(f);}}/>
      <div className={styles.actions}>
        <button ref={pickButton} className={styles.primary} type="button" onClick={()=>input.current?.click()}>Choose .vcf file</button>
        <button type="button" onClick={()=>loadExample('exact')}>Try exact copies</button>
        <button type="button" onClick={()=>loadExample('shared')}>Try a shared number</button>
        {(review||reading||error)&&<button type="button" onClick={()=>{clear(reading?'File reading cancelled.':'Review cleared.');pickButton.current?.focus();}}>{reading?'Cancel loading':'Clear'}</button>}
      </div>
      {reading&&<p role="status">Reading your contact file…</p>}
      {error&&<p role="alert" className={styles.error}>{error}</p>}
    </section>
    <p className={styles.status} role="status">{status}</p>
    {review&&<>
      <section className={styles.panel}>
        <h2 ref={heading} tabIndex={-1}>Your contact review</h2>
        <p className={styles.fileName}>{inputLabel}</p>
        <div className={styles.stats}><span><strong>{review.cards.length}</strong> {review.cards.length===1?'record':'records'}</span><span><strong>{review.exact.length}</strong> {review.exact.length===1?'exact-copy group':'exact-copy groups'}</span><span><strong>{review.hints.length}{review.moreHints?'+':''}</strong> {review.hints.length===1?'shared detail':'shared details'}</span></div>
        <p className={styles.hint}>Only matching complete records can be left out of a new copy. Similar names or shared details are never removed.</p>
      </section>
      <section className={styles.panel} aria-label="Exact copies">
        <h2>Exact copies</h2>
        {review.exact.length?<p>Choose groups to keep just their first record in the new copy. All other fields stay as they are.</p>:<p>No exact copies found. Your file has not changed.</p>}
        {review.exact.slice(exactPage*pageSize,(exactPage+1)*pageSize).map(group=><label key={group.id} className={styles.exact}>
          <input type="checkbox" checked={selected.has(group.id)} onChange={e=>select(group.id,e.target.checked)}/>
          <span><strong>{group.cards[0].name}</strong><span>{group.cards.length} identical records · Keep record {group.id}</span></span>
        </label>)}
        {review.exact.length>pageSize&&<div className={styles.actions} aria-label="Exact-copy pages">
          <button type="button" disabled={!exactPage} onClick={()=>setExactPage(exactPage-1)}>Previous exact groups</button><span>{exactPage+1} of {Math.ceil(review.exact.length/pageSize)}</span>
          <button type="button" disabled={(exactPage+1)*pageSize>=review.exact.length} onClick={()=>setExactPage(exactPage+1)}>Next exact groups</button>
        </div>}
        {review.exact.length>0&&<>
          <p aria-live="polite">{omitted?omitted+(omitted===1?' exact copy selected.':' exact copies selected.'):'No copies selected.'}</p>
          {copyReady?
            <div className={styles.summary}>
              <strong ref={previewHeading} tabIndex={-1}>New copy: {review.cards.length-omitted} {review.cards.length-omitted===1?'contact.':'contacts.'} Original unchanged.</strong>
              <div className={styles.actions}><button className={styles.primary} type="button" onClick={download}>Download reviewed .vcf</button><button type="button" onClick={()=>{setCopyReady(false);requestAnimationFrame(()=>previewButton.current?.focus());}}>Back to selection</button></div>
            </div>:
            <button ref={previewButton} className={styles.primary} type="button" disabled={!omitted} onClick={()=>{setCopyReady(true);requestAnimationFrame(()=>previewHeading.current?.focus());}}>Review new copy</button>}
        </>}
      </section>
      <section className={styles.panel} aria-label="Shared details">
        <h2>Shared details</h2>
        <p>Different contacts can use the same desk phone or email address. These records are left untouched.</p>
        {!review.hints.length&&<p>No shared supported phone or email values were found across different records.</p>}
        {review.hints.slice(hintPage*pageSize,(hintPage+1)*pageSize).map(hint=><details className={styles.hintRow} key={hint.label+hint.value}>
          <summary><strong>{hint.label}: <bdi>{hint.value}</bdi></strong><span>{hint.cards.length} different records · kept</span></summary>
          <ul>{hint.cards.slice(0,8).map(card=><li key={card.number}><strong>{card.name}</strong> · Record {card.number}{card.emails[0]&&<span>{card.emails[0]}</span>}</li>)}</ul>
          {hint.cards.length>8&&<p>Showing 8 of {hint.cards.length} records with this value.</p>}
        </details>)}
        {review.hints.length>pageSize&&<div className={styles.actions} aria-label="Shared detail pages">
          <button type="button" disabled={!hintPage} onClick={()=>setHintPage(hintPage-1)}>Previous shared details</button><span>{hintPage+1} of {Math.ceil(review.hints.length/pageSize)}</span>
          <button type="button" disabled={(hintPage+1)*pageSize>=review.hints.length} onClick={()=>setHintPage(hintPage+1)}>Next shared details</button>
        </div>}
        {review.moreHints&&<p>Showing the first 500 shared details. Smaller exports may be easier to review.</p>}
        <p className={styles.hint}>Uses simple phone numbers and plain email values. No country-code guesses, extension matching or merging. Keep the original backup.</p>
      </section>
    </>}
  </section>;
}
