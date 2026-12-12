import {makeEdgeUpscale,makeContrast} from './raster-b42.ts';
import type {RasterB42Job} from './raster-b42-client.ts';
self.onmessage=async({data}:{data:RasterB42Job})=>{
 try{
  const {summary,filename,download}=await (data.kind==='upscale'?makeEdgeUpscale(data.file):makeContrast(data.file,data.radius));
  const bytes=await download.arrayBuffer();
  self.postMessage({result:{summary,filename,mime:'image/png',bytes}},{transfer:[bytes]});
 }catch(error){self.postMessage({error:error instanceof Error?error.message:'The image could not be processed.'});}
};
