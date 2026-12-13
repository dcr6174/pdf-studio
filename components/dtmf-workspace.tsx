'use client';
import {AudioLines,Download,Lock} from 'lucide-react';
import {useEffect,useRef,useState} from 'react';
import {dtmfDefault,dtmfFrequencies,dtmfMaxKeys,dtmfSettings,dtmfWav} from '@/lib/dtmf-tones';
import './dtmf-workspace.css';
export function DtmfWorkspace({title,description}:{title:string;description:string}){
 const [recipe,setRecipe]=useState(dtmfDefault);
 const [file,setFile]=useState('');
 const [error,setError]=useState('');
 const blobUrl=useRef('');
 const audio=useRef<HTMLAudioElement>(null);
 function clearFile(){
  audio.current?.pause();
  if(blobUrl.current)URL.revokeObjectURL(blobUrl.current);
  blobUrl.current='';setFile('');setError('');
 }
 function update(next:typeof dtmfDefault){clearFile();setRecipe(next);}
 useEffect(()=>{
  const hide=()=>{if(document.hidden)audio.current?.pause();};
  document.addEventListener('visibilitychange',hide);
  return()=>{document.removeEventListener('visibilitychange',hide);if(blobUrl.current)URL.revokeObjectURL(blobUrl.current);};
 },[]);
 let settings:ReturnType<typeof dtmfSettings>|null=null;
 try{settings=dtmfSettings(recipe.digits,recipe.tone,recipe.gap);}catch{}
 const last=recipe.digits.toUpperCase().slice(-1);
 const pair=/^[0-9*#A-D]$/.test(last)?dtmfFrequencies(last):null;
 function generate(){
  clearFile();
  try {
   const wav=dtmfWav(dtmfSettings(recipe.digits,recipe.tone,recipe.gap));
   blobUrl.current=URL.createObjectURL(new Blob([wav],{type:'audio/wav'}));
   setFile(blobUrl.current);
  }catch(cause){setError(cause instanceof Error?cause.message:'Could not create the WAV.');}
 }
 return <section className="dtmf-workspace">
  <header><AudioLines aria-hidden="true"/><div><h1>{title}</h1><p>{description}</p></div></header>
  <div className="dtmf-layout">
   <section className="dtmf-card" aria-label="Keypad and sequence">
    <label htmlFor="dtmf-digits">Key sequence</label>
    <input id="dtmf-digits" spellCheck={false} autoComplete="off" maxLength={dtmfMaxKeys} value={recipe.digits} placeholder="e.g. 12#" onChange={e=>update({...recipe,digits:e.target.value.toUpperCase()})}/>
    <div className="dtmf-keypad" aria-label="Telephone keys">
     {[...'123456789*0#'].map(key=><button type="button" aria-label={'Add '+key} key={key} disabled={recipe.digits.length>=dtmfMaxKeys} onClick={()=>update({...recipe,digits:recipe.digits+key})}>{key}</button>)}
    </div>
    <div className="dtmf-examples"><button type="button" onClick={()=>update({...dtmfDefault,digits:'12#'})}>Three-key sample</button><button type="button" onClick={()=>update({digits:'55',tone:'200',gap:'100'})}>Repeat sample</button><button type="button" onClick={()=>update(dtmfDefault)}>Reset</button></div>
   </section>
   <section className="dtmf-card dtmf-output" aria-label="Tone timing and output">
    <h2>Timing and output</h2>
    <div className="dtmf-times">
     <label>Tone length (ms)<input value={recipe.tone} inputMode="numeric" maxLength={3} onChange={e=>update({...recipe,tone:e.target.value})}/></label>
     <label>Gap between tones (ms)<input value={recipe.gap} inputMode="numeric" maxLength={3} onChange={e=>update({...recipe,gap:e.target.value})}/></label>
    </div>
    <p className="dtmf-timing">{settings?`${settings.sequence.length} ${settings.sequence.length===1?'tone':'tones'} · ${settings.duration.toLocaleString('en-US')} ms total`:'Enter keys to see the total time.'}{pair&&<small>Last key {last}: {pair[0].toLocaleString('en-US')} + {pair[1].toLocaleString('en-US')} Hz</small>}</p>
    <p>Use 1–32 keys (including A–D by typing). Tone: 50–500 ms. Gap: 20–500 ms.</p>
    <button type="button" className="dtmf-create" onClick={generate}>Create WAV</button>
    {error&&<p role="alert">{error}</p>}
    {file&&<div className="dtmf-ready">
     <strong role="status">WAV ready.</strong><p>Mono · 16 kHz · Start at low device volume.</p>
     <audio controls ref={audio} src={file} preload="metadata" aria-label="Keypad tone preview"/>
     <a href={file} download="pdf-studio-keypad-tones.wav"><Download size={18} aria-hidden="true"/>Download WAV</a>
    </div>}
   </section>
  </div>
  <p className="dtmf-privacy"><Lock size={16} aria-hidden="true"/> Generated on this device. No microphone, calling or uploads.</p>
 </section>;
}
