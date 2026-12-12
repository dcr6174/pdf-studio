'use client';
import {StudioGlyph} from '@/components/studio-glyph';
import {useEffect,useRef,useState} from 'react';
import {toneDefault,toneRate,tonesSettings,pairDifference,tonesWav} from '@/lib/media-b34';
import './interactive-b25.css';

export function StereoTonePair({title,description}:{title:string;description:string}){
 const [recipe,setRecipe]=useState(toneDefault),[ready,setReady]=useState(false),[error,setError]=useState(''),[link,setLink]=useState('');
 const preview=useRef<HTMLAudioElement>(null),url=useRef('');
 function clear(){
  preview.current?.pause();
  if(url.current)URL.revokeObjectURL(url.current);
  url.current='';setLink('');
 }
 useEffect(()=>{
  const frame=requestAnimationFrame(()=>setReady(true));
  const pause=()=>preview.current?.pause(),hide=()=>{if(document.hidden)pause();};
  document.addEventListener('visibilitychange',hide);window.addEventListener('blur',pause);
  return()=>{cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',hide);window.removeEventListener('blur',pause);if(url.current)URL.revokeObjectURL(url.current);};
 },[]);
 let difference:number|null=null;
 try{difference=pairDifference(tonesSettings(recipe.left,recipe.right,recipe.seconds));}catch{}
 function update(key:keyof typeof recipe,value:string){clear();setError('');setRecipe(prev=>({...prev,[key]:value}));}
 function generate(){
  clear();setError('');
  try{
   const bytes=tonesWav(recipe.left,recipe.right,recipe.seconds);
   url.current=URL.createObjectURL(new Blob([bytes],{type:'audio/wav'}));setLink(url.current);
  }catch(cause){setError(cause instanceof Error?cause.message:'Could not generate a stereo WAV.');}
 }
 return <section className="interactive25"><header><p className="interactive25-kicker">ON YOUR DEVICE</p><h1><StudioGlyph id="stereo-tone-pair" size={36}/>{title}</h1><p>{description}</p></header>
  <fieldset disabled={!ready} aria-label={title}><div className="interactive25-content">
   <div className="interactive25-controls">
    <label>Left frequency (Hz)<input inputMode="numeric" value={recipe.left} maxLength={4} onChange={e=>update('left',e.target.value)}/></label>
    <label>Right frequency (Hz)<input inputMode="numeric" value={recipe.right} maxLength={4} onChange={e=>update('right',e.target.value)}/></label>
    <label>Duration (seconds)<input inputMode="decimal" value={recipe.seconds} maxLength={5} onChange={e=>update('seconds',e.target.value)}/></label>
   </div>
   <div className="interactive25-panel"><p className="interactive25-result">{difference===null?'Choose valid frequencies and duration':difference+' Hz difference'}</p>
    <p>Independent left and right tones · Stereo PCM16 WAV · {toneRate.toLocaleString('en-US')} Hz.</p></div>
   <p className="interactive25-hint">Use whole frequencies from 40 to 2,000 Hz and 1–30 seconds. Start at low device volume. For audio projects, not hearing tests.</p>
   <div className="interactive25-actions"><button type="button" onClick={generate}>Generate WAV</button><button type="button" onClick={()=>{clear();setError('');setRecipe(toneDefault);}}>Reset</button></div>
   {error&&<p role="alert">{error}</p>}
   {link&&<div className="interactive25-panel"><p role="status">WAV ready. Preview only starts when you press Play.</p><audio aria-label="Stereo tone preview" ref={preview} controls style={{width:"100%",maxWidth:340}} preload="metadata" src={link}/><p><a className="everyday-button" href={link} download="pdf-studio-stereo-tone-pair.wav">Download WAV</a></p></div>}
  </div></fieldset>
 </section>;
}
