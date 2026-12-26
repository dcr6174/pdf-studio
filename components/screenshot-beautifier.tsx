'use client';

import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,Download,FileUp,Image as ImageIcon,ShieldCheck} from 'lucide-react';
import {framedFileName,planFrame} from '@/lib/screenshot-beautifier';
import Link from './browser-link';
import './screenshot-beautifier.css';

const BACKGROUNDS:[string,string][]=[['#ffffff','White'],['#f4f1fb','Lavender'],['#0f172a','Slate'],['#f8d9a0','Sand'],['#d8f3e6','Mint']];

function roundedRect(context:CanvasRenderingContext2D,x:number,y:number,width:number,height:number,r:number){
  const radiusValue=Math.min(r,width/2,height/2);
  context.beginPath();
  context.moveTo(x+radiusValue,y);
  context.arcTo(x+width,y,x+width,y+height,radiusValue);
  context.arcTo(x+width,y+height,x,y+height,radiusValue);
  context.arcTo(x,y+height,x,y,radiusValue);
  context.arcTo(x,y,x+width,y,radiusValue);
  context.closePath();
}

export function ScreenshotBeautifier(){
  const [file,setFile]=useState<File>();
  const [padding,setPadding]=useState(48);
  const [radius,setRadius]=useState(18);
  const [background,setBackground]=useState('#ffffff');
  const [shadow,setShadow]=useState(28);
  const [size,setSize]=useState('');
  const [error,setError]=useState('');
  const [ready,setReady]=useState(false);
  const picker=useRef<HTMLInputElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const picture=useRef<HTMLImageElement|undefined>(undefined);
  const frame=useRef<ReturnType<typeof planFrame>|undefined>(undefined);

  useEffect(()=>{
    if(!file)return;
    const url=URL.createObjectURL(file);
    const image=new Image();
    image.onload=()=>{picture.current=image;setReady(true);setError('');};
    image.onerror=()=>setError('This picture could not be opened. Try a PNG, a JPEG or a WebP.');
    image.src=url;
    return()=>{URL.revokeObjectURL(url);picture.current=undefined;setReady(false);};
  },[file]);

  useEffect(()=>{
    const image=picture.current,canvasEl=canvas.current;
    if(!ready||!image||!canvasEl)return;
    try{
      const plan=planFrame(image.naturalWidth,image.naturalHeight,{padding,radius,shadow});
      frame.current=plan;
      canvasEl.width=plan.width;canvasEl.height=plan.height;
      const context=canvasEl.getContext('2d');
      if(!context)throw new Error('This browser could not prepare a drawing surface.');
      context.clearRect(0,0,plan.width,plan.height);
      context.fillStyle=background;
      context.fillRect(0,0,plan.width,plan.height);
      if(plan.shadow){
        context.save();
        context.shadowColor='rgba(20,16,40,0.22)';
        context.shadowBlur=plan.shadow;
        context.shadowOffsetY=Math.round(plan.shadow/3);
        context.fillStyle='#000';
        roundedRect(context,plan.image.x,plan.image.y,plan.image.width,plan.image.height,plan.image.radius);
        context.fill();
        context.restore();
      }
      context.save();
      roundedRect(context,plan.image.x,plan.image.y,plan.image.width,plan.image.height,plan.image.radius);
      context.clip();
      context.drawImage(image,plan.image.x,plan.image.y,plan.image.width,plan.image.height);
      context.restore();
      setSize(plan.width+' x '+plan.height+' px');
      setError('');
    }catch(e){
      setError(e instanceof Error?e.message:'Could not draw this picture.');
    }
  },[ready,padding,radius,background,shadow]);

  function download(){
    const canvasEl=canvas.current,plan=frame.current;
    if(!canvasEl||!plan||!file)return;
    canvasEl.toBlob((blob)=>{
      if(!blob){setError('This browser could not export the picture.');return;}
      const url=URL.createObjectURL(blob);
      const anchor=document.createElement('a');
      anchor.href=url;anchor.download=framedFileName(file.name,plan.width,plan.height);
      anchor.click();
      URL.revokeObjectURL(url);
    },'image/png');
  }

  return <main className="sb-main">
    <nav><Link href="/tools"><ArrowLeft size={16}/> PDF tools</Link></nav>
    <input hidden type="file" aria-label="Choose a screenshot" ref={picker} accept="image/*"
      onChange={(e)=>{const next=e.target.files?.[0];e.target.value='';if(!next)return;if(!next.type.startsWith('image/')){setError('Choose a picture: a screenshot, a photo or a scan.');return;}setFile(next);}}/>
    {!file?<section className="sb-drop">
      <div className="sb-art" aria-hidden="true"><ImageIcon size={44}/></div>
      <h2>Put a screenshot in a clean frame</h2>
      <p>Padding, rounded corners, a background and a soft shadow, exported as a PNG. The picture stays in this tab.</p>
      <button className="sb-cta" onClick={()=>picker.current?.click()}><FileUp size={20}/>Choose screenshot</button>
    </section>:<div className="sb-workspace">
      <section className="sb-card">
        <div className="sb-file"><strong title={file.name}>{file.name}</strong>
          <button onClick={()=>{setFile(undefined);setReady(false);setSize('');}}>Change picture</button></div>
        <canvas ref={canvas} className="sb-preview" aria-label="The framed picture"/>
        <div className="sb-controls">
          <label className="sb-field"><span>Padding <b>{padding}px</b></span>
            <input type="range" min={0} max={120} step={4} value={padding} onChange={(e)=>setPadding(Number(e.target.value))}/></label>
          <label className="sb-field"><span>Corner radius <b>{radius}px</b></span>
            <input type="range" min={0} max={48} step={2} value={radius} onChange={(e)=>setRadius(Number(e.target.value))}/></label>
          <label className="sb-field"><span>Shadow <b>{shadow}px</b></span>
            <input type="range" min={0} max={60} step={4} value={shadow} onChange={(e)=>setShadow(Number(e.target.value))}/></label>
          <fieldset className="sb-colours"><legend>Background</legend>
            {BACKGROUNDS.map(([value,name])=><button key={value} type="button" className="sb-swatch" aria-label={name} aria-pressed={background===value}
              style={{background:value}} onClick={()=>setBackground(value)}/>)}
          </fieldset>
        </div>
        <div className="sb-actions">
          <button className="sb-cta" onClick={download} disabled={!ready}><Download size={18}/>Download PNG</button>
          <span className="sb-size" role="status">{size}</span>
        </div>
      </section>
      <aside className="sb-note">
        <h2>What to expect</h2>
        <ul>
          <li>The picture is drawn on a canvas in this tab. It is never uploaded and no account is needed.</li>
          <li>Anything wider than 4000 px is scaled down to that, so a very large capture stays exportable.</li>
          <li>The PNG keeps the framed size shown under the button, and the name carries the picture and that size.</li>
          <li>This frames a picture; it does not change what is in it.</li>
        </ul>
      </aside>
    </div>}
    {error&&<p className="sb-error" role="alert">{error}</p>}
    <footer><p><ShieldCheck size={19}/> Framed on this device. The picture never leaves it.</p></footer>
  </main>;
}
