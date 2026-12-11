import {auditPngMetadata} from './png-metadata-audit.ts';

const maxPixels=4_194_304;
function surface(width:number,height:number){
 const canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=height;
 const context=canvas.getContext('2d',{willReadFrequently:true});
 if(!context)throw Error('This browser does not provide a local canvas.');
 return {canvas,context};
}
async function decode(file:File,limit=maxPixels){
 if(file.size>8*1024*1024)throw Error('Choose a PNG up to 8 MiB.');
 const {width,height,trailingBytes,animationChunks,exifChunks}=await auditPngMetadata(file);
 if(width<1||height<1||width>4096||height>4096||width*height>limit||trailingBytes||animationChunks||exifChunks)
  throw Error('Choose a still PNG without EXIF or appended bytes, with at most '+limit.toLocaleString('en-US')+' pixels and 4,096 pixels per side.');
 let bitmap:ImageBitmap;
 try{bitmap=await createImageBitmap(file);}catch{throw Error('This PNG could not be decoded.');}
 try{
  if(bitmap.width!==width||bitmap.height!==height)throw Error('The decoded dimensions do not match the stored PNG size.');
  const {canvas,context}=surface(width,height);
  context.drawImage(bitmap,0,0);
  const pixels=context.getImageData(0,0,width,height);
  canvas.width=0;
  return pixels;
 }finally{bitmap.close();}
}
async function png(pixels:ImageData){
 const {canvas,context}=surface(pixels.width,pixels.height);
 context.putImageData(pixels,0,0);
 try{return await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b&&b.type==='image/png'?resolve(b):reject(Error('Could not encode the resulting PNG.')),'image/png'));}
 finally{canvas.width=0;}
}

export function maskPixels(base:Uint8ClampedArray,mask:Uint8ClampedArray){
 if(base.length!==mask.length||base.length%4)throw Error('The source and mask must have the same pixel dimensions.');
 let changed=0;
 for(let i=0;i<base.length;i+=4){
  if(mask[i+3]!==255||mask[i]!==mask[i+1]||mask[i]!==mask[i+2])throw Error('Use an opaque grayscale mask: black, white or neutral gray, with no transparency.');
  const alpha=Math.round(base[i+3]*mask[i]/255);
  if(alpha!==base[i+3])changed++;
  base[i+3]=alpha;
 }
 return changed;
}
export async function applyRasterMask(baseFile:File,maskFile:File){
 const base=await decode(baseFile),mask=await decode(maskFile);
 if(base.width!==mask.width||base.height!==mask.height)throw Error('The source and mask must have the same pixel dimensions.');
 const changed=maskPixels(base.data,mask.data);
 return {summary:base.width+' × '+base.height+' pixels · '+changed+' alpha values changed',download:await png(base),filename:'pdf-studio-opacity-mask.png'};
}
export function mirrorPixels(input:Uint8ClampedArray,w:number,h:number){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>2048||h>2048||w*h>maxPixels/4||input.length!==w*h*4)
  throw Error('Use up to 2,048 pixels per side and 1,048,576 source pixels for this 2 × 2 repeat.');
 const output=new Uint8ClampedArray(w*h*16);
 for(let y=0;y<h*2;y++)for(let x=0;x<w*2;x++){
  const sx=x<w?x:2*w-1-x,sy=y<h?y:2*h-1-y;
  const from=(sx+sy*w)*4,to=(x+y*w*2)*4;
  for(let k=0;k<4;k++)output[to+k]=input[from+k];
 }
 return output;
}
export async function makeMirrorTile(file:File){
 const input=await decode(file,maxPixels/4);
 const output=mirrorPixels(input.data,input.width,input.height);
 const image=new ImageData(output,input.width*2,input.height*2);
 return {summary:input.width+' × '+input.height+' → '+image.width+' × '+image.height+' pixels · four reflected copies',download:await png(image),filename:'pdf-studio-mirror-tile.png'};
}

export function brightnessStats(data:Uint8ClampedArray,matte:0|255){
 if(!data.length||data.length%4)throw Error('No pixels were available.');
 const histogram=Array<number>(256).fill(0);
 const mix=(n:number,a:number)=>Math.round((n*a+matte*(255-a))/255);
 let total=0;
 for(let i=0;i<data.length;i+=4){
  const a=data[i+3],r=mix(data[i],a),g=mix(data[i+1],a),b=mix(data[i+2],a);
  const value=Math.round((2126*r+7152*g+722*b)/10000);
  histogram[value]++;total+=value;
 }
 const pixels=data.length/4;
 return {pixels,mean:Number((total/pixels).toFixed(2)),blackPixels:histogram[0],whitePixels:histogram[255],histogram};
}
export async function auditRasterBrightness(file:File,matte:0|255){
 const image=await decode(file);
 const values=brightnessStats(image.data,matte);
 const json=JSON.stringify({width:image.width,height:image.height,matte:matte?'white':'black',...values},null,2)+'\n';
 return {summary:values.pixels+' pixels · mean brightness '+values.mean+' · '+values.blackPixels+' black-bin · '+values.whitePixels+' white-bin\n\n'+json,download:new Blob([json],{type:'application/json'}),filename:'pdf-studio-brightness-histogram.json'};
}
