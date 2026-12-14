import JSZip from 'jszip';
import {PDFArray,PDFDocument,PDFName,degrees,rgb,StandardFonts} from 'pdf-lib';
import {pdfSizeLimit,sizeLimitExamples,type PdfSizePart,type PdfSizeResult,type SizeLimitExample} from './pdf-size-limit-settings.ts';

export async function sizeLimitFixture(example:SizeLimitExample){
 const doc=await PDFDocument.create({updateMetadata:false});
 const font=await doc.embedFont(StandardFonts.HelveticaBold);
 const count=example==='packet'?5:1;
 for(let i=0;i<count;i++){
  const page=doc.addPage(i%2?[420,595]:[595,842]);
  if(i===2)page.setRotation(degrees(90));
  page.drawRectangle({x:30,y:page.getHeight()-130,width:320,height:85,color:rgb(.88,.93,.99)});
  page.drawText('Application sample | Page '+(i+1),{x:48,y:page.getHeight()-90,size:22,font,color:rgb(.12,.24,.39)});
  // Synthetic byte ballast only; independent, uncompressed page streams.
  const line='% '+'a'.repeat(60)+'\n';
  page.node.addContentStream(doc.context.register(doc.context.stream(line.repeat(example==='packet'?45:150))));
 }
 return {name:sizeLimitExamples[example].name,bytes:await doc.save()};
}

export async function splitPdfBySize(input:Uint8Array,cap:number,progress?:(done:number,total:number)=>void):Promise<PdfSizeResult>{
 if(!input.length||input.length>pdfSizeLimit.input)throw Error('Choose a non-empty PDF up to 48 MiB.');
 if(!Number.isSafeInteger(cap)||cap<1000||cap>pdfSizeLimit.input)throw Error('Set a limit from 1,000 bytes to 48 MiB.');
 if(!new TextDecoder().decode(input.subarray(0,1024)).includes('%PDF-'))throw Error('This file does not have a PDF header.');
 let source:PDFDocument;
 let pages:ReturnType<PDFDocument['getPages']>;
 try{source=await PDFDocument.load(input,{updateMetadata:false,throwOnInvalidObject:true});pages=source.getPages();}
 catch(e){
  if(e instanceof Error&&/encrypted/i.test(e.message))throw Error('This PDF is encrypted. Choose an unlocked copy.');
  throw Error('This PDF could not be read. Open it in a viewer and try another copy.');
 }
 if(!pages.length||pages.length>pdfSizeLimit.pages)throw Error('Choose a PDF with 1 to 40 pages.');
 const blockedCatalog=['AcroForm','Collection','Names','AF','AA','OpenAction','StructTreeRoot','OCProperties','Perms'];
 if(blockedCatalog.some(name=>source.catalog.has(PDFName.of(name)))||
   pages.some(page=>{
    const key=PDFName.of('Annots');
    const annots=page.node.lookup(key);
    return (page.node.has(key)&&!(annots instanceof PDFArray&&annots.size()===0))||
      ['AF','AA','StructParents','PresSteps'].some(name=>page.node.has(PDFName.of(name)));
   })) {
  throw Error('This version only handles plain page PDFs. It does not split forms, signatures, annotations, named destinations, attachments, tagged PDFs, layers or document actions.');
 }
 let attempts=0,totalBytes=0;
 const parts:PdfSizePart[]=[];
 const zip=new JSZip();
 progress?.(0,pages.length);
 async function serialize(start:number,count:number){
  if(++attempts>pdfSizeLimit.attempts)throw Error('This PDF needed too many size checks. Try a smaller source or a higher limit.');
  const output=await PDFDocument.create({updateMetadata:false});
  const copied=await output.copyPages(source,Array.from({length:count},(_,i)=>start+i));
  for(const page of copied)output.addPage(page);
  return output.save({objectsPerTick:40,updateFieldAppearances:false});
 }
 for(let start=0;start<pages.length;){
  const remaining=pages.length-start;
  let count=1;
  let best=await serialize(start,count);
  if(best.byteLength>cap){
   throw Error('Page '+(start+1)+' alone is '+best.byteLength.toLocaleString('en-US')+' bytes after export, above the '+cap.toLocaleString('en-US')+'-byte limit. Nothing was exported. Raise the limit or make that page smaller first.');
  }
  // Grow the contiguous range. Retain only a file that was actually serialized
  // and measured. A search can miss a better grouping; never infer byte size.
  let failed=remaining+1;
  while(count<remaining){
   const next=Math.min(remaining,count*2);
   const bytes=await serialize(start,next);
   if(bytes.byteLength>cap){failed=next;break;}
   count=next;best=bytes;
  }
  while(count+1<failed&&count<remaining){
   const next=Math.floor((count+failed)/2);
   const bytes=await serialize(start,next);
   if(bytes.byteLength>cap){failed=next;continue;}
   count=next;best=bytes;
  }
  totalBytes+=best.byteLength;
  if(totalBytes>pdfSizeLimit.output)throw Error('The output exceeds 64 MiB. Try a smaller source PDF.');
  const name='pdf-studio-part-'+String(parts.length+1).padStart(2,'0')+'.pdf';
  const end=start+count;
  parts.push({start:start+1,end,bytes:best.byteLength,name});
  zip.file(name,best,{date:new Date('2000-01-01T00:00:00Z')});
  start=end;progress?.(start,pages.length);
 }
 const archive=new Uint8Array(await zip.generateAsync({type:'uint8array',compression:'STORE'}));
 return {parts,pages:pages.length,cap,archive};
}
