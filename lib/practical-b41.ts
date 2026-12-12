export const practicalB41Slugs=['printable-folded-name-tents','seeded-group-divider','even-mounting-mark-planner'] as const;
export type PracticalB41Slug=(typeof practicalB41Slugs)[number];
export const isPracticalB41=(s:string):s is PracticalB41Slug=>(practicalB41Slugs as readonly string[]).includes(s);
const pt=(mm:number)=>mm*72/25.4;
function names(source:string,max:number){
 if(source.length>4000)throw Error('Keep the name list within 4,000 characters.');
 const rows=source.trim().split(/\r\n|\n|\r/).map(line=>line.trim().normalize('NFC'));
 if(!rows.length||rows.length>max||rows.some(n=>!n||n.length>60||/[\p{C}\u2028\u2029]/u.test(n)))throw Error('Enter 1 to '+max+' names, one per line, up to 60 characters each. Remove empty lines.');
 return rows;
}
export async function foldedNameTents(source:string,paper:string){
 const rows=names(source,40);
 if(paper!=='A4'&&paper!=='Letter')throw Error('Choose A4 or US Letter.');
 const {PDFDocument, StandardFonts, degrees, rgb}=await import('pdf-lib');
 const pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.HelveticaBold);
 const [w,h]=paper==='A4'?[210,297]:[215.9,279.4],ink=rgb(0.13,.12,.18);
 for(const name of rows){try{font.encodeText(name);}catch{throw Error('The PDF font supports Latin names and common accents, not all scripts. Use compatible text.');}}
 pdf.setTitle('Folded name tents');
 for(let start=0;start<rows.length;start+=4){
  const page=pdf.addPage([pt(w),pt(h)]),left=(w-176)/2;
  for(const [i,name] of rows.slice(start,start+4).entries()){
   const bottom=h-13-60-i*65, mid=bottom+30;
   page.drawRectangle({x:pt(left),y:pt(bottom),width:pt(176),height:pt(60),borderWidth:.6,borderColor:ink});
   page.drawLine({start:{x:pt(left),y:pt(mid)},end:{x:pt(left+176),y:pt(mid)},thickness:.65,dashArray:[4,4],color:ink});
   const size=Math.min(25,pt(158)/font.widthOfTextAtSize(name,1)),textWidth=font.widthOfTextAtSize(name,size);
   page.drawText(name,{x:pt(w/2)-textWidth/2,y:pt(bottom+15)-size*.32,size,font,color:ink});
   page.drawText(name,{x:pt(w/2)+textWidth/2,y:pt(bottom+45)+size*.32,size,font,color:ink,rotate:degrees(180)});
  }
 }
 return {count:rows.length,pages:pdf.getPageCount(),bytes:await pdf.save({useObjectStreams:false})};
}
export function seededGroups(source:string,count:string,seed:string){
 const list=names(source,60),n=Number(count);
 if(!/^\d{1,2}$/.test(count)||n<2||n>12||n>list.length)throw Error('Choose 2 to 12 groups, with at least one participant each.');
 if(!/^\d{1,10}$/.test(seed)||Number(seed)>4294967295)throw Error('Use a whole seed from 0 to 4,294,967,295.');
 if(new Set(list.map(n=>n.toLowerCase())).size!==list.length)throw Error('Use distinct participant names; add a label if two people share a name.');
 let state=Number(seed)>>>0;
 const next=()=>{state=(state+0x9e3779b9)>>>0;let h=Math.imul(state^(state>>>16),0x21f0aaad);h=Math.imul(h^(h>>>15),0x735a2d97);return (h^(h>>>15))>>>0;};
 for(let i=list.length-1;i>0;i--){const j=next()%(i+1);[list[i],list[j]]=[list[j],list[i]];}
 const groups=Array.from({length:n},()=>[] as string[]);
 list.forEach((name,i)=>groups[i%n].push(name));
 return {participants:list.length,groups};
}
function micros(text:string,name:string){
 const m=/^(\d{1,6})(?:\.(\d{1,3}))?$/.exec(text.trim());
 if(!m)throw Error(name+' needs millimetres with up to three decimal places.');
 const n=Number(m[1])*1000+Number((m[2]??'').padEnd(3,'0'));if(n>100000000)throw Error(name+' cannot exceed 100,000 mm.');return n;
}
export function mountingMarks(span:string,left:string,right:string,count:string){
 const length=micros(span,'Span'),a=micros(left,'Start setback'),b=micros(right,'End setback'),n=Number(count);
 if(!/^\d{1,3}$/.test(count)||n<2||n>100)throw Error('Choose 2 to 100 marks.');
 if(length<=a+b)throw Error('The setbacks must leave a positive span between the first and last marks.');
 const den=n-1,gap=length-a-b;
 if(gap<den)throw Error('Leave at least 0.001 mm between marks at the displayed precision.');
 const round=(x:number)=>Math.floor((x+Math.floor(den/2))/den)/1000;
 return {nominalGap:round(gap),positions:Array.from({length:n},(_,i)=>a/1000+round(i*gap)).map(x=>Number(x.toFixed(3)))};
}
