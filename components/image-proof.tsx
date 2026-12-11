'use client';

import {useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {openComparisonImage,canvas2d} from '@/lib/image-compare';
import {imageProofGuides} from '@/lib/image-proof-info';
import {simulateVision,simulationSize,asciiSize,imageAscii,type VisionModel} from '@/lib/image-proof';

const subscribe=()=>()=>{};
const ready=()=>true,unready=()=>false;
const models:Record<VisionModel,string>={deuteranopia:'Deuteranopia',protanopia:'Protanopia',tritanopia:'Tritanopia'};
function download(blob:Blob,name:string){
 const url=URL.createObjectURL(blob),anchor=document.createElement('a');
 anchor.href=url;anchor.download=name;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function pixels(bitmap:ImageBitmap,w:number,h:number){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 try{
  const ctx=canvas2d(canvas,true);ctx.imageSmoothingQuality='high';ctx.drawImage(bitmap,0,0,w,h);
  return ctx.getImageData(0,0,w,h);
 }finally{canvas.width=0;}
}
function paint(canvas:HTMLCanvasElement|null,data:ImageData){
 if(!canvas)return;
 canvas.width=data.width;canvas.height=data.height;canvas2d(canvas).putImageData(data,0,0);
}
export function ImageProof({vision}:{vision:boolean}){
 const enabled=useSyncExternalStore(subscribe,ready,unready);
 const [bitmap,setBitmap]=useState<ImageBitmap|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[status,setStatus]=useState('');
 const [model,setModel]=useState<VisionModel>('deuteranopia'),[columns,setColumns]=useState(24),[dark,setDark]=useState(false);
 const [result,setResult]=useState<{w:number;h:number;text?:string}|null>(null);
 const [processed,setProcessed]=useState<{vision:VisionModel;cols:number;dark:boolean}|null>(null);
 const input=useRef<HTMLInputElement>(null),token=useRef(0),active=useRef<ImageBitmap|null>(null);
 const before=useRef<HTMLCanvasElement>(null),after=useRef<HTMLCanvasElement>(null);
 useEffect(()=>()=>{token.current++;active.current?.close();active.current=null;},[]);
 function reset(){
  token.current++;active.current?.close();active.current=null;setBitmap(null);setResult(null);setError('');setStatus('');setBusy(false);
  if(before.current)before.current.width=0;
  if(after.current)after.current.width=0;
 }
 async function open(read:()=>Promise<Blob>){
  reset();const current=token.current;setBusy(true);
  try{
   const image=await openComparisonImage(await read());
   if(token.current!==current){image.close();return;}
   active.current=image;setBitmap(image);setStatus('Image ready. Select settings, then make a preview.');
  }catch(e){if(token.current===current)setError(e instanceof Error?e.message:'Could not open this image.');}
  finally{if(token.current===current)setBusy(false);}
 }
 function invalidate(){
  token.current++;setResult(null);setProcessed(null);setError('');setStatus('');
  if(before.current)before.current.width=0;
  if(after.current)after.current.width=0;
 }
 function run(){
  if(!bitmap)return;
  invalidate();
  try{
   const [w,h]=vision?simulationSize(bitmap.width,bitmap.height):asciiSize(bitmap.width,bitmap.height,columns);
   const original=pixels(bitmap,w,h);
   if(vision){
    const preview=new ImageData(w,h);preview.data.set(simulateVision(original.data,model));paint(before.current,original);paint(after.current,preview);
    setResult({w,h});
   }else setResult({w,h,text:imageAscii(original.data,w,h,dark)});
   setProcessed({vision:model,cols:columns,dark});setStatus(vision?'Preview ready.':'Text art ready.');
  }catch(e){setError(e instanceof Error?e.message:'Could not process this image.');}
 }
 function save(){
  if(!result||!processed)return;
  if(!vision){download(new Blob([result.text??''],{type:'text/plain;charset=utf-8'}),'pdf-studio-ascii.txt');return;}
  const current=token.current;after.current?.toBlob(blob=>{if(token.current===current&&blob)download(blob,'pdf-studio-'+processed.vision+'.png');else if(token.current===current)setError('Could not export the PNG.');},'image/png');
 }
 const guides=vision?imageProofGuides.slice(0,2):imageProofGuides.slice(2);
 const samples=vision?['Try status tiles','Try transparent overlay']:['Try bordered badge','Try transparent stripe'];
 return <section className="ip-panel" aria-labelledby="ip-actions">
  <h2 id="ip-actions">Choose a still image</h2>
  <label>JPG or PNG <input ref={input} type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" disabled={!enabled||busy} onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void open(async()=>f);}}/></label>
  <div className="ip-actions">{guides.map((g,i)=><button key={g.slug} disabled={!enabled||busy} type="button" onClick={()=>void open(async()=>{
   const r=await fetch(g.sampleAsset,{credentials:'same-origin'});if(!r.ok)throw Error('Sample unavailable. Try choosing a file.');return r.blob();
  })}>{samples[i]}</button>)}<button type="button" disabled={!bitmap&&!busy} onClick={reset}>Clear image</button></div>
  {vision?<label>Vision model <select value={model} onChange={e=>{invalidate();setModel(e.target.value as VisionModel);}} disabled={!bitmap}>
   {Object.entries(models).map(([value,label])=><option value={value} key={value}>{label}</option>)}
  </select></label>:<div className="ip-actions"><label>Columns <select value={columns} onChange={e=>{invalidate();setColumns(Number(e.target.value));}} disabled={!bitmap}>{[24,48,72,96].map(n=><option key={n}>{n}</option>)}</select></label>
  <label>Character style <select value={dark?'dark':'light'} onChange={e=>{invalidate();setDark(e.target.value==='dark');}} disabled={!bitmap}><option value="light">Dark characters on light</option><option value="dark">Light characters on dark</option></select></label></div>}
  <div className="ip-actions"><button className="ip-primary" type="button" onClick={run} disabled={!bitmap||busy}>{vision?'Make preview':'Make text art'}</button>
   <button type="button" onClick={save} disabled={!result}>{vision?'Download proof PNG':'Download text art'}</button></div>
  <p role="status">{busy?'Reading image…':status}</p>{error&&<p role="alert">{error}</p>}
  {vision?<div className="ip-compare" hidden={!result}>
   <figure><figcaption>Original colors</figcaption><canvas ref={before} width={0} height={0} aria-label="Original colors"/></figure>
   <figure><figcaption>{models[model]} simulation</figcaption><canvas ref={after} width={0} height={0} aria-label="Simulated colors"/></figure>
  </div>:result&&<pre aria-label="ASCII art" className={dark?'ip-ascii ip-dark':'ip-ascii'} tabIndex={0}>{result.text}</pre>}
  {result&&<p>{result.w} × {result.h} {vision?'pixels':'characters'}</p>}
 </section>;
}
