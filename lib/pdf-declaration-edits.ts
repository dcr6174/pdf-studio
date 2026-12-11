import {PDFArray,PDFDict,PDFDocument,PDFName,PDFNumber,PrintScaling} from 'pdf-lib';
import {preflightPdfDeclarationEdit} from './pdf-resource-audits.ts';

const labels={Decimal:'D','Lowercase Roman':'r','Uppercase Roman':'R','Lowercase letters':'a','Uppercase letters':'A'} as const;
export const labelStyles=Object.keys(labels);
const key=PDFName.of;
function numberOption(raw:string|undefined,min:number,max:number){
 const n=Number(raw);
 if(!raw||!/^\d{1,6}$/.test(raw)||!Number.isInteger(n)||n<min||n>max)throw Error('Page numbers or insets are outside the supported range.');
 return n;
}

export async function editPdfDeclaration(kind:'labels'|'scaling'|'trim',source:Uint8Array,v:Record<string,string>){
 const count=preflightPdfDeclarationEdit(source);
 const doc=await PDFDocument.load(source,{updateMetadata:false,throwOnInvalidObject:true});
 if(doc.getPageCount()!==count)throw Error('The PDF readers disagree on the page count.');
 let summary:string;
 if(kind==='labels'){
  const split=numberOption(v.startPage,1,count),start=numberOption(v.startNumber,1,1000);
  if(!Object.hasOwn(labels,v.front)||!Object.hasOwn(labels,v.main))throw Error('Choose valid numbering styles.');
  const front=labels[v.front as keyof typeof labels], main=labels[v.main as keyof typeof labels];
  const nums=split===1?[0,{S:key(main),St:start}]:[0,{S:key(front)},split-1,{S:key(main),St:start}];
  doc.catalog.set(key('PageLabels'),doc.context.obj({Nums:nums}));
  summary=(split===1?'' : 'Pages 1–'+(split-1)+': '+v.front+' from 1.\n')+'From page '+split+': '+v.main+' from '+start+'.\nOnly viewer labels are changed; printed page numbers are not edited.';
 }else if(kind==='scaling'){
  const current=doc.catalog.get(key('ViewerPreferences'));
  if(current!==undefined&&!(doc.context.lookup(current) instanceof PDFDict))throw Error('This PDF has an invalid viewer preferences dictionary.');
  const prefs=doc.catalog.getOrCreateViewerPreferences();
  if(v.scaling==='No scaling')prefs.setPrintScaling(PrintScaling.None);
  else if(v.scaling==='Viewer default')prefs.setPrintScaling(PrintScaling.AppDefault);
  else throw Error('Choose a valid print scaling preference.');
  summary='Print scaling preference: '+v.scaling+'.\nThis is a request to the PDF viewer, not a guarantee about printer output. Page sizes are unchanged.';
 }else if(kind==='trim'){
  const first=numberOption(v.firstPage,1,count),last=v.lastPage==='0'?count:numberOption(v.lastPage,first,count),inset=numberOption(v.inset,0,2000);
  const pages=doc.getPages();
  for(let i=first-1;i<last;i++){
   const page=pages[i];
   const unit=page.node.get(key('UserUnit'));
   const resolved=unit?doc.context.lookup(unit):undefined;
   if(resolved!==undefined&&(!(resolved instanceof PDFNumber)||resolved.asNumber()!==1))throw Error('Page '+(i+1)+' uses nonstandard PDF points.');
   for(const boxType of ['MediaBox','CropBox','BleedBox']){
    const item=boxType==='MediaBox'?page.node.MediaBox():boxType==='CropBox'?page.node.CropBox():page.node.lookupMaybe(key(boxType),PDFArray);
    if(item&&item.size()!==4)throw Error('Page '+(i+1)+' has a malformed '+boxType+'.');
   }
   const media=page.getMediaBox(),crop=page.getCropBox(),bleed=page.getBleedBox();
   const x=crop.x+inset,y=crop.y+inset,width=crop.width-2*inset,height=crop.height-2*inset;
   if([x,y,width,height,...Object.values(media),...Object.values(bleed)].some(n=>!Number.isFinite(n)||Math.abs(n)>200000)||width<=0||height<=0)
    throw Error('Page '+(i+1)+' is too small for this inset or has invalid page boxes.');
   if([media,bleed].some(b=>x<b.x||y<b.y||x+width>b.x+b.width||y+height>b.y+b.height))
    throw Error('Page '+(i+1)+' would have a trim rectangle outside its media or bleed box.');
   page.setTrimBox(x,y,width,height);
  }
  summary='Updated TrimBox on pages '+first+'–'+last+' with '+inset+' pt inset on each edge.\nCropBox, MediaBox and artwork remain unchanged.';
 }else throw Error('Unknown PDF edit.');
 const bytes=await doc.save({useObjectStreams:false,updateFieldAppearances:false,addDefaultPage:false});
 return {bytes,summary};
}
