import {decodePngScanlines,encodeRgba} from './b35-raster-archive.ts';
import {auditPngMetadata} from './png-metadata-audit.ts';

type Raster={width:number;height:number;data:Uint8Array|Uint8ClampedArray};
type RGB=[number,number,number];
const edge=768;
export async function openBoundedRgbPng(file:File,allowGray=false){
 if(file.size<1||file.size>4*1024*1024)throw Error('Choose a nonempty PNG up to 4 MiB.');
 const meta=await auditPngMetadata(file),{width,height,colorType}=meta;
 const bytes=new Uint8Array(await file.arrayBuffer());
 if(meta.bitDepth!==8||(colorType!==2&&colorType!==6&&!(allowGray&&colorType===0))||bytes[28]!==0||meta.animationChunks||meta.exifChunks||meta.trailingBytes||meta.ancillaryChunks.some(c=>['gAMA','iCCP','cHRM','cICP','mDCV','cLLI','sBIT','tRNS'].includes(c.type)))throw Error('Use a non-interlaced 8-bit '+(allowGray?'grayscale or RGB/RGBA':'RGB/RGBA')+' still PNG without embedded profiles, color-key transparency, EXIF or appended bytes.');
 if(width>edge||height>edge)throw Error('Use a PNG up to 768 pixels per side.');
 const view=new DataView(bytes.buffer),chunks:Uint8Array[]=[];
 for(let p=8;p<bytes.length;){
  const n=view.getUint32(p);
  if(view.getUint32(p+4)===0x49444154)chunks.push(bytes.subarray(p+8,p+8+n)); // IDAT
  p+=n+12;
 }
 const pixels=await decodePngScanlines(chunks,width,height,colorType===6?4:colorType===0?1:3).catch(()=>{throw Error('The PNG scanlines could not be decoded.');});
 if(colorType===6)return {width,height,data:pixels};
 const data=new Uint8Array(width*height*4);
 for(let i=0;i<width*height;i++){if(colorType===0)data.fill(pixels[i],i*4,i*4+3);else data.set(pixels.subarray(i*3,i*3+3),i*4);data[i*4+3]=255;}
 return {width,height,data};
}
const squared=(x:number)=>x*x;
const distance=(r:number,g:number,b:number,c:RGB)=>squared(r-c[0])+squared(g-c[1])+squared(b-c[2]);
function rgb(raw:string):RGB{
 if(!/^#[0-9a-f]{6}$/i.test(raw))throw Error('Enter colors as #RRGGBB.');
 return [1,3,5].map(i=>parseInt(raw.slice(i,i+2),16)) as RGB;
}
export function parsePalette(raw:string){
 if(raw.length>160)throw Error('Use 2 to 16 distinct #RRGGBB colors, separated by commas or spaces.');
 const colors=raw.trim().split(/[\s,]+/).map(x=>x.toLowerCase());
 if(colors.length<2||colors.length>16||new Set(colors).size!==colors.length)throw Error('Use 2 to 16 distinct #RRGGBB colors, separated by commas or spaces.');
 return colors.map(rgb);
}
export function signedDistance(src:Raster,threshold:number,radius:number){
 if(!Number.isInteger(threshold)||threshold<1||threshold>255)throw Error('Use a whole alpha threshold from 1 to 255.');
 if(!Number.isInteger(radius)||radius<1||radius>16)throw Error('Use a whole distance radius from 1 to 16 pixels.');
 const {width:w,height:h,data}=src,n=w*h,mask=new Uint8Array(n);
 for(let i=0;i<n;i++)mask[i]=Number(data[i*4+3]>=threshold);
 const out=new Uint8Array(data.length),distanceLimit=radius*radius;
 // Two horizontal scans store the nearest same-row coordinate for each class.
 // Any square farther than the radius is immaterial after saturation.
 const dist=[new Uint16Array(n),new Uint16Array(n)];
 for(let k=0;k<2;k++)for(let y=0;y<h;y++){
  let last=-radius;
  for(let x=0;x<w;x++){
   const i=y*w+x;
   if(mask[i]===k)last=x;
   dist[k][i]=squared(Math.min(radius,x-last));
  }
  last=w+radius-1;
  for(let x=w-1;x>=0;x--){
   const i=y*w+x;
   if(mask[i]===k)last=x;
   dist[k][i]=Math.min(dist[k][i],squared(Math.min(radius,last-x)));
  }
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x,inside=mask[i],target=dist[1-inside];
  let best=distanceLimit;
  for(let dy=Math.max(-radius+1,-y);dy<=Math.min(radius-1,h-1-y);dy++){
   const row=squared(dy);
   if(row>=best)continue;
   best=Math.min(best,row+target[i+dy*w]);
  }
  const ratio=Math.sqrt(best)/radius;
  const v=Math.round(inside?128+127*ratio:128-128*ratio);
  out[i*4]=v;out[i*4+1]=v;out[i*4+2]=v;out[i*4+3]=255;
 }
 return out;
}
export function applyPalette(src:Raster,colors:RGB[]){
 const out=new Uint8Array(src.data),chosen=new Set<number>();
 for(let i=0;i<out.length;i+=4){
  if(!out[i+3])continue;
  let min=Infinity,pick=0;
  for(let j=0;j<colors.length;j++){
   const d=distance(out[i],out[i+1],out[i+2],colors[j]);
   if(d<min){min=d;pick=j;}
  }
  out.set(colors[pick],i);chosen.add(pick);
 }
 return {out,used:chosen.size};
}
function gradient(d:Uint8Array,p:number,q:number){
 const a=d[p+3],b=d[q+3];
 let total=255*Math.abs(a-b);
 for(let c=0;c<3;c++)total+=Math.abs(d[p+c]*a-d[q+c]*b);
 return total;
}
export function reduceWidth(src:Raster,remove:number){
 if(!Number.isInteger(remove)||remove<1||remove>16||remove>=src.width)throw Error('Remove 1 to 16 whole columns and leave at least one column.');
 let w=src.width,d=new Uint8Array(src.data);
 const h=src.height;
 for(let n=0;n<remove;n++){
  let prev=new Int32Array(w),next=new Int32Array(w);
  const path=new Int8Array(w*h);
  for(let y=0;y<h;y++){
   for(let x=0;x<w;x++){
    const j=y*w+x;
    const p=(x>0?j-1:j)*4,q=(x+1<w?j+1:j)*4;
    const u=(y>0?j-w:j)*4,v=(y+1<h?j+w:j)*4;
    let from=x,cost=0;
    if(y>0){
     from=Math.max(0,x-1);
     for(let k=from+1;k<=Math.min(w-1,x+1);k++)if(prev[k]<prev[from])from=k;
     cost=prev[from];
    }
    next[x]=cost+gradient(d,p,q)+gradient(d,u,v);
    path[j]=from-x;
   }
   [prev,next]=[next,prev];
  }
  let x=0;
  for(let k=1;k<w;k++)if(prev[k]<prev[x])x=k;
  const shrunk=new Uint8Array((w-1)*h*4);
  for(let y=h-1;y>=0;y--){
   const start=y*w*4,p=start+x*4,target=y*(w-1)*4;
   shrunk.set(d.subarray(start,p),target);
   shrunk.set(d.subarray(p+4,start+w*4),target+x*4);
   x+=path[y*w+x];
  }
  d=shrunk;w--;
 }
 return d;
}
async function download(width:number,height:number,pixels:Uint8Array,filename:string,summary:string){
 return {summary,download:new Blob([await encodeRgba(width,height,pixels)],{type:'image/png'}),filename:'pdf-studio-'+filename+'.png'};
}
export async function makeDistance(file:File,threshold:number,radius:number){
 const s=await openBoundedRgbPng(file),out=signedDistance(s,threshold,radius);
 return download(s.width,s.height,out,'alpha-signed-distance-field',s.width+' × '+s.height+' opaque grayscale field · lighter inside, darker outside; radius '+radius+' px.');
}
export async function makePalette(file:File,palette:string){
 const colors=parsePalette(palette),s=await openBoundedRgbPng(file),r=applyPalette(s,colors);
 return download(s.width,s.height,r.out,'manual-palette',r.used+' of '+colors.length+' palette colors used · opacity and dimensions unchanged.');
}
export async function makeWidth(file:File,columns:number){
 const s=await openBoundedRgbPng(file),d=reduceWidth(s,columns),w=s.width-columns;
 return download(w,s.height,d,'content-aware-width',w+' × '+s.height+' PNG · removed '+columns+' low-gradient seam(s); retained original values of surviving pixels.');
}
