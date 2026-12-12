'use client';
import {StudioGlyph} from '@/components/studio-glyph';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,Download,FlaskConical,ImagePlus,LockKeyhole} from 'lucide-react';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {decodePhoto} from '@/lib/mobile-image';
import {designHeader,createDesignSample,type Artwork} from '@/lib/design-canvas';
import {captionDefaults,captionPositions,paintCaption,type CaptionOptions} from '@/lib/photo-caption';
import './design-canvas-studio.css';

type Source=Artwork&{name:string;close:()=>void};
const LIMIT=12*1024*1024;

export function PhotoCaptionStudio(){
 const [options,setOptions]=useState<CaptionOptions>(captionDefaults),[source,setSource]=useState<Source|null>(null),[size,setSize]=useState(''),[error,setError]=useState(''),[layoutError,setLayoutError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[saving,setSaving]=useState(false);
 const picker=useRef<HTMLInputElement>(null),canvas=useRef<HTMLCanvasElement>(null),active=useRef<Source|null>(null),generation=useRef(0),locked=useRef(false);
 useEffect(()=>()=>{generation.current++;active.current?.close();active.current=null;},[]);
 useEffect(()=>{
  const raf=requestAnimationFrame(()=>{
   const c=canvas.current;if(!source||!c){setSize('');setLayoutError('');return;}
   try{const l=paintCaption(c,source,options,true);setSize(`${l.width} × ${l.height} px`);setLayoutError('');}
   catch(e){const c2=c.getContext('2d');c2?.setTransform(1,0,0,1,0,0);c2?.clearRect(0,0,c.width,c.height);setSize('');setLayoutError(e instanceof Error?e.message:'Cannot preview this caption.');}
  });
  return()=>cancelAnimationFrame(raf);
 },[options,source]);
 function patch(next:Partial<CaptionOptions>){setOptions(value=>({...value,...next}));setNotice('');}
 function install(next:Source|null){active.current?.close();active.current=next;setSource(next);}
 async function open(file:File){
  if(locked.current)return;
  const g=++generation.current;setBusy(true);setError('');setNotice('');
  try{
   if(file.size>LIMIT)throw Error('Choose a PNG, JPG or WebP up to 12 MiB.');
   const header=designHeader(new Uint8Array(await file.slice(0,256*1024).arrayBuffer()));
   if(header.width<96||header.height<48)throw Error('Use an image at least 96 × 48 pixels.');
   if(g!==generation.current)return;
   const decoded=await decodePhoto(file);
   if(g!==generation.current){decoded.close();return;}
   if(decoded.width<96||decoded.height<48||decoded.width>8192||decoded.height>8192||decoded.width*decoded.height>16000000){decoded.close();throw Error('The decoded image is outside the supported dimensions.');}
   install({...decoded,name:file.name.replace(/[\u0000-\u001f\u007f]/g,'').slice(0,110)||'Chosen photo'});setNotice('Photo ready.');
  }catch(e){if(g===generation.current){install(null);setError(e instanceof Error?e.message:'Could not open the photo.');}}
  finally{if(g===generation.current)setBusy(false);}
 }
 function sample(){
  if(locked.current)return;
  generation.current++;setBusy(false);setNotice('');setError('');
  try{
   const image=createDesignSample(),c=image.source as HTMLCanvasElement;
   install({...image,name:'Sample photo',close:()=>{c.width=0;c.height=0;}});
   patch({text:'Planning notes for the weekend',position:'bar-bottom'});
  }catch{setError('Cannot open the sample in this browser.');}
 }
 async function save(){
  if(!source||!options.text.trim()||busy||locked.current)return;
  locked.current=true;setSaving(true);setError('');setNotice('');
  const out=document.createElement('canvas');
  try{
   paintCaption(out,source,options);
   const blob=await new Promise<Blob>((resolve,reject)=>out.toBlob(v=>v?resolve(v):reject(Error('Could not export the PNG.')),'image/png'));
   const href=URL.createObjectURL(blob),link=document.createElement('a');link.href=href;link.download='pdf-studio-captioned-photo.png';link.click();
   setTimeout(()=>URL.revokeObjectURL(href),1500);setNotice('PNG download started.');
  }catch(e){setError(e instanceof Error?e.message:'Could not export the PNG.');}
  finally{out.width=out.height=0;locked.current=false;setSaving(false);}
 }
 return <SiteFrame><main className="design-studio">
  <Link className="design-back" href="/lab/image-studio"><ArrowLeft size={17} aria-hidden="true"/> All image tools</Link>
  <header className="design-hero"><div><p>PDF Studio / Image tools</p><h1><StudioGlyph id="add-text-to-photo" size={36}/>Add Text to a Photo</h1><p>Place text over a photo or put it in a caption bar above or below. Download a PNG without uploading the original.</p></div><span><LockKeyhole size={16} aria-hidden="true"/> On this device</span></header>
  <div className="design-stage">
   <section className="design-preview" aria-label="Photo preview"><header><h2>Preview</h2><span>{size}</span></header><div className="design-canvas-wrap">{source?<canvas ref={canvas} role="img" aria-label="Photo with text preview"/>:<p>Choose a photo or try the sample.</p>}</div></section>
   <section className="design-controls" aria-label="Caption settings">
    <div className="design-control-heading"><h2>Write your caption</h2><button type="button" className="design-secondary" disabled={saving} onClick={sample}><FlaskConical size={16} aria-hidden="true"/> Try sample</button></div>
    <input hidden ref={picker} type="file" aria-label="Choose caption photo" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';if(f)void open(f);}}/>
    <button className="design-picker" type="button" disabled={busy||saving} onClick={()=>picker.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!saving&&e.dataTransfer.files[0])void open(e.dataTransfer.files[0]);}}><ImagePlus size={20} aria-hidden="true"/><span><strong>{busy?'Opening photo…':source?'Replace photo':'Choose photo'}</strong><small>{source?.name??'PNG, JPG or WebP · up to 12 MiB'}</small></span></button>
    <label>Caption text<textarea aria-label="Caption text" maxLength={400} rows={3} value={options.text} disabled={saving} onChange={e=>patch({text:e.target.value})} style={{width:'100%',boxSizing:'border-box',padding:'9px',borderRadius:'10px',border:'1px solid var(--ds-line)',background:'var(--ds-paper)',color:'var(--ds-ink)',fontSize:'16px',resize:'vertical'}}/></label>
    <div className="design-inputs">
     <label>Placement<select value={options.position} disabled={saving} onChange={e=>patch({position:e.target.value as CaptionOptions['position']})}>{captionPositions.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
     <label>Color style<select value={options.tone} disabled={saving} onChange={e=>patch({tone:e.target.value as CaptionOptions['tone']})}><option value="ink">Light text, dark panel</option><option value="paper">Dark text, light panel</option></select></label>
     <label>Text alignment<select value={options.align} disabled={saving} onChange={e=>patch({align:e.target.value as CaptionOptions['align']})}><option value="start">Start</option><option value="center">Center</option><option value="end">End</option></select></label>
     <label>Text size ({options.size}%)<input aria-label="Text size" type="range" value={options.size} min="2" max="9" disabled={saving} onChange={e=>patch({size:Number(e.target.value)})}/></label>
    </div>
    <p className="design-hint">For labels that must not cover any part of the photo, use a separate caption bar.</p>
    {(error||layoutError)&&<p role="alert" className="design-error">{error||layoutError}</p>}
    <button className="design-download" type="button" disabled={!source||!options.text.trim()||busy||saving||!!layoutError} onClick={()=>void save()}><Download size={18} aria-hidden="true"/>{saving?'Exporting…':'Download PNG'}</button>
    <p className="design-status" role="status">{notice}</p>
   </section>
  </div>
  <nav className="design-related" aria-label="Photo text guides"><Link href="/lab/guides/add-text-to-photo">Put a label over a photo →</Link><Link href="/lab/guides/add-caption-bar-to-photo">Add a separate caption bar →</Link><Link href="/lab/screenshot-studio">Frame a screenshot →</Link></nav>
 </main></SiteFrame>;
}
