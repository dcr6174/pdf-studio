import {inspectPdfEncodedSizes,inspectPdfFontResources,pdfResourceMaxBytes} from './pdf-resource-audits';

self.onmessage=async(event:MessageEvent<{kind:'fonts'|'sizes';file:File}>)=>{
 try{
  const {kind,file}=event.data;
  if(file.size>pdfResourceMaxBytes)throw Error('Choose a PDF up to 8 MiB.');
  const bytes=new Uint8Array(await file.arrayBuffer());
  const result=kind==='fonts'?inspectPdfFontResources(bytes):inspectPdfEncodedSizes(bytes);
  self.postMessage({result});
 }catch(error){self.postMessage({error:error instanceof Error?error.message:'Could not read this PDF.'});}
};
