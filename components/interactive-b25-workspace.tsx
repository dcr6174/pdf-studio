'use client';
import {StudioGlyph} from '@/components/studio-glyph';
import {useCallback,useEffect,useRef,useState,type KeyboardEvent} from 'react';
import {defaultMeter,defaultSweep,meterSettings,meterBeat,rateB25,sweepSettings,sweepSamples,sweepWav,frequencyAt,keyFacts} from '@/lib/interactive-b25';
import './interactive-b25.css';
type AudioWork=(context:AudioContext)=>number|void;
function useOutput(){
 const active=useRef<AudioContext|null>(null),jobs=useRef<number[]>([]);
 const [playing,setPlaying]=useState(false),[error,setError]=useState('');
 const release=useCallback(()=>{
  jobs.current.forEach(window.clearInterval);jobs.current=[];
  const previous=active.current;active.current=null;
  if(previous)void previous.close().catch(()=>{});
 },[]);
 const stop=useCallback(()=>{release();setPlaying(false);},[release]);
 useEffect(()=>{
  const visibility=()=>{if(document.hidden)stop();};
  document.addEventListener('visibilitychange',visibility);window.addEventListener('blur',stop);
  return()=>{document.removeEventListener('visibilitychange',visibility);window.removeEventListener('blur',stop);release();};
 },[release,stop]);
 async function start(work:AudioWork){
  stop();setError('');let context:AudioContext|null=null;
  try{
   if(typeof AudioContext==='undefined')throw Error('Audio playback is not available in this browser.');
   context=new AudioContext();
   active.current=context;setPlaying(true);
   await context.resume();
   if(active.current!==context)return;
   const delay=work(context);
   if(typeof delay==='number')jobs.current.push(window.setTimeout(stop,delay));
   setPlaying(true);
  }catch(cause){
   if(context!==null&&active.current!==context)return;
   stop();setError(cause instanceof Error?cause.message:'Playback could not start.');
  }
 }
 return {start,stop,playing,error,jobs};
}
function clickBuffer(context:AudioContext,accent:boolean){
 const frames=Math.round(context.sampleRate*.035),b=context.createBuffer(1,frames,context.sampleRate),a=b.getChannelData(0);
 for(let i=0;i<frames;i++){
  const t=i/context.sampleRate;
  a[i]=Math.sin(2*Math.PI*(accent?1130:750)*t)*Math.min(t/.002,1)*Math.max(0,1-t/.035)**2*(accent ? .10 : .065);
 }
 return b;
}
function audioSource(context:AudioContext,buffer:AudioBuffer,at:number){
 const source=context.createBufferSource();source.buffer=buffer;source.connect(context.destination);source.start(at);
}
function Meter(){
 const [bpm,setBpm]=useState(defaultMeter.bpm),[beats,setBeats]=useState(defaultMeter.beats),[beat,setBeat]=useState(1),[formError,setFormError]=useState('');
 const output=useOutput();
 let settings:ReturnType<typeof meterSettings>|null=null;
 try{settings=meterSettings(bpm,beats);}catch{}
 function start(){
  if(!settings){setFormError('Use 30–260 BPM and 1–12 beats per bar.');return;}
  const values=settings;setBeat(1);setFormError('');
  void output.start(context=>{
   const startAt=context.currentTime+.045;let tick=0,last=-1;
   const accent=clickBuffer(context,true),plain=clickBuffer(context,false);
   const fill=()=>{
    const elapsed=context.currentTime-startAt,heardIndex=Math.max(0,Math.floor(elapsed*values.bpm/60+1e-8));
    if(heardIndex!==last){last=heardIndex;setBeat(meterBeat(heardIndex,values).beat);}
    // Skip expired clicks after a timer stall rather than playing them in a burst.
    const earliest=Math.max(0,Math.ceil((elapsed-.012)*values.bpm/60));
    tick=Math.max(tick,earliest);
    while(startAt+meterBeat(tick,values).seconds<context.currentTime+.12){
     const hit=meterBeat(tick++,values);
     audioSource(context,hit.accent?accent:plain,Math.max(context.currentTime,startAt+hit.seconds));
    }
   };
   fill();output.jobs.current.push(window.setInterval(fill,25));
  });
 }
 function change(setter:(value:string)=>void,value:string){output.stop();setFormError('');setter(value);setBeat(1);}
 return <div className="interactive25-content">
  <div className="interactive25-controls">
   <label>Tempo (BPM)<input type="number" min={30} max={260} value={bpm} onChange={e=>change(setBpm,e.target.value)}/></label>
   <label>Beats per bar<input type="number" min={1} max={12} value={beats} onChange={e=>change(setBeats,e.target.value)}/></label>
  </div>
  <div className="interactive25-panel">
   <p className="interactive25-result">{output.playing?'Beat '+beat+' of '+beats:'Ready to start'}</p>
   <p>{settings?('A click every '+Number((60/settings.bpm).toFixed(4))+' s. The first beat of each bar is accented.'):'Choose a valid tempo and bar size.'}</p>
   <div aria-hidden="true" className="interactive25-beats">{settings&&Array.from({length:settings.beats},(_,i)=><span key={i} data-beat-active={output.playing&&i+1===beat}>{i+1}</span>)}</div>
  </div>
  <p className="interactive25-hint">Start with your device volume low. Playback stops when you leave the tab.</p>
  <div className="interactive25-actions"><button type="button" onClick={start} disabled={output.playing}>Start metronome</button><button type="button" onClick={output.stop} disabled={!output.playing}>Stop</button></div>
  <p role="status">{output.playing?'Metronome playing.':'Metronome stopped.'}</p>
  {(output.error||formError)&&<p role="alert">{formError||output.error}</p>}
 </div>;
}
function Sweep(){
 const [recipe,setRecipe]=useState(defaultSweep),[error,setError]=useState('');
 const output=useOutput();
 let settings:ReturnType<typeof sweepSettings>|null=null;
 try{settings=sweepSettings(recipe.start,recipe.end,recipe.duration,recipe.curve);}catch{}
 function update(key:keyof typeof recipe,value:string){output.stop();setError('');setRecipe(s=>({...s,[key]:value}));}
 function ready(){
  try{setError('');return sweepSettings(recipe.start,recipe.end,recipe.duration,recipe.curve);}
  catch(cause){setError(cause instanceof Error?cause.message:'Choose a valid sweep.');return null;}
 }
 function play(){
  const s=ready();if(!s)return;
  void output.start(context=>{
   const samples=sweepSamples(s),buffer=context.createBuffer(1,samples.length,rateB25);
   buffer.copyToChannel(samples,0);audioSource(context,buffer,context.currentTime+.025);return 50+s.seconds*1000;
  });
 }
 function download(){
  const s=ready();if(!s)return;
  const out=sweepWav(sweepSamples(s)),href=URL.createObjectURL(new Blob([out],{type:'audio/wav'}));
  const a=document.createElement('a');a.href=href;a.download='pdf-studio-frequency-sweep.wav';a.click();
  window.setTimeout(()=>URL.revokeObjectURL(href),1000);
 }
 return <div className="interactive25-content">
  <div className="interactive25-controls">
   <label>Start frequency (Hz)<input type="number" min={40} max={8000} step=".001" value={recipe.start} onChange={e=>update('start',e.target.value)}/></label>
   <label>End frequency (Hz)<input type="number" min={40} max={8000} step=".001" value={recipe.end} onChange={e=>update('end',e.target.value)}/></label>
   <label>Duration (seconds)<input type="number" min={1} max={15} step=".001" value={recipe.duration} onChange={e=>update('duration',e.target.value)}/></label>
   <label>Frequency curve<select value={recipe.curve} onChange={e=>update('curve',e.target.value)}><option>Linear</option><option>Logarithmic</option></select></label>
  </div>
  <div className="interactive25-panel"><p className="interactive25-result">{settings?'Midpoint: '+Number(frequencyAt(settings,.5).toFixed(3))+' Hz':'Choose valid frequencies and duration'}</p>
   <p>Mono PCM16 WAV · 44,100 samples/s · 40–8,000 Hz · 1–15 seconds</p></div>
  <p className="interactive25-hint">Start with device volume low. Intended for sound projects and equipment checks, not hearing tests.</p>
  <div className="interactive25-actions"><button type="button" disabled={output.playing} onClick={play}>Preview sweep</button><button type="button" onClick={output.stop} disabled={!output.playing}>Stop</button><button type="button" onClick={download}>Download WAV</button></div>
  <p role="status">{output.playing?'Sweep playing.':'Sweep stopped.'}</p>
  {(error||output.error)&&<p role="alert">{error||output.error}</p>}
 </div>;
}
function Keys(){
 const [facts,setFacts]=useState<ReturnType<typeof keyFacts>|null>(null),[focused,setFocused]=useState(false);
 const pad=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const clear=()=>{pad.current?.blur();setFacts(null);setFocused(false);};
  const visibility=()=>{if(document.hidden)clear();};
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',visibility);
  return()=>{window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',visibility);};
 },[]);
 function key(event:KeyboardEvent<HTMLDivElement>){
  if(document.activeElement!==pad.current||event.nativeEvent.isComposing)return;
  // Never intercept browser navigation, keyboard shortcuts or system events.
  try{setFacts(keyFacts(event));}catch{setFacts(null);}
 }
 return <div className="interactive25-content">
  <p id="interactive25-key-hint">Focus the pad and press a key on a physical keyboard. Soft keyboards may not report physical codes.</p>
  <div ref={pad} role="group" aria-label="Keyboard test pad" aria-describedby="interactive25-key-hint" className="interactive25-pad" tabIndex={0} onFocus={()=>setFocused(true)} onBlur={()=>{setFocused(false);setFacts(null);}} onKeyDown={key}>{focused?'Pad focused. Try a key.':'Focus this pad to begin'}</div>
  {facts?<dl className="interactive25-panel interactive25-keys"><div><dt>Key value</dt><dd data-fact="key">{facts.key}</dd></div><div><dt>Physical code</dt><dd data-fact="code">{facts.code}</dd></div><div><dt>Location</dt><dd data-fact="location">{facts.location}</dd></div><div><dt>Modifiers</dt><dd data-fact="modifiers">{facts.modifiers}</dd></div><div><dt>Held repeat</dt><dd data-fact="repeat">{facts.repeat}</dd></div></dl>:<p>No active key result.</p>}
  <p className="interactive25-hint">Only the last event is shown, and it disappears when the pad loses focus. Nothing is saved or sent. Don’t enter passwords here.</p>
 </div>;
}
export function InteractiveB25Workspace({slug,title,description}:{slug:string;title:string;description:string}){
 const [ready,setReady]=useState(false);useEffect(()=>{const frame=requestAnimationFrame(()=>setReady(true));return()=>cancelAnimationFrame(frame);},[]);
 return <section className="interactive25"><header><p className="interactive25-kicker">ON YOUR DEVICE</p><h1><StudioGlyph id={slug} size={36}/>{title}</h1><p>{description}</p></header>
  <fieldset disabled={!ready} aria-label={title}>{slug==='metronome'?<Meter/>:slug==='frequency-sweep'?<Sweep/>:ready?<Keys/>:null}</fieldset></section>;
}
