import {
  PDFDocument, PDFName, PDFDict, pushGraphicsState, popGraphicsState,
  concatTransformationMatrix, rectangle, clip, endPath,
} from 'pdf-lib';
import {detectSkew,deskewMatrix,type SkewReading} from './deskew';

export type ScanPreview = SkewReading & {image:Blob;width:number;height:number};
async function loadSource(file:File){
  const data=await file.arrayBuffer();
  const doc=await PDFDocument.load(data,{updateMetadata:false});
  if(doc.isEncrypted)throw Error('Unlock this PDF before straightening it.');
  if(doc.context.enumerateIndirectObjects().some(([,obj])=>obj instanceof PDFDict&&obj.has(PDFName.of('ByteRange'))))
    throw Error('This PDF has a digital signature. Use an unsigned scan to avoid invalidating it.');
  return {doc,data};
}

export async function inspectScan(file:File,signal:AbortSignal,progress:(page:number,total:number)=>void){
  if(file.size>100*1024*1024)throw Error('Choose a PDF under 100 MB or split it first.');
  const {doc,data}=await loadSource(file);
  signal.throwIfAborted();
  if(!doc.getPageCount()||doc.getPageCount()>200)throw Error('Choose a scan with 1 to 200 pages. Split a larger document first.');
  const pdfjs=await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs';
  signal.throwIfAborted();
  const task=pdfjs.getDocument({data:new Uint8Array(data),cMapUrl:'/cmaps/',cMapPacked:true,standardFontDataUrl:'/standard_fonts/',isEvalSupported:false});
  const stop=()=>{void task.destroy().catch(()=>{});};
  signal.addEventListener('abort',stop,{once:true});
  const canvas=document.createElement('canvas');
  const pages:ScanPreview[]=[];
  try{
    const source=await task.promise;
    if(source.numPages!==doc.getPageCount())throw Error('Page counts disagree. Please use a repaired copy.');
    for(let i=0;i<source.numPages;i++){
      signal.throwIfAborted();
      progress(i+1,source.numPages);
      const page=await source.getPage(i+1);
      const bounds=page.getViewport({scale:1});
      const viewport=page.getViewport({scale:1050/Math.max(bounds.width,bounds.height)});
      const {width,height}=viewport;
      canvas.width=Math.ceil(width);canvas.height=Math.ceil(height);
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      if(!ctx)throw Error('Your browser could not create a preview.');
      await page.render({canvasContext:ctx,viewport,background:'white'}).promise;
      signal.throwIfAborted();
      const reading:SkewReading=doc.getPage(i).node.Annots()?.size()
        ? {angle:0,state:'protected'} : detectSkew(ctx.getImageData(0,0,canvas.width,canvas.height));
      const image=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(
        blob=>blob?resolve(blob):reject(Error('Could not preview this page.')),'image/jpeg',.87));
      pages.push({...reading,image,width,height});
      page.cleanup();
    }
    signal.throwIfAborted();
    return pages;
  }finally{
    canvas.width=canvas.height=0;
    signal.removeEventListener('abort',stop);
    if(!signal.aborted)await task.destroy();
  }
}

export async function straightenPDF(file:File,angles:number[],signal:AbortSignal){
  const {doc}=await loadSource(file);
  if(doc.getPageCount()!==angles.length)throw Error('Check the page selection and try again.');
  const context=doc.context;
  for(const [index,angle] of angles.entries()){
    signal.throwIfAborted();
    if(angle===0)continue;
    const page=doc.getPage(index);
    if(page.node.Annots()?.size())throw Error('Pages with annotations must stay unchanged.');
    if(!page.node.Contents())continue;
    const crop=page.getCropBox(),media=page.getMediaBox();
    const x=Math.max(crop.x,media.x),y=Math.max(crop.y,media.y);
    const width=Math.min(crop.x+crop.width,media.x+media.width)-x;
    const height=Math.min(crop.y+crop.height,media.y+media.height)-y;
    // Wrap the existing streams. The image bytes, OCR text and vector paths
    // stay together. Clip in the original coordinates to keep hidden margins hidden.
    const matrix=deskewMatrix({x,y,width,height},angle);
    const start=context.contentStream([pushGraphicsState(),concatTransformationMatrix(...matrix),
      rectangle(x,y,width,height),clip(),endPath()]);
    const end=context.contentStream([popGraphicsState()]);
    page.node.normalize();
    if(!page.node.wrapContentStreams(context.register(start),context.register(end)))
      throw Error('Could not safely straighten page '+(index+1)+'.');
  }
  signal.throwIfAborted();
  const bytes=await doc.save({updateFieldAppearances:false});
  signal.throwIfAborted();
  return new Blob([new Uint8Array(bytes)],{type:'application/pdf'});
}
