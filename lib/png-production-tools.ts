// Physical density semantics: https://www.w3.org/TR/png-3/#11pHYs
// TexturePacker JSON Hash schema: https://www.codeandweb.com/texturepacker-online/index.html
import {auditPngMetadata} from './png-metadata-audit.ts';

const pixelLimit=4*1024*1024;
const signature=[137,80,78,71,13,10,26,10];
const ascii=(b:Uint8Array,p:number,n:number)=>String.fromCharCode(...b.subarray(p,p+n));
const json=(value:unknown)=>JSON.stringify(value,null,2)+'\n';

function checksum(bytes:Uint8Array){
 let crc=0xffffffff;
 for(const byte of bytes){crc^=byte;for(let n=0;n<8;n++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
 return (crc^0xffffffff)>>>0;
}

async function staticPng(file:File){
 const data=await auditPngMetadata(file);
 if(data.trailingBytes||data.animationChunks)throw Error('Choose a still PNG with no bytes after its end marker.');
 return data;
}

export async function setPngResolution(file:File,ppi:number){
 if(!Number.isInteger(ppi)||ppi<1||ppi>2400)throw Error('Enter a whole print resolution from 1 to 2,400 PPI.');
 const {width,height}=await staticPng(file);
 const bytes=new Uint8Array(await file.arrayBuffer()),view=new DataView(bytes.buffer);
 const ppm=Math.round(ppi/0.0254);
 const chunk=new Uint8Array(21),field=new DataView(chunk.buffer);
 field.setUint32(0,9);chunk.set([112,72,89,115],4);
 field.setUint32(8,ppm);field.setUint32(12,ppm);chunk[16]=1;
 field.setUint32(17,checksum(chunk.subarray(4,17)));
 const parts:BlobPart[]=[file.slice(0,8)];
 let written=false,found=false;
 for(let at=8;at<file.size;){
  const length=view.getUint32(at),type=ascii(bytes,at+4,4),next=at+12+length;
  if(type==='pHYs'){
   if(found||written||length!==9||bytes[at+16]>1)throw Error('The PNG has a malformed or misplaced pixel-density chunk.');
   found=true;
  }else{
   if(type==='IDAT'&&!written){parts.push(chunk);written=true;}
   parts.push(file.slice(at,next));
  }
  at=next;
 }
 const inches=(pixels:number)=>(pixels/ppm/0.0254).toFixed(3);
 return {summary:`${found?'Replaced':'Added'} pixel density: ${ppi} PPI (${ppm} pixels/metre stored on both axes)\nUnchanged raster: ${width} × ${height} pixels\nNominal print size: ${inches(width)} × ${inches(height)} inches\nYour print software may ignore this metadata. All other PNG chunks are retained; this is not a privacy scrub.`,
  download:new Blob(parts,{type:'image/png'}),filename:'pdf-studio-print-resolution.png'};
}

async function boundedBitmap(file:File){
 const {width,height,exifChunks}=await staticPng(file);
 if(exifChunks)throw Error('Use a PNG without EXIF orientation metadata for exact pixel coordinates.');
 if(width>4096||height>4096||width*height>pixelLimit)throw Error('Use a PNG up to 4,096 pixels per side and 4,194,304 total pixels.');
 let bitmap:ImageBitmap;
 try{bitmap=await createImageBitmap(file);}catch{throw Error('This browser could not decode the PNG.');}
 if(bitmap.width!==width||bitmap.height!==height){bitmap.close();throw Error('The decoded dimensions do not match the PNG header.');}
 return bitmap;
}
function canvas(w:number,h:number){
 const target=document.createElement('canvas');target.width=w;target.height=h;
 const context=target.getContext('2d',{willReadFrequently:true});
 if(!context)throw Error('Your browser does not support local canvas processing.');
 return {target,context};
}
export async function auditTransparentMargin(file:File,margin:number,minimumAlpha:number){
 if(!Number.isInteger(margin)||margin<0||margin>2048||!Number.isInteger(minimumAlpha)||minimumAlpha<1||minimumAlpha>255)throw Error('Enter a margin from 0 to 2,048 pixels and an alpha threshold from 1 to 255.');
 const bitmap=await boundedBitmap(file);
 try{
  const {width,height}=bitmap,{context}=canvas(width,height);
  context.drawImage(bitmap,0,0);
  const {data}=context.getImageData(0,0,width,height);
  let x0=width,y0=height,x1=-1,y1=-1;
  for(let y=0,i=3;y<height;y++)for(let x=0;x<width;x++,i+=4){
   if(data[i]>=minimumAlpha){x0=Math.min(x,x0);y0=Math.min(y,y0);x1=Math.max(x,x1);y1=Math.max(y,y1);}
  }
  const margins=x1<0?null:{left:x0,top:y0,right:width-1-x1,bottom:height-1-y1};
  const result={width,height,requestedMarginPx:margin,minimumAlpha,margins,belowMinimum:margins?Object.entries(margins).filter(([,v])=>v<margin).map(([side])=>side):[],
   status:margins?(Object.values(margins).every(v=>v>=margin)?'Meets requested margin':'Insufficient margin'):'No pixels meet the alpha threshold'};
  const summary=json(result);
  return {summary,download:new Blob([summary],{type:'application/json'}),filename:'pdf-studio-transparent-margins.json'};
 }finally{bitmap.close();}
}

const record=(x:unknown):x is Record<string,unknown> => !!x&&typeof x==='object'&&!Array.isArray(x);
const pixel=(n:unknown):n is number => typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<=4096;
export function readAtlas(source:string,width:number,height:number){
 if(source.length>65536)throw Error('Use atlas JSON up to 64 KiB.');
 let data:unknown;
 try{data=JSON.parse(source);}catch{throw Error('Choose valid UTF-8 atlas JSON.');}
 if(!record(data)||(!Array.isArray(data.frames)&&!record(data.frames)))throw Error('The JSON must contain a frames list or a TexturePacker frames object.');
 const native=Array.isArray(data.frames);
 if(native&&(data.width!==width||data.height!==height))throw Error('The atlas dimensions do not match the PDF Studio JSON.');
 if(!native&&record(data.meta)){
  const meta=data.meta;
  if(meta.size!==undefined&&(!record(meta.size)||meta.size.w!==width||meta.size.h!==height))throw Error('The atlas dimensions do not match the JSON Hash metadata.');
 }
 const entries:[string,unknown][]=Array.isArray(data.frames)?data.frames.map((v:unknown)=>[record(v)&&typeof v.key==='string'?v.key:'',v]):Object.entries(data.frames);
 if(!entries.length||entries.length>48)throw Error('Use an atlas with 1 to 48 frames.');
 let total=0;
 return entries.map(([key,value],i)=>{
  const invalid=()=>Error('Frame '+(i+1)+' must have a name and a whole rectangle within the PNG.');
  if(!record(value)||!key||key.length>250)throw invalid();
  const legacy=native;
  if(value.rotated!==undefined&&value.rotated!==false||value.trimmed!==undefined&&value.trimmed!==false)throw Error('Rotated or trimmed frames are not supported.');
  const rect=legacy?value:value.frame;
  if(!record(rect))throw invalid();
  const {x,y}=rect,w=legacy?rect.width:rect.w,h=legacy?rect.height:rect.h;
  if(!pixel(x)||!pixel(y)||!pixel(w)||!pixel(h)||w===0||h===0||x+w>width||y+h>height)throw invalid();
  if(!legacy){
   const s=value.spriteSourceSize,o=value.sourceSize;
   if(s!==undefined&&(!record(s)||s.x!==0||s.y!==0||s.w!==w||s.h!==h)||o!==undefined&&(!record(o)||o.w!==w||o.h!==h))
    throw Error('Only rectangular frames with no trimming or source-size offsets are supported.');
  }
  total+=w*h;
  if(total>pixelLimit)throw Error('The extracted frames exceed 4,194,304 total pixels.');
  const stem=key.replace(/\.[^.]+$/,'').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,48).replace(/^-|-$/g,'')||'frame';
  return {name:String(i+1).padStart(2,'0')+'-'+stem+'.png',x,y,w,h};
 });
}

export async function extractAtlas(files:File[]){
 const signatures=await Promise.all(files.map(async f=>new Uint8Array(await f.slice(0,8).arrayBuffer())));
 const index=signatures.findIndex(b=>signature.every((x,i)=>b[i]===x));
 if(index<0)throw Error('Choose one PNG atlas and one JSON frame description together.');
 const image=files[index],manifest=files[index===0?1:0];
 if(manifest.size>65536)throw Error('Use atlas JSON up to 64 KiB.');
 let source:string;
 try{source=new TextDecoder('utf-8',{fatal:true}).decode(await manifest.arrayBuffer());}catch{throw Error('Use UTF-8 atlas JSON.');}
 const bitmap=await boundedBitmap(image);
 try{
  const frames=readAtlas(source,bitmap.width,bitmap.height);
  const {default:JSZip}=await import('jszip');
  const archive=new JSZip(),{target,context}=canvas(1,1);
  for(const {name,x,y,w,h} of frames){
   target.width=w;target.height=h;
   context.drawImage(bitmap,x,y,w,h,0,0,w,h);
   const blob=await new Promise<Blob>((resolve,reject)=>target.toBlob(v=>v?resolve(v):reject(Error('The browser could not save a PNG frame.')),'image/png'));
   archive.file(name,await blob.arrayBuffer());
  }
  const summary=json({extracted:frames.length,frames});
  return {summary,download:await archive.generateAsync({type:'blob'}),filename:'pdf-studio-atlas-frames.zip'};
 }finally{bitmap.close();}
}
