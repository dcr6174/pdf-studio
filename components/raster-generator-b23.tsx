'use client';

import {StudioGlyph} from '@/components/studio-glyph';
import {useRef,useState,useSyncExternalStore} from 'react';
import type {FormEvent} from 'react';
import {ArrowLeft,Download,LockKeyhole} from 'lucide-react';
import Link from '@/components/browser-link';
import BrowserImage from '@/components/browser-image';
import {rasterGeneratorNavigation,rasterGeneratorSamples,rasterPixels,readRasterRecipe} from '@/lib/raster-generator-b23';
import type {RasterGenerator} from '@/lib/raster-generator-b23';
import './raster-generator-b23.css';

const watchReady=()=>()=>{};
const clientReady=()=>true;
const serverReady=()=>false;

export function RasterGeneratorWorkspace({slug}:{slug:RasterGenerator}){
 const tool=rasterGeneratorNavigation[slug];
 const ready=useSyncExternalStore(watchReady,clientReady,serverReady);
 const defaults=()=>JSON.parse(rasterGeneratorSamples[slug]) as Record<string,string>;
 const [values,setValues]=useState(defaults);
 const [error,setError]=useState('');
 const [pack,setPack]=useState<{width:number;height:number;url:string}|null>(null);
 const revision=useRef(0);
 const update=(key:string,value:string)=>{revision.current++;setValues(old=>({...old,[key]:value}));setPack(null);setError('');};
 const field=(key:string,label:string,mode:'numeric'|'text'='text',maxLength=10)=><label>{label}<input disabled={!ready} value={values[key]??''} inputMode={mode} maxLength={maxLength} onChange={event=>update(key,event.target.value)}/></label>;
 function generate(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(!ready)return;const ticket=++revision.current;setPack(null);setError('');
  try{
   const recipe=readRasterRecipe(slug,JSON.stringify(values));
   const canvas=document.createElement('canvas');canvas.width=recipe.width;canvas.height=recipe.height;
   const ctx=canvas.getContext('2d');
   if(!ctx)throw Error('Your browser could not open a drawing canvas.');
   const frame=ctx.createImageData(recipe.width,recipe.height);frame.data.set(rasterPixels(recipe));ctx.putImageData(frame,0,0);
   if(recipe.kind==='placeholder'&&recipe.label){
    ctx.font='600 '+Math.max(8,Math.floor(Math.min(recipe.width,recipe.height)/7))+'px system-ui,sans-serif';
    ctx.fillStyle='rgb('+recipe.foreground.join(' ')+')';
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(recipe.label,recipe.width/2,recipe.height/2,recipe.width*.88);
   }
   const url=canvas.toDataURL('image/png');
   if(!url.startsWith('data:image/png;base64,'))throw Error('Your browser could not export a PNG.');
   if(ticket===revision.current)setPack({width:recipe.width,height:recipe.height,url});
  }catch(e){setError(e instanceof Error?e.message:'Could not generate the image.');}
 }
 return <section className="b23-raster-workspace">
  <Link className="b23-raster-back" href="/utilities"><ArrowLeft aria-hidden size={16}/> All utilities</Link>
  <p className="b23-raster-kicker">Image design</p>
  <h1><StudioGlyph id={slug} size={36}/>{tool.title}</h1><p>{tool.description}</p>
  <p className="b23-raster-private"><LockKeyhole aria-hidden size={16}/> Runs on this device. No upload or sign-up.</p>
  <div className="b23-raster-layout">
   <form className="b23-raster-card" aria-busy={!ready} onSubmit={generate}>
    <h2>Set up your image</h2>
    <div className="b23-raster-fields">{field('width','Width (px)','numeric')}{field('height','Height (px)','numeric')}</div>
    {slug==='placeholder-image-maker'&&<>
     <div className="b23-raster-fields">{field('background','Background HEX','text',7)}{field('foreground','Label HEX','text',7)}</div>
     {field('label','Optional label','text',144)}
    </>}
    {slug==='seeded-noise-texture'&&<>
     <div className="b23-raster-fields">{field('seed','Seed','numeric')}{field('strength','Strength (%)','numeric')}</div>
     <label>Texture mode<select disabled={!ready} aria-label="Texture mode" value={values.mode} onChange={event=>update('mode',event.target.value)}><option>Opaque gray</option><option>Transparent black</option></select></label>
    </>}
    {slug==='mesh-gradient-image'&&<>
     {field('smoothness','Blend softness (0–50)','numeric')}
     <label>Color points<textarea disabled={!ready} aria-label="Color points" rows={5} spellCheck={false} maxLength={400} value={values.points} onChange={event=>update('points',event.target.value)}/></label>
     <small>Use one X Y #rrggbb point per line, with positions from 0 to 100 (left to right, top to bottom). Enter 2–8 points.</small>
    </>}
    <p className="b23-raster-note">Up to 2,048 px on either side and 1,048,576 pixels total.</p>
    <div className="b23-raster-actions"><button type="submit" disabled={!ready}>Generate PNG</button><button type="button" disabled={!ready} onClick={()=>{revision.current++;setValues(defaults());setPack(null);setError('');}}>Reset sample</button></div>
    {error&&<p role="alert">{error}</p>}
   </form>
   <div className="b23-raster-card b23-raster-preview">
    <h2>Preview</h2>
    {pack?<><div className="b23-raster-image"><BrowserImage loading="eager" src={pack.url} width={pack.width} height={pack.height} alt={tool.title+' preview'}/></div>
     <p role="status">{pack.width} × {pack.height} px · PNG ready</p><a className="b23-raster-download" href={pack.url} download={'pdf-studio-'+slug+'.png'}><Download aria-hidden size={18}/> Download PNG</a></>:<p role="status">Generate an image to see it here.</p>}
   </div>
  </div>
 </section>;
}
