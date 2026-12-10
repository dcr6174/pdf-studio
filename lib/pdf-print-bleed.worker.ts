import {auditPdfPrintBleed} from './pdf-print-bleed-audit';

self.onmessage=async(event:MessageEvent<{file:File;minimumMm:number}>)=>{
 try{const result=await auditPdfPrintBleed(event.data.file,event.data.minimumMm);self.postMessage({result});}
 catch(error){self.postMessage({error:error instanceof Error?error.message:'Could not inspect this PDF.'});}
};
