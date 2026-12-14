import {openStillScreenshot,redactScreenshot,type Screenshot} from './screenshot-redaction-browser.ts';
import type {PixelRect} from './screenshot-redaction-core.ts';

export type RedactionJob={kind:'read';file:File}|{kind:'export';file:File;regions:readonly PixelRect[]};
export type RedactionOutput=Awaited<ReturnType<typeof redactScreenshot>>;
export type RedactionReply={kind:'read';value:Screenshot}|{kind:'export';value:RedactionOutput}|{kind:'error';message:string};

self.onmessage=async({data}:MessageEvent<RedactionJob>)=>{
 const signal=new AbortController().signal;
 try{
  const source=await openStillScreenshot(data.file,signal);
  if(data.kind==='read'){
   try{self.postMessage({kind:'read',value:source} satisfies RedactionReply,{transfer:[source.bitmap]});}
   finally{source.bitmap.close();}
  }else{
   try{self.postMessage({kind:'export',value:await redactScreenshot(source,data.regions,signal)} satisfies RedactionReply);}
   finally{source.bitmap.close();}
  }
 }catch(error){
  self.postMessage({kind:'error',message:error instanceof Error?error.message:'The screenshot could not be processed.'} satisfies RedactionReply);
 }
};
