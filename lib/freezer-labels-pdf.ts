import {PDFDocument,rgb} from 'pdf-lib';
import {LABEL_HEIGHT,LABEL_PAPERS,LABEL_WIDTH,LABELS_PER_SHEET,MAX_LABELS,labelPosition,type FreezerLabel,type LabelPaper} from './freezer-labels.ts';

const dpi = 300 / 72;
const ink = '#17212a';
function direction(s:string):CanvasDirection {
 return /^[^\p{L}]*[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/u.test(s)?'rtl':'ltr';
}

function drawLine(ctx:CanvasRenderingContext2D,text:string,x:number,right:number,y:number,size:number,weight:number){
 ctx.font=`${weight} ${size}px system-ui, sans-serif`;
 ctx.direction=direction(text);
 ctx.textAlign=ctx.direction==='rtl'?'right':'left';
 ctx.fillText(text,ctx.direction==='rtl'?right:x,y,right-x);
}
function chunks(ctx:CanvasRenderingContext2D,text:string,width:number){
 if(ctx.measureText(text).width<=width) return [text];
 const segments=typeof Intl.Segmenter==='function'
   ? Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text),x=>x.segment)
   : Array.from(text);
 let latest=0,space=0,first='';
 for(let i=0;i<segments.length;i++){
   first+=segments[i];
   if(ctx.measureText(first).width>width)break;
   latest=i+1;
   if(segments[i]===' ')space=i+1;
 }
 const split=space>latest/2?space:Math.max(1,latest);
 return [segments.slice(0,split).join('').trimEnd(),segments.slice(split).join('').trimStart()];
}
function labelImage(label:FreezerLabel,canvas:HTMLCanvasElement):Promise<ArrayBuffer>{
 const ctx=canvas.getContext('2d',{alpha:false});
 if(!ctx)throw Error('This browser could not draw the print labels.');
 ctx.setTransform(canvas.width/LABEL_WIDTH,0,0,canvas.height/LABEL_HEIGHT,0,0);
 ctx.fillStyle='#ffffff';
 ctx.fillRect(0,0,LABEL_WIDTH,LABEL_HEIGHT);
 ctx.fillStyle=ink;
 ctx.textBaseline='alphabetic';
 ctx.font='700 17px system-ui, sans-serif';
 const lines=chunks(ctx,label.name,LABEL_WIDTH-28);
 lines.forEach((line,i)=>drawLine(ctx,line,14,LABEL_WIDTH-14,25+i*18,17,700));
 ctx.strokeStyle='#596672';
 ctx.lineWidth=.55;
 ctx.beginPath();
 ctx.moveTo(14,52);
 ctx.lineTo(LABEL_WIDTH-14,52);
 ctx.stroke();
 drawLine(ctx,'Packed '+label.packed,14,LABEL_WIDTH-14,68,10.5,600);
 if(label.useFirst)drawLine(ctx,'Use first '+label.useFirst,LABEL_WIDTH*.52,LABEL_WIDTH-14,68,10.5,600);
 if(label.note)drawLine(ctx,label.note,14,LABEL_WIDTH-14,84,10.5,400);
 return new Promise((resolve,reject)=>{
  canvas.toBlob(blob=>{
    if(!blob){reject(Error('This browser could not export the label image.'));return;}
    blob.arrayBuffer().then(resolve,reject);
  },'image/png');
 });
}

export async function makeFreezerLabelsPdf(labels:readonly FreezerLabel[],paper:LabelPaper,signal:AbortSignal){
 if(labels.length<1||labels.length>MAX_LABELS)throw Error('Prepare 1 to 96 labels first.');
 signal.throwIfAborted();
 const doc=await PDFDocument.create();
 doc.setTitle('Freezer labels');
 const p=LABEL_PAPERS[paper];
 const canvas=document.createElement('canvas');
 canvas.width=Math.round(LABEL_WIDTH*dpi);canvas.height=Math.round(LABEL_HEIGHT*dpi);
 const embeds=new Map<FreezerLabel,Awaited<ReturnType<typeof doc.embedPng>>>();
 try{
  for(let offset=0;offset<labels.length;offset+=LABELS_PER_SHEET){
   const page=doc.addPage([p.width,p.height]);
   for(let i=0;i<LABELS_PER_SHEET&&offset+i<labels.length;i++){
    signal.throwIfAborted();
    const label=labels[offset+i];
    let image=embeds.get(label);
    if(!image){image=await doc.embedPng(await labelImage(label,canvas));embeds.set(label,image);}
    const pos=labelPosition(paper,i),y=p.height-pos.y-LABEL_HEIGHT;
    page.drawImage(image,{x:pos.x,y,width:LABEL_WIDTH,height:LABEL_HEIGHT});
    page.drawRectangle({x:pos.x,y,width:LABEL_WIDTH,height:LABEL_HEIGHT,borderWidth:.55,borderColor:rgb(.26,.32,.38)});
   }
  }
  signal.throwIfAborted();
  const bytes=await doc.save();
  signal.throwIfAborted();
  return bytes;
 }finally{canvas.width=0; canvas.height=0;}
}
