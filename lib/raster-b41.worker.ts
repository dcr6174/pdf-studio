import type {RasterB41Job} from './raster-b41-client';
import {makeIsolate,makeRing,photoAttachmentCheck} from './raster-b41.ts';

self.onmessage=async({data}:MessageEvent<RasterB41Job>)=>{
 try{
  if(data.kind==='photo'){
   const result=await photoAttachmentCheck(data.files,data.format,data.width,data.height,data.ceiling);
   const rows=result.entries.map(row=>'File '+row.fileNumber+' · '+(row.format??'Unsupported')+(row.width?' · '+row.width+' × '+row.height+' px':'')+' · '+row.bytes+' bytes · '+(row.issues.join('; ')||'Matches'));
   const bytes=new TextEncoder().encode(JSON.stringify(result,null,2)+'\n').buffer;
   self.postMessage({result:{summary:result.matched+' of '+result.entries.length+' files match the entered rules. Dimensions are stored values.\n\n'+rows.join('\n'),filename:'pdf-studio-photo-attachment-check.json',mime:'application/json',bytes}},{transfer:[bytes]});
   return;
  }
  const {summary,filename,download}=await (data.kind==='isolate'?makeIsolate(data.file,data.x,data.y,data.threshold):
   makeRing(data.file,data.x,data.y,data.inner,data.outer,data.width));
  const bytes=await download.arrayBuffer();
  self.postMessage({result:{summary,filename,mime:'image/png',bytes}},{transfer:[bytes]});
 }catch(error){
  self.postMessage({error:error instanceof Error?error.message:'The images could not be processed.'});
 }
};
