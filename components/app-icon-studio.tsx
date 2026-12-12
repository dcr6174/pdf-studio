'use client';

import {StudioGlyph} from '@/components/studio-glyph';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,Download,FlaskConical,ImagePlus,LockKeyhole} from 'lucide-react';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {decodePhoto} from '@/lib/mobile-image';
import {designHeader} from '@/lib/design-canvas';
import {defaultIconOptions,exportIconPack,paintIcon,type IconArtwork,type IconOptions,type IconPack} from '@/lib/app-icon-pack';
import './design-canvas-studio.css';
import './app-icon-studio.css';

type Source=IconArtwork&{name:string;close:()=>void};
const maxInput=12*1024*1024;
function sampleArtwork():Source{
 const c=document.createElement('canvas');c.width=c.height=768;
 const ctx=c.getContext('2d');if(!ctx)throw Error('Could not draw the sample.');
 ctx.fillStyle='#6be4c0';ctx.beginPath();ctx.moveTo(82,590);ctx.lineTo(350,105);ctx.quadraticCurveTo(384,42,418,105);ctx.lineTo(686,590);ctx.quadraticCurveTo(715,649,651,649);ctx.lineTo(117,649);ctx.quadraticCurveTo(53,649,82,590);ctx.fill();
 ctx.fillStyle='#15324c';ctx.beginPath();ctx.arc(384,440,111,0,Math.PI*2);ctx.fill();
 return {source:c,width:c.width,height:c.height,name:'Sample mountain',close:()=>{c.width=c.height=0;}};
}

export function AppIconStudio(){
 const [options,setOptions]=useState<IconOptions>(defaultIconOptions),[file,setFile]=useState<Source|null>(null),[loading,setLoading]=useState(false),[pending,setPending]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const current=useRef<Source|null>(null),epoch=useRef(0),cancel=useRef<AbortController|null>(null),picker=useRef<HTMLInputElement>(null),flat=useRef<HTMLCanvasElement>(null),circle=useRef<HTMLCanvasElement>(null);
 const android=options.pack!=='ios',ios=options.pack!=='android';
 useEffect(()=>()=>{epoch.current++;current.current?.close();current.current=null;cancel.current?.abort();},[]);
 useEffect(()=>{
  const step=requestAnimationFrame(()=>{
   if(!file)return;
   try{if(flat.current)paintIcon(flat.current,file,240,options);if(circle.current)paintIcon(circle.current,file,240,options,'foreground');}
   catch{setError('Could not draw the preview in this browser.');}
  });
  return()=>cancelAnimationFrame(step);
 },[file,options]);
 function install(value:Source|null){current.current?.close();current.current=value;setFile(value);}
 function change(patch:Partial<IconOptions>){setOptions(value=>({...value,...patch}));setNotice('');}
 async function open(value:File){
  if(pending)return;
  const token=++epoch.current;setLoading(true);setError('');setNotice('');
  try{
   if(value.size>maxInput)throw Error('Choose a PNG, JPG or WebP up to 12 MiB.');
   designHeader(new Uint8Array(await value.slice(0,256*1024).arrayBuffer()));
   if(token!==epoch.current)return;
   const decoded=await decodePhoto(value);
   if(token!==epoch.current){decoded.close();return;}
   if(decoded.width>8192||decoded.height>8192||decoded.width*decoded.height>16000000){decoded.close();throw Error('Choose an image with no more than 16 megapixels.');}
   install({...decoded,name:value.name.replace(/[\u0000-\u001f\u007f]/g,'').slice(0,110)||'Chosen artwork'});
   setNotice('Artwork ready. Review the preview before downloading.');
  }catch(e){if(token===epoch.current){install(null);setError(e instanceof Error?e.message:'Could not open this artwork.');}}
  finally{if(token===epoch.current)setLoading(false);}
 }
 function sample(){
  epoch.current++;setLoading(false);setError('');setNotice('');
  try{install(sampleArtwork());setNotice('Sample loaded.');}
  catch{setError('This browser could not make a sample.');}
 }
 async function download(){
  if(!file||loading||cancel.current)return;
  const controller=new AbortController();cancel.current=controller;setPending(true);setError('');setNotice('Building your icon pack…');
  try{
   const blob=await exportIconPack(options,async(size,kind)=>{
    const c=document.createElement('canvas');
    try{paintIcon(c,file,size,options,kind);return await new Promise<Blob>((resolve,reject)=>c.toBlob(value=>value?resolve(value):reject(Error('Could not create a PNG.')),'image/png'));}
    finally{c.width=c.height=0;}
   },controller.signal);
   const href=URL.createObjectURL(blob),a=document.createElement('a');a.href=href;a.download=`pdf-studio-app-icons-${options.pack}.zip`;a.click();
   setTimeout(()=>URL.revokeObjectURL(href),1500);setNotice('ZIP download started.');
  }catch(e){if(controller.signal.aborted){setNotice('Export cancelled.');}else{setNotice('');setError(e instanceof Error?e.message:'Could not build an icon pack.');}}
  finally{cancel.current=null;setPending(false);}
 }
 return <SiteFrame><main className="design-studio icon-studio">
  <Link className="design-back" href="/lab/image-studio"><ArrowLeft size={17} aria-hidden="true"/> All image tools</Link>
  <header className="design-hero"><div><p>PDF Studio / Image tools</p><h1><StudioGlyph id="app-icon-generator" size={36}/>App Icon Generator</h1><p>Turn one image into a ZIP of iOS and Android app icons. Preview common icon shapes before you export.</p></div><span><LockKeyhole size={16} aria-hidden="true"/> On this device</span></header>
  <div className="design-stage">
   <section className="design-preview" aria-label="Icon preview">
    <header><h2>Icon preview</h2><span>{ios&&android?'iOS and Android':ios?'iOS':'Android'}</span></header>
    {file?<div className="icon-card-pair">
      <figure><canvas ref={flat} aria-label={ios?'iOS icon preview':'Classic Android icon preview'} role="img"/><figcaption>{ios?'iOS preview':'Classic Android'}</figcaption></figure>
      {android&&<figure><canvas ref={circle} aria-label="Android circular icon approximation" role="img" className="icon-circle" style={{backgroundColor:options.color}}/><figcaption>Android circle preview</figcaption></figure>}
     </div>:<p className="icon-empty">Choose artwork or try a sample to see the icons here.</p>}
    <p className="design-hint">The preview is an approximation. Your phone may use a different mask. Icon shapes are not baked into the PNGs.</p>
   </section>
   <section className="design-controls" aria-label="App icon settings">
    <div className="design-control-heading"><h2>Build your pack</h2><button className="design-secondary" type="button" onClick={sample} disabled={pending}><FlaskConical size={16} aria-hidden="true"/> Try sample</button></div>
    <input hidden ref={picker} type="file" aria-label="Choose icon artwork" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" disabled={pending} onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';if(f)void open(f);}}/>
    <button className="design-picker" type="button" disabled={pending||loading} onClick={()=>picker.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!pending&&e.dataTransfer.files[0])void open(e.dataTransfer.files[0]);}}><ImagePlus size={21} aria-hidden="true"/><span><strong>{loading?'Opening artwork…':file?'Replace artwork':'Choose artwork'}</strong><small>{file?.name??'PNG, JPG or WebP · up to 12 MiB'}</small></span></button>
    {file&&Math.min(file.width,file.height)<1024&&ios&&<p className="design-hint">This artwork is smaller than 1024 px on one side. A larger original may look sharper.</p>}
    <div className="design-inputs">
     <label>Platforms<select value={options.pack} disabled={pending} onChange={e=>change({pack:e.target.value as IconPack})}><option value="both">iOS and Android</option><option value="ios">iOS only</option><option value="android">Android only</option></select></label>
     <label>Background color<input type="color" value={options.color} disabled={pending} onChange={e=>change({color:e.target.value})}/></label>
    </div>
    <label>Artwork padding ({options.padding}%)<input aria-label="Artwork padding" type="range" value={options.padding} min="6" max="32" disabled={pending} onChange={e=>change({padding:Number(e.target.value)})}/></label>
    <ul className="icon-contents">
     {ios&&<li><strong>iOS:</strong> 1024 px icon and Xcode asset folder.</li>}
     {android&&<li><strong>Android:</strong> five sizes, adaptive foregrounds and resource XML.</li>}
    </ul>
    {error&&<p role="alert" className="design-error">{error}</p>}
    <div className="design-actions"><button className="design-download" type="button" onClick={()=>void download()} disabled={!file||pending||loading}><Download size={18} aria-hidden="true"/>{pending?'Building ZIP…':'Download icon ZIP'}</button>{pending&&<button className="design-secondary" type="button" onClick={()=>cancel.current?.abort()}>Cancel export</button>}</div>
    <p className="design-status" role="status">{notice}</p>
   </section>
  </div>
  <nav className="design-related" aria-label="App icon help"><Link href="/lab/guides/app-icon-generator">Install your icon pack →</Link><Link href="/lab/guides/check-app-icon-masks">Check small icon sizes →</Link><Link href="/lab/favicon-generator">Need a website favicon? →</Link></nav>
 </main></SiteFrame>;
}
