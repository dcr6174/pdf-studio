import {PDFDocument,StandardFonts,rgb,type PDFFont} from 'pdf-lib';

export const htmlPdfMaxBytes=100*1024;
export type HtmlPdfSettings={paper:'A4'|'Letter';orientation:'Portrait'|'Landscape'};
type Block={style:'heading'|'subheading'|'body';text:string;indent:number};
const discard=new Set('script style link meta title base iframe frame frameset object embed applet canvas svg math img picture audio video source track form input select textarea button template noscript'.split(' '));
const containers=new Set('address article aside blockquote dd details dialog div dl dt fieldset figcaption figure footer header main nav section summary table tbody tfoot thead'.split(' '));

export async function readHtmlDocument(file:File){
 if(!/\.html?$/i.test(file.name))throw new Error('Choose an .html or .htm file.');
 if(file.size>htmlPdfMaxBytes)throw new Error('Choose an HTML file of 100 KB or less.');
 try{return new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());}
 catch{throw new Error('Save the HTML file as UTF-8 and try again.');}
}

export function textBlocksFromHtml(source:string):Block[]{
 if(!source.trim())throw new Error('Paste some HTML or choose an HTML file first.');
 if(source.length>htmlPdfMaxBytes||new TextEncoder().encode(source).length>htmlPdfMaxBytes)throw new Error('Use 100 KB of HTML or less.');
 // Template contents have no browsing context. Never attach the template or
 // any parsed element to the live DOM. Only plain strings reach the PDF.
 const template=document.createElement('template');
 template.innerHTML=source;
 const blocks:Block[]=[];
 let buffer='',prefix='',style:Block['style']='body',indent=0;
 const flush=()=>{
  const value=buffer.replace(/[\t\r\f\u00a0 ]+/g,' ').split('\n').map(x=>x.trim()).join('\n').trim();
  if(value){blocks.push({text:prefix+value,style,indent});prefix='';}
  buffer='';
 };
 const visit=(node:Node,depth:number,listPrefix='')=>{
  if(depth>64)throw new Error('This HTML is nested too deeply. Simplify the markup and try again.');
  if(node.nodeType===3){buffer+=(node.textContent??'').replace(/[\t\r\n\f ]+/g,' ');return;}
  if(node.nodeType!==1)return;
  const el=node as Element,tag=el.localName;
  if(el.namespaceURI!=='http://www.w3.org/1999/xhtml'||discard.has(tag)||el.hasAttribute('hidden'))return;
  const children=()=>{for(const child of el.childNodes)visit(child,depth+1);};
  if(tag==='br'){buffer+='\n';return;}
  if(tag==='ul'||tag==='ol'){
   flush();const previous=indent;indent=Math.min(indent+1,5);let number=0;
   for(const child of el.children)if(child.localName==='li')visit(child,depth+1,tag==='ul'?'• ':String(++number)+'. ');
   flush();indent=previous;return;
  }
  if(tag==='tr'){
   flush();let first=true;
   for(const cell of el.children){
    if(!['th','td'].includes(cell.localName)||cell.hasAttribute('hidden'))continue;
    if(!first)buffer+=' | ';
    first=false;
    for(const child of cell.childNodes)visit(child,depth+1);
   }
   flush();return;
  }
  if(tag==='p'||tag==='li'||/^h[1-6]$/.test(tag)||containers.has(tag)){
   flush();const previous=style,previousPrefix=prefix;
   if(/^h[1-6]$/.test(tag))style=tag==='h1'?'heading':'subheading';
   if(tag==='li')prefix=listPrefix;
   children();flush();style=previous;
   if(tag==='li')prefix=previousPrefix;
   return;
  }
  children();
 };
 for(const child of template.content.childNodes)visit(child,0);
 flush();
 if(!blocks.length)throw new Error('There is no readable text in this HTML. Try a heading or paragraph.');
 return blocks;
}

function wrap(text:string,font:PDFFont,size:number,max:number){
 const lines:string[]=[];
 const width=(s:string)=>font.widthOfTextAtSize(s,size);
 for(const segment of text.split('\n')){
  let line='',lineWidth=0;
  for(const word of segment.split(/ +/).filter(Boolean)){
   const wordWidth=width(word);
   if(wordWidth<=max){
    const space=line?width(' '):0;
    if(line&&lineWidth+space+wordWidth>max){lines.push(line);line='';lineWidth=0;}
    const separator=line?' ':'';
    line+=separator+word;lineWidth+=wordWidth+(separator?space:0);
   }else{
    if(line){lines.push(line);line='';lineWidth=0;}
    for(const letter of word){
     const letterWidth=width(letter);
     if(line&&lineWidth+letterWidth>max){lines.push(line);line='';lineWidth=0;}
     line+=letter;lineWidth+=letterWidth;
    }
   }
  }
  lines.push(line);
 }
 return lines;
}

export async function htmlDocumentPdf(source:string,settings:HtmlPdfSettings){
 const blocks=textBlocksFromHtml(source);
 const doc=await PDFDocument.create(),body=await doc.embedFont(StandardFonts.Helvetica),bold=await doc.embedFont(StandardFonts.HelveticaBold);
 let frame:[number,number]=settings.paper==='Letter'?[612,792]:[595.28,841.89];
 if(settings.orientation==='Landscape')frame=[frame[1],frame[0]];
 const margin=42;
 let page=doc.addPage(frame),y=frame[1]-margin;
 const addPage=()=>{
  if(doc.getPageCount()>=40)throw new Error('This output would exceed 40 pages. Convert it in smaller sections.');
  page=doc.addPage(frame);y=frame[1]-margin;
 };
 for(const block of blocks){
  const font=block.style==='body'?body:bold;
  const size=block.style==='heading'?23:block.style==='subheading'?16:11;
  const step=size*1.4,x=margin+block.indent*16;
  let lines:string[];
  try{lines=wrap(block.text,font,size,frame[0]-x-margin-2);}
  catch{throw new Error('Some characters cannot be printed with this PDF font. Use supported Latin text or print the original page to keep its font.');}
  if(block.style!=='body'&&y-step*(Math.min(lines.length,2)+1)<margin&&y<frame[1]-margin)addPage();
  for(const line of lines){
   if(y-step<margin)addPage();
   if(line)page.drawText(line,{x,y:y-size,font,size,color:rgb(.10,.12,.18)});
   y-=step;
  }
  y-=block.style==='body'?6:9;
 }
 doc.setTitle('HTML document');
 const data=await doc.save();
 return {blob:new Blob([Uint8Array.from(data)],{type:'application/pdf'}),pages:doc.getPageCount()};
}
