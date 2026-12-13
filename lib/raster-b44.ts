import {encodeRgba} from './b35-raster-archive.ts';
import {jpegEncoding} from './image-declarations.ts';
import {openBoundedRgbPng} from './raster-b38.ts';

const MiB=1024*1024;
const iccSignature=new TextEncoder().encode('ICC_PROFILE\0');
export async function extractJpegProfile(file:File){
 if(file.size>4*MiB)throw Error('Choose a JPEG up to 4 MiB.');
 const segments=new Map<number,Uint8Array>();
 let total=0,count=0;
 const jpeg=await jpegEncoding(file,{visitApp2(payload){
  if(!iccSignature.every((v,i)=>payload[i]===v))return;
  const seq=payload[12],declared=payload[13];
  if(payload.length<15||!seq||!declared||seq>declared||(count&&declared!==count)||segments.has(seq))throw Error('The JPEG has inconsistent ICC segment numbers.');
  count=declared;total+=payload.length-14;
  if(total>MiB)throw Error('Choose a JPEG with a profile up to 1 MiB.');
  segments.set(seq,payload.subarray(14));
 }});
 if(jpeg.trailingBytes)throw Error('Choose a JPEG without appended data.');
 if(!count)throw Error('No embedded ICC profile was found in this JPEG.');
 if(segments.size!==count)throw Error('The JPEG has missing ICC profile segments.');
 const output=new Uint8Array(total);let cursor=0;
 for(let n=1;n<=count;n++){const segment=segments.get(n)!;output.set(segment,cursor);cursor+=segment.length;}
 if(total<132||new DataView(output.buffer).getUint32(0)!==total||
    new TextDecoder().decode(output.subarray(36,40))!=='acsp')throw Error('The reassembled ICC header or its declared size is invalid.');
 return {summary:total+' profile bytes from '+count+' JPEG segment'+(count===1?'':'s')+'. Profile behavior was not validated.',
  filename:'pdf-studio-embedded-profile.icc',download:new Blob([output],{type:'application/vnd.iccprofile'})};
}

const whitespace=(x:number)=>x===9||x===10||x===11||x===12||x===13||x===32;
export function readBinaryPgm(bytes:Uint8Array){
 if(bytes.length>4*MiB||bytes[0]!==80||bytes[1]!==53||!whitespace(bytes[2]))throw Error('Choose one binary P5 PGM image up to 4 MiB.');
 let cursor=2;
 function token(){
  while(cursor<bytes.length&&cursor<4096){
   if(whitespace(bytes[cursor]))cursor++;
   else if(bytes[cursor]===35){while(cursor<bytes.length&&cursor<4096&&bytes[cursor]!==10&&bytes[cursor]!==13)cursor++;}
   else break;
  }
  let value=0,digits=0;
  while(bytes[cursor]>=48&&bytes[cursor]<=57&&cursor<4096){
   if(++digits>5)throw Error('The PGM header contains an invalid number.');
   value=10*value+bytes[cursor++]-48;
  }
  if(!digits||!whitespace(bytes[cursor]))throw Error('Choose a PGM with a valid plain numeric P5 header.');
  return value;
 }
 const width=token(),height=token(),max=token();
 if(width<1||height<1||width>768||height>768||max<1||max>65535)throw Error('Use PGM dimensions up to 768 × 768 and a max value from 1 to 65,535.');
 const base=cursor+1, step=max>255?2:1;
 if(bytes.length-base!==width*height*step)throw Error('The PGM raster must follow one separator byte and have exactly the declared length.');
 const rgba=new Uint8Array(width*height*4);
 for(let i=0;i<width*height;i++){
  const at=base+i*step, v=step===1?bytes[at]:(bytes[at]<<8)|bytes[at+1];
  if(v>max)throw Error('A PGM sample exceeds the declared maximum.');
  const gray=Math.round(v*255/max);
  rgba.fill(gray,4*i,4*i+3);rgba[4*i+3]=255;
 }
 return {width,height,rgba,max};
}
export async function pgmToPng(file:File){
 if(file.size>4*MiB)throw Error('Choose one binary P5 PGM image up to 4 MiB.');
 const {width,height,max,rgba}=readBinaryPgm(new Uint8Array(await file.arrayBuffer()));
 return {summary:width+' × '+height+' opaque pixels · input maximum '+max+' scaled to 255',
  filename:'pdf-studio-pgm-grayscale.png',download:new Blob([(await encodeRgba(width,height,rgba)).slice()],{type:'image/png'})};
}

export function focusBand(input:{width:number;height:number;data:Uint8Array},axis:string,first:number,last:number,feather:number,radius:number){
 const {width:w,height:h,data}=input;
 if(!['Horizontal','Vertical'].includes(axis))throw Error('Choose a horizontal or vertical focus band.');
 const horizontal=axis==='Horizontal',limit=horizontal?h:w;
 if(![first,last,feather,radius].every(Number.isInteger)||first<1||last<first||last>limit||feather<1||feather>256||radius<1||radius>24)
  throw Error('Use a valid inclusive focus band, transition 1–256 pixels and blur radius 1–24 pixels.');
 const stride=w+1, sums=new Float64Array(4*stride*(h+1));
 // Sum alpha-weighted channels so hidden colors do not spread into visible pixels.
 for(let y=1;y<=h;y++)for(let x=1;x<=w;x++){
  const i=(y*stride+x)*4,p=((y-1)*w+x-1)*4,a=data[p+3];
  for(let c=0;c<4;c++)sums[i+c]=sums[i-4+c]+sums[i-stride*4+c]-sums[i-stride*4-4+c]+(c===3?a:data[p+c]*a);
 }
 const sum=(a:number,b:number,c:number,d:number,k:number)=>sums[(d*stride+c)*4+k]-sums[(b*stride+c)*4+k]-sums[(d*stride+a)*4+k]+sums[(b*stride+a)*4+k];
 const out=data.slice();
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const line=(horizontal?y:x)+1,dist=Math.max(first-line,line-last,0),r=Math.round(radius*Math.min(1,dist/feather));
  if(!r)continue;
  const x0=Math.max(0,x-r),x1=Math.min(w,x+r+1),y0=Math.max(0,y-r),y1=Math.min(h,y+r+1),i=4*(y*w+x);
  const sumA=sum(x0,y0,x1,y1,3),a=Math.round(sumA/((x1-x0)*(y1-y0)));
  for(let c=0;c<3;c++)out[i+c]=a?Math.round(sum(x0,y0,x1,y1,c)/sumA):0;
  out[i+3]=a;
 }
 return out;
}
export async function pngFocusBand(file:File,axis:string,first:number,last:number,feather:number,radius:number){
 const image=await openBoundedRgbPng(file,true);
 const data=focusBand(image,axis,first,last,feather,radius);
 return {summary:image.width+' × '+image.height+' pixels · kept '+axis.toLowerCase()+' band '+first+'–'+last+' sharp.',
  filename:'pdf-studio-png-focus-band.png',download:new Blob([(await encodeRgba(image.width,image.height,data)).slice()],{type:'image/png'})};
}
