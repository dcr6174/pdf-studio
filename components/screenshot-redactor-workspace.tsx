'use client';

import {useEffect,useRef,useState,type PointerEvent} from 'react';
import {Download,ShieldCheck,Upload} from 'lucide-react';
import {downloadLocal} from '@/lib/download-local';
import {MAX_REDACTION_REGIONS,toPixelRect,type PixelRect} from '@/lib/screenshot-redaction-core';
import type {Screenshot} from '@/lib/screenshot-redaction-browser';
import './screenshot-redactor-workspace.css';

type Box=PixelRect & {id:number};
type BoxDraft={left:string;top:string;width:string;height:string};
type Drag={x:number;y:number;pointer:number};
const blank:BoxDraft={left:'',top:'',width:'',height:''};

function drawHatch(ctx:CanvasRenderingContext2D,width:number,height:number){
 ctx.fillStyle='#ededf2';ctx.fillRect(0,0,width,height);
 ctx.fillStyle='#d7d7e2';
 const run=10;
 for(let y=0;y<height;y+=run)for(let x=(Math.floor(y/run)%2)*run;x<width;x+=2*run)ctx.fillRect(x,y,run,run);
}

export function ScreenshotRedactorWorkspace({title,description}:{title:string;description:string}){
 const [source,setSource]=useState<Screenshot|null>(null);
 const [boxes,setBoxes]=useState<Box[]>([]);
 const [active,setActive]=useState<number|null>(null);
 const [fields,setFields]=useState<BoxDraft>(blank);
 const [drawing,setDrawing]=useState<PixelRect|null>(null);
 const [drawMode,setDrawMode]=useState(false);
 const [removed,setRemoved]=useState<{box:Box;index:number}|null>(null);
 const [busy,setBusy]=useState<'reading'|'export'|null>(null);
 const [error,setError]=useState('');
 const [message,setMessage]=useState('');
 const surface=useRef<HTMLCanvasElement>(null);
 const bitmap=useRef<ImageBitmap|null>(null);
 const original=useRef<File|null>(null);
 const job=useRef<AbortController|null>(null);
 const drag=useRef<Drag|null>(null);
 const serial=useRef(1);
 const upload=useRef<HTMLInputElement>(null);
 const problem=(e:unknown)=>e instanceof Error?e.message:'This image could not be processed.';
 const selected=boxes.find(box=>box.id===active);
 const changed=selected
  ? fields.left!==String(selected.left)||fields.top!==String(selected.top)||fields.width!==String(selected.right-selected.left)||fields.height!==String(selected.bottom-selected.top)
  : Object.values(fields).some(Boolean);
 const sourceSize=Math.min(1,1000/(source?Math.max(source.width,source.height):1));
 const canvasWidth=source?Math.max(1,Math.round(source.width*sourceSize)):1;
 const canvasHeight=source?Math.max(1,Math.round(source.height*sourceSize)):1;
 useEffect(()=>()=>{job.current?.abort();bitmap.current?.close();},[]);
 useEffect(()=>{
  const canvas=surface.current,ctx=canvas?.getContext('2d');
  if(!ctx||!source)return;
  drawHatch(ctx,canvasWidth,canvasHeight);
  ctx.drawImage(source.bitmap,0,0,canvasWidth,canvasHeight);
 },[source,canvasWidth,canvasHeight]);
 function reset(){
  if(job.current){job.current.abort();job.current=null;}
  bitmap.current?.close();bitmap.current=null;original.current=null;
  drag.current=null;setDrawing(null);setDrawMode(false);setSource(null);setFields(blank);setBoxes([]);setActive(null);setRemoved(null);
  if(upload.current)upload.current.value='';
  setBusy(null);setMessage('');setError('');
 }
 async function open(input:File|'sample'){
  job.current?.abort();
  setDrawing(null);setDrawMode(false);drag.current=null;setMessage('');setError('');
  if(upload.current)upload.current.value='';
  const controller=new AbortController();
  job.current=controller;setBusy('reading');
  try{
   let file:File;
   if(input==='sample'){
    const sample=await fetch('/samples/screenshot-redaction/receipt-reference.png',{signal:controller.signal});
    if(!sample.ok)throw Error('The sample is unavailable. You can still choose your own PNG.');
    file=new File([await sample.blob()],'sample.png',{type:'image/png'});
   }else file=input;
   const {readScreenshotLocally}=await import('@/lib/screenshot-redaction-client');
   const opened=await readScreenshotLocally(file,controller.signal);
   if(job.current!==controller||controller.signal.aborted){opened.bitmap.close();return;}
   bitmap.current?.close();bitmap.current=opened.bitmap;original.current=file;setSource(opened);
   setBoxes([]);setRemoved(null);select(null);
   setMessage('Screenshot ready. Use Draw a box or enter exact pixels.');
  }catch(e){if(job.current===controller&&!controller.signal.aborted)setError(problem(e));}
  finally{if(job.current===controller){job.current=null;setBusy(null);}}
 }
 function select(box:Box|null){
  setActive(box?.id??null);
  setFields(box?{left:String(box.left),top:String(box.top),width:String(box.right-box.left),height:String(box.bottom-box.top)}:blank);
 }
 function add(rect:PixelRect){
  if(boxes.length>=MAX_REDACTION_REGIONS){setError('Remove a box before adding another.');return;}
  const box={...rect,id:serial.current++};
  setBoxes(b=>[...b,box]);setRemoved(null);select(box);setError('');setMessage('Cover added.');
 }
 function applyCoordinates(){
  if(!source||busy)return;
  const values=[fields.left,fields.top,fields.width,fields.height];
  if(!values.every(s=>/^(?:0|[1-9]\d{0,3})$/.test(s))){setError('Enter whole numbers for all four coordinates.');return;}
  const [left,top,width,height]=values.map(Number);
  if(!width||!height||left+width>source.width||top+height>source.height){setError('The box must fit within this image.');return;}
  const rect={left,top,right:left+width,bottom:top+height};
  if(active===null)add(rect);
  else{setBoxes(b=>b.map(box=>box.id===active?{...rect,id:active}:box));setError('');setMessage('Box updated.');}
 }
 function point(e:PointerEvent<HTMLDivElement>){
  const r=e.currentTarget.getBoundingClientRect();
  return r.width&&r.height&&source?{x:(e.clientX-r.left)*source.width/r.width,y:(e.clientY-r.top)*source.height/r.height}:null;
 }
 function start(e:PointerEvent<HTMLDivElement>){
  if(!source||busy||changed||!drawMode||!e.isPrimary||e.button!==0||drag.current||boxes.length>=MAX_REDACTION_REGIONS)return;
  const p=point(e);if(!p)return;
  e.currentTarget.setPointerCapture(e.pointerId);
  drag.current={...p,pointer:e.pointerId};
  setDrawing(null);setError('');setMessage('');
 }
 function move(e:PointerEvent<HTMLDivElement>){
  const from=drag.current;
  if(!source||!from||from.pointer!==e.pointerId)return;
  const p=point(e);if(p)setDrawing(toPixelRect(source.width,source.height,from.x,from.y,p.x,p.y));
 }
 function end(e:PointerEvent<HTMLDivElement>){
  const from=drag.current;
  if(!source||!from||from.pointer!==e.pointerId)return;
  const p=point(e);
  drag.current=null;setDrawing(null);
  if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
  const rect=p&&toPixelRect(source.width,source.height,from.x,from.y,p.x,p.y);
  if(rect){add(rect);if(e.pointerType==='touch')setDrawMode(false);}
 }
 function cancelDraw(e:PointerEvent<HTMLDivElement>){
  if(drag.current?.pointer===e.pointerId){drag.current=null;setDrawing(null);}
 }
 function remove(id:number){
  const index=boxes.findIndex(box=>box.id===id);
  if(index<0)return;
  setRemoved({box:boxes[index],index});
  setBoxes(prev=>prev.filter(box=>box.id!==id));
  if(active===id)select(null);
  setMessage('Box removed.');setError('');
 }
 function undo(){
  if(!removed||boxes.length>=MAX_REDACTION_REGIONS)return;
  setBoxes(b=>[...b.slice(0,removed.index),removed.box,...b.slice(removed.index)]);
  select(removed.box);setRemoved(null);setMessage('Box restored.');setError('');
 }
 async function exportPng(){
  const file=original.current;
  if(!source||!file||!boxes.length||job.current||changed)return;
  const controller=new AbortController();
  job.current=controller;setBusy('export');setError('');setMessage('');
  try{
   const {exportScreenshotLocally}=await import('@/lib/screenshot-redaction-client');
   const result=await exportScreenshotLocally(file,source,boxes,controller.signal);
   if(controller.signal.aborted||job.current!==controller)return;
   const receipt=await downloadLocal(result.png,'pdf-studio-redacted.png');
   if(!controller.signal.aborted)setMessage(receipt);
  }catch(e){if(!controller.signal.aborted)setError(problem(e));}
  finally{if(job.current===controller){job.current=null;setBusy(null);}}
 }
 function cancelJob(){job.current?.abort();setMessage('Canceled.');}
 function shape(b:PixelRect){
  return source?{
   insetInlineStart:`${b.left/source.width*100}%`,top:`${b.top/source.height*100}%`,
   width:`${(b.right-b.left)/source.width*100}%`,height:`${(b.bottom-b.top)/source.height*100}%`,
  }:undefined;
 }
 return <section className="sr-workspace" aria-label={title}>
  <div className="sr-title"><div><h1>{title}</h1><p>{description}</p></div></div>
  <div className="sr-grid">
   <section className="sr-card" aria-label="Screenshot and preview">
    <div className="sr-actions"><label className="sr-pick"><Upload size={18} aria-hidden="true"/>{source?'Replace screenshot':'Choose screenshot'}<input ref={upload} type="file" accept="image/png,.png" disabled={Boolean(busy)} onChange={e=>{const f=e.target.files?.[0];if(f)void open(f);}}/></label>
     {source?<button type="button" disabled={Boolean(busy)} onClick={reset}>Clear</button>:<button type="button" disabled={Boolean(busy)} onClick={()=>void open('sample')}>Try sample</button>}</div>
    {!source?<p>Choose a still PNG screenshot to start. Up to 12 MiB and 8 megapixels.</p>:<>
     <p className="sr-dimensions">{source.width} × {source.height} pixels.</p>
     <button type="button" aria-pressed={drawMode} disabled={Boolean(busy)||changed||boxes.length>=MAX_REDACTION_REGIONS} onClick={()=>setDrawMode(v=>!v)}>{drawMode?'Stop drawing':'Draw a box'}</button>
     <p className="sr-hint">{drawMode?'Drag over the details you want to cover.':'Draw on the preview or enter exact pixels.'}</p>
     <div className="sr-image" data-draw={drawMode} dir="ltr" onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={cancelDraw} onLostPointerCapture={cancelDraw}>
      <canvas ref={surface} width={canvasWidth} height={canvasHeight} role="img" aria-label="Screenshot preview with solid covers"/>
      {boxes.map(b=><span className="sr-mask" aria-hidden="true" key={b.id} style={shape(b)} data-active={active===b.id}/>)}
      {drawing&&<span className="sr-mask" aria-hidden="true" data-active style={shape(drawing)}/>}
     </div>
     <p className="sr-hint">Review the entire screenshot. Anything outside a box stays visible.</p>
    </>}
   </section>
   <section className="sr-card" aria-label="Redaction controls">
    <h2>Cover and download</h2>
    <button className="sr-primary" type="button" disabled={!source||!boxes.length||Boolean(busy)||Boolean(drawing)||changed} onClick={()=>void exportPng()}><Download size={18} aria-hidden="true"/>{busy==='export'?'Checking redacted image…':'Download redacted PNG'}</button>
    {busy&&<button type="button" onClick={cancelJob}>Cancel</button>}
    {changed&&<p className="sr-hint">Apply or discard the coordinate changes before downloading.</p>}
    {error&&<p className="sr-error" role="alert">{error}</p>}
    {message&&<p role="status">{message}</p>}
    {source&&<>
     <fieldset disabled={Boolean(busy)}><legend>{active===null?'Add a box by coordinates':'Edit selected box'}</legend>
      <div className="sr-fields">{(['left','top','width','height'] as const).map(k=><label key={k}>{k[0].toUpperCase()+k.slice(1)} (px)<input value={fields[k]} inputMode="numeric" maxLength={4} onChange={e=>setFields(prev=>({...prev,[k]:e.target.value}))}/></label>)}</div>
      <div className="sr-actions"><button type="button" disabled={active===null&&boxes.length>=MAX_REDACTION_REGIONS} onClick={applyCoordinates}>{active===null?'Add box':'Apply changes'}</button>{active!==null&&<button type="button" onClick={()=>select(null)}>New box</button>}{changed&&<button type="button" onClick={()=>select(selected??null)}>Discard changes</button>}</div>
     </fieldset>
     {removed&&<button type="button" disabled={Boolean(busy)} onClick={undo}>Undo removal</button>}
     {boxes.length>0&&<ol className="sr-list" aria-label="Redaction boxes">{boxes.map((b,i)=><li key={b.id}><span>Box {i+1} · {b.right-b.left} × {b.bottom-b.top} px</span><button type="button" disabled={Boolean(busy)} aria-pressed={active===b.id} onClick={()=>select(b)}>Edit<span className="sr-visually-hidden"> box {i+1}</span></button><button type="button" disabled={Boolean(busy)} onClick={()=>remove(b.id)}>Remove<span className="sr-visually-hidden"> box {i+1}</span></button></li>)}</ol>}
    </>}
    <p className="sr-hint"><ShieldCheck size={17} aria-hidden="true"/> The new PNG is made here. Your original is not changed.</p>
   </section>
  </div>
 </section>;
}
