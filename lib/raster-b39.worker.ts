import type {RasterB39Job} from './raster-b39-client';
import {makeSkeleton,makeTwirl,makeDepthFog} from './raster-b39.ts';

self.onmessage=async({data}:MessageEvent<RasterB39Job>)=>{
 try{
  const {summary,filename,download}=await (
   data.kind==='skeleton'?makeSkeleton(data.file,data.threshold):
   data.kind==='twirl'?makeTwirl(data.file,data.x,data.y,data.radius,data.angle):makeDepthFog(data.file,data.depth,data.color,data.strength,data.far));
  const bytes=await download.arrayBuffer();
  self.postMessage({result:{summary,filename,bytes}}, {transfer:[bytes]});
 }catch(error){
  self.postMessage({error:error instanceof Error?error.message:'The PNG could not be processed.'});
 }
};
