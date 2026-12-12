import {encodeRgba} from './b35-raster-archive.ts';
import {jpegEncoding} from './image-declarations.ts';
import {openBoundedRgbPng} from './raster-b38.ts';

type Raster={width:number;height:number;data:Uint8Array|Uint8ClampedArray};
const luma=(r:number,g:number,b:number)=>Math.round((2126*r+7152*g+722*b)/10000);
const matte=(color:number,alpha:number,bg:number)=>Math.round((color*alpha+bg*(255-alpha))/255);

export function matteProof({width:w,height,data}:Raster,layout:string){
 if(layout!=='Side by side'&&layout!=='Stacked')throw Error('Choose a proof layout.');
 const side=layout==='Side by side',width=side?2*w+8:w,rows=side?height:2*height+8;
 const out=new Uint8Array(width*rows*4);out.fill(128);
 for(let i=3;i<out.length;i+=4)out[i]=255;
 for(let panel=0;panel<2;panel++)for(let y=0;y<height;y++)for(let x=0;x<w;x++){
  const src=4*(y*w+x),dst=4*((y+(!side&&panel?height+8:0))*width+x+(side&&panel?w+8:0));
  for(let c=0;c<3;c++)out[dst+c]=matte(data[src+c],data[src+3],panel?24:255);
 }
 return {width,height:rows,data:out};
}
export function binaryPbm({width,height,data}:Raster,threshold:number){
 if(!Number.isInteger(threshold)||threshold<1||threshold>255)throw Error('Enter a whole threshold from 1 to 255.');
 const header=new TextEncoder().encode('P4\n'+width+' '+height+'\n'),stride=Math.ceil(width/8);
 const bytes=new Uint8Array(header.length+stride*height);bytes.set(header);
 let dark=0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const p=4*(y*width+x),a=data[p+3];
  if(luma(matte(data[p],a,255),matte(data[p+1],a,255),matte(data[p+2],a,255))<threshold){
   bytes[header.length+y*stride+(x>>3)]|=128>>(x&7);dark++;
  }
 }
 return {bytes,dark};
}
export function seamStats({width,height,data}:Raster){
 if(width<9||height<9)throw Error('Use a JPEG at least 9 pixels on each side.');
 const Y=new Uint8Array(width*height);
 for(let i=0;i<Y.length;i++)Y[i]=luma(data[4*i],data[4*i+1],data[4*i+2]);
 const axis=(verticalSeams:boolean)=>{
  let boundary=0,inside=0,boundaryPairs=0,interiorPairs=0;
  const lines=verticalSeams?height:width,pixels=verticalSeams?width:height,step=verticalSeams?1:width;
  for(let line=0;line<lines;line++)for(let p=1;p<pixels;p++){
   // Only the immediately adjacent interior pairs are controls.
   const k=p%8;
   if(k!==0&&!(k===7&&p+1<pixels)&&!(k===1&&p>1))continue;
   const at=(verticalSeams?line*width:line)+p*step,d=Math.abs(Y[at]-Y[at-step]);
   if(k===0){boundary+=d;boundaryPairs++;}else{inside+=d;interiorPairs++;}
  }
  return {boundaryPairs,interiorPairs,boundaryMean:boundary/boundaryPairs,interiorMean:inside/interiorPairs};
 };
 return {width,height,verticalSeams:axis(true),horizontalSeams:axis(false)};
}
export async function jpegSeams(file:File){
 if(file.size>4*1024*1024)throw Error('Choose a JPEG up to 4 MiB.');
 const info=await jpegEncoding(file,{rejectApp1:true});
 if(info.precision!==8||info.width>1024||info.height>1024||info.width<9||info.height<9)
  throw Error('Use an 8-bit JPEG from 9 to 1,024 pixels per side.');
 const bitmap=await createImageBitmap(file,{imageOrientation:'none'});
 try{
  if(bitmap.width!==info.width||bitmap.height!==info.height)throw Error('Decoded JPEG dimensions do not match the stored frame.');
  const ctx=new OffscreenCanvas(bitmap.width,bitmap.height).getContext('2d',{willReadFrequently:true});
  if(!ctx)throw Error('This browser cannot measure decoded JPEGs.');
  ctx.drawImage(bitmap,0,0);
  const report=seamStats(ctx.getImageData(0,0,bitmap.width,bitmap.height));
  const v=report.verticalSeams,h=report.horizontalSeams;
  const summary='Vertical: '+v.boundaryMean.toFixed(2)+' grid / '+v.interiorMean.toFixed(2)+' nearby · Horizontal: '+h.boundaryMean.toFixed(2)+' grid / '+h.interiorMean.toFixed(2)+' nearby';
  const scope='Decoded brightness at the stored 8-pixel grid versus adjacent interior pairs. Image edges themselves can produce these results; not a compression quality score or proof of damage.';
  return {summary,filename:'pdf-studio-jpeg-grid-seams.json',download:new Blob([JSON.stringify({...report,scope},null,2)+'\n'],{type:'application/json'})};
 }finally{bitmap.close();}
}
export async function makeMatteProof(file:File,layout:string){
 const r=matteProof(await openBoundedRgbPng(file,true),layout);
 return {summary:r.width+' × '+r.height+' pixels · white '+(layout==='Stacked'?'above':'left')+' · charcoal '+(layout==='Stacked'?'below':'right'),
  filename:'pdf-studio-light-dark-proof.png',download:new Blob([(await encodeRgba(r.width,r.height,r.data)).slice()],{type:'image/png'})};
}
export async function makeBinaryPbm(file:File,threshold:number){
 const src=await openBoundedRgbPng(file,true),r=binaryPbm(src,threshold);
 return {summary:src.width+' × '+src.height+' pixels · '+r.dark+' black pixels · binary P4',
  filename:'pdf-studio-monochrome.pbm',download:new Blob([r.bytes],{type:'image/x-portable-bitmap'})};
}
