import workerUrl from './raster-b40.worker.ts?worker&url';

export type RasterB40Job={kind:'proof';file:File;left:number;top:number;right:number;bottom:number}|{kind:'fringe';file:File;offset:number}|{kind:'tile';file:File;width:number;orientation:string};
type Result={summary:string;filename:string;bytes:ArrayBuffer};

export function runRasterB40(job:RasterB40Job){
 return new Promise<{summary:string;filename:string;download:Blob}>((resolve,reject)=>{
  const worker=new Worker(new URL(workerUrl,window.location.origin),{type:'module'});
  const cleanup=()=>{window.clearTimeout(timer);worker.terminate();};
  const fail=(message:string)=>{cleanup();reject(Error(message));};
  const timer=window.setTimeout(()=>fail('Processing took too long. Try a smaller PNG or lower settings.'),30000);
  worker.onmessage=({data}:{data:{result?:Result;error?:string}})=>{
   if(!data.result){fail(data.error??'A PNG could not be made.');return;}
   const {summary,filename,bytes}=data.result;
   cleanup();resolve({summary,filename,download:new Blob([bytes],{type:'image/png'})});
  };
  worker.onerror=()=>fail('The PNG worker could not run. Reload the page and try again.');
  worker.onmessageerror=()=>fail('The PNG worker could not return the result.');
  try{worker.postMessage(job);}catch{fail('The PNG could not be opened in the worker.');}
 });
}
