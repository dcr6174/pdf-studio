import {auditPngMetadata} from './png-metadata-audit.ts';
import {checkOpaqueBlack,checkScreenshotSize,redactionScanlines,type PixelRect} from './screenshot-redaction-core.ts';

const MAX_INPUT=12*1024*1024;
function canvasFor(width:number,height:number){
 const options={alpha:true,willReadFrequently:true};
 if(typeof OffscreenCanvas==='function'){
  const canvas=new OffscreenCanvas(width,height), context=canvas.getContext('2d',options);
  if(context)return {canvas,context};
 }
 if(typeof document==='undefined')throw Error('Background PNG processing is not supported.');
 const canvas=document.createElement('canvas');
 canvas.width=width;
 canvas.height=height;
 const context=canvas.getContext('2d',options) as CanvasRenderingContext2D|null;
 if(!context)throw Error('This browser could not draw the screenshot.');
 return {canvas,context};
}
function pngBlob(canvas:HTMLCanvasElement|OffscreenCanvas):Promise<Blob>{
 if('convertToBlob' in canvas)return canvas.convertToBlob({type:'image/png'});
 return new Promise((resolve,reject)=>canvas.toBlob(value=>{
  if(value)resolve(value);else reject(Error('This browser could not create the PNG.'));
 },'image/png'));
}
export type Screenshot={bitmap:ImageBitmap;width:number;height:number};
export async function openStillScreenshot(file:File,signal:AbortSignal):Promise<Screenshot>{
 if(!file.size||file.size>MAX_INPUT)throw Error('Choose one still PNG up to 12 MiB.');
 signal.throwIfAborted();
 const result=await auditPngMetadata(file);
 checkScreenshotSize(result.width,result.height);
 if(result.animationChunks)throw Error('Choose a still PNG, not an animated PNG.');
 if(result.trailingBytes)throw Error('The PNG has unexpected data after the end marker.');
 if(result.exifChunks)throw Error('This PNG contains EXIF metadata. Use a fresh screenshot to avoid an orientation mismatch.');
 signal.throwIfAborted();
 const bitmap=await createImageBitmap(file);
 if(signal.aborted){bitmap.close();signal.throwIfAborted();}
 if(bitmap.width!==result.width||bitmap.height!==result.height){bitmap.close();throw Error('The visible dimensions do not match the PNG header.');}
 return {bitmap,width:result.width,height:result.height};
}

export async function redactScreenshot(source:Screenshot,regions:readonly PixelRect[],signal:AbortSignal){
 signal.throwIfAborted();
 const {width,height,bitmap}=source;
 const {covered}=redactionScanlines(width,height,regions);
 const {canvas,context}=canvasFor(width,height);
 try{
  context.drawImage(bitmap,0,0);
  context.fillStyle='#000000';
  for(const r of regions) context.fillRect(r.left,r.top,r.right-r.left,r.bottom-r.top);
  const png=await pngBlob(canvas);
  signal.throwIfAborted();
  // Same existing strict container reader: no input chunks are copied.
  const doc=await auditPngMetadata(new File([png],'redacted.png',{type:'image/png'}));
  if(doc.width!==width||doc.height!==height||doc.textChunks||doc.exifChunks||doc.animationChunks||doc.trailingBytes){
   throw Error('The output could not be verified as a clean, still PNG. No file was downloaded.');
  }
  signal.throwIfAborted();
  const proof=await createImageBitmap(png);
  try{
   if(proof.width!==width||proof.height!==height)throw Error('The exported screenshot dimensions changed.');
   context.clearRect(0,0,width,height);
   context.drawImage(proof,0,0);
   const proved=checkOpaqueBlack(context.getImageData(0,0,width,height).data,width,height,regions);
   if(proved!==covered)throw Error('The selected-area check did not match.');
  }finally{proof.close();}
  signal.throwIfAborted();
  return {png,width,height,covered};
 }finally{canvas.width=0;canvas.height=0;}
}
