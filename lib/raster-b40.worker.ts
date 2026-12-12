import type {RasterB40Job} from './raster-b40-client';
import {makeSafeArea,makeFringe,makeIsoTile} from './raster-b40.ts';

self.onmessage=async({data}:MessageEvent<RasterB40Job>)=>{
 try{
  const {summary,filename,download}=await (data.kind==='proof'?makeSafeArea(data.file,data.left,data.top,data.right,data.bottom):
   data.kind==='fringe'?makeFringe(data.file,data.offset):makeIsoTile(data.file,data.width,data.orientation));
  const bytes=await download.arrayBuffer();
  self.postMessage({result:{summary,filename,bytes}},{transfer:[bytes]});
 }catch(error){
  self.postMessage({error:error instanceof Error?error.message:'The PNG could not be processed.'});
 }
};
