import {comparePdfFormStructure,inspectPdfAnnotations} from './pdf-structure-reviews';

type Task={kind:'annotations';file:File}|{kind:'forms';file:File;candidate:File};
self.onmessage=async(event:MessageEvent<Task>)=>{
 try{
  const data=event.data;
  const result=data.kind==='annotations'?await inspectPdfAnnotations(data.file):await comparePdfFormStructure(data.file,data.candidate);
  self.postMessage({result});
 }catch(error){self.postMessage({error:error instanceof Error?error.message:'Could not inspect the PDF files.'});}
};
