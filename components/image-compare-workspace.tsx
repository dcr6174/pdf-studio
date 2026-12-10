'use client';
import {useEffect,useRef,useState} from 'react';
import {imageCompareGuides,imageCompareSampleRoot} from '@/lib/image-compare-info';
import {buildDifference,canvas2d,openComparisonImage} from '@/lib/image-compare';
type Picture={bitmap:ImageBitmap;label:string};
type Mask=ReturnType<typeof buildDifference>;

export function ImageCompareWorkspace(){
 const sources=useRef<[Picture|null,Picture|null]>([null,null]);
 const version=useRef(0),preview=useRef<HTMLCanvasElement>(null),diffPreview=useRef<HTMLCanvasElement>(null);
 const [photos,setPhotos]=useState<[Picture|null,Picture|null]>([null,null]);
 const [divider,setDivider]=useState(50);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [difference,setDifference]=useState<Mask|null>(null);
 const [old,current]=photos;
 const same=Boolean(old&&current&&old.bitmap.width===current.bitmap.width&&old.bitmap.height===current.bitmap.height);
 useEffect(()=>()=>{version.current++;sources.current.forEach(p=>p?.bitmap.close());},[]);
 useEffect(()=>{
  if(!old||!current||!preview.current)return;
  const canvas=preview.current;
  const width=Math.max(old.bitmap.width,current.bitmap.width),height=Math.max(old.bitmap.height,current.bitmap.height);
  const scale=Math.min(1,960/Math.max(width,height));
  const w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale));
  if(canvas.width!==w)canvas.width=w;
  if(canvas.height!==h)canvas.height=h;
  const ctx=canvas2d(canvas);ctx.clearRect(0,0,w,h);
  const midpoint=Math.round(canvas.width*divider/100);
  for(const [picture,start,end] of [[old,0,midpoint],[current,midpoint,canvas.width]] as const){
   ctx.save();ctx.beginPath();ctx.rect(start,0,end-start,canvas.height);ctx.clip();
   ctx.drawImage(picture.bitmap,(canvas.width-picture.bitmap.width*scale)/2,(canvas.height-picture.bitmap.height*scale)/2,picture.bitmap.width*scale,picture.bitmap.height*scale);ctx.restore();
  }
 },[old,current,divider]);
 useEffect(()=>{
  if(!difference||!diffPreview.current)return;
  const target=diffPreview.current,src=difference.canvas;
  const scale=Math.min(1,960/Math.max(src.width,src.height));
  target.width=Math.max(1,Math.round(src.width*scale));target.height=Math.max(1,Math.round(src.height*scale));
  canvas2d(target).drawImage(src,0,0,target.width,target.height);
 },[difference]);
 const show=(err:unknown)=>setError(err instanceof Error?err.message:'Could not open this image.');
 function replace(index:0|1,picture:Picture|null){
  const next:[Picture|null,Picture|null]=[...sources.current];
  next[index]?.bitmap.close();next[index]=picture;
  sources.current=next;setPhotos(next);
 }
 async function select(index:0|1,file:File){
  const revision=++version.current;
  setDifference(null);setBusy(true);setError('');replace(index,null);
  try{
   const bitmap=await openComparisonImage(file);
   if(revision!==version.current){bitmap.close();return;}
   replace(index,{bitmap,label:file.name});
  }catch(err){if(revision===version.current)show(err);}
  finally{if(revision===version.current)setBusy(false);}
 }
 async function loadExample(g:typeof imageCompareGuides[number]){
  const revision=++version.current;
  setDifference(null);setBusy(true);setError('');setDivider(50);
  const open:Picture[]=[];
  try{
   for(const name of [g.before,g.after]){
    const response=await fetch(imageCompareSampleRoot+name,{credentials:'same-origin'});
    if(!response.ok)throw Error('The sample could not load. Try choosing two images from this device.');
    open.push({label:name,bitmap:await openComparisonImage(await response.blob())});
   }
   if(revision!==version.current)return;
   replace(0,open.shift()!);replace(1,open.shift()!);
  }catch(err){if(revision===version.current)show(err);}
  finally{open.forEach(p=>p.bitmap.close());if(revision===version.current)setBusy(false);}
 }
 function makeMap(){
  if(!old||!current||!same)return;
  setError('');
  try{setDifference(buildDifference(old.bitmap,current.bitmap));}
  catch(err){show(err);}
 }
 async function saveMap(){
  if(!difference||busy)return;
  setBusy(true);setError('');
  try{
   const blob=await new Promise<Blob|null>(resolve=>difference.canvas.toBlob(resolve,'image/png'));
   if(!blob)throw Error('The PNG could not be saved.');
   const url=URL.createObjectURL(blob),anchor=document.createElement('a');
   anchor.href=url;anchor.download='pdf-studio-image-difference.png';document.body.appendChild(anchor);anchor.click();anchor.remove();
   window.setTimeout(()=>URL.revokeObjectURL(url),5000);
  }catch(err){show(err);}
  finally{setBusy(false);}
 }
 return <section className="ic-card" aria-labelledby="ic-action">
  <h2 id="ic-action">Choose two still images</h2>
  <div className="ic-pair">{([0,1] as const).map(i=><div key={i} className="ic-file">
   <label>{i===0?'Before':'After'}<input type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" disabled={busy} onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void select(i,file);}}/></label>
   {photos[i]&&<p>{photos[i].label} <span>{photos[i].bitmap.width} × {photos[i].bitmap.height} px</span></p>}
  </div>)}</div>
  <div className="ic-buttons">{imageCompareGuides.map(g=><button key={g.slug} type="button" disabled={busy} onClick={()=>void loadExample(g)}>Try {g.label.toLowerCase()} example</button>)}{(old||current)&&<button type="button" disabled={busy} onClick={()=>{replace(0,null);replace(1,null);setDifference(null);setError('');}}>Clear images</button>}</div>
  <p role="alert" className="ic-message">{error}</p>
  {old&&current&&<>
   <div className="ic-labels"><span>Before · left</span><span>After · right</span></div>
   <div className="ic-stage"><canvas ref={preview} role="img" aria-label="Before and after image comparison"/>{divider>0&&divider<100&&<i aria-hidden="true" style={{left:divider+'%'}}/>}</div>
   <label className="ic-slider">Reveal before image: {divider}%<input aria-label="Reveal before image" type="range" min="0" max="100" value={divider} onChange={e=>setDivider(Number(e.target.value))}/></label>
   <p>{same?'Use a pixel map to find changes at the original dimensions.':'These sizes differ. The slider centers each image at the same scale; matching dimensions are needed for a pixel map.'}</p>
   {same&&<button type="button" disabled={busy} onClick={makeMap}>Make pixel map</button>}
  </>}
  {difference&&<div className="ic-result"><h3>Pixel map</h3><p role="status">{difference.count.toLocaleString('en-US')} of {difference.total.toLocaleString('en-US')} pixels changed ({(difference.count/difference.total*100).toFixed(2)}%).</p>
   <div className="ic-stage"><canvas ref={diffPreview} role="img" aria-label="Change mask, magenta pixels mark differences"/></div>
   <p>Magenta means changed; transparent means unchanged.</p><button type="button" disabled={busy} onClick={()=>void saveMap()}>Download difference PNG</button></div>}
 </section>;
}
