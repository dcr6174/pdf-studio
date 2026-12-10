import {formats,HEIGHT,makeBarcode,MODULES,SCALE_MM,type BarcodeFormat} from './linear-barcode.ts';
import {retailSheetPapers} from './retail-label-info.ts';

export const MM_TO_PT=72/25.4;
export const RETAIL_LABEL_LIMIT=210;
export const RETAIL_LABELS_PER_PAGE=21;
export const RETAIL_LABEL_WIDTH=59;
export const RETAIL_LABEL_HEIGHT=34;
export const SYMBOL_WIDTH=MODULES*SCALE_MM;
export const SYMBOL_HEIGHT=HEIGHT*SCALE_MM;
const cols=3,rows=7,gapX=3.5,gapY=3;
type Paper=keyof typeof retailSheetPapers;

export function retailLabelGeometry(paper:Paper){
 const {width,height}=retailSheetPapers[paper];
 const x=(width-cols*RETAIL_LABEL_WIDTH-(cols-1)*gapX)/2;
 const y=(height-rows*RETAIL_LABEL_HEIGHT-(rows-1)*gapY)/2;
 return {width,height,location(i:number){
  const left=x+(i%cols)*(RETAIL_LABEL_WIDTH+gapX),top=y+Math.floor(i/cols)*(RETAIL_LABEL_HEIGHT+gapY);
  return {left,top,symbolLeft:left+(RETAIL_LABEL_WIDTH-SYMBOL_WIDTH)/2,symbolTop:top+(RETAIL_LABEL_HEIGHT-SYMBOL_HEIGHT)/2};
 }};
}

export function makeRetailSheet(input:string,paper:Paper){
 if(input.length>12000)throw Error('Use up to 12,000 input characters.');
 if(!Object.hasOwn(retailSheetPapers,paper))throw Error('Choose A4 or US Letter.');
 const lines=input.split(/\r\n|\n|\r/).map((line,index)=>({line:line.trim(),number:index+1})).filter(entry=>entry.line);
 if(!lines.length)throw Error('Add at least one line with the format, barcode digits and number of copies.');
 const pages:ReturnType<typeof makeBarcode>[][]=[[]];
 let count=0;
 for(const {line,number} of lines){
  const match=/^(EAN-?13|UPC-?A)[ \t]+([0-9]+)(?:[ \t]+([1-9][0-9]{0,2}))?$/i.exec(line);
  if(!match)throw Error('Line '+number+': use EAN13 or UPCA, then digits and optional copies (1–210).');
  const format:BarcodeFormat=match[1].toUpperCase().startsWith('EAN')?'ean13':'upca';
  let barcode;
  try{barcode=makeBarcode(format,match[2]);}
  catch(e){throw Error('Line '+number+' ('+formats[format].name+'): '+(e instanceof Error?e.message:'Check the barcode digits.'));}
  const copies=Number(match[3]??1);
  if(count+copies>RETAIL_LABEL_LIMIT)throw Error('Use 210 labels or fewer per PDF, including copies.');
  for(let i=0;i<copies;i++){
   if(pages.at(-1)!.length===RETAIL_LABELS_PER_PAGE)pages.push([]);
   pages.at(-1)!.push(barcode);count++;
  }
 }
 return {paper,count,pages,geometry:retailLabelGeometry(paper)};
}
export type RetailSheet=ReturnType<typeof makeRetailSheet>;

export async function exportRetailSheet(sheet:RetailSheet){
 const {PDFDocument,StandardFonts,rgb}=await import('pdf-lib');
 const pdf=await PDFDocument.create();
 pdf.setTitle('Retail Barcode Label Sheet');
 const font=await pdf.embedFont(StandardFonts.Courier);
 const {geometry}=sheet;
 const pt=(mm:number)=>mm*MM_TO_PT;
 const ink=rgb(0,0,0),cut=rgb(.68,.68,.68);
 for(const labels of sheet.pages){
  const page=pdf.addPage([pt(geometry.width),pt(geometry.height)]);
  labels.forEach((code,i)=>{
   const {left,top,symbolLeft,symbolTop}=geometry.location(i);
   page.drawRectangle({x:pt(left),y:pt(geometry.height-top-RETAIL_LABEL_HEIGHT),width:pt(RETAIL_LABEL_WIDTH),height:pt(RETAIL_LABEL_HEIGHT),borderColor:cut,borderWidth:.35});
   for(const bar of code.bars){
    page.drawRectangle({x:pt(symbolLeft+bar.x*SCALE_MM),y:pt(geometry.height-symbolTop-(bar.y+bar.height)*SCALE_MM),width:pt(SCALE_MM),height:pt(bar.height*SCALE_MM),color:ink});
   }
   const size=pt(7*SCALE_MM);
   for(const {digit,x,y} of code.text){
    page.drawText(digit,{x:pt(symbolLeft+x*SCALE_MM)-font.widthOfTextAtSize(digit,size)/2,y:pt(geometry.height-symbolTop-y*SCALE_MM),size,font,color:ink});
   }
  });
 }
 return pdf.save();
}
