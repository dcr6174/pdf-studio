import JSZip from 'jszip';
import {auditPngMetadata} from './png-metadata-audit.ts';
import {openStillPng} from './raster-b28.ts';
import {encodeRgba} from './raster-b30.ts';

type Raster={width:number;height:number;data:Uint8ClampedArray};
const cap=4*1024*1024, countCap=524288;
function bounded(b:Uint8Array){if(!b.length||b.length>cap)throw Error('Choose a nonempty file up to 4 MiB.');}
function dimensions(w:number,h:number){if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w>1024||h>1024||w*h>countCap)throw Error('Use up to 1,024 pixels per side and 524,288 total pixels.');}
function viewOf(b:Uint8Array){return new DataView(b.buffer,b.byteOffset,b.byteLength);}
const pngSignature=[137,80,78,71,13,10,26,10];

export async function unpackIcon(b:Uint8Array){
 bounded(b);
 const d=viewOf(b);
 if(b.length<6||d.getUint16(0,true)!==0||d.getUint16(2,true)!==1)throw Error('Choose a Windows ICO file, not a cursor or another image format.');
 const n=d.getUint16(4,true),table=6+n*16;
 if(!n||n>24||table>b.length)throw Error('Use an ICO with 1–24 complete directory entries.');
 const frames:Array<{name:string;bytes:Uint8Array;start:number;end:number}>=[];
 for(let i=0;i<n;i++){
  const p=6+16*i,w=b[p]||256,h=b[p+1]||256,len=d.getUint32(p+8,true),start=d.getUint32(p+12,true),end=start+len;
  if(b[p+3]||start<table||len<8||end>b.length||frames.some(x=>x.start<end&&start<x.end))throw Error('An ICO frame is truncated, overlaps another entry, or has an invalid offset.');
  const bytes=b.slice(start,end);
  if(!pngSignature.every((v,j)=>bytes[j]===v))throw Error('Every frame must already contain PNG data. Legacy bitmap/DIB frames are not supported.');
  const report=await auditPngMetadata(new File([bytes],'icon-entry.png'));
  if(report.width!==w||report.height!==h||report.animationChunks||report.trailingBytes)throw Error('An ICO frame must be a still PNG matching its directory dimensions without trailing bytes.');
  frames.push({name:'icon-'+String(i+1).padStart(2,'0')+'-'+w+'x'+h+'.png',bytes,start,end});
 }
 return frames;
}

export function decodeTiff(b:Uint8Array):Raster{
 bounded(b);
 if(b.length<8)throw Error('The TIFF header is incomplete.');
 const d=viewOf(b),le=b[0]===73&&b[1]===73,be=b[0]===77&&b[1]===77;
 if(!(le||be)||d.getUint16(2,le)!==42)throw Error('Choose a classic TIFF (not BigTIFF).');
 const u16=(p:number)=>d.getUint16(p,le),u32=(p:number)=>d.getUint32(p,le);
 const dir=u32(4);
 if(dir<8||dir+2>b.length)throw Error('The TIFF directory offset is invalid.');
 const n=u16(dir),end=dir+2+n*12;
 if(!n||n>128||end+4>b.length)throw Error('The TIFF image directory is invalid.');
 if(u32(end)!==0)throw Error('Only single-page TIFF is supported.');
 const entries=new Map<number,{p:number;type:number;count:number}>();
 for(let i=0;i<n;i++){
  const p=dir+2+i*12,t=u16(p);
  if(entries.has(t))throw Error('Duplicate TIFF tags are not supported.');
  entries.set(t,{p,type:u16(p+2),count:u32(p+4)});
 }
 const values=(tag:number,max:number,fallback?:number[])=>{
  const x=entries.get(tag);
  if(!x){if(fallback)return fallback;throw Error('A required TIFF tag is missing: '+tag+'.');}
  const size=x.type===3?2:x.type===4?4:0,total=x.count*size;
  if(!size||!x.count||x.count>max)throw Error('A TIFF field has invalid type or count: '+tag+'.');
  const offset=total<=4?x.p+8:u32(x.p+8);
  if(offset<8||offset+total>b.length)throw Error('A TIFF field extends past the file.');
  return Array.from({length:x.count},(_,i)=>size===2?u16(offset+i*2):u32(offset+i*4));
 };
 const read=(tag:number,fallback?:number)=>values(tag,1,fallback===undefined?undefined:[fallback])[0];
 const w=read(256),h=read(257),photo=read(262),samples=read(277,1);
 dimensions(w,h);
 if(!((samples===1&&[0,1].includes(photo))||(samples===3&&photo===2))||
    read(259,1)!==1||read(274,1)!==1||read(284,1)!==1||read(317,1)!==1||[320,322,323,324,325,330,338].some(t=>entries.has(t)))
  throw Error('Use uncompressed top-left 8-bit grayscale or interleaved RGB TIFF, with no tiles, subimages, alpha or palette.');
 const bits=values(258,3,[1]);
 const formats=values(339,3,[1]);
 if(bits.length!==samples||bits.some(a=>a!==8)||![1,samples].includes(formats.length)||formats.some(a=>a!==1))throw Error('Only unsigned 8-bit TIFF samples are supported.');
 const rows=read(278,h);
 if(!rows)throw Error('TIFF rows-per-strip must be positive.');
 const count=Math.ceil(h/rows), offsets=values(273,1024),size=values(279,1024);
 if(offsets.length!==count||size.length!==count)throw Error('The TIFF strip counts do not match the image rows.');
 const intervals:Array<[number,number]>=[];
 const data=new Uint8ClampedArray(w*h*4);
 for(let i=0,pixel=0;i<count;i++){
  const p=offsets[i],pixels=Math.min(rows,h-i*rows)*w,stop=p+size[i];
  if(p<8||stop>b.length||size[i]!==pixels*samples||p<end+4&&dir<stop||intervals.some(([a,z])=>a<stop&&p<z))throw Error('A TIFF strip is truncated, overlaps, or has an unexpected byte count.');
  intervals.push([p,stop]);
  for(let j=0;j<pixels;j++,pixel++){
   const a=p+j*samples,z=pixel*4;
   if(samples===1)data[z]=data[z+1]=data[z+2]=photo===0?255-b[a]:b[a];
   else {data[z]=b[a];data[z+1]=b[a+1];data[z+2]=b[a+2];}
   data[z+3]=255;
  }
 }
 return {width:w,height:h,data};
}

export function recoverMattes(black:Raster,white:Raster){
 const {width:w,height:h}=black;
 dimensions(w,h);
 if(white.width!==w||white.height!==h||black.data.length!==w*h*4||white.data.length!==w*h*4)throw Error('The two PNGs must have matching dimensions.');
 const data=new Uint8ClampedArray(w*h*4);
 for(let p=0;p<data.length;p+=4){
  if(black.data[p+3]!==255||white.data[p+3]!==255)throw Error('Both inputs must be fully opaque PNGs.');
  const gaps=[0,1,2].map(c=>white.data[p+c]-black.data[p+c]),gap=gaps[0],a=255-gap;
  if(gap<0||gap>255||gaps.some(d=>d!==gap)||[0,1,2].some(c=>black.data[p+c]>a))throw Error('The pair does not match exact black/white compositing at pixel '+(p/4+1)+'. Check order, alignment and color management.');
  data[p+3]=a;
  if(a)for(let c=0;c<3;c++)data[p+c]=Math.round(black.data[p+c]*255/a);
 }
 return {width:w,height:h,data};
}
export async function makeIcoFrames(f:File){
 if(f.size>cap)throw Error('Use an ICO up to 4 MiB.');
 const frames=await unpackIcon(new Uint8Array(await f.arrayBuffer())),zip=new JSZip();
 for(const x of frames)zip.file(x.name,x.bytes,{date:new Date('2000-01-01T00:00:00Z')});
 const bytes=await zip.generateAsync({type:'arraybuffer',compression:'STORE'});
 return {summary:'Extracted '+frames.length+' unchanged embedded PNG frame(s).',download:new Blob([bytes],{type:'application/zip'}),filename:'pdf-studio-icon-png-frames.zip'};
}
export async function makeTiffPng(f:File){
 if(f.size>cap)throw Error('Use a TIFF up to 4 MiB.');
 const out=decodeTiff(new Uint8Array(await f.arrayBuffer()));
 return {summary:'Converted '+out.width+' × '+out.height+' TIFF pixels to PNG.',download:await encodeRgba(out),filename:'pdf-studio-tiff.png'};
}
export async function makeRecoveredMattes(a:File,b:File){
 if(a.size>cap||b.size>cap)throw Error('Use two PNGs up to 4 MiB each.');
 const out=recoverMattes(await openStillPng(a,1024,countCap),await openStillPng(b,1024,countCap));
 return {summary:'Recovered transparency in '+out.width+' × '+out.height+' PNG. Edge colors are estimates.',download:await encodeRgba(out),filename:'pdf-studio-recovered-transparency.png'};
}
