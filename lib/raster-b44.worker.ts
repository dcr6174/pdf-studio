import {extractJpegProfile,pgmToPng,pngFocusBand} from './raster-b44.ts';
import type {RasterB44Job} from './raster-b44-client.ts';
self.onmessage=async({data}:{data:RasterB44Job})=>{
 try{
  const job=data.kind==='focus'?pngFocusBand(data.file,data.axis,data.first,data.last,data.feather,data.radius):
   data.kind==='icc'?extractJpegProfile(data.file):pgmToPng(data.file);
  const {summary,filename,download}=await job;
  const bytes=await download.arrayBuffer();
  self.postMessage({result:{summary,filename,mime:download.type,bytes}},{transfer:[bytes]});
 }catch(error){self.postMessage({error:error instanceof Error?error.message:'The image could not be processed.'});}
};
