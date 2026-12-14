import {sizeLimitFixture,splitPdfBySize} from './pdf-size-limit';
import type {PdfSizeEvent,SizeLimitExample} from './pdf-size-limit-settings';

self.onmessage=async ({data}:MessageEvent<{input:File|SizeLimitExample;cap:number}>)=>{
 const send=(event:PdfSizeEvent,transfer:Transferable[]=[])=>self.postMessage(event,{transfer});
 try{
  const bytes=typeof data.input==='string'?(await sizeLimitFixture(data.input)).bytes:new Uint8Array(await data.input.arrayBuffer());
  const result=await splitPdfBySize(bytes,data.cap,(done,total)=>send({type:'progress',done,total}));
  send({type:'done',result},[result.archive.buffer]);
 }catch(e){send({type:'error',message:e instanceof Error?e.message:'The PDF could not be split.'});}
};
