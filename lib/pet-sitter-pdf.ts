import {verifyPetSheet,type PetSheet} from './pet-sitter-sheet.ts';
import type {PDFFont} from 'pdf-lib';

function wrapLine(value:string,font:PDFFont,size:number,width:number){
  if(!value)return [];
  const lines:string[]=[];
  let line='';
  for(const token of value.split(' ')){
    const withSpace=line?line+' '+token:token;
    if(font.widthOfTextAtSize(withSpace,size)<=width){line=withSpace;continue;}
    if(line){lines.push(line);line='';}
    for(const c of token){
      if(font.widthOfTextAtSize(line+c,size)>width){lines.push(line);line='';}
      line+=c;
    }
  }
  if(line)lines.push(line);
  return lines;
}
export async function petSitterPdf(sheet:PetSheet){
  const details=verifyPetSheet(sheet);
  const {PDFDocument,StandardFonts,rgb}=await import('pdf-lib');
  const doc=await PDFDocument.create();
  const plain=await doc.embedFont(StandardFonts.Helvetica);
  const strong=await doc.embedFont(StandardFonts.HelveticaBold);
  const chars=new Set(plain.getCharacterSet());
  const lines=[details.visit,details.next,...details.pets.flatMap(p=>[p.name,p.times,p.food,p.routine]),
    ...details.contacts.flatMap(c=>[c.name,c.reach])];
  for(const value of lines){
    if([...value].some(c=>!chars.has(c.codePointAt(0)!)))throw Error('The PDF font cannot print a character in an included field. Use Latin-script text and common punctuation.');
  }
  const page=doc.addPage(details.paper==='A4'?[595.28,841.89]:[612,792]);
  const {width,height}=page.getSize();
  const margin=36, content=width-margin*2;
  const ink=rgb(.09,.15,.22), accent=rgb(.10,.30,.38), faint=rgb(.90,.94,.96);
  doc.setTitle('Pet Sitter Handoff');doc.setAuthor('PDF Studio');
  let y=height-47;
  function line(value:string,x:number,size:number,font:PDFFont,color=ink){
    if(y<39)throw Error('The content does not fit one page. Shorten the longest notes.');
    page.drawText(value,{x,y,size,font,color});
  }
  function paragraph(value:string,x=margin,available=content,font=plain){
    for(const item of wrapLine(value,font,11,available)){line(item,x,11,font);y-=15;}
  }
  function divider(){
    if(y<44)throw Error('The content does not fit one page. Shorten the longest notes.');
    page.drawLine({start:{x:margin,y:y+3},end:{x:width-margin,y:y+3},color:faint,thickness:1});
    y-=13;
  }

  line('PET CARE HANDOFF',margin,10,strong,accent);y-=28;
  line('Pet sitter instructions',margin,24,strong);y-=25;
  if(details.visit){paragraph('Visit: '+details.visit);y-=5;}
  for(const [i,p] of details.pets.entries()){
    divider();
    line((i+1)+'. '+p.name,margin,15,strong,accent);y-=20;
    paragraph('When: '+p.times);
    paragraph('Per feeding, for '+p.name+' only: '+p.amount+' '+p.unit,margin,content,strong);
    paragraph('Food: '+p.food);
    if(p.routine)paragraph('Routine: '+p.routine);
    y-=8;
  }
  if(details.next){
    divider();line('Next handoff',margin,13,strong,accent);y-=18;paragraph(details.next);y-=7;
  }
  if(details.contacts.length){
    divider();line('Who to call',margin,13,strong,accent);y-=18;
    details.contacts.forEach((c,i)=>paragraph((i+1)+'. '+c.label+': '+c.name+' | '+c.reach));
  }
  doc.setSubject('Owner-entered care instructions');
  const bytes=await doc.save();
  return new Uint8Array(bytes);
}
