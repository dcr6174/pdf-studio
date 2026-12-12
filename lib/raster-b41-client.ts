import workerUrl from './raster-b41.worker.ts?worker&url';

export type RasterB41Job={kind:'photo';files:File[];format:string;width:number;height:number;ceiling:number}|{kind:'isolate';file:File;x:number;y:number;threshold:number}|{kind:'ring';file:File;x:number;y:number;inner:number;outer:number;width:number};
type Result={summary:string;filename:string;mime:string;bytes:ArrayBuffer};

export function runRasterB41(job:RasterB41Job){
 return new Promise<{summary:string;filename:string;download:Blob}>((resolve,reject)=>{
  const worker=new Worker(new URL(workerUrl,window.location.origin),{type:'module'});
  const cleanup=()=>{window.clearTimeout(timer);worker.terminate();};
  const fail=(message:string)=>{cleanup();reject(Error(message));};
  const timer=window.setTimeout(()=>fail('Processing took too long. Try fewer or smaller images.'),30000);
  worker.onmessage=({data}:{data:{result?:Result;error?:string}})=>{
   if(!data.result){fail(data.error??'A result could not be made.');return;}
   const {summary,filename,bytes,mime}=data.result;
   cleanup();resolve({summary,filename,download:new Blob([bytes],{type:mime})});
  };
  worker.onerror=()=>fail('The image worker could not run. Reload the page and try again.');
  worker.onmessageerror=()=>fail('The image worker could not return the result.');
  try{worker.postMessage(job);}catch{fail('The image could not be opened in the worker.');}
 });
}
