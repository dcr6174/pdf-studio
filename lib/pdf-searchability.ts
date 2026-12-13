import type {PDFDocumentProxy} from 'pdfjs-dist';

export const pdfSearchabilityLimits={bytes:32*1024*1024,pages:120,little:32};
export type TextCoverage='none'|'little'|'found';
export type CoverageRow={page:number;characters:number;status:TextCoverage};
export function coverageRow(page:number,characters:number):CoverageRow{
 return {page,characters,status:characters===0?'none':characters<pdfSearchabilityLimits.little?'little':'found'};
}
export const coverageLabel:Record<TextCoverage,string>={none:'No text found',little:'Little text',found:'Text found'};
export function reviewPages(rows:readonly CoverageRow[]){
 const numbers=rows.filter(r=>r.status!=='found').map(r=>r.page);
 let start=0,end=0;const result:string[]=[];
 for(const page of numbers){
  if(start&&page===end+1){end=page;continue;}
  if(start)result.push(start===end?String(start):start+'–'+end);
  start=end=page;
 }
 if(start)result.push(start===end?String(start):start+'–'+end);
 return result.join(', ');
}
export function searchabilityCsv(rows:readonly CoverageRow[]){
 return ['Page,Extractable letters or digits,Status',...rows.map(r=>r.page+','+r.characters+','+coverageLabel[r.status])].join('\r\n')+'\r\n';
}
export async function auditPdfSearchability(file:File,signal?:AbortSignal,onPage?:(done:number,total:number)=>void){
 if(file.size===0||file.size>pdfSearchabilityLimits.bytes)throw new Error('Choose a PDF between 1 byte and 32 MB.');
 if(file.type!=='application/pdf'&&!/\.pdf$/i.test(file.name))throw new Error('Choose a PDF file.');
 signal?.throwIfAborted();
 const {renderer}=await import('./pdf-engine');
 signal?.throwIfAborted();
 const bytes=new Uint8Array(await file.arrayBuffer());signal?.throwIfAborted();
 if(!new TextDecoder().decode(bytes.subarray(0,1024)).includes('%PDF-'))throw new Error('This file is not a readable PDF.');
 let doc:PDFDocumentProxy|undefined;
 let stopping:Promise<void>|undefined;
 const stop=()=>{if(doc&&!stopping)stopping=doc.destroy().catch(()=>{});};
 try{
  doc=await renderer(bytes);
  signal?.throwIfAborted();
  if(doc.numPages>pdfSearchabilityLimits.pages)throw new Error('This PDF has more than 120 pages. Split it into smaller PDFs to check each part.');
  const rows:CoverageRow[]=[];onPage?.(0,doc.numPages);
  signal?.addEventListener('abort',stop,{once:true});
  for(let pageNo=1;pageNo<=doc.numPages;pageNo++){
   signal?.throwIfAborted();
   const page=await doc.getPage(pageNo);
   try{
    const items=await page.getTextContent();
    signal?.throwIfAborted();
    let count=0;
    for(const item of items.items)if('str' in item)for(const _ of item.str.matchAll(/[\p{L}\p{N}]/gu)){void _;count++;}
    rows.push(coverageRow(pageNo,count));onPage?.(pageNo,doc.numPages);
   }finally{page.cleanup();}
  }
  return rows;
 }catch(error){
  signal?.throwIfAborted();
  if(error instanceof Error&&error.name==='PasswordException')throw new Error('This PDF is password-protected. Choose an unlocked copy you own.');
  if(error instanceof Error&&error.message.startsWith('This PDF has more'))throw error;
  throw new Error('Could not read every page. Open the original PDF in a reader, then try a fresh copy.');
 }finally{signal?.removeEventListener('abort',stop);stop();await stopping;}
}

export async function searchabilitySample(){
 const {PDFDocument,StandardFonts,rgb}=await import('pdf-lib');
 const doc=await PDFDocument.create();
 const font=await doc.embedFont(StandardFonts.Helvetica),first=doc.addPage([300,200]);
 first.drawText('This example includes a full line of selectable PDF text.',{x:20,y:145,size:10,font});
 doc.addPage([300,200]).drawRectangle({x:30,y:40,width:240,height:120,color:rgb(.88,.9,.94)});
 const sparse=doc.addPage([300,200]);
 sparse.drawText('Cover',{x:20,y:165,size:13,font});
 sparse.drawRectangle({x:30,y:40,width:240,height:100,color:rgb(.88,.9,.94)});
 return new File([Uint8Array.from(await doc.save())],'searchability-example.pdf',{type:'application/pdf'});
}
