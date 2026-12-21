'use client';

import {useRef,useState} from 'react';
import {ArrowLeft,Download,Eraser,PenLine,ShieldCheck,Type} from 'lucide-react';
import {inkBounds,exportSize,sourceBox} from '@/lib/signature-maker';
import {downloadLocal} from '@/lib/download-local';
import Link from './browser-link';
import './signature-maker.css';

const CANVAS = {width: 1200, height: 400};
const STYLES = [
  {id: 'great-vibes', label: 'Flowing', file: 'GreatVibes-Regular.ttf'},
  {id: 'alex-brush', label: 'Brush', file: 'AlexBrush-Regular.ttf'},
  {id: 'caveat', label: 'Casual', file: 'Caveat.ttf'},
  {id: 'pinyon', label: 'Formal', file: 'PinyonScript-Regular.ttf'}
] as const;
const WIDTHS = [30, 40, 50];
const INKS = [{id: 'black', value: '#101828'}, {id: 'blue', value: '#1c3faa'}] as const;

type Mode = 'draw' | 'type';

export function SignatureMaker(){
  const [mode,setMode]=useState<Mode>('draw');
  const [name,setName]=useState('');
  const [style,setStyle]=useState<string>(STYLES[0].id);
  const [widthMm,setWidthMm]=useState(50);
  const [ink,setInk]=useState<string>(INKS[0].value);
  const [thickness,setThickness]=useState(5);
  const [drawn,setDrawn]=useState(false);
  const [status,setStatus]=useState('');
  const [error,setError]=useState('');
  const canvas=useRef<HTMLCanvasElement>(null);
  const drawing=useRef(false);
  const last=useRef<{x:number;y:number}|null>(null);
  const loaded=useRef<Set<string>>(new Set());

  function context(){
    const el=canvas.current;
    return el?el.getContext('2d',{willReadFrequently:true}):null;
  }
  function clear(){
    const ctx=context();
    if(ctx)ctx.clearRect(0,0,CANVAS.width,CANVAS.height);
    setDrawn(false);setStatus('');setError('');
  }

  function point(event: React.PointerEvent<HTMLCanvasElement>){
    const el=canvas.current!;
    const rect=el.getBoundingClientRect();
    return {x:((event.clientX-rect.left)/rect.width)*CANVAS.width,y:((event.clientY-rect.top)/rect.height)*CANVAS.height};
  }
  function start(event: React.PointerEvent<HTMLCanvasElement>){
    if(mode!=='draw')return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drawing.current=true;
    last.current=point(event);
    setStatus('');setError('');
  }
  function move(event: React.PointerEvent<HTMLCanvasElement>){
    if(!drawing.current||mode!=='draw')return;
    const ctx=context();
    const next=point(event);
    const previous=last.current??next;
    if(ctx){
      ctx.strokeStyle=ink;ctx.lineWidth=thickness;ctx.lineCap='round';ctx.lineJoin='round';
      ctx.beginPath();ctx.moveTo(previous.x,previous.y);
      ctx.quadraticCurveTo(previous.x,previous.y,(previous.x+next.x)/2,(previous.y+next.y)/2);
      ctx.stroke();
    }
    last.current=next;
    setDrawn(true);
  }
  function end(){
    drawing.current=false;last.current=null;
  }

  async function typeSignature(nextName=name,nextStyle=style,nextInk=ink){
    const ctx=context();
    if(!ctx)return;
    const text=nextName.trim();
    if(!text){clear();return;}
    const chosen=STYLES.find((entry)=>entry.id===nextStyle)??STYLES[0];
    setStatus('Setting the name…');setError('');
    try{
      if(!loaded.current.has(chosen.file)){
        const face=new FontFace(chosen.id,'url(/fonts/'+chosen.file+')');
        await face.load();
        document.fonts.add(face);
        loaded.current.add(chosen.file);
      }
      ctx.clearRect(0,0,CANVAS.width,CANVAS.height);
      let size=210;
      ctx.fillStyle=nextInk;ctx.textBaseline='middle';ctx.textAlign='left';
      for(;size>40;size-=6){
        ctx.font=size+'px "'+chosen.id+'"';
        if(ctx.measureText(text).width<=CANVAS.width-120)break;
      }
      ctx.font=size+'px "'+chosen.id+'"';
      ctx.fillText(text,60,CANVAS.height/2);
      setDrawn(true);setStatus('');
    }catch{
      setStatus('');
      setError('That style could not be loaded. Try another style, or draw the signature instead.');
    }
  }

  async function save(){
    const el=canvas.current;
    const ctx=context();
    if(!el||!ctx)return;
    setError('');setStatus('Preparing the file…');
    try{
      const pixels=ctx.getImageData(0,0,CANVAS.width,CANVAS.height).data;
      const alpha=new Uint8ClampedArray(CANVAS.width*CANVAS.height);
      for(let index=0;index<alpha.length;index+=1)alpha[index]=pixels[index*4+3];
      const bounds=inkBounds(alpha,CANVAS.width,CANVAS.height);
      if(!bounds)throw new Error('Draw or type a signature first.');
      const box=sourceBox(bounds,CANVAS.width,CANVAS.height);
      const size=exportSize(box,widthMm,300);
      const target=document.createElement('canvas');
      target.width=size.width;target.height=size.height;
      const out=target.getContext('2d');
      if(!out)throw new Error('This browser could not prepare the image.');
      out.imageSmoothingQuality='high';
      out.drawImage(el,box.x,box.y,box.width,box.height,0,0,size.width,size.height);
      const blob=await new Promise<Blob|null>((resolve)=>target.toBlob(resolve,'image/png'));
      if(!blob)throw new Error('This browser could not export the image.');
      const stem=(name.trim()||'signature').replace(/[<>:"/\\|?*\u0000-\u001f]+/g,' ').replace(/\s+/g,' ').trim()||'signature';
      await downloadLocal(blob,stem+' - pdf-studio.in - Signature - '+widthMm+'mm.png');
      setStatus('Download started: '+size.width+' × '+size.height+' px, '+size.mm.width+' mm wide at 300 dpi.');
    }catch(e){
      setStatus('');
      setError(e instanceof Error?e.message:'Could not export the signature.');
    }
  }

  return <main className="sm-main">
    <nav><Link href="/tools"><ArrowLeft size={16}/> PDF tools</Link></nav>
    <div className="sm-workspace">
      <section className="sm-stage" aria-label="Signature">
        <canvas ref={canvas} width={CANVAS.width} height={CANVAS.height}
          data-mode={mode} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerLeave={end}
          aria-label="Signature drawing area" role="img"/>
        <p>{mode==='draw'?'Draw with a finger, a stylus or the mouse.':'Type a name and pick a style.'}</p>
      </section>
      <aside className="sm-panel">
        <div className="sm-modes" role="tablist" aria-label="How to make the signature">
          <button role="tab" aria-selected={mode==='draw'} onClick={()=>{setMode('draw');setStatus('');}}><PenLine size={16}/>Draw</button>
          <button role="tab" aria-selected={mode==='type'} onClick={()=>{setMode('type');setStatus('');void typeSignature();}}><Type size={16}/>Type</button>
        </div>
        {mode==='type'&&<>
          <label className="sm-field"><span>Name</span>
            <input value={name} onChange={(e)=>{setName(e.target.value);void typeSignature(e.target.value);}} placeholder="Your name" maxLength={40}/>
          </label>
          <div className="sm-styles">
            {STYLES.map((entry)=><button key={entry.id} aria-pressed={style===entry.id} onClick={()=>{setStyle(entry.id);void typeSignature(name,entry.id);}}>{entry.label}</button>)}
          </div>
        </>}
        {mode==='draw'&&<fieldset className="sm-field">
          <legend>Pen</legend>
          <div className="sm-pens">
            {[3,5,8].map((value)=><button key={value} aria-pressed={thickness===value} onClick={()=>setThickness(value)}
              aria-label={'Pen '+(value===3?'thin':value===5?'medium':'bold')}>{value===3?'Thin':value===5?'Medium':'Bold'}</button>)}
          </div>
        </fieldset>}
        <fieldset className="sm-field">
          <legend>Ink</legend>
          <div className="sm-inks">
            {INKS.map((entry)=><button key={entry.id} aria-pressed={ink===entry.value} onClick={()=>{setInk(entry.value);if(mode==='type')void typeSignature(name,style,entry.value);}}
              aria-label={entry.id}><i style={{background:entry.value}}/>{entry.id==='black'?'Black':'Blue'}</button>)}
          </div>
        </fieldset>
        <fieldset className="sm-field">
          <legend>Printed width</legend>
          <div className="sm-widths">
            {WIDTHS.map((value)=><button key={value} aria-pressed={widthMm===value} onClick={()=>setWidthMm(value)}>{value} mm</button>)}
          </div>
        </fieldset>
        <button className="sm-cta" disabled={!drawn} onClick={save}><Download size={18}/>Download PNG</button>
        <button className="sm-plain" onClick={clear}><Eraser size={16}/>Clear</button>
        <p className="sm-note">Transparent background, 300 dpi, sized in millimetres. Paste it into a form or print it.</p>
      </aside>
    </div>
    <div className="sm-status" role="status">{status}</div>
    {error&&<p className="sm-error" role="alert">{error}</p>}
    <footer><p><ShieldCheck size={19}/> Made in this browser. Nothing is uploaded and there is no account.</p>
      <p>This is a drawn signature, not a certificate-based digital signature. For the signing step itself use Sign PDF; to change the file size of a signature you already have, use Signature Resizer.</p></footer>
  </main>;
}
