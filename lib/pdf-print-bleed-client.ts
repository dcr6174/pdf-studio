import workerUrl from './pdf-print-bleed.worker.ts?worker&url';
import type {auditPdfPrintBleed} from './pdf-print-bleed-audit';
type Report=Awaited<ReturnType<typeof auditPdfPrintBleed>>;
let cancelPrior:(()=>void)|undefined;
export function readPdfBleedInWorker(file:File,minimumMm:number){
 cancelPrior?.();
 return new Promise<Report>((resolve,reject)=>{
  const worker=new Worker(new URL(workerUrl,window.location.origin),{type:'module'});
  const cleanup=()=>{clearTimeout(timer);worker.terminate();cancelPrior=undefined;};
  const fail=(error:string)=>{cleanup();reject(Error(error));};
  const timer=setTimeout(()=>fail('The PDF took too long to inspect. Try a smaller PDF.'),10000);
  cancelPrior=()=>fail('This inspection was replaced with a new one.');
  worker.onmessage=(event:MessageEvent<{result?:Report;error?:string}>)=>{
   const {result,error}=event.data;
   if(!result){fail(error??'No report could be made.');return;}
   cleanup();resolve(result);
  };
  worker.onerror=()=>fail('The inspection could not run in this browser. Reload and try again.');
  worker.onmessageerror=()=>fail('The inspection could not return a report.');
  try{worker.postMessage({file,minimumMm});}
  catch{fail('The file could not be read by the inspection worker.');}
 });
}
