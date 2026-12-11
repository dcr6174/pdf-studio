import resourceWorkerUrl from './pdf-resource-audit.worker.ts?worker&url';
import type {inspectPdfEncodedSizes,inspectPdfFontResources} from './pdf-resource-audits';

type Request={kind:'fonts'|'sizes';file:File};
type Report=ReturnType<typeof inspectPdfEncodedSizes>|ReturnType<typeof inspectPdfFontResources>;
let cancelPrior:(()=>void)|undefined;
export function readPdfResourceAudit(input:{kind:'fonts';file:File}):Promise<ReturnType<typeof inspectPdfFontResources>>;
export function readPdfResourceAudit(input:{kind:'sizes';file:File}):Promise<ReturnType<typeof inspectPdfEncodedSizes>>;
export function readPdfResourceAudit(input:Request){
 cancelPrior?.();
 return new Promise<Report>((resolve,reject)=>{
  const worker=new Worker(new URL(resourceWorkerUrl,location.origin),{type:'module'});
  const cleanup=()=>{clearTimeout(timer);worker.terminate();cancelPrior=undefined;};
  const fail=(message:string)=>{cleanup();reject(Error(message));};
  const timer=setTimeout(()=>fail('This PDF took too long to inspect. Try a smaller PDF.'),8500);
  cancelPrior=()=>fail('This inspection was replaced with a newer one.');
  worker.onerror=()=>fail('The local inspection could not start. Reload and try again.');
  worker.onmessageerror=()=>fail('The local report could not be read.');
  worker.onmessage=(event:MessageEvent<{result?:Report;error?:string}>)=>{
   if(!event.data.result){fail(event.data.error??'No report returned.');return;}
   const result=event.data.result;cleanup();resolve(result);
  };
  try{worker.postMessage(input);}catch{fail('The PDF could not be passed to the local worker.');}
 });
}
