'use client';
import {StudioGlyph} from '@/components/studio-glyph';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,Download,FlaskConical,ImagePlus,LockKeyhole,RotateCcw} from 'lucide-react';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {decodePhoto} from '@/lib/mobile-image';
import {createDesignSample,defaults,designHeader,designSize,paintDesign,palettes,profiles,type Artwork,type DesignMode,type DesignOptions} from '@/lib/design-canvas';
import './design-canvas-studio.css';

type Source=Artwork&{name:string;close:()=>void};
const maxInput=12*1024*1024;
const safeName=(file:string)=>file.replace(/[\u0000-\u001f\u007f]/g,'').slice(0,140)||'Chosen image';

export function DesignCanvasStudio({mode}:{mode:DesignMode}){
 const screenshot=mode==='screenshot-studio';
 const [options,setOptions]=useState<DesignOptions>(()=>defaults(mode));
 const [source,setSource]=useState<Source|null>(null),[error,setError]=useState(''),[notice,setNotice]=useState(''),[loading,setLoading]=useState(false),[exporting,setExporting]=useState(false);
 const input=useRef<HTMLInputElement>(null),canvas=useRef<HTMLCanvasElement>(null),generation=useRef(0),active=useRef<Source|null>(null);
 useEffect(()=>()=>{generation.current++;active.current?.close();active.current=null;},[]);
 useEffect(()=>{
  const raf=requestAnimationFrame(()=>{if(canvas.current)paintDesign(canvas.current,mode,options,source,true);});
  return()=>cancelAnimationFrame(raf);
 },[mode,options,source]);
 function install(value:Source|null){active.current?.close();active.current=value;setSource(value);}
 function patch(value:Partial<DesignOptions>){setOptions(o=>({...o,...value}));setNotice('');}
 async function load(file:File){
  const id=++generation.current;setLoading(true);setError('');setNotice('');
  try{
   if(file.size>maxInput)throw Error('Choose a PNG, JPG or WebP below 12 MiB.');
   designHeader(new Uint8Array(await file.slice(0,256*1024).arrayBuffer()));
   if(id!==generation.current)return;
   const image=await decodePhoto(file);
   if(id!==generation.current){image.close();return;}
   if(!image.width||!image.height||image.width>8192||image.height>8192||image.width*image.height>16000000){image.close();throw Error('This image is too large to preview. Resize it first.');}
   install({...image,name:safeName(file.name)});
   setNotice('Image ready. It hasn’t left this device.');
  }catch(e){if(id===generation.current){install(null);setError(e instanceof Error?e.message:'This image could not be opened.');}}
  finally{if(id===generation.current)setLoading(false);}
 }
 function reset(){
  generation.current++;install(null);setOptions(defaults(mode));setNotice('');setError('');setLoading(false);
 }
 function sample(){
  generation.current++;
  const demo=createDesignSample();
  install({...demo,name:'Sample design',close:()=>{const c=demo.source as HTMLCanvasElement;c.width=0;c.height=0;}});
  setOptions({...defaults(mode),title:screenshot?'Field notes':'Take the scenic route',subtitle:screenshot?'':'Small plans for a slower weekend'});
  setError('');setNotice('Sample loaded.');setLoading(false);
 }
 async function save(){
  if(loading||exporting||screenshot&&!source||!screenshot&&!source&&!options.title.trim()&&!options.subtitle.trim())return;
  setExporting(true);setError('');setNotice('');
  const out=document.createElement('canvas');
  try{
   paintDesign(out,mode,options,source);
   const blob=await new Promise<Blob>((resolve,reject)=>out.toBlob(b=>b?resolve(b):reject(Error('PNG could not be exported.')),'image/png'));
   const uri=URL.createObjectURL(blob),a=document.createElement('a');a.href=uri;a.download='pdf-studio-'+mode+'.png';a.click();
   setTimeout(()=>URL.revokeObjectURL(uri),1500);setNotice('PNG download started.');
  }catch(e){setError(e instanceof Error?e.message:'The PNG could not be exported.');}
  finally{out.width=0;out.height=0;setExporting(false);}
 }
 const [width,height]=designSize(options.profile);
 const hasResult=screenshot?!!source:!!source||!!options.title.trim()||!!options.subtitle.trim();
 return <SiteFrame><main className="design-studio">
  <Link className="design-back" href="/lab/image-studio"><ArrowLeft size={17} aria-hidden="true"/> All image tools</Link>
  <header className="design-hero"><div><p>PDF Studio / Image tools</p><h1><StudioGlyph id={screenshot?'screenshot-studio':'social-image-maker'} size={36}/>{screenshot?'Screenshot Studio':'Social Image Maker'}</h1>
   <p>{screenshot?'Put a screenshot in a clean frame, choose a backdrop, and export it without forcing the screenshot into a crop.':'Create a crisp image with a headline, accent colors and an optional photo. Choose the format before you share.'}</p></div>
   <span><LockKeyhole size={16} aria-hidden="true"/> On this device</span>
  </header>
  <div className="design-stage">
   <section className="design-preview" aria-label="Design preview">
    <header><h2>Preview</h2><span>{width} × {height} px</span></header>
    <div className="design-canvas-wrap">
     <canvas ref={canvas} role="img" aria-label={screenshot?'Screenshot frame preview':'Social image preview'} style={{aspectRatio:width+'/'+height}}/>
     {!hasResult&&<p className="design-preview-empty">{screenshot?'Choose a screenshot or try the sample.':'Add a headline, a photo, or try the sample.'}</p>}
    </div>
   </section>
   <section className="design-controls" aria-label="Design controls">
    <div className="design-control-heading"><h2>Make it yours</h2><button type="button" className="design-secondary" onClick={sample} disabled={exporting}><FlaskConical size={16} aria-hidden="true"/> Try sample</button></div>
    <input ref={input} type="file" hidden accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" aria-label="Choose image file" onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(file)void load(file);}}/>
    <button className="design-picker" type="button" onClick={()=>input.current?.click()} disabled={loading||exporting} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!loading&&!exporting&&e.dataTransfer.files[0])void load(e.dataTransfer.files[0]);}}>
     <ImagePlus size={21} aria-hidden="true"/><span><strong>{loading?'Opening image…':source?'Replace image':screenshot?'Choose a screenshot':'Add a photo (optional)'}</strong><small>{source?.name??'PNG, JPG or WebP · up to 12 MiB'}</small></span>
    </button>
    <div className="design-inputs">
     <label>Canvas size<select value={options.profile} onChange={e=>patch({profile:e.target.value as DesignOptions['profile']})} disabled={exporting}>{profiles.map(([id,name,w,h])=><option key={id} value={id}>{name} · {w} × {h}</option>)}</select></label>
     <label>Backdrop<select value={options.palette} onChange={e=>patch({palette:e.target.value as DesignOptions['palette']})} disabled={exporting}>{palettes.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
    </div>
    {screenshot?<><label className="design-check"><input type="checkbox" checked={options.frame} onChange={e=>patch({frame:e.target.checked})} disabled={exporting}/> Add a window frame</label>
     {options.frame&&<label>Window title <input maxLength={60} value={options.title} onChange={e=>patch({title:e.target.value})} disabled={exporting}/></label>}</>:<>
     <label>Headline <input maxLength={95} value={options.title} onChange={e=>patch({title:e.target.value})} disabled={exporting}/></label>
     <label>Supporting line <input maxLength={130} value={options.subtitle} onChange={e=>patch({subtitle:e.target.value})} disabled={exporting}/></label>
    </>}
    <label className="design-slider">{screenshot?'Image padding':'Text margin'} · {options.padding}% <input type="range" min="4" max="18" value={options.padding} onChange={e=>patch({padding:Number(e.target.value)})} disabled={exporting}/></label>
    {!screenshot&&source&&<p className="design-hint">Photos are center-cropped to fill the selected size.</p>}
    {error&&<p role="alert" className="design-error">{error}</p>}
    <div className="design-actions"><button type="button" className="design-download" onClick={()=>void save()} disabled={loading||exporting||!hasResult}><Download size={20} aria-hidden="true"/> {exporting?'Exporting…':'Download PNG'}</button><button type="button" className="design-secondary" onClick={reset} disabled={exporting}><RotateCcw size={16} aria-hidden="true"/> Clear</button></div>
    <p className="design-status" role="status">{notice}</p>
   </section>
  </div>
  <nav className="design-related" aria-label="More design tools"><Link href={'/lab/guides/'+mode}>Help for this tool →</Link><Link href={screenshot?'/lab/guides/prepare-screenshot-support-ticket':'/lab/guides/create-link-preview-image'}>{screenshot?'Prepare a support screenshot':'Design a link preview'} →</Link><Link href={screenshot?'/lab/social-image-maker':'/lab/screenshot-studio'}>{screenshot?'Social Image Maker':'Screenshot Studio'} →</Link><Link href="/lab/image-crop">Image Crop →</Link><Link href="/lab/image-compressor">Image Compressor →</Link></nav>
 </main></SiteFrame>;
}
