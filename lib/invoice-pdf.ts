import {PDFDocument,rgb,type PDFFont,type RGB} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import {fontCovers,loadEditingFont,resolveEditingFonts} from './text-fonts';
import {formatBusinessMoney,prepareBusinessDocument,type BusinessDraft} from './business-documents';

/** All measurements in A4 points, downwards from the top edge. */
export async function invoicePDF(draft:BusinessDraft,accent:string,logo?:string){
 const validated=prepareBusinessDocument('invoice',draft);
 const bill=validated.invoice!;
 const doc=await PDFDocument.create();
 doc.registerFontkit(fontkit);
 doc.setTitle('Invoice '+draft.reference);
 const ink=rgb(.10,.12,.22),muted=rgb(.32,.36,.45),rule=rgb(.88,.89,.93),paper=rgb(1,1,1);
 const color=rgb(...[1,3,5].map(i=>parseInt(accent.slice(i,i+2),16)/255) as [number,number,number]);
 const art=logo?await doc.embedPng(logo):null;
 const base=await loadEditingFont('sans');
 const typefaces=fontCovers(base,validated.text)?[base]:await resolveEditingFonts(validated.text,base);
 const fonts=await Promise.all(typefaces.map(f=>doc.embedFont(f.bytes,{subset:f.subset??true})));
 const bold=await doc.embedFont((await loadEditingFont('sans-bold')).bytes,{subset:true});
 const segmenter=new Intl.Segmenter('und',{granularity:'grapheme'});
 function runs(value:string){
  if(fontCovers(base,value))return [{font:fonts[0],text:value}];
  const parts:{font:PDFFont;text:string}[]=[];
  for(const {segment} of segmenter.segment(value)){
   const font=fonts[typefaces.findIndex(face=>fontCovers(face,segment))];
   if(!font)throw Error('A character in the invoice cannot be printed. Check the text and try again.');
   const last=parts.at(-1);
   if(last?.font===font)last.text+=segment;
   else parts.push({font,text:segment});
  }
  return parts;
 }
 function width(s:string,size:number){
  return runs(s).reduce((w,r)=>w+r.font.widthOfTextAtSize(r.text,size),0);
 }
 function wrap(value:string,limit:number,size=10){
  const lines:string[]=[];
  for(const paragraph of value.trim().replace(/\r\n?/g,'\n').replace(/\t/g,'    ').split('\n')){
   let line='';
   for(const word of paragraph.split(/(\s+)/)){
    if(width(line+word,size)<=limit){line+=word;continue;}
    if(line.trim())lines.push(line.trimEnd());
    line='';
    if(width(word,size)<=limit){line=word.trimStart();continue;}
    for(const {segment} of segmenter.segment(word)){
     if(width(line+segment,size)>limit){lines.push(line);line='';}
     line+=segment;
    }
   }
   lines.push(line.trimEnd());
  }
  return lines;
 }
 let page=doc.addPage([595,842]),y=0;
 function box(x:number,top:number,w:number,h:number,fill:RGB){
  page.drawRectangle({x,y:842-top-h,width:w,height:h,color:fill});
 }
 function text(s:string,x:number,top:number,size=10,fill=ink,right=false,heavy=false){
  const parts=heavy?[{font:bold,text:s}]:runs(s);
  if(right)for(const r of parts)x-=r.font.widthOfTextAtSize(r.text,size);
  for(const r of parts){
   page.drawText(r.text,{x,y:842-top,font:r.font,size,color:fill});
   x+=r.font.widthOfTextAtSize(r.text,size);
  }
 }
 const money=(n:number)=>formatBusinessMoney(n,draft.currency);
 const compact=(n:number)=>money(n).slice(4);
 function newPage(){
  page=doc.addPage([595,842]);box(0,0,595,6,color);
  text('INVOICE',40,40,13,color,false,true);
  text('Continued',555,40,10,muted,true);y=58;
 }
 function tableHead(){
  box(40,y,515,29,color);
  for(const [x,title] of [[51,'DESCRIPTION'],[337,'QTY'],[433,'UNIT PRICE'],[544,'AMOUNT']] as const)
   text(title,x,y+19,9,paper,x!==51,true);
  y+=29;
 }
 box(0,0,595,8,color);
 if(art){
  const fit=art.scaleToFit(100,43);
  page.drawImage(art,{x:40,y:842-72,width:fit.width,height:fit.height});
 }
 text('INVOICE',art?155:40,65,28,color,false,true);
 text('Issued   '+draft.date,555,47,10,ink,true);
 if(draft.due)text('Due   '+draft.due,555,64,10,ink,true);
 y=94;
 for(const line of wrap('Reference: '+draft.reference,500,11)){text(line,40,y,11);y+=16;}
 y+=16;box(40,y,515,1,rule);y+=24;
 text('FROM',40,y,9,color,false,true);text('BILL TO',311,y,9,color,false,true);y+=19;
 const left=wrap(draft.sender,236),right=wrap(draft.recipient,238);
 for(let i=0;i<Math.max(left.length,right.length);i++){
  if(y>772)newPage();
  if(left[i])text(left[i],40,y);
  if(right[i])text(right[i],311,y);
  y+=15;
 }
 y+=14;
 if(y>702)newPage();
 tableHead();
 for(const [index,item] of draft.lines.entries()){
  const names=wrap(item.name,234);
  const height=names.length*15+20;
  if(y+height>778){newPage();tableHead();}
  names.forEach((line,i)=>text(line,51,y+21+i*15));
  text(item.quantity,337,y+21,10,ink,true);
  text(compact(bill.amounts[index]/Number(item.quantity)),433,y+21,10,ink,true);
  text(compact(bill.amounts[index]),544,y+21,10,ink,true);
  y+=height;box(40,y,515,.8,rule);
 }
 const sums=['Subtotal: '+money(bill.subtotal)];
 if(bill.discount)sums.push('Discount ('+draft.discount+'%): -'+money(bill.discount));
 sums.push('Tax ('+draft.tax+'%): '+money(bill.tax));
 if(bill.paid)sums.push('Total: '+validated.formattedTotal,'Paid: '+money(bill.paid));
 if(y+sums.length*19+72>778)newPage();
 y+=25;
 for(const s of sums){text(s,544,y,10,muted,true);y+=19;}
 box(282,y-5,273,36,color);
 text((bill.paid?'Balance due: ':'Total: ')+money(bill.balance),544,y+18,12,paper,true,true);
 y+=56;
 if(draft.notes.trim()){
  if(y>740)newPage();
  text('NOTES & PAYMENT DETAILS',40,y,9,color,false,true);y+=20;
  for(const line of wrap(draft.notes,510)){if(y>778)newPage();text(line,40,y);y+=15;}
 }
 doc.getPages().forEach((p,i)=>{
  page=p;box(40,791,515,1,rule);
  text('All amounts in '+draft.currency,40,810,9,muted);
  text('Page '+(i+1)+' of '+doc.getPageCount(),555,810,9,muted,true);
 });
 return doc.save();
}
