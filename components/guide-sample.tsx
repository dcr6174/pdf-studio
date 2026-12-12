'use client';
import {useState} from 'react';
import {Check,Copy} from 'lucide-react';

export function GuideSample({text,label}:{text:string;label:string}){
 const [state,setState]=useState<'idle'|'copied'|'failed'>('idle');
 async function copy(){
  try{await navigator.clipboard.writeText(text);setState('copied');}
  catch{setState('failed');}
 }
 return <div className="guide-sample">
  <div><span>{label}</span><button type="button" onClick={copy} aria-label={'Copy '+label.toLowerCase()}>
   {state==='copied'?<Check size={15} aria-hidden="true"/>:<Copy size={15} aria-hidden="true"/>}
   <span aria-live="polite">{state==='copied'?'Copied':'Copy'}</span></button></div>
  <pre tabIndex={0} aria-label={label}>{text}</pre>
  {state==='failed'&&<p role="alert">Select the text above and copy it manually.</p>}
 </div>;
}
