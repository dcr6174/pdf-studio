import {encodeRgba} from './b35-raster-archive.ts';
import {openBoundedRgbPng} from './raster-b38.ts';

type Raster={width:number;height:number;data:Uint8Array};
function integer(n:number,min:number,max:number,label:string){
 if(!Number.isInteger(n)||n<min||n>max)throw Error(label+' must be a whole number from '+min+' to '+max+'.');
}

export function safeArea(src:Raster,left:number,top:number,right:number,bottom:number){
 const w=src.width,h=src.height;
 for(const [value,name] of [[left,'Left'],[top,'Top'],[right,'Right'],[bottom,'Bottom']] as const)integer(value,0,767,name+' inset');
 const x1=w-1-right,y1=h-1-bottom;
 if(left>=x1||top>=y1)throw Error('Leave at least a two-pixel span for each pair of opposing guides.');
 const out=new Uint8Array(src.data);
 const mark=(x:number,y:number)=>{
  const c=((x+y)%8<4)?255:0,i=(y*w+x)*4;
  out.set([c,c,c,255],i);
 };
 for(let x=left;x<=x1;x++){mark(x,top);mark(x,y1);}
 for(let y=top+1;y<y1;y++){mark(left,y);mark(x1,y);}
 return {data:out,width:w,height:h};
}

export function radialFringe(src:Raster,offset:number){
 integer(offset,0,48,'Edge separation');
 const {width:w,height:h,data}=src,output=new Uint8Array(data);
 const cx=(w-1)/2,cy=(h-1)/2,max=Math.hypot(cx,cy);
 if(!offset||!max)return {data:output,width:w,height:h};
 const scale=offset/max;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const dx=(x-cx)*scale,dy=(y-cy)*scale,i=(y*w+x)*4;
  if(!data[i+3])continue;
  // Edge-repeat avoids fabricated black borders; transparent samples leave each original channel intact.
  const index=(u:number,v:number)=>(Math.min(h-1,Math.max(0,Math.round(v)))*w+Math.min(w-1,Math.max(0,Math.round(u))))*4;
  const red=index(x-dx,y-dy),blue=index(x+dx,y+dy);
  if(data[red+3])output[i]=data[red];
  if(data[blue+3])output[i+2]=data[blue+2];
 }
 return {data:output,width:w,height:h};
}

export function isoTile(src:Raster,width:number,orientation:string){
 integer(width,4,768,'Tile width');
 if(width%2)throw Error('Use an even tile width so the diamond is exactly twice as wide as it is tall.');
 if(src.width!==src.height)throw Error('Choose a square source PNG to avoid stretching a rectangular image.');
 if(!['Front right','Front left'].includes(orientation))throw Error('Choose a tile orientation.');
 const h=width/2,w=width,out=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const nx=(x+.5)/w-.5,ny=(y+.5)/h;
  // Vertex mapping: top=(0,0), right=(1,0), bottom=(1,1), left=(0,1).
  let u=ny+nx,v=ny-nx;
  if(u<0||u>=1||v<0||v>=1)continue;
  if(orientation==='Front left')[u,v]=[v,u];
  const from=(Math.floor(v*src.height)*src.width+Math.floor(u*src.width))*4;
  out.set(src.data.subarray(from,from+4),(y*w+x)*4);
 }
 return {data:out,width:w,height:h};
}

async function output(r:Raster,name:string,summary:string){
 return {summary,download:new Blob([await encodeRgba(r.width,r.height,r.data)],{type:'image/png'}),filename:'pdf-studio-'+name+'.png'};
}
export async function makeSafeArea(file:File,left:number,top:number,right:number,bottom:number){
 const r=safeArea(await openBoundedRgbPng(file),left,top,right,bottom);
 return output(r,'safe-area-proof',r.width+' × '+r.height+' PNG · marked proof only; the original is unchanged.');
}
export async function makeFringe(file:File,offset:number){
 const r=radialFringe(await openBoundedRgbPng(file),offset);
 return output(r,'radial-color-fringe',r.width+' × '+r.height+' PNG · up to '+offset+' px outward red and inward blue separation at the corners; opacity unchanged.');
}
export async function makeIsoTile(file:File,width:number,orientation:string){
 const r=isoTile(await openBoundedRgbPng(file),width,orientation);
 return output(r,'isometric-tile',r.width+' × '+r.height+' PNG · '+orientation.toLowerCase()+' 2:1 diamond on transparency.');
}
