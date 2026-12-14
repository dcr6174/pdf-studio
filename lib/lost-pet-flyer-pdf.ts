import {PDFDocument,StandardFonts,rgb,type PDFFont} from 'pdf-lib';
import {flyerDetails,type FlyerDraft} from './lost-pet-flyer.ts';

export type FlyerPhoto={jpeg:Uint8Array<ArrayBuffer>};

function lines(text:string,font:PDFFont,size:number,width:number){
 let line='';
 const result:string[]=[];
 for(const word of text.split(' ')){
  if(font.widthOfTextAtSize(word,size)>width){
   if(line){result.push(line);line='';}
   for(const c of word){
    if(font.widthOfTextAtSize(line+c,size)>width){result.push(line);line='';}
    line+=c;
   }
   continue;
  }
  const next=line?line+' '+word:word;
  if(font.widthOfTextAtSize(next,size)>width){result.push(line);line=word;}else line=next;
 }
 if(line)result.push(line);
 return result;
}

export async function makeLostPetFlyer(draft:FlyerDraft,photo:FlyerPhoto|null){
 const d=flyerDetails(draft);
 const doc=await PDFDocument.create({updateMetadata:false});
 const regular=await doc.embedFont(StandardFonts.Helvetica);
 const bold=await doc.embedFont(StandardFonts.HelveticaBold);
 try{for(const value of [d.name,d.area,d.description,d.publicContact??''])regular.encodeText(value);}
 catch{throw Error('The print font supports Latin text and common punctuation only. Replace unsupported characters before downloading.');}
 const paper:[number,number]=d.paper==='A4'?[595.28,841.89]:[612,792];
 const page=doc.addPage(paper);
 const [w,h]=paper;
 const ink=rgb(.10,.11,.13),accent=rgb(.37,.13,.24),soft=rgb(.99,.93,.95),line=rgb(.80,.77,.79);
 const pad=36,body=w-pad*2;
 const box=(x:number,y:number,width:number,height:number,color:ReturnType<typeof rgb>)=>page.drawRectangle({x,y,width,height,color});
 const center=(value:string,y:number,font:PDFFont,size:number,color=ink)=>{
  page.drawText(value,{x:(w-font.widthOfTextAtSize(value,size))/2,y,size,font,color});
 };
 box(pad,h-99,body,63,soft);
 center('MISSING '+d.kind.toUpperCase(),h-76,bold,30,accent);
 let size=photo?44:54;
 while(size>26&&bold.widthOfTextAtSize(d.name,size)>body)size--;
 if(bold.widthOfTextAtSize(d.name,size)>body)throw Error('Use a shorter pet name so it fits on one line.');
 center(d.name,h-154,bold,size);
 let cursor=h-(photo?179:218);
 if(photo){
  const image=await doc.embedJpg(photo.jpeg);
  // Fit without cropping or distortion. Avoid a huge image on paper if the user chooses a tiny source.
  const scale=Math.min(body/image.width,258/image.height,1.5);
  const width=image.width*scale,height=image.height*scale;
  box(pad,cursor-height,body,height,soft);
  page.drawImage(image,{x:(w-width)/2,y:cursor-height,width,height});
  cursor-=height+31;
 }
 const block=(label:string,value:string,font:PDFFont,point:number)=>{
  const wrapped=lines(value,font,point,body);
  const labelSize=photo?11:14;
  if(cursor-24-wrapped.length*(point+5)<39)throw Error('The flyer does not fit on one page. Shorten the description or contact details.');
  page.drawText(label,{x:pad,y:cursor,font:bold,size:labelSize,color:accent});
  cursor-=24;
  for(const row of wrapped){
   page.drawText(row,{x:pad,y:cursor,font,size:point,color:ink});cursor-=point+5;
  }
  cursor-=photo?18:31;
 };
 block('LAST SEEN · '+d.dateLabel,d.area,bold,photo?20:27);
 block('IDENTIFYING DETAILS',d.description,regular,photo?17:22);
 if(d.publicContact){
  page.drawLine({start:{x:pad,y:cursor+13},end:{x:w-pad,y:cursor+13},thickness:1,color:line});
  block('PUBLIC CONTACT FOR SIGHTINGS',d.publicContact,bold,photo?17:22);
 }
 return new Uint8Array(await doc.save());
}
