import workerUrl from './raster-b39.worker.ts?worker&url';

export type RasterB39Job={kind:'skeleton';file:File;threshold:number}|
 {kind:'twirl';file:File;x:number;y:number;radius:number;angle:number}|{kind:'fog';file:File;depth:File;color:string;strength:number;far:string};
type Result={summary:string;filename:string;bytes:ArrayBuffer};

export function runRasterB39(job:RasterB39Job){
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
