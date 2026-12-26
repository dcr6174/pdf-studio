'use client';

/* eslint-disable @next/next/no-img-element -- The strip is a browser-local data URL, never a remote image. */

import {useCallback,useEffect,useRef,useState} from 'react';
import {ArrowLeft,Camera,Download,RefreshCw,ShieldCheck,VideoOff} from 'lucide-react';
import {countdown,planStrip,stripFileName} from '@/lib/photo-booth';
import Link from './browser-link';
import './photo-booth.css';

const SHOT_WIDTH=640;

export function PhotoBooth(){
  const video=useRef<HTMLVideoElement>(null);
  const stream=useRef<MediaStream|undefined>(undefined);
  const [live,setLive]=useState(false);
  const [shots,setShots]=useState<string[]>([]);
  const [count,setCount]=useState(4);
  const [step,setStep]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [strip,setStrip]=useState('');

  const stop=useCallback(()=>{
    stream.current?.getTracks().forEach((track)=>track.stop());
    stream.current=undefined;
    setLive(false);
  },[]);

  useEffect(()=>()=>{stream.current?.getTracks().forEach((track)=>track.stop());},[]);

  async function start(){
    setError('');
    try{
      const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:1280},height:{ideal:720}},audio:false});
      stream.current=media;
      if(video.current){video.current.srcObject=media;await video.current.play().catch(()=>{});}
      setLive(true);
    }catch(e){
      const name=e instanceof Error?e.name:'';
      setError(name==='NotAllowedError'?'The camera is blocked. Allow it in the address bar, then try again.':name==='NotFoundError'?'No camera was found on this device.':'The camera could not be opened. Another app may be using it.');
    }
  }

  function capture(): string {
    const element=video.current;
    if(!element||!element.videoWidth)throw new Error('The camera has not produced a picture yet.');
    const canvas=document.createElement('canvas');
    canvas.width=element.videoWidth;canvas.height=element.videoHeight;
    const context=canvas.getContext('2d');
    if(!context)throw new Error('This browser could not draw the picture.');
    context.drawImage(element,0,0,canvas.width,canvas.height);
    return canvas.toDataURL('image/png');
  }

  async function run(){
    if(!live||busy)return;
    setBusy(true);setError('');setShots([]);setStrip('');
    try{
      const taken: string[]=[];
      for(let index=0;index<count;index+=1){
        for(const label of countdown(3)){
          setStep(label);
          await new Promise((resolve)=>setTimeout(resolve,label==='Smile'?250:800));
        }
        taken.push(capture());
        setShots([...taken]);
      }
      setStep('');
      setStrip(await compose(taken));
    }catch(e){
      setStep('');
      setError(e instanceof Error?e.message:'The photo could not be taken.');
    }finally{
      setBusy(false);
    }
  }

  async function compose(taken: string[]): Promise<string> {
    const images=await Promise.all(taken.map((source)=>new Promise<HTMLImageElement>((resolve,reject)=>{
      const image=new Image();
      image.onload=()=>resolve(image);
      image.onerror=()=>reject(new Error('A shot could not be read back.'));
      image.src=source;
    })));
    const first=images[0];
    const shotHeight=Math.round(first.height*(SHOT_WIDTH/first.width));
    const plan=planStrip(images.length,SHOT_WIDTH,shotHeight,{gap:12,margin:24,footer:64});
    const canvas=document.createElement('canvas');
    canvas.width=plan.width;canvas.height=plan.height;
    const context=canvas.getContext('2d');
    if(!context)throw new Error('This browser could not draw the strip.');
    context.fillStyle='#ffffff';context.fillRect(0,0,plan.width,plan.height);
    images.forEach((image,index)=>{
      const cell=plan.cells[index];
      context.drawImage(image,cell.x,cell.y,cell.width,cell.height);
    });
    context.fillStyle='#1b1733';
    context.font='600 22px ui-sans-serif, system-ui, sans-serif';
    context.textAlign='center';
    context.fillText('pdf-studio.in',plan.width/2,plan.height-plan.footer/2+8);
    return canvas.toDataURL('image/png');
  }

  function download(){
    if(!strip)return;
    const anchor=document.createElement('a');
    anchor.href=strip;
    anchor.download=stripFileName(new Date(),shots.length);
    anchor.click();
  }

  return <main className="pb-main">
    <nav><Link href="/tools"><ArrowLeft size={16}/> PDF tools</Link></nav>
    <section className="pb-card">
      <div className="pb-stage">
        <video ref={video} className={live?'pb-video is-live':'pb-video'} playsInline muted aria-label="Camera preview"/>
        {!live&&<div className="pb-off"><VideoOff size={40} aria-hidden="true"/><p>The camera is off. Nothing is recorded until you start it, and the photos never leave this tab.</p></div>}
        {step&&<div className="pb-count" role="status">{step}</div>}
      </div>
      <div className="pb-controls">
        <label className="pb-field"><span>Shots</span>
          <select value={count} onChange={(e)=>setCount(Number(e.target.value))} disabled={busy}>
            <option value={1}>One photo</option>
            <option value={4}>A strip of four</option>
          </select>
        </label>
        {!live?<button className="pb-cta" onClick={()=>void start()}><Camera size={18}/>Start the camera</button>
          :<button className="pb-cta" onClick={()=>void run()} disabled={busy}>{busy?'Taking…':count===1?'Take the photo':'Take four shots'}</button>}
        {live&&<button onClick={stop} disabled={busy}>Stop the camera</button>}
        {shots.length>0&&<button onClick={()=>void run()} disabled={busy}><RefreshCw size={16}/>Retake</button>}
      </div>
      {error&&<p className="pb-error" role="alert">{error}</p>}
      {strip&&<div className="pb-result">
        <img src={strip} alt="Your photo strip" className="pb-strip"/>
        <button className="pb-cta" onClick={download}><Download size={18}/>Download the {shots.length===1?'photo':'strip'}</button>
      </div>}
    </section>
    <aside className="pb-note">
      <h2>What to expect</h2>
      <ul>
        <li>The camera runs in this tab and the pictures are drawn here. Nothing is uploaded and no account is needed.</li>
        <li>Your browser asks permission the first time. If you block it, allow the camera in the address bar and try again.</li>
        <li>A strip of four counts three, two, one before each shot, so you have time to change pose.</li>
        <li>Good light in front of you makes the biggest difference; a lamp behind you leaves you in shadow.</li>
      </ul>
    </aside>
    <footer><p><ShieldCheck size={19}/> Camera and photos stay on this device.</p></footer>
  </main>;
}
