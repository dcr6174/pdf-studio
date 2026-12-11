import workerUrl from './pdf-structure.worker.ts?worker&url';
import type {comparePdfFormStructure,inspectPdfAnnotations} from './pdf-structure-reviews';
type Request={kind:'annotations';file:File}|{kind:'forms';file:File;candidate:File};
type AnnotationReport=Awaited<ReturnType<typeof inspectPdfAnnotations>>;
type FormReport=Awaited<ReturnType<typeof comparePdfFormStructure>>;
let cancelPrior:(()=>void)|undefined;
export function readPdfStructure(input:{kind:'annotations';file:File}):Promise<AnnotationReport>;
export function readPdfStructure(input:{kind:'forms';file:File;candidate:File}):Promise<FormReport>;
export function readPdfStructure(input:Request){
 cancelPrior?.();
 return new Promise<AnnotationReport|FormReport>((resolve,reject)=>{
  const worker=new Worker(new URL(workerUrl,window.location.origin),{type:'module'});
  const cleanup=()=>{clearTimeout(timer);worker.terminate();cancelPrior=undefined;};
  const fail=(error:string)=>{cleanup();reject(Error(error));};
  const timer=setTimeout(()=>fail('The PDF took too long to inspect. Try a smaller PDF.'),10000);
  cancelPrior=()=>fail('This inspection was replaced with a new one.');
  worker.onmessage=(event:MessageEvent<{result?:AnnotationReport|FormReport;error?:string}>)=>{
   const {result,error}=event.data;
   if(!result){fail(error??'No report could be made.');return;}
   cleanup();resolve(result);
  };
  worker.onerror=()=>fail('The inspection could not run in this browser. Reload and try again.');
  worker.onmessageerror=()=>fail('The inspection could not return a report.');
  try{worker.postMessage(input);}catch{fail('The files could not be read by the inspection worker.');}
 });
}
