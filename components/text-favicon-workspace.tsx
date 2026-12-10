'use client';
import {useEffect,useRef,useState} from 'react';
import {textFaviconGuides} from '@/lib/text-favicon-guides';
import {faviconSizes,makeFaviconIco,renderFavicon,validateFaviconStyle,type FaviconStyle} from '@/lib/text-favicon';

const initial:FaviconStyle={glyph:'PS',ink:'#ffffff',back:'#5132a8',shape:'rounded'};
const previewSizes=[16,32,128] as const;
const encode=(canvas:HTMLCanvasElement)=>new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('The browser could not encode a PNG.')),'image/png'));
function Preview({style,size}:{style:FaviconStyle;size:number}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const canvas=ref.current;
  if(!canvas)return;
  try{renderFavicon(canvas,size,style);}catch{canvas.width=size;canvas.height=size;}
 },[style,size]);
 return <figure><canvas ref={ref} width={size} height={size} role="img" aria-label={size+' pixel favicon preview'}/><figcaption>{size} px</figcaption></figure>;
}

export function TextFaviconWorkspace(){
 const [style,setStyle]=useState(initial);
 const [running,setRunning]=useState(false);
 const [notice,setNotice]=useState('');
 let validation='';
 try{validateFaviconStyle(style);}catch(err){validation=err instanceof Error?err.message:'Enter an icon label.';}
 function patch(p:Partial<FaviconStyle>){setStyle(previous=>({...previous,...p}));setNotice('');}
 async function download(size:'ico'|32|256){
  if(running || validation)return;
  setRunning(true);setNotice('');
  try{
   const saved=validateFaviconStyle(style);
   const canvas=document.createElement('canvas');
   const png=async (s:number)=>{renderFavicon(canvas,s,saved);return encode(canvas);};
   let blob:Blob;
   if(size==='ico'){
    const images:Uint8Array[]=[];
    for(const s of faviconSizes)images.push(new Uint8Array(await (await png(s)).arrayBuffer()));
    blob=new Blob([makeFaviconIco(images)],{type:'image/x-icon'});
   }else blob=await png(size);
   const url=URL.createObjectURL(blob);
   const anchor=document.createElement('a');
   anchor.download=size==='ico'?'pdf-studio-favicon.ico':`pdf-studio-favicon-${size}.png`;
   anchor.href=url;
   document.body.appendChild(anchor);
   anchor.click();
   anchor.remove();
   window.setTimeout(()=>URL.revokeObjectURL(url),5000);
   setNotice('Download started.');
  }catch(err){setNotice(err instanceof Error?err.message:'The icon could not be saved.');}
  finally{setRunning(false);}
 }
 return <section className="tfav-card" aria-labelledby="tfav-action">
  <h2 id="tfav-action">Design your icon</h2>
  <div className="tfav-samples" aria-label="Examples">
   {textFaviconGuides.map(g=><button type="button" key={g.slug} onClick={()=>patch({glyph:g.glyph,back:g.back,ink:g.ink,shape:g.shape})} disabled={running}>Try {g.glyph} example</button>)}
  </div>
  <div className="tfav-board">
   <fieldset disabled={running}>
    <label>Initials or emoji<input type="text" value={style.glyph} onChange={e=>patch({glyph:e.target.value})} spellCheck={false} maxLength={32} aria-describedby="tfav-limit" aria-invalid={Boolean(validation)}/></label>
    <p id="tfav-limit">Use one or two letters, numbers or emoji. Emoji artwork depends on your device.</p>
    <div className="tfav-colors">
     <label>Background<input type="color" value={style.back} onChange={e=>patch({back:e.target.value})}/></label>
     <label>Letter color<input type="color" value={style.ink} onChange={e=>patch({ink:e.target.value})}/></label>
    </div>
    <label>Shape<select value={style.shape} onChange={e=>patch({shape:e.target.value as FaviconStyle['shape']})}><option value="rounded">Rounded square</option><option value="square">Square</option><option value="circle">Circle</option></select></label>
   </fieldset>
   <div className="tfav-preview" aria-label="Icon previews">{previewSizes.map(size=><Preview key={size} size={size} style={style}/>)}</div>
  </div>
  <div className="tfav-downloads">
   <button type="button" className="tfav-primary" disabled={running||Boolean(validation)} onClick={()=>void download('ico')}>Download ICO</button>
   <button type="button" disabled={running||Boolean(validation)} onClick={()=>void download(32)}>Download 32 px PNG</button>
   <button type="button" disabled={running||Boolean(validation)} onClick={()=>void download(256)}>Download 256 px PNG</button>
  </div>
  <p className="tfav-message" role="status">{validation||notice}</p>
 </section>;
}
