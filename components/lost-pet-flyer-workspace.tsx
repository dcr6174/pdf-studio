'use client';

import {useEffect,useRef,useState,type FormEvent} from 'react';
import {Download,ImagePlus,LockKeyhole,MapPin,PawPrint} from 'lucide-react';
import {downloadLocal} from '@/lib/download-local';
import {blankFlyer,flyerDetails,flyerSample,type FlyerDetails,type FlyerDraft} from '@/lib/lost-pet-flyer';
import type {FlyerPhoto} from '@/lib/lost-pet-flyer-pdf';
import styles from './lost-pet-flyer.module.css';

type Photo=FlyerPhoto&{url:string;sample:boolean};
type Review={copy:FlyerDetails;url:string;blob:Blob};
type Report={text:string;error:boolean};

export function LostPetFlyerWorkspace({title,description}:{title:string;description:string}){
 const [draft,setDraft]=useState<FlyerDraft>(blankFlyer);
 const [photo,setPhoto]=useState<Photo|null>(null);
 const [review,setReview]=useState<Review|null>(null);
 const [report,setReport]=useState<Report|null>(null);
 const [reading,setReading]=useState(false);
 const [building,setBuilding]=useState(false);
 const [saving,setSaving]=useState(false);
 const nameRef=useRef<HTMLInputElement>(null);
 const reviewRef=useRef<HTMLHeadingElement>(null);
 const photoJob=useRef<AbortController|null>(null);
 const version=useRef(0);
 const lifetime=useRef(true);
 useEffect(()=>{
  lifetime.current=true;
  return ()=>{lifetime.current=false;photoJob.current?.abort();};
 },[]);
 useEffect(()=>()=>{if(photo)URL.revokeObjectURL(photo.url);},[photo]);
 useEffect(()=>()=>{if(review)URL.revokeObjectURL(review.url);},[review]);

 function invalidate(){
  version.current++;setReview(null);setBuilding(false);setSaving(false);setReport(null);
 }
 function replace(next:Partial<FlyerDraft>){invalidate();setDraft(old=>({...old,...next}));}
 function stopPhoto(){photoJob.current?.abort();photoJob.current=null;setReading(false);}
 function removePhoto(){stopPhoto();invalidate();setPhoto(null);setReport({text:'Photo removed.',error:false});}
 async function openPhoto(source:File|'example'){
  stopPhoto();invalidate();
  const controller=new AbortController();photoJob.current=controller;setReading(true);
  try{
   const {prepareFlyerPhoto}=await import('@/lib/lost-pet-flyer-photo');
   let input:Blob;
   if(source==='example'){
    const response=await fetch('/samples/lost-pet-flyer/illustration.png',{signal:controller.signal});
    if(!response.ok)throw Error('The sample image is unavailable. Choose your own photo or use the text-only example.');
    input=await response.blob();
   }else input=source;
   const ready=await prepareFlyerPhoto(input,controller.signal);
   if(photoJob.current!==controller||!lifetime.current)return;
   const url=URL.createObjectURL(new Blob([ready.jpeg],{type:'image/jpeg'}));
   invalidate();
   setPhoto({...ready,url,sample:source==='example'});
   setReport({text:source==='example'?'Fictional image ready. Review the printable PDF.':'Photo ready. Review the printable PDF.',error:false});
  }catch(e){
   if(photoJob.current===controller&&lifetime.current)setReport({text:e instanceof Error?e.message:'The photo could not be prepared.',error:true});
  }finally{
   if(photoJob.current===controller&&lifetime.current){photoJob.current=null;setReading(false);}
  }
 }
 function sample(example:'photo'|'private-contact'){
  stopPhoto();invalidate();setPhoto(null);setDraft(flyerSample(example));
  if(example==='photo')void openPhoto('example');
  else setReport({text:'Text-only example loaded. The contact is not selected for printing.',error:false});
 }
 function clear(){
  stopPhoto();invalidate();setDraft(blankFlyer);setPhoto(null);
  setReport({text:'Flyer cleared.',error:false});nameRef.current?.focus();
 }
 async function makeReview(e:FormEvent){
  e.preventDefault();if(reading||building||saving)return;
  invalidate();const id=version.current;setBuilding(true);
  try{
   const copy=flyerDetails(draft);
   const {makeLostPetFlyer}=await import('@/lib/lost-pet-flyer-pdf');
   const bytes=await makeLostPetFlyer(draft,photo);
   if(version.current!==id||!lifetime.current)return;
   const blob=new Blob([bytes],{type:'application/pdf'});
   setReview({copy,blob,url:URL.createObjectURL(blob)});
   window.requestAnimationFrame(()=>{if(version.current===id)reviewRef.current?.focus();});
  }catch(e){
   if(version.current===id&&lifetime.current)setReport({text:e instanceof Error?e.message:'Could not prepare the flyer.',error:true});
  }finally{if(version.current===id&&lifetime.current)setBuilding(false);}
 }
 async function save(){
  if(!review||saving)return;
  setSaving(true);const id=version.current;
  try{
   const status=await downloadLocal(review.blob,'pdf-studio-lost-pet-flyer.pdf');
   if(version.current===id&&lifetime.current)setReport({text:status,error:false});
  }catch{
   if(version.current===id&&lifetime.current)setReport({text:'The PDF did not download. Try again.',error:true});
  }finally{if(version.current===id&&lifetime.current)setSaving(false);}
 }
 function status(place:'form'|'review'){
  if((review?'review':'form')!==place||!report)return null;
  return <p className={report.error?styles.error:styles.status} role={report.error?'alert':'status'}>{report.text}</p>;
 }

 return <section className={styles.workspace} aria-label={title}>
  <header className={styles.header}>
   <p className={styles.kicker}><PawPrint size={17} aria-hidden='true'/> PRINTABLE LOST PET FLYER</p>
   <h1>{title}</h1><p>{description}</p>
   <p className={styles.stays}><LockKeyhole size={15} aria-hidden='true'/> Made on this device. Nothing is posted or uploaded.</p>
  </header>
  <div className={styles.layout}>
   <form className={styles.panel} onSubmit={makeReview} noValidate>
    <h2>What should people look for?</h2>
    <div className={styles.fields}>
     <label>Pet name<input ref={nameRef} value={draft.name} maxLength={38} onChange={e=>replace({name:e.target.value})} required/></label>
     <label>Pet type<select value={draft.kind} onChange={e=>replace({kind:e.target.value as FlyerDraft['kind']})}><option>Pet</option><option>Cat</option><option>Dog</option></select></label>
    </div>
    <label>Last seen near<input value={draft.area} maxLength={96} onChange={e=>replace({area:e.target.value})} placeholder='A nearby park, street or landmark' aria-describedby='flyer-location-hint' required/></label>
    <p className={styles.hint} id='flyer-location-hint'>Use a public landmark or area, not your home address.</p>
    <div className={styles.fields}>
     <label>Last seen date<input type='date' min='1900-01-01' max='2199-12-31' value={draft.seen} onChange={e=>replace({seen:e.target.value})} required/></label>
     <label>Paper<select value={draft.paper} onChange={e=>replace({paper:e.target.value as FlyerDraft['paper']})}><option value='A4'>A4</option><option value='Letter'>US Letter</option></select></label>
    </div>
    <label>Identifying details<textarea rows={3} value={draft.description} maxLength={220} onChange={e=>replace({description:e.target.value})} placeholder='Color, markings or collar' required/></label>
    <div className={styles.photoPanel}>
     <ImagePlus size={19} aria-hidden='true'/>
     <div>
      <input className={styles.picker} id='lost-pet-photo' type='file' accept='.jpg,.jpeg,.png,image/jpeg,image/png' disabled={reading} onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';if(f)void openPhoto(f);}}/>
      <label htmlFor='lost-pet-photo' className={styles.choose}>{photo?'Replace photo':'Choose photo (optional)'}</label>
      <p className={styles.hint}>JPEG or PNG · Up to 12 MiB and 16 MP</p>
     </div>
     {reading?<button type='button' onClick={()=>{stopPhoto();setReport({text:'Photo preparation cancelled.',error:false});}}>Cancel photo</button>:photo&&<button type='button' onClick={removePhoto}>Remove photo</button>}
    </div>
    <fieldset>
     <legend>Contact for sightings</legend>
     <label className={styles.check}><input type='checkbox' checked={draft.publishContact} onChange={e=>replace({publishContact:e.target.checked})}/> Include this contact in the public PDF</label>
     <label>Contact to publish<input value={draft.contact} maxLength={80} onChange={e=>replace({contact:e.target.value})} placeholder='A phone or email you choose to make public' autoComplete='off' aria-describedby='flyer-contact-hint'/></label>
     <p className={styles.hint} id='flyer-contact-hint'>If unchecked, this field is left out. Other text is printed as entered.</p>
    </fieldset>
    {status('form')}
    <div className={styles.actions}>
     <button className={styles.primary} type='submit' disabled={reading||building||saving}>{building?'Preparing PDF…':'Review printable PDF'}</button>
     <button type='button' onClick={clear}>Clear all</button>
    </div>
    <div className={styles.actions} aria-label='Examples'>
     <button type='button' onClick={()=>sample('photo')}>Try photo flyer</button>
     <button type='button' onClick={()=>sample('private-contact')}>Try text-only flyer</button>
    </div>
   </form>
   <section className={styles.panel} aria-labelledby='flyer-review-heading'>
    <h2 id='flyer-review-heading' ref={reviewRef} tabIndex={-1}>{review?'PDF ready to download':'Flyer preview'}</h2>
    <div className={styles.preview}>
     <p className={styles.previewHeading}>Missing {draft.kind.toLowerCase()}</p>
     <p className={styles.pet}>{draft.name.trim()||'Pet name'}</p>
     {photo&&<figure>
      {/* Prepared local JPEG blob; never sent through the image optimizer. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo.url} alt={photo.sample?'Fictional cat illustration':'Your chosen pet photo'}/>
      {photo.sample&&<figcaption>Fictional sample image</figcaption>}
     </figure>}
     <p className={styles.location}><MapPin size={17} aria-hidden='true'/> {draft.area.trim()||'Last-seen area'}{draft.seen&&<span>{review?.copy.dateLabel??draft.seen}</span>}</p>
     <p className={styles.description}>{draft.description.trim()||'Add a few details that help someone recognize your pet.'}</p>
     <p className={styles.contact}><strong>{draft.publishContact?'Public contact':'No contact will be printed'}</strong>{draft.publishContact&&<span>{draft.contact.trim()||'Add the contact to include.'}</span>}</p>
    </div>
    {review?<><p className={styles.hint}>One {review.copy.paper==='A4'?'A4':'US Letter'} page. Open the exact PDF to check it before printing or sharing.</p>
     <div className={styles.actions}>
      <button type='button' className={styles.primary} onClick={save} disabled={saving}><Download size={17} aria-hidden='true'/> Download flyer PDF</button>
      <a href={review.url} target='_blank' rel='noopener noreferrer'>Open PDF</a>
     </div>
     {status('review')}
    </>:<p className={styles.hint}>The PDF includes only the checked contact. The print font supports Latin text and common punctuation.</p>}
   </section>
  </div>
 </section>;
}
