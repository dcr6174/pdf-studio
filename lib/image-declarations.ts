import {auditPngMetadata} from './png-metadata-audit.ts';

const MiB=1024*1024;
async function bounded(file:File){
 if(file.size>16*MiB)throw Error('Choose an image up to 16 MiB.');
 return new Uint8Array(await file.arrayBuffer());
}
const ascii=(b:Uint8Array,at:number)=>String.fromCharCode(...b.subarray(at,at+4));
const jpegError=()=>Error('Choose a complete baseline, extended sequential, or progressive JPEG.');
export async function jpegEncoding(file:File,{rejectApp1=false,visitApp2}:{rejectApp1?:boolean;visitApp2?:(payload:Uint8Array)=>void}={}){
 const b=await bounded(file),v=new DataView(b.buffer);
 if(b.length<4||b[0]!==255||b[1]!==216)throw jpegError();
 let at=2,scans=0,inScan=false,ended=false,markers=0;
 let frame:{width:number;height:number;precision:number;mode:string;components:{id:number;horizontal:number;vertical:number}[]}|undefined;
 while(at<b.length){
  if(++markers>4096)throw Error('The JPEG has too many marker segments.');
  if(inScan){
   let i=at,found=false;
   for(;i<b.length;){
    if(b[i++]!==255)continue;
    const start=i-1;
    while(b[i]===255)i++;
    const marker=b[i++];
    if(marker===0||(marker>=208&&marker<=215))continue;
    at=start;found=true;break;
   }
   inScan=false;
   if(!found)throw jpegError();
  }
  if(b[at++]!==255)throw jpegError();
  while(b[at]===255)at++;
  const marker=b[at++];
  if(marker===217){ended=true;break;}
  if(marker===216||marker===0||marker===1||(marker>=208&&marker<=215)||at+2>b.length)throw jpegError();
  if(rejectApp1&&marker===225)throw Error('Choose a JPEG without APP1 metadata (such as EXIF or XMP) to measure the stored grid.');
  const len=v.getUint16(at),d=at+2;
  if(len<2||at+len>b.length)throw jpegError();
  if(marker===226&&visitApp2)visitApp2(b.subarray(d,at+len));
  if(marker>=192&&marker<=207&&![196,200,204].includes(marker)){
   if(![192,193,194].includes(marker)||frame||len<11)throw jpegError();
   const height=v.getUint16(d+1),width=v.getUint16(d+3),count=b[d+5],precision=b[d];
   if(!width||!height||count<1||count>4||len!==8+3*count||![8,12].includes(precision)||(marker===192&&precision!==8))throw jpegError();
   const components=Array.from({length:count},(_,i)=>{
    const p=d+6+i*3,n=b[p+1];
    return {id:b[p],horizontal:n>>>4,vertical:n&15};
   });
   if(new Set(components.map(x=>x.id)).size!==count||components.some(c=>c.horizontal<1||c.horizontal>4||c.vertical<1||c.vertical>4))throw jpegError();
   frame={width,height,precision,mode:marker===192?'Baseline':marker===193?'Extended sequential':'Progressive',components};
  }else if(marker===218){
   if(!frame||len<8)throw jpegError();
   const components=frame.components,count=b[d], ids=Array.from({length:count},(_,i)=>b[d+1+2*i]);
   if(!count||count>components.length||len!==6+2*count||new Set(ids).size!==count||ids.some(id=>!components.some(c=>c.id===id)))throw jpegError();
   scans++;inScan=true;
  }
  at+=len;
 }
 if(!ended||!frame||!scans)throw jpegError();
 return {...frame,scans,trailingBytes:b.length-at,scope:'Encoded frame and scan headers only. Sampling factors describe JPEG components in file order; they do not identify a color space, verify entropy data, or determine export quality. EXIF orientation is not applied.'};
}

const webpError=()=>Error('Choose a complete animated WebP using bounded RIFF chunks.');
export async function webpTimeline(file:File){
 const b=await bounded(file),v=new DataView(b.buffer);
 if(b.length<30||ascii(b,0)!=='RIFF'||ascii(b,8)!=='WEBP'||v.getUint32(4,true)!==b.length-8)throw webpError();
 const u24=(p:number)=>b[p]+b[p+1]*256+b[p+2]*65536;
 let chunkCount=0;
 function chunk(at:number,end:number){
  if(end-at<8||++chunkCount>4096)throw webpError();
  const type=ascii(b,at),n=v.getUint32(at+4,true),d=at+8,next=d+n+(n&1);
  if(next>end||((n&1)&&b[next-1]!==0))throw webpError();
  return {type,d,n,next};
 }
 let width=0,height=0,loopCount:number|null=null,onePassMs=0;
 const frames:{x:number;y:number;width:number;height:number;startMs:number;durationMs:number;blendWithPrevious:boolean;disposeToBackground:boolean}[]=[];
 for(let at=12;at<b.length;){
  const {type,d,n,next}=chunk(at,b.length);
  if(type==='VP8X'){
   if(at!==12||n!==10||!(b[d]&2)||(b[d]&0xc1)||b[d+1]||b[d+2]||b[d+3])throw webpError();
   width=1+u24(d+4);height=1+u24(d+7);
  }else if(type==='ANIM'){
   if(!width||n!==6||loopCount!==null)throw webpError();
   loopCount=v.getUint16(d+4,true);
  }else if(type==='ANMF'){
   if(loopCount===null||n<24||frames.length>=512)throw webpError();
   const x=2*u24(d),y=2*u24(d+3),w=1+u24(d+6),h=1+u24(d+9),durationMs=u24(d+12),flags=b[d+15];
   if(x+w>width||y+h>height||(flags&0xfc))throw webpError();
   let found=false,alpha=false;
   for(let p=d+16;p<d+n;){
    const nested=chunk(p,d+n);
    if(nested.type==='ALPH'){if(alpha||found||!nested.n)throw webpError();alpha=true;}
    else if(nested.type==='VP8 '||nested.type==='VP8L'){if(found||!nested.n||(alpha&&nested.type==='VP8L'))throw webpError();found=true;}
    p=nested.next;
   }
   if(!found)throw webpError();
   frames.push({x,y,width:w,height:h,startMs:onePassMs,durationMs,blendWithPrevious:!(flags&2),disposeToBackground:!!(flags&1)});
   onePassMs+=durationMs;
  }else if(type==='VP8 '||type==='VP8L')throw webpError();
  if(!width)throw webpError();
  at=next;
 }
 if(loopCount===null||!frames.length)throw webpError();
 return {width,height,loopCount,onePassMs,frames,scope:'Stored animation declarations (0 loops means infinite). No playback or pixel decoding; viewers may clamp short durations. Image and private metadata payloads are not included.'};
}

export function edgeDiscontinuities(data:Uint8ClampedArray,width:number,height:number,matte:number,threshold:number){
 function compare(count:number,start:(i:number)=>number,end:(i:number)=>number){
  let aboveThreshold=0,maximumRgbStep=0;
  for(let i=0;i<count;i++){
   const a=start(i)*4,b=end(i)*4; let step=0;
   for(let c=0;c<3;c++){
    const left=Math.round((data[a+c]*data[a+3]+matte*(255-data[a+3]))/255);
    const right=Math.round((data[b+c]*data[b+3]+matte*(255-data[b+3]))/255);
    step=Math.max(step,Math.abs(left-right));
   }
   if(step>threshold)aboveThreshold++;
   maximumRgbStep=Math.max(maximumRgbStep,step);
  }
  return {pairs:count,aboveThreshold,maximumRgbStep};
 }
 return {leftRight:compare(height,i=>i*width,i=>i*width+width-1),topBottom:compare(width,i=>i,i=>i+width*(height-1))};
}
export async function pngTileSeam(file:File,matte:0|255,threshold:number){
 if(!Number.isInteger(threshold)||threshold<0||threshold>255)throw Error('Use a whole RGB threshold from 0 to 255.');
 const {width,height,trailingBytes,animationChunks,exifChunks}=await auditPngMetadata(file);
 if(width<2||height<2||width>4096||height>4096||width*height>4194304||trailingBytes||animationChunks||exifChunks)
  throw Error('Choose a still PNG without EXIF or appended bytes, 2–4,096 pixels per side and at most 4,194,304 total pixels.');
 let bitmap:ImageBitmap;
 try{bitmap=await createImageBitmap(file);}catch{throw Error('Could not decode this PNG.');}
 try{
  if(bitmap.width!==width||bitmap.height!==height)throw Error('Decoded dimensions do not match the PNG header.');
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  if(!ctx)throw Error('This browser does not provide a local canvas.');
  ctx.drawImage(bitmap,0,0);
  const pixels=ctx.getImageData(0,0,width,height).data;
  return {width,height,matte:matte===0?'Black':'White',threshold,...edgeDiscontinuities(pixels,width,height,matte,threshold),
   scope:'Opposite outer rows and columns only, after browser color conversion and alpha compositing on the selected matte. A small boundary step does not prove that texture gradients continue smoothly.'};
 }finally{bitmap.close();}
}
