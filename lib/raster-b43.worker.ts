import {jpegSeams,makeBinaryPbm,makeMatteProof} from './raster-b43.ts';
import type {RasterB43Job} from './raster-b43-client.ts';
self.onmessage=async({data}:{data:RasterB43Job})=>{
 try{
  const {summary,filename,download}=await (data.kind==='jpeg'?jpegSeams(data.file):data.kind==='proof'?makeMatteProof(data.file,data.layout):makeBinaryPbm(data.file,data.threshold));
  const bytes=await download.arrayBuffer();
  self.postMessage({result:{summary,filename,mime:download.type,bytes}},{transfer:[bytes]});
 }catch(error){self.postMessage({error:error instanceof Error?error.message:'The image could not be processed.'});}
};
