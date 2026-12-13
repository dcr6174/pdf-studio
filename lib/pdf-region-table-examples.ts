import type {TableRegion} from './pdf-region-table.ts';
export const regionTableExamples={
 'repeat-header':{label:'Try a two-page inventory',pages:[1,2],region:{left:.11,right:.85,top:.12,bottom:.42,cuts:[.5],rowTolerance:.004},removeRepeatedHeader:true},
 'cross-divider':{label:'Try a row that needs review',pages:[1],region:{left:.1,right:.9,top:.12,bottom:.50,cuts:[.5],rowTolerance:.004},removeRepeatedHeader:false},
} satisfies Record<string,{label:string;pages:number[];region:TableRegion;removeRepeatedHeader:boolean}>;
export type RegionTableExample=keyof typeof regionTableExamples;
export async function makeRegionExample(example:RegionTableExample){
 const {PDFDocument,StandardFonts,rgb}=await import('pdf-lib');
 const doc=await PDFDocument.create();const font=await doc.embedFont(StandardFonts.Helvetica);
 const w=500,h=400;
 function page(title:string,cells:[number,number,string][]){
  const p=doc.addPage([w,h]);
  const at=(x:number,y:number,text:string)=>p.drawText(text,{x,y,size:12,font});
  at(20,377,title);
  for(const [x,y,text] of cells)at(x,y,text);
  p.drawLine({start:{x:65,y:328},end:{x:425,y:328},thickness:.5,color:rgb(.4,.4,.4)});
  at(20,38,'Report footer (outside the selected region)');
 }
 if(example==='repeat-header'){
  page('Inventory - first page',[[75,339,'Code'],[310,339,'Qty'],[75,306,'007'],[310,306,'4']]);
  page('Inventory - second page',[[75,339,'Code'],[310,339,'Qty'],[75,307,'008'],[310,307,'3']]);
 }else{
  page('Selected register',[[75,339,'Item'],[330,339,'Code'],[218,306,'Long label crosses divider'],[328,306,'R-01'],[75,276,'Notebook'],[328,276,'=1+1']]);
 }
 return new File([Uint8Array.from(await doc.save())],example==='repeat-header'?'inventory-example.pdf':'register-example.pdf',{type:'application/pdf'});
}
