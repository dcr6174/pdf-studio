'use client';

import {useEffect,useRef,useState} from 'react';
import './raster-b36-region.css';

export function RasterB36Region({file,options,select}:{file:File;options:Record<string,string>;select:(x:number,y:number)=>void}){
 const img=useRef<HTMLImageElement>(null);
 const [loaded,setLoaded]=useState<{file:File;w:number;h:number}|null>(null);
 useEffect(()=>{
  const node=img.current;
  if(!node||!file.size||file.size>4*1024*1024)return;
  let live=true,url='';
  void import('@/lib/png-metadata-audit').then(async({auditPngMetadata})=>{
   const meta=await auditPngMetadata(file);
   if(!live||meta.width>1024||meta.height>1024||meta.animationChunks||meta.trailingBytes)return;
   url=URL.createObjectURL(file);node.src=url;
  }).catch(()=>{ /* Invalid input is reported by the repair action. */ });
  return ()=>{live=false;node.removeAttribute('src');if(url)URL.revokeObjectURL(url);};
 },[file]);
 const size=loaded?.file===file?loaded:null;
 const x=Number(options.repairX),y=Number(options.repairY),w=Number(options.repairW),h=Number(options.repairH);
 const valid=size&&[x,y,w,h].every(Number.isInteger)&&x>=1&&y>=1&&w>=1&&h>=1&&x+w<size.w&&y+h<size.h;
 return <div className="raster-b36-selection">
  <p id="raster-b36-region-instructions">Tap the mark to center the selection, or enter the rectangle coordinates below.</p>
  <button type="button" className="raster-b36-preview" aria-label="Center repair region on image" aria-describedby="raster-b36-region-instructions"
    disabled={!size||!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w+2>size.w||h+2>size.h}
    onClick={e=>{
     if(!size)return;
     const b=e.currentTarget.getBoundingClientRect();
     const px=e.detail?Math.floor((e.clientX-b.left)*size.w/b.width):Math.floor(size.w/2);
     const py=e.detail?Math.floor((e.clientY-b.top)*size.h/b.height):Math.floor(size.h/2);
     select(Math.max(1,Math.min(size.w-w-1,px-Math.floor(w/2))),Math.max(1,Math.min(size.h-h-1,py-Math.floor(h/2))));
    }}>
    {/* eslint-disable-next-line @next/next/no-img-element -- Private, verified PNG blob, never passed to a server optimizer. */}
    <img ref={img} alt="" onLoad={e=>setLoaded({file,w:e.currentTarget.naturalWidth,h:e.currentTarget.naturalHeight})}/>
    {valid&&<span className="raster-b36-box" aria-hidden="true" style={{left:x*100/size.w+'%',top:y*100/size.h+'%',width:w*100/size.w+'%',height:h*100/size.h+'%'}}/>}
  </button>
 </div>;
}
