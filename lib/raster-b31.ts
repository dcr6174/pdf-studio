import {openStillPng} from './raster-b28.ts';
import {encodeRgba} from './raster-b30.ts';

type Raster={width:number;height:number;data:Uint8ClampedArray};
const limit=524288;
function validate(r:Raster){
 if(!Number.isInteger(r.width)||!Number.isInteger(r.height)||Math.min(r.width,r.height)<1||Math.max(r.width,r.height)>1024||r.width*r.height>limit||r.width*r.height*4!==r.data.length)throw Error('Use at most 1,024 pixels per side and 524,288 total pixels.');
}
const crc=Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);return n;});
function chunk(t:string,d:Uint8Array<ArrayBuffer>){
 const a=new Uint8Array(d.length+12),v=new DataView(a.buffer);v.setUint32(0,d.length);
 a.set(new TextEncoder().encode(t),4);a.set(d,8);
 let n=0xffffffff;for(let i=4;i<a.length-4;i++)n=(n>>>8)^crc[(n^a[i])&255];
 v.setUint32(a.length-4,(n^0xffffffff)>>>0);return a;
}
export async function indexedPng(r:Raster){
 validate(r);
 const colors:number[]=[],alphas:number[]=[],seen=new Map<number,number>(),rows=new Uint8Array((r.width+1)*r.height);
 let lastAlpha=0;
 for(let i=0;i<r.data.length;i+=4){
  const [red,g,b,a]=r.data.subarray(i,i+4),k=(red<<24)|(g<<16)|(b<<8)|a;
  let id=seen.get(k);
  if(id===undefined){
   if(seen.size>=256)throw Error('More than 256 decoded RGBA combinations. No colors were changed and no indexed file was produced.');
   id=seen.size;seen.set(k,id);colors.push(red,g,b);alphas.push(a);if(a!==255)lastAlpha=id+1;
  }
  const pixel=i/4;rows[pixel+1+Math.floor(pixel/r.width)]=id;
 }
 const hdr=new Uint8Array(13),view=new DataView(hdr.buffer);view.setUint32(0,r.width);view.setUint32(4,r.height);hdr[8]=8;hdr[9]=3;
 const zipped=new Uint8Array(await new Response(new Blob([rows]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
 return {count:seen.size,blob:new Blob([new Uint8Array([137,80,78,71,13,10,26,10]),chunk('IHDR',hdr),chunk('PLTE',Uint8Array.from(colors)),...(lastAlpha?[chunk('tRNS',Uint8Array.from(alphas.slice(0,lastAlpha)))]:[]),chunk('IDAT',zipped),chunk('IEND',new Uint8Array())],{type:'image/png'})};
}
type Point=[number,number];
const cross=(a:Point,b:Point,c:Point)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const on=(a:Point,b:Point,p:Point)=>cross(a,b,p)===0&&Math.min(a[0],b[0])<=p[0]&&p[0]<=Math.max(a[0],b[0])&&Math.min(a[1],b[1])<=p[1]&&p[1]<=Math.max(a[1],b[1]);
function intersect(a:Point,b:Point,c:Point,d:Point){
 return on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b)||cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0;
}
export function polygonCutout(r:Raster,vertices:string){
 validate(r);
 if(vertices.length>480)throw Error('Use at most 32 coordinate pairs.');
 const entries=vertices.trim().split(/\s*;\s*/);
 if(entries.length<3||entries.length>32)throw Error('Enter 3 to 32 ordered x,y pairs separated by semicolons; do not repeat the first vertex.');
 const p=entries.map((v):Point=>{const m=/^(\d{1,4})\s*,\s*(\d{1,4})$/.exec(v);
  if(!m||Number(m[1])>r.width||Number(m[2])>r.height)throw Error('Use whole pixel-edge coordinates within the canvas, including its far edge.');
  return [Number(m[1])*2,Number(m[2])*2];
 });
 if(new Set(p.map(v=>v.join(','))).size!==p.length)throw Error('Every vertex must be different.');
 for(let i=0;i<p.length;i++){
  if(cross(p[(i+p.length-1)%p.length],p[i],p[(i+1)%p.length])===0)throw Error('Remove redundant or backtracking vertices on straight edges.');
  for(let j=i+2;j<p.length;j++)if(!(i===0&&j===p.length-1)&&intersect(p[i],p[i+1],p[j],p[(j+1)%p.length]))throw Error('Polygon edges must not cross or touch other edges.');
 }
 const data=new Uint8ClampedArray(r.data.length);let kept=0;
 for(let y=0;y<r.height;y++)for(let x=0;x<r.width;x++){
  const q:Point=[2*x+1,2*y+1];let inside=false;
  for(let i=0;i<p.length;i++){
   const a=p[i],b=p[(i+1)%p.length],test=cross(a,b,q);
   if(on(a,b,q)){inside=true;break;}
   if((a[1]>q[1])!==(b[1]>q[1])&&(test>0)===(b[1]>a[1]))inside=!inside;
  }
  if(inside){const k=(y*r.width+x)*4;data.set(r.data.subarray(k,k+4),k);kept++;}
 }
 if(!kept)throw Error('No pixel centers are inside this polygon.');
 return {image:{...r,data},kept};
}
export function composite(base:Raster,overlay:Raster,x:number,y:number){
 validate(base);validate(overlay);
 if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x+overlay.width>base.width||y+overlay.height>base.height)throw Error('The overlay must fit on the canvas at the chosen whole-pixel position.');
 const data=base.data.slice();
 for(let j=0;j<overlay.height;j++)for(let i=0;i<overlay.width;i++){
  const p=((y+j)*base.width+x+i)*4,q=(j*overlay.width+i)*4,s=overlay.data[q+3];
  if(!s)continue;
  const f=(255-s)*data[p+3],a=s*255+f;
  for(let c=0;c<3;c++)data[p+c]=Math.round((s*255*overlay.data[q+c]+f*data[p+c])/a);
  data[p+3]=Math.round(a/255);
 }
 return {...base,data};
}
const open=(f:File)=>openStillPng(f,1024,limit);
export async function makeIndexed(f:File){
 const r=await indexedPng(await open(f));return {summary:r.count+' exact decoded RGBA combinations stored in an 8-bit palette. No color reduction.',download:r.blob,filename:'pdf-studio-indexed.png'};
}
export async function makeCutout(f:File,p:string){
 const r=polygonCutout(await open(f),p);
 return {summary:r.kept+' pixel centers included. Canvas remains '+r.image.width+' × '+r.image.height+'.',download:await encodeRgba(r.image),filename:'pdf-studio-polygon-cutout.png'};
}
export async function makeComposite(base:File,overlay:File,x:number,y:number){
 const b=await open(base),o=await open(overlay),r=composite(b,o,x,y);
 return {summary:'Overlay placed at ('+x+', '+y+') on '+r.width+' × '+r.height+' canvas.',download:await encodeRgba(r),filename:'pdf-studio-positioned-composite.png'};
}
