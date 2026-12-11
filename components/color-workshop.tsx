'use client';

import {useEffect,useMemo,useRef,useState,useSyncExternalStore} from 'react';
import {colorHarmony,imageSwatches,paletteCss,schemes,type Scheme,type Swatch} from '@/lib/color-workshop';
import {canvas2d,openComparisonImage} from '@/lib/image-compare';
import {colorWorkshopGuides} from '@/lib/color-workshop-info';

const subscribe=()=>()=>{};
const browserReady=()=>true,serverReady=()=>false;

function PaletteResult({swatches}:{swatches:Swatch[]}){
 const ready=useSyncExternalStore(subscribe,browserReady,serverReady);
 function save(){
  const url=URL.createObjectURL(new Blob([paletteCss(swatches)],{type:'text/css;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;link.download='pdf-studio-palette.css';document.body.appendChild(link);link.click();link.remove();
  window.setTimeout(()=>URL.revokeObjectURL(url),5000);
 }
 return <div className="cw-palette"><h3>Palette</h3><ul>{swatches.map((swatch,i)=><li key={i}>
  <span className="cw-chip" style={{backgroundColor:swatch.hex}} aria-hidden="true"/>
  <span>{swatch.label}</span><code>{swatch.hex}</code>{swatch.share!==undefined&&<small>{Number(swatch.share.toFixed(1))}% of sampled visible pixels</small>}
 </li>)}</ul>
 <button type="button" disabled={!ready} onClick={save}>Download CSS variables</button>
 <details><summary>See CSS</summary><pre>{paletteCss(swatches)}</pre></details>
 </div>;
}
export function ImagePaletteWorkspace(){
 const ready=useSyncExternalStore(subscribe,browserReady,serverReady);
 const [pixels,setPixels]=useState<Uint8ClampedArray|null>(null);
 const [limit,setLimit]=useState(5),[label,setLabel]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const version=useRef(0);
 useEffect(()=>()=>{version.current++;},[]);
 const result=useMemo(()=>{
  if(!pixels)return null;
  try{return {swatches:imageSwatches(pixels,limit),error:''};}
  catch(e){return {swatches:null,error:e instanceof Error?e.message:'No visible colors found.'};}
 },[pixels,limit]);
 async function read(load:()=>Promise<Blob>,name:string){
  const revision=++version.current;
  setBusy(true);setLabel('');setPixels(null);setError('');
  try{
   const file=await load();if(revision!==version.current)return;
   const bitmap=await openComparisonImage(file);
   try{
    if(revision!==version.current)return;
    const canvas=document.createElement('canvas'),scale=Math.min(1,256/Math.max(bitmap.width,bitmap.height));
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const ctx=canvas2d(canvas,true);ctx.imageSmoothingEnabled=false;
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    setPixels(ctx.getImageData(0,0,canvas.width,canvas.height).data);setLabel(name);
   }finally{bitmap.close();}
  }catch(e){if(revision===version.current)setError(e instanceof Error&&!(e instanceof DOMException)?e.message:'The browser could not decode this image.');}
  finally{if(revision===version.current)setBusy(false);}
 }
 return <section className="cw-card" aria-labelledby="cw-action">
  <h2 id="cw-action">Find colors in an image</h2>
  <div className="cw-controls"><label>Still JPG or PNG<input type="file" accept="image/jpeg,image/png,.jpg,.jpeg,.png" disabled={!ready||busy} onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void read(()=>Promise.resolve(file),file.name);}}/></label>
  <label>Maximum swatches<select aria-label="Maximum swatches" disabled={!ready} value={limit} onChange={e=>setLimit(Number(e.target.value))}><option>3</option><option>5</option><option>8</option></select></label></div>
  <div className="cw-buttons">
  {colorWorkshopGuides.filter(g=>'sampleAsset' in g).map(g=><button key={g.slug} type="button" disabled={!ready||busy} onClick={()=>void read(async()=>{
   const response=await fetch(g.sampleAsset!,{credentials:'same-origin'});
   if(!response.ok)throw Error('Could not load this sample. Try choosing a file.');
   return response.blob();
  },g.title)}>{g.slug.includes('banner')?'Try banner sample':'Try icon sample'}</button>)}
  {pixels&&<button type="button" onClick={()=>{version.current++;setPixels(null);setLabel('');setError('');}}>Clear image</button>}
  </div>
  <p role="status">{busy?'Reading image on this device…':label}</p>
  {(error||result?.error)&&<p role="alert">{error||result?.error}</p>}
  {result?.swatches&&<PaletteResult swatches={result.swatches}/>}
 </section>;
}

export function ColorHarmonyWorkspace(){
 const ready=useSyncExternalStore(subscribe,browserReady,serverReady);
 const [base,setBase]=useState('#336699'),[scheme,setScheme]=useState<Scheme>('Analogous'),[result,setResult]=useState<Swatch[]>(()=>colorHarmony('#336699','Analogous')),[error,setError]=useState('');
 return <section className="cw-card" aria-labelledby="cw-action">
  <h2 id="cw-action">Build a hue scheme</h2>
  <form onSubmit={e=>{e.preventDefault();try{setResult(colorHarmony(base,scheme));setError('');}catch(err){setResult([]);setError(err instanceof Error?err.message:'Check the base color.');}}}>
  <div className="cw-controls"><label>Base HEX color<input disabled={!ready} value={base} maxLength={16} onChange={e=>{setBase(e.target.value);setResult([]);setError('');}} autoComplete="off" spellCheck={false}/></label>
   <label>Harmony<select aria-label="Harmony" disabled={!ready} value={scheme} onChange={e=>{setScheme(e.target.value as Scheme);setResult([]);setError('');}}>{schemes.map(s=><option key={s}>{s}</option>)}</select></label></div>
  <button type="submit" disabled={!ready}>Build palette</button>
  </form>
  <div role="status">{result.length>0?result.length+' colors ready.':''}</div>
  {error&&<p role="alert">{error}</p>}
  {result.length>0&&<PaletteResult swatches={result}/>}
 </section>;
}
