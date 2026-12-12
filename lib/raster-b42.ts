import {encodeRgba} from './b35-raster-archive.ts';
import {openBoundedRgbPng} from './raster-b38.ts';

type Raster={width:number;height:number;data:Uint8Array};
function bounded(n:number,min:number,max:number,label:string){
 if(!Number.isInteger(n)||n<min||n>max)throw Error(label+' must be a whole number from '+min+' to '+max+'.');
}
export function attachmentSetBudget(sizes:number[],ceiling:number){
 bounded(ceiling,1,100_000_000,'Combined maximum bytes');
 if(sizes.length<2||sizes.length>12||sizes.some(n=>!Number.isSafeInteger(n)||n<=0||n>100_000_000))
  throw Error('Choose 2–12 nonempty files, each no larger than 100,000,000 bytes.');
 let best=0,bytes=0,count=0;
 for(let subset=1;subset<(1<<sizes.length);subset++){
  let used=0,items=0;
  for(let i=0;i<sizes.length;i++)if(subset&(1<<i)){used+=sizes[i];items++;}
  const difference=subset^best;
  const earlier=!!(subset&(difference&-difference));
  if(used<=ceiling&&(items>count||(items===count&&(used>bytes||(used===bytes&&earlier))))){best=subset;bytes=used;count=items;}
 }
 return {maximumBytes:ceiling,chosenBytes:bytes,unusedBytes:ceiling-bytes,chosenCount:count,
  entries:sizes.map((size,i)=>({fileNumber:i+1,bytes:size,chosen:!!(best&(1<<i))}))};
}
/** Exact RGBA comparisons; transparent hidden RGB is not an edge. */
export function pixelEdgeUpscale(src:Raster){
 const {width:w,height:h,data}=src;
 if(w>384||h>384)throw Error('Choose a PNG up to 384 pixels per side for a doubled output.');
 const width=2*w,height=2*h,out=new Uint8Array(width*height*4);
 const same=(a:number,b:number)=>data[a+3]===data[b+3]&&(!data[a+3]||
  data[a]===data[b]&&data[a+1]===data[b+1]&&data[a+2]===data[b+2]);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const p=(y*w+x)*4,n=y?p-4*w:p,s=y+1<h?p+4*w:p,west=x?p-4:p,east=x+1<w?p+4:p;
  const target=(2*y*width+2*x)*4,edge=!same(n,s)&&!same(west,east);
  const corners=[edge&&same(west,n)?west:p,edge&&same(n,east)?east:p,
   edge&&same(west,s)?west:p,edge&&same(s,east)?east:p];
  for(let i=0;i<4;i++)out.set(data.subarray(corners[i],corners[i]+4),target+(i%2+Math.floor(i/2)*width)*4);
 }
 return {width,height,data:out};
}
export function localContrast(src:Raster,radius:number){
 bounded(radius,1,12,'Neighborhood radius');
 const {width:w,height:h,data}=src,n=w*h,luma=new Uint8Array(n),low=new Uint8Array(n),high=new Uint8Array(n),seen=new Uint8Array(n),out=new Uint8Array(data.length);
 for(let i=0;i<n;i++)luma[i]=Math.round((2126*data[4*i]+7152*data[4*i+1]+722*data[4*i+2])/10000);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const row=y*w,p=row+x;
  low[p]=255;
  for(let xx=Math.max(0,x-radius);xx<=Math.min(w-1,x+radius);xx++){
   const i=row+xx;if(!data[4*i+3])continue;
   seen[p]=1;low[p]=Math.min(low[p],luma[i]);high[p]=Math.max(high[p],luma[i]);
  }
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const p=y*w+x,a=data[4*p+3];
  if(!a)continue;
  let lo=255,hi=0;
  for(let yy=Math.max(0,y-radius);yy<=Math.min(h-1,y+radius);yy++){
   const i=yy*w+x;if(!seen[i])continue;
   lo=Math.min(lo,low[i]);hi=Math.max(hi,high[i]);
  }
  out.set([hi-lo,hi-lo,hi-lo,a],4*p);
 }
 return {width:w,height:h,data:out};
}
async function png(result:Raster,name:string,summary:string){
 return {summary,filename:'pdf-studio-'+name+'.png',download:new Blob([await encodeRgba(result.width,result.height,result.data)],{type:'image/png'})};
}
export async function makeEdgeUpscale(file:File){
 const r=pixelEdgeUpscale(await openBoundedRgbPng(file));
 return png(r,'pixel-art-edge-upscale',r.width+' × '+r.height+' px · 2× edge-aware sampling without blended colors.');
}
export async function makeContrast(file:File,radius:number){
 const r=localContrast(await openBoundedRgbPng(file),radius);
 return png(r,'local-contrast-map',r.width+' × '+r.height+' px local contrast map · lighter means a wider brightness range.');
}
