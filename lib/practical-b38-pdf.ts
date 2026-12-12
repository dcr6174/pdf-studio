import {PDFDocument,StandardFonts,rgb} from 'pdf-lib';
import {papers,type Paper,type fractionSheet,type matchingSheet,type coordinateGraph} from './practical-b38.ts';
const grey=(amount:number)=>rgb(amount,amount,amount);
async function blank(paper:Paper,title:string){
 const doc=await PDFDocument.create(),page=doc.addPage([...papers[paper]]),font=await doc.embedFont(StandardFonts.Helvetica);
 doc.setTitle(title);doc.setCreator('PDF Studio');
 const {width:w,height:h}=page.getSize();
 const draw=(value:string,x:number,y:number,size=11,tone=.13)=>page.drawText(value,{x,y,size,font,color:grey(tone)});
 const line=(x:number,y:number,X:number,Y:number,thickness=.45,tone=.7)=>page.drawLine({start:{x,y},end:{x:X,y:Y},thickness,color:grey(tone)});
 return {doc,page,w,h,draw,line,font};
}
export async function fractionPdf(data:ReturnType<typeof fractionSheet>,paper:Paper,key:boolean){
 const title=key?'Fraction strips model key':'Fraction strips practice worksheet';
 const {doc,page,w,h,draw,line}=await blank(paper,title);
 draw(title,35,h-47,22);
 draw(key?'Equal-length strips show how much each fraction represents.':'Shade the number of equal parts shown in each fraction.',35,h-69);
 const left=105,right=w-35;
 for(const [i,p] of data.entries()){
  const bottom=h-119-i*63, step=(right-left)/p.denominator;
  draw(p.numerator+'/'+p.denominator,35,bottom+9,14);
  if(key&&p.numerator)page.drawRectangle({x:left,y:bottom,width:step*p.numerator,height:26,color:rgb(.35,.62,.82)});
  for(let j=0;j<=p.denominator;j++)line(left+j*step,bottom,left+j*step,bottom+26,.6,.22);
  line(left,bottom,right,bottom,.6,.22);line(left,bottom+26,right,bottom+26,.6,.22);
 }
 return doc.save();
}
export async function matchingPdf(data:ReturnType<typeof matchingSheet>,paper:Paper,key:boolean){
 const title=key?'Paired-term matching answer key':'Paired-term matching worksheet';
 const {doc,w,h,draw,line,font}=await blank(paper,title);
 draw(title,35,h-47,22);
 draw(key?'Use the letter beside each numbered term to check the worksheet.':'Write the matching letter on each blank beside the numbered term.',35,h-68);
 const mid=w/2;
 draw('Numbered terms',35,h-102,12);
 draw('Lettered choices',mid+20,h-102,12);
 for(let i=0;i<data.left.length;i++){
  const y=h-132-i*52;
  const left=data.left[i],right=data.right[i],letter=String.fromCharCode(65+i);
  const resize=(t:string,limit:number)=>Math.min(12,limit/font.widthOfTextAtSize(t,1));
  draw((i+1)+'.',35,y,12);
  draw(left,55,y,resize(left,mid-130));
  if(key)draw(data.answers[i],mid-42,y,12);else line(mid-58,y-2,mid-25,y-2,.7,.35);
  draw(letter+'.',mid+20,y,12);
  draw(right,mid+42,y,resize(right,mid-82));
  line(35,y-15,w-35,y-15,.4,.78);
 }
 return doc.save();
}
export async function graphPdf(data:ReturnType<typeof coordinateGraph>){
 const {doc,w,h,draw,line}=await blank(data.paper,'Coordinate graph paper');
 const {halfX,halfY,step,interval}=data, cx=w/2,cy=h/2;
 const left=cx-halfX*step,right=cx+halfX*step,bottom=cy-halfY*step,top=cy+halfY*step;
 draw('Coordinate graph paper',35,h-28,16);
 draw(data.spacing+' mm squares / print at Actual Size',35,20,10);
 for(let i=-halfX;i<=halfX;i++){
  const x=cx+i*step;
  line(x,bottom,x,top,i===0?1:i%interval===0?.7:.35,i===0?.11:i%interval===0?.49:.76);
  if(i&&i%interval===0)draw(String(i),x+2,cy+3,7);
 }
 for(let i=-halfY;i<=halfY;i++){
  const y=cy+i*step;
  line(left,y,right,y,i===0?1:i%interval===0?.7:.35,i===0?.11:i%interval===0?.49:.76);
  if(i&&i%interval===0)draw(String(i),cx+3,y+2,7);
 }
 draw('0',cx+3,cy+3,7);draw('x',right+5,cy-3,9);draw('y',cx-3,top+8,9);
 return doc.save();
}
