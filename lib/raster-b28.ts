import {auditPngMetadata} from './png-metadata-audit.ts';

const edgeLimit=2048, pixelLimit=1_048_576, fileLimit=4*1024*1024;
const dimensionHint='Use at most 2,048 pixels per side and 1,048,576 pixels total.';
type Raster={width:number;height:number;data:Uint8ClampedArray};
type Insets={left:number;right:number;top:number;bottom:number};
function checkDimensions(width:number,height:number){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>edgeLimit||height>edgeLimit||width*height>pixelLimit)throw Error(dimensionHint);
}
function checkRaster(r:Raster){
 checkDimensions(r.width,r.height);
 if(r.data.length!==r.width*r.height*4)throw Error('The pixel buffer does not match its dimensions.');
}
function axis(source:number,target:number,first:number,last:number){
 if(!Number.isInteger(first)||!Number.isInteger(last)||first<0||last<0||first+last>=Math.min(source,target))
  throw Error('Leave at least one center pixel between opposing borders in both the source and the output.');
 return Uint16Array.from({length:target},(_,i)=>i<first?i:i>=target-last?source-(target-i):first+Math.floor((i-first)*(source-first-last)/(target-first-last)));
}
export function nineSliceResize(src:Raster,width:number,height:number,insets:Insets):Raster{
 checkRaster(src);checkDimensions(width,height);
 const xs=axis(src.width,width,insets.left,insets.right),ys=axis(src.height,height,insets.top,insets.bottom);
 const data=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const a=(ys[y]*src.width+xs[x])*4,b=(y*width+x)*4;
  data[b]=src.data[a];data[b+1]=src.data[a+1];data[b+2]=src.data[a+2];data[b+3]=src.data[a+3];
 }
 return {width,height,data};
}

export function alphaSilhouette(src:Raster,minimum:number){
 checkRaster(src);
 if(!Number.isInteger(minimum)||minimum<1||minimum>255)throw Error('Choose a whole minimum alpha from 1 to 255.');
 const {width,height,data}=src, rectangles:string[]=[];
 let visible=0;
 for(let y=0;y<height;y++){
  let x=0;
  while(x<width){
   if(data[(y*width+x)*4+3]<minimum){x++;continue;}
   const start=x++;
   while(x<width&&data[(y*width+x)*4+3]>=minimum)x++;
   const span=x-start;
   if(rectangles.length>=16384)throw Error('This silhouette is too detailed. Use a simpler shape or adjust the minimum alpha.');
   visible+=span;
   rectangles.push('M'+start+' '+y+'h'+span+'v1h-'+span+'z');
  }
 }
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'"><path fill="#000000" d="'+rectangles.join('')+'"/></svg>';
 return {svg,visible,runs:rectangles.length};
}

export function rgbMaskPack(red:Raster,green:Raster,blue:Raster):Raster{
 const {width,height}=red;
 const sources=[red,green,blue];
 sources.forEach(r=>{
  checkRaster(r);
  if(r.width!==width||r.height!==height)throw Error('All three masks must have exactly the same width and height.');
 });
 const data=new Uint8ClampedArray(red.data.length);
 for(let i=0;i<data.length;i+=4){
  for(let c=0;c<3;c++){
   const src=sources[c].data;
   if(src[i+3]!==255||src[i]!==src[i+1]||src[i]!==src[i+2])throw Error(['Red','Green','Blue'][c]+' mask must be opaque grayscale.');
   data[i+c]=src[i];
  }
  data[i+3]=255;
 }
 return {width,height,data};
}
export async function openStillPng(file:File,maxSide=edgeLimit,maxPixels=pixelLimit):Promise<Raster>{
 if(file.size>fileLimit)throw Error('Choose still PNG files up to 4 MiB each.');
 const meta=await auditPngMetadata(file);
 const {width,height,trailingBytes,animationChunks,exifChunks}=meta;
 checkDimensions(width,height);
 if(width>maxSide||height>maxSide||width*height>maxPixels)throw Error('Use at most '+maxSide.toLocaleString()+' pixels per side and '+maxPixels.toLocaleString()+' pixels total for this tool.');
 if(trailingBytes||animationChunks||exifChunks)throw Error('Choose a still PNG without EXIF, animation or appended bytes.');
 let bitmap:ImageBitmap;
 try{bitmap=await createImageBitmap(file);}catch{throw Error('This PNG could not be decoded.');}
 const canvas=document.createElement('canvas');
 try{
  if(bitmap.width!==width||bitmap.height!==height)throw Error('The decoded dimensions do not match the stored PNG size.');
  canvas.width=width;canvas.height=height;
  const context=canvas.getContext('2d',{willReadFrequently:true});
  if(!context)throw Error('This browser does not provide a local canvas.');
  context.drawImage(bitmap,0,0);
  return {width,height,data:context.getImageData(0,0,width,height).data};
 }finally{bitmap.close();canvas.width=0;}
}
export async function encodePng({width,height,data}:Raster){
 const canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=height;
 try{
  const context=canvas.getContext('2d');
  if(!context)throw Error('This browser does not provide a local canvas.');
  const pixels=context.createImageData(width,height);pixels.data.set(data);context.putImageData(pixels,0,0);
  return await new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob&&blob.type==='image/png'?resolve(blob):reject(Error('Could not encode the resulting PNG.')),'image/png'));
 }finally{canvas.width=0;}
}
export async function makeNineSlice(file:File,width:number,height:number,insets:Insets){
 const src=await openStillPng(file), output=nineSliceResize(src,width,height,insets);
 return {summary:src.width+' × '+src.height+' → '+width+' × '+height+' pixels · corner pixels stay at original size.',download:await encodePng(output),filename:'pdf-studio-png-nine-slice-resize.png'};
}
export async function makeAlphaSilhouette(file:File,minimum:number){
 const src=await openStillPng(file), result=alphaSilhouette(src,minimum);
 return {summary:src.width+' × '+src.height+' view box · '+result.visible+' filled '+(result.visible===1?'pixel':'pixels')+' · '+result.runs+' horizontal '+(result.runs===1?'run':'runs')+'.',download:new Blob([result.svg],{type:'image/svg+xml'}),filename:'pdf-studio-png-alpha-silhouette.svg'};
}
export async function makeRgbMaskPack(files:File[]){
 if(files.length!==3)throw Error('Choose one opaque grayscale PNG for each of red, green and blue.');
 const red=await openStillPng(files[0]),green=await openStillPng(files[1]),blue=await openStillPng(files[2]);
 const output=rgbMaskPack(red,green,blue);
 return {summary:output.width+' × '+output.height+' pixels · three masks packed into red, green and blue.',download:await encodePng(output),filename:'pdf-studio-png-rgb-mask-pack.png'};
}
