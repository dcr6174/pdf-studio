import {PDFDocument, rgb} from 'pdf-lib';
import {staffPlan} from './practical-b34.ts';

export async function exportStaffPdf(size:string,kind:string,rows:string,gap:string,pages:string){
 const layout=staffPlan(size,kind,rows,gap,pages),pdf=await PDFDocument.create();
 for(let i=0;i<layout.pageCount;i++){
  const page=pdf.addPage([layout.width,layout.height]);
  for(const anchor of layout.anchors)for(let line=0;line<layout.lineCount;line++){
   const y=anchor-line*layout.distance;
   page.drawLine({start:{x:layout.margin,y},end:{x:layout.width-layout.margin,y},thickness:0.45,color:rgb(0.17,0.17,0.17)});
  }
 }
 return pdf.save({useObjectStreams:false});
}
