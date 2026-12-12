import JSZip from 'jszip';
import {encodeRgba} from './b35-raster-archive.ts';
import {auditPngMetadata} from './png-metadata-audit.ts';
import {openStillPng} from './raster-b28.ts';

type Raster={width:number;height:number;data:Uint8Array|Uint8ClampedArray};
const maxEdge=1024,cap=4*1024*1024;
function validate(r:Raster){
 const {width:w,height:h,data}=r;
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>maxEdge||h>maxEdge||data.length!==w*h*4)throw Error('Use images up to 1,024 pixels per side.');
 for(let p=3;p<data.length;p+=4)if(data[p]!==255)throw Error('Use opaque PNGs. Transparent pixels are not supported.');
}
async function open(file:File){
 if(!file.size||file.size>cap)throw Error('Choose a nonempty PNG up to 4 MiB.');
 const m=await auditPngMetadata(file);
 if(m.bitDepth!==8||m.exifChunks||m.trailingBytes||m.animationChunks||m.ancillaryChunks.some(c=>['gAMA','iCCP','cHRM','cICP','mDCV','cLLI','sBIT'].includes(c.type)))throw Error('Use an 8-bit still PNG without EXIF, gamma, color profiles, HDR or appended bytes.');
 return openStillPng(file,maxEdge,maxEdge*maxEdge);
}
function bound(n:number){return Math.max(0,Math.min(255,Math.round(n)));}
export function repairRectangle(r:Raster,x:number,y:number,w:number,h:number){
 validate(r);
 if(![x,y,w,h].every(Number.isInteger)||x<1||y<1||w<1||h<1||w>64||h>64||x+w>=r.width||y+h>=r.height)throw Error('Set a 1–64 px rectangle with one clean pixel around every edge.');
 const data=new Uint8Array(r.data), rgt=x+w, bot=y+h;
 const pixel=(a:number,b:number,c:number)=>r.data[(b*r.width+a)*4+c];
 const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
 for(let j=y;j<bot;j++)for(let i=x;i<rgt;i++){
  const u=(i-x+1)/(w+1),v=(j-y+1)/(h+1),p=(j*r.width+i)*4;
  for(let c=0;c<3;c++){
   const horiz=mix(pixel(x-1,j,c),pixel(rgt,j,c),u);
   const vert=mix(pixel(i,y-1,c),pixel(i,bot,c),v);
   const corners=mix(mix(pixel(x-1,y-1,c),pixel(rgt,y-1,c),u),mix(pixel(x-1,bot,c),pixel(rgt,bot,c),u),v);
   data[p+c]=bound(horiz+vert-corners);
  }
 }
 return data;
}
export function exposePair(a:Raster,b:Raster){
 validate(a);validate(b);
 if(a.width!==b.width||a.height!==b.height)throw Error('Choose two pre-aligned PNGs with matching pixel dimensions.');
 const data=new Uint8Array(a.data.length);
 const weight=(s:Raster['data'],p:number)=>{
  const y=(54*s[p]+183*s[p+1]+19*s[p+2])/256;
  return 1+Math.min(y,255-y);
 };
 for(let p=0;p<data.length;p+=4){
  const u=weight(a.data,p),v=weight(b.data,p);
  for(let c=0;c<3;c++)data[p+c]=bound((u*a.data[p+c]+v*b.data[p+c])/(u+v));
  data[p+3]=255;
 }
 return data;
}
export function splitFrequency(r:Raster,rad:number){
 validate(r);
 if(!Number.isInteger(rad)||rad<1||rad>12)throw Error('Choose a blur radius from 1 to 12 pixels.');
 const {width:w,height:h,data}=r,base=new Uint8Array(data.length),positive=new Uint8Array(data.length),negative=new Uint8Array(data.length);
 const tmp=new Uint16Array(w*h*3);
 // Sum a clipped horizontal window, then a clipped vertical window without intermediate rounding.
 for(let j=0;j<h;j++)for(let c=0;c<3;c++){
  // Prefix sums use a 32-bit buffer; the actual per-window sums fit comfortably in 16 bits.
  const prefix=new Uint32Array(w+1);
  for(let i=0;i<w;i++)prefix[i+1]=prefix[i]+data[(j*w+i)*4+c];
  for(let i=0;i<w;i++)tmp[(j*w+i)*3+c]=prefix[Math.min(w,i+rad+1)]-prefix[Math.max(0,i-rad)];
 }
 const prefix=new Uint32Array(h+1);
 for(let i=0;i<w;i++){
  const n=Math.min(w,i+rad+1)-Math.max(0,i-rad);
  for(let c=0;c<3;c++){
   for(let j=0;j<h;j++)prefix[j+1]=prefix[j]+tmp[(j*w+i)*3+c];
   for(let j=0;j<h;j++){
    const lo=Math.max(0,j-rad),hi=Math.min(h,j+rad+1),p=(j*w+i)*4;
    const v=Math.round((prefix[hi]-prefix[lo])/(n*(hi-lo))),d=data[p+c]-v;
    base[p+c]=v;positive[p+c]=Math.max(0,d);negative[p+c]=Math.max(0,-d);
    base[p+3]=positive[p+3]=negative[p+3]=255;
   }
  }
 }
 return {base,positive,negative};
}

export async function makeDustRepair(file:File,x:number,y:number,w:number,h:number){
 const r=await open(file),data=repairRectangle(r,x,y,w,h);
 return {summary:'Repaired '+w*h+' selected pixels · kept all other pixel values. Inspect the approximation before use.',download:new Blob([await encodeRgba(r.width,r.height,data)],{type:'image/png'}),filename:'pdf-studio-dust-repair.png'};
}
export async function makeExposureFusion(a:File,b:File){
 const first=await open(a),second=await open(b),data=exposePair(first,second);
 return {summary:first.width+' × '+first.height+' fused pixels · midtones weighted more heavily. No alignment or HDR radiance recovery.',download:new Blob([await encodeRgba(first.width,first.height,data)],{type:'image/png'}),filename:'pdf-studio-exposure-fusion.png'};
}
export async function makeFrequencyZip(file:File,radius:number){
 const r=await open(file),packs=splitFrequency(r,radius),zip=new JSZip();
 zip.file('base.png',await encodeRgba(r.width,r.height,packs.base));
 zip.file('detail-positive.png',await encodeRgba(r.width,r.height,packs.positive));
 zip.file('detail-negative.png',await encodeRgba(r.width,r.height,packs.negative));
 zip.file('readme.txt','PNG retouch frequency separation\nBox blur radius: '+radius+' pixels. Edge windows are clipped.\nFor every RGB byte, original = base + positive - negative. Perform arithmetic in a wider integer type.\nAll files are opaque and remain on the same pixel grid. No original metadata is included.\n');
 return {summary:'Three aligned PNG planes · '+radius+' px box radius. Positive and negative detail recombine exactly with the untouched base.',download:await zip.generateAsync({type:'blob',mimeType:'application/zip'}),filename:'pdf-studio-retouch-frequency.zip'};
}
