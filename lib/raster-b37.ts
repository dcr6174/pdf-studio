import {encodeRgba} from './b35-raster-archive.ts';
import {auditPngMetadata} from './png-metadata-audit.ts';
import {openStillPng} from './raster-b28.ts';

type Raster={width:number;height:number;data:Uint8Array|Uint8ClampedArray};
type Point={x:number;y:number};
const edge=768;
const dim=(n:number)=>Number.isInteger(n)&&n>=1&&n<=edge;
function validate(r:Raster){
 if(!dim(r.width)||!dim(r.height)||r.data.length!==r.width*r.height*4)throw Error('Use a PNG up to 768 pixels per side.');
}
async function open(file:File){
 if(file.size<1||file.size>4*1024*1024)throw Error('Choose a nonempty PNG up to 4 MiB.');
 const meta=await auditPngMetadata(file);
 if(meta.bitDepth!==8||meta.animationChunks||meta.exifChunks||meta.trailingBytes||meta.ancillaryChunks.some(c=>['gAMA','iCCP','cHRM','cICP','mDCV','cLLI','sBIT'].includes(c.type)))throw Error('Use an 8-bit still PNG without color profiles, EXIF or appended bytes.');
 return openStillPng(file,edge,edge*edge);
}
const cross=(a:Point,b:Point,c:Point)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
function inverse(corners:Point[],w:number,h:number){
 // A projective map from output pixel coordinates (normalized by the canvas) to source UV.
 const matrix:number[][]=[];
 const targets=[[0,0],[1,0],[1,1],[0,1]];
 corners.forEach(({x,y},i)=>{
  const X=x/w,Y=y/h,[u,v]=targets[i];
  matrix.push([X,Y,1,0,0,0,-u*X,-u*Y,u],[0,0,0,X,Y,1,-v*X,-v*Y,v]);
 });
 for(let i=0;i<8;i++){
  let p=i;for(let j=i+1;j<8;j++)if(Math.abs(matrix[j][i])>Math.abs(matrix[p][i]))p=j;
  [matrix[i],matrix[p]]=[matrix[p],matrix[i]];
  const pivot=matrix[i][i];if(Math.abs(pivot)<1e-10)throw Error('Use a larger, less extreme destination quadrilateral.');
  for(let j=i;j<9;j++)matrix[i][j]/=pivot;
  for(let k=0;k<8;k++)if(k!==i){
   const f=matrix[k][i];for(let j=i;j<9;j++)matrix[k][j]-=f*matrix[i][j];
  }
 }
 const H=matrix.map(r=>r[8]);
 const denominators=corners.map(({x,y})=>H[6]*x/w+H[7]*y/h+1);
 if(denominators.some(d=>Math.abs(d)<1e-8||Math.sign(d)!==Math.sign(denominators[0])))throw Error('Use a larger, less extreme destination quadrilateral.');
 return H;
}
export function parseQuad(raw:string){
 if(!/^\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*;\s*\d{1,3}\s*,\s*\d{1,3}){3}\s*$/.test(raw))throw Error('Enter four whole-number corner pairs as x,y; x,y; x,y; x,y.');
 return raw.split(';').map(pair=>{const [x,y]=pair.split(',').map(Number);return {x,y};});
}
export function perspectiveStamp(src:Raster,w:number,h:number,corners:Point[]){
 validate(src);
 if(!dim(w)||!dim(h))throw Error('Use canvas dimensions from 1 to 768 pixels per side.');
 if(corners.length!==4||corners.some((p,i)=>!Number.isInteger(p.x)||!Number.isInteger(p.y)||p.x<0||p.y<0||p.x>w||p.y>h||cross(p,corners[(i+1)%4],corners[(i+2)%4])<2))throw Error('Use four clockwise, convex corners within the canvas, starting at the top left.');
 const H=inverse(corners,w,h),data=new Uint8Array(w*h*4);
 const minX=Math.min(...corners.map(p=>p.x)),maxX=Math.max(...corners.map(p=>p.x));
 const minY=Math.min(...corners.map(p=>p.y)),maxY=Math.max(...corners.map(p=>p.y));
 for(let y=minY;y<maxY;y++)for(let x=minX;x<maxX;x++){
  const p={x:x+.5,y:y+.5};
  if(corners.some((a,i)=>cross(a,corners[(i+1)%4],p)<0))continue;
  const X=p.x/w,Y=p.y/h,d=H[6]*X+H[7]*Y+1;
  const u=Math.max(0,Math.min(src.width-1,Math.floor((H[0]*X+H[1]*Y+H[2])*src.width/d+1e-10)));
  const v=Math.max(0,Math.min(src.height-1,Math.floor((H[3]*X+H[4]*Y+H[5])*src.height/d+1e-10)));
  const i=(v*src.width+u)*4,o=(y*w+x)*4;
  for(let c=0;c<4;c++)data[o+c]=src.data[i+c];
 }
 return data;
}
function luma(d:Raster['data'],p:number){return (54*d[p]+183*d[p+1]+19*d[p+2]+128)>>8;}
function histogram(src:Raster){
 validate(src);
 const bins=new Uint32Array(256);
 for(let p=0;p<src.data.length;p+=4){
  if(src.data[p+3]!==255)throw Error('Luminance matching requires two fully opaque PNGs.');
  bins[luma(src.data,p)]++;
 }
 return bins;
}
const clip=(value:number)=>Math.max(0,Math.min(255,value));
export function matchLuminance(src:Raster,ref:Raster){
 const from=histogram(src),to=histogram(ref),map=new Uint8Array(256);
 const countA=src.width*src.height,countB=ref.width*ref.height;
 let before=0,j=0,end=to[0];
 for(let i=0;i<256;i++){
  const rank=(2*before+from[i])*countB;
  while(j<255&&(end===0||2*end*countA<rank))end+=to[++j];
  map[i]=j;before+=from[i];
 }
 const out=new Uint8Array(src.data.length);
 for(let p=0;p<out.length;p+=4){
  const original=luma(src.data,p),offset=map[original]-original;
  for(let c=0;c<3;c++)out[p+c]=clip(src.data[p+c]+offset);
  out[p+3]=255;
 }
 return out;
}
export function motionBlur(src:Raster,dx:number,dy:number){
 validate(src);
 const r=Math.max(Math.abs(dx),Math.abs(dy));
 if(!Number.isInteger(dx)||!Number.isInteger(dy)||r<1||r>12)throw Error('Use whole motion offsets from −12 to 12 pixels, not both zero.');
 const {width:w,height:h,data}=src,out=new Uint8Array(data.length);
 const offsets=Array.from({length:2*r+1},(_,i)=>{
  const k=i-r,round=(v:number)=>Math.sign(v)*Math.floor(Math.abs(v)+.5);
  return [round(k*dx/r),round(k*dy/r)];
 });
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let alpha=0,red=0,green=0,blue=0;
  for(const [u,v] of offsets){
   const X=x+u,Y=y+v;if(X<0||Y<0||X>=w||Y>=h)continue;
   const p=(Y*w+X)*4,a=data[p+3];alpha+=a;red+=data[p]*a;green+=data[p+1]*a;blue+=data[p+2]*a;
  }
  const p=(y*w+x)*4,a=Math.round(alpha/offsets.length);
  if(a){out[p]=Math.round(red/alpha);out[p+1]=Math.round(green/alpha);out[p+2]=Math.round(blue/alpha);out[p+3]=a;}
 }
 return out;
}
async function download(width:number,height:number,pixels:Uint8Array,filename:string,summary:string){
 return {summary,download:new Blob([await encodeRgba(width,height,pixels)],{type:'image/png'}),filename:'pdf-studio-'+filename+'.png'};
}
export async function makeStamp(file:File,w:number,h:number,quad:string){
 const points=parseQuad(quad),src=await open(file);
 return download(w,h,perspectiveStamp(src,w,h,points),'perspective-stamp',w+' × '+h+' canvas · nearest-neighbor projective placement; outside the four corners remains transparent.');
}
export async function makeLuminance(source:File,reference:File){
 const a=await open(source),b=await open(reference);
 return download(a.width,a.height,matchLuminance(a,b),'luminance-match',a.width+' × '+a.height+' source canvas · mapped brightness ranks to the reference; clipped channels and tied values can prevent an exact histogram match.');
}
export async function makeMotion(file:File,dx:number,dy:number){
 const s=await open(file);
 return download(s.width,s.height,motionBlur(s,dx,dy),'motion-blur',s.width+' × '+s.height+' canvas · symmetric alpha-weighted trail with transparent edges. No canvas expansion.');
}
