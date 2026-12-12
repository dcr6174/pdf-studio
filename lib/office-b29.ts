/** Local, deliberately small Office authoring workflows; no network or formula evaluation. */
import {parseReconcileCsv} from './csv-key-reconcile.ts';
import {auditPngMetadata} from './png-metadata-audit.ts';
import {auditJpegExif} from './jpeg-exif-audit.ts';

const MiB=1048576;
const blockedXmlCodePoints=(value:string)=>Array.from(value).some(ch=>{
 const n=ch.codePointAt(0)!;
 return (n<32&&n!==9&&n!==10&&n!==13)||(n>=0xd800&&n<=0xdfff)||n===0xfffe||n===0xffff;
});
async function localText(file:File,limit:number){
 if(!file.size||file.size>limit)throw Error('Choose a non-empty file within the stated limit.');
 try{return new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());}
 catch{throw Error('Save the source as valid UTF-8 and try again.');}
}

type MdBlock={kind:'heading'|'bullet'|'paragraph';level?:number;text:string};
export function readWordMarkdown(source:string):MdBlock[]{
 if(new TextEncoder().encode(source).length>256*1024||blockedXmlCodePoints(source))throw Error('Use UTF-8 Markdown up to 256 KiB without unsupported control characters.');
 const lines=source.replace(/^\uFEFF/,'').replaceAll('\r\n','\n').replaceAll('\r','\n').split('\n');
 if(lines.length>1500||lines.some(line=>line.length>6000))throw Error('Use up to 1,500 lines and 6,000 characters per line.');
 const blocks:MdBlock[]=[];
 let paragraph:string[]=[];
 const flush=()=>{if(paragraph.length)blocks.push({kind:'paragraph',text:paragraph.join(' ')});paragraph=[];};
 let fence:string|undefined;
 for(const line of lines){
  const boundary=/^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
  if(fence||boundary){
   flush();blocks.push({kind:'paragraph',text:line});
   if(!fence&&boundary)fence=boundary[1];
   else if(fence&&boundary&&boundary[1][0]===fence[0]&&boundary[1].length>=fence.length&&!boundary[2].trim())fence=undefined;
   continue;
  }
  const heading=/^ {0,3}(#{1,6})[ \t]+(.+)$/.exec(line);
  const bullet=/^ {0,3}[-+*][ \t]+(.+)$/.exec(line);
  if(heading){flush();blocks.push({kind:'heading',level:heading[1].length,text:heading[2]});}
  else if(bullet){flush();blocks.push({kind:'bullet',text:bullet[1]});}
  else if(!line.trim())flush();
  else paragraph.push(line.trim());
 }
 flush();
 if(!blocks.length)throw Error('The Markdown has no text to convert.');
 return blocks;
}

export async function markdownToOffice(file:File){
 const blocks=readWordMarkdown(await localText(file,256*1024));
 const {Document,HeadingLevel,Packer,Paragraph,TextRun}=await import('docx');
 const levels=[HeadingLevel.HEADING_1,HeadingLevel.HEADING_2,HeadingLevel.HEADING_3,HeadingLevel.HEADING_4,HeadingLevel.HEADING_5,HeadingLevel.HEADING_6];
 const children=blocks.map(block=>new Paragraph({children:[new TextRun(block.text)],
  ...(block.kind==='heading'?{heading:levels[(block.level??1)-1]}:block.kind==='bullet'?{bullet:{level:0}}:{})}));
 const doc=new Document({creator:'PDF Studio',title:'Converted Markdown',sections:[{children}]});
 const head=blocks.filter(b=>b.kind==='heading').length, bullets=blocks.filter(b=>b.kind==='bullet').length;
 return {bytes:await Packer.toArrayBuffer(doc),summary:`Created ${blocks.length} editable paragraphs, including ${head} headings and ${bullets} bullet items.`};
}

export async function csvToOffice(file:File){
 const source=await localText(file,MiB);
 if(blockedXmlCodePoints(source))throw Error('CSV contains a control character that is not supported in Excel XML.');
 const {headers,rows}=parseReconcileCsv(source);
 if((rows.length+1)*headers.length>75000)throw Error('Use up to 75,000 cells, including the header row.');
 const x=await import('xlsx');
 // Explicit string cell types. Never create worksheet formula fields, hyperlinks or external relationships.
 const s=x.utils.aoa_to_sheet([headers,...rows]);
 const w=x.utils.book_new();x.utils.book_append_sheet(w,s,'Data');
 return {bytes:x.write(w,{type:'array',bookType:'xlsx',bookSST:true,compression:true}) as ArrayBuffer,
  summary:`Created one worksheet with ${rows.length} data rows and ${headers.length} columns. All cells are text.`};
}

function safeSize(w:number,h:number){
 if(!w||!h||w>4096||h>4096||w*h>4194304)throw Error('Use photos up to 4,096 pixels on each side and 4,194,304 total pixels.');
}
function imageKind(bytes:Uint8Array){
 if(bytes.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v))return 'png';
 if(bytes.length>=3&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'jpeg';
 throw Error('Choose a still PNG or JPEG image.');
}
export function jpegDimensions(b:Uint8Array){
 let p=2;
 while(p+4<b.length){
  if(b[p++]!==0xff)break;
  while(b[p]===0xff&&p<b.length)p++;
  const marker=b[p++];
  if(p+2>b.length||marker===0xda||marker===0xd9)break;
  if(marker===1)continue;
  const n=b[p]*256+b[p+1];
  if(n<2||p+n>b.length)break;
  if(marker>=0xc0&&marker<=0xcf&&![0xc4,0xc8,0xcc].includes(marker)){
   if(![0xc0,0xc2].includes(marker)||n<8||b[p+2]!==8)throw Error('Use a normal 8-bit baseline or progressive JPEG.');
   return {height:b[p+3]*256+b[p+4],width:b[p+5]*256+b[p+6]};
  }
  p+=n;
 }
 throw Error('Cannot read dimensions in the supported JPEG header.');
}
export async function prepareSlidePhoto(file:File){
 if(file.size<8||file.size>4*MiB)throw Error('Choose an image up to 4 MiB per file.');
 const header=new Uint8Array(await file.slice(0,2*MiB).arrayBuffer());
 const kind=imageKind(header);
 const size=kind==='png'?await auditPngMetadata(file):jpegDimensions(header);
 if('animationChunks' in size&&size.animationChunks)throw Error('Animated PNG is not supported.');
 if('exifChunks' in size&&size.exifChunks)throw Error('Use a PNG without EXIF orientation metadata or export it as a new PNG first.');
 safeSize(size.width,size.height);
 const orientation=kind==='jpeg'?(await auditJpegExif(file)).orientation??1:1;
 const rotated=orientation>=5;
 if(typeof createImageBitmap==='undefined')throw Error('This converter needs local image decoding in a modern browser.');
 let image:ImageBitmap;
 try{image=await createImageBitmap(new Blob([file],{type:'image/'+kind}),{imageOrientation:'from-image'});}
 catch{throw Error('This image could not be decoded.');}
 try{
  if(image.width!==(rotated?size.height:size.width)||image.height!==(rotated?size.width:size.height))
   throw Error('The decoded photo does not match its declared size or orientation.');
  const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('Local image conversion is unavailable.');
  ctx.drawImage(image,0,0);
  const data=canvas.toDataURL('image/'+kind,0.91);
  canvas.width=1;canvas.height=1;
  if(!data.startsWith('data:image/'+kind+';base64,')||data.length>24*MiB)throw Error('The re-encoded photo is too large to export.');
  return {data,width:image.width,height:image.height};
 }finally{image.close();}
}
export function placeSlidePhoto(width:number,height:number,layout:string){
 if(layout!=='Widescreen'&&layout!=='Standard')throw Error('Choose Widescreen or Standard.');
 safeSize(width,height);
 const slide={width:layout==='Standard'?10:40/3,height:7.5};
 const scale=Math.min((slide.width-0.5)/width,(slide.height-0.5)/height);
 const w=width*scale,h=height*scale;
 return {x:(slide.width-w)/2,y:(slide.height-h)/2,w,h};
}
export async function photosToOffice(files:File[],layout:string){
 if(files.length<1||files.length>12||files.reduce((n,f)=>n+f.size,0)>20*MiB)throw Error('Choose one to twelve files totaling up to 20 MiB.');
 placeSlidePhoto(1,1,layout);
 const {default:Pptx}=await import('pptxgenjs');
 const deck=new Pptx();deck.layout=layout==='Standard'?'LAYOUT_4x3':'LAYOUT_WIDE';deck.author='PDF Studio';deck.title='Photo slides';
 let totalData=0;
 for(const file of files){
  const p=await prepareSlidePhoto(file);
  totalData+=p.data.length;
  if(totalData>40*MiB)throw Error('The re-encoded photos are too large; choose fewer or smaller images.');
  deck.addSlide().addImage({data:p.data,...placeSlidePhoto(p.width,p.height,layout)});
 }
 const bytes=await deck.write({outputType:'arraybuffer',compression:true});
 if(!(bytes instanceof ArrayBuffer))throw Error('The browser could not produce a presentation file.');
 return {bytes,summary:`Created ${files.length} photo ${files.length===1?'slide':'slides'} in ${layout.toLowerCase()} layout, in the displayed order.`};
}
