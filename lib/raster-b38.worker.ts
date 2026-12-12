import type {RasterB38Job} from './raster-b38-client';
import {makeDistance,makePalette,makeWidth} from './raster-b38.ts';

self.onmessage=async({data}:MessageEvent<RasterB38Job>)=>{
 try{
  const {summary,filename,download}=await (
   data.kind==='distance'?makeDistance(data.file,data.threshold,data.radius):
   data.kind==='palette'?makePalette(data.file,data.colors):makeWidth(data.file,data.columns));
  const bytes=await download.arrayBuffer();
  self.postMessage({result:{summary,filename,bytes}}, {transfer:[bytes]});
 }catch(error){
  self.postMessage({error:error instanceof Error?error.message:'The PNG could not be processed.'});
 }
};
