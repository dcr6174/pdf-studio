import {openStillPng} from './raster-b28.ts';

type Raster={width:number;height:number;data:Uint8ClampedArray};
const limit=524288,zipLimit=12*1024*1024;
function bounded(src:Raster){
 if(!Number.isInteger(src.width)||!Number.isInteger(src.height)||Math.min(src.width,src.height)<1||Math.max(src.width,src.height)>1024||src.width*src.height>limit||src.data.length!==src.width*src.height*4)
  throw Error('Use a still PNG up to 1,024 pixels per side and 524,288 total pixels.');
}
function neighbors(i:number,w:number,n:number,visit:(j:number)=>void){
 if(i>=w)visit(i-w);
 if(i%w>0)visit(i-1);
 if(i%w<w-1)visit(i+1);
 if(i+w<n)visit(i+w);
}
export function clonePatch(src:Raster,sx:number,sy:number,dx:number,dy:number,w:number,h:number):Raster{
 bounded(src);
 if(![sx,sy,dx,dy,w,h].every(Number.isInteger)||Math.min(sx,sy,dx,dy)<0||w<1||h<1||Math.max(sx,dx)+w>src.width||Math.max(sy,dy)+h>src.height)
  throw Error('Both rectangles must fit completely on the image. Use whole pixel positions and positive size.');
 if(sx===dx&&sy===dy)throw Error('Choose a destination different from the source.');
 const data=src.data.slice();
 for(let y=0;y<h;y++){
  const at=((sy+y)*src.width+sx)*4,to=((dy+y)*src.width+dx)*4;
  data.set(src.data.subarray(at,at+w*4),to);
 }
 return {...src,data};
}
export function splitVisibleParts(src:Raster,minimum:number){
 bounded(src);
 if(!Number.isInteger(minimum)||minimum<1||minimum>255)throw Error('Choose a whole alpha threshold from 1 to 255.');
 const n=src.width*src.height,w=src.width,seen=new Uint8Array(n),q=new Int32Array(n),parts:{x:number;y:number;count:number;image:Raster}[]=[];
 let used=0;
 for(let i=0;i<n;i++){
  if(seen[i]||src.data[i*4+3]<minimum)continue;
  if(parts.length>=32)throw Error('More than 32 parts found. Use a higher minimum alpha or a simpler drawing.');
  let size=1,left=i%w,right=left,top=Math.floor(i/w),bottom=top;seen[i]=1;q[0]=i;
  const add=(j:number)=>{if(!seen[j]&&src.data[j*4+3]>=minimum){seen[j]=1;q[size++]=j;}};
  for(let k=0;k<size;k++){
   const at=q[k],x=at%w,y=Math.floor(at/w);
   left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);neighbors(at,w,n,add);
  }
  const width=right-left+1,height=bottom-top+1;
  used+=width*height;if(used>2*limit)throw Error('The cropped parts exceed the total export pixel limit.');
  const data=new Uint8ClampedArray(width*height*4);
  for(let k=0;k<size;k++){
   const at=q[k],dst=((Math.floor(at/w)-top)*width+at%w-left)*4;
   data.set(src.data.subarray(at*4,at*4+4),dst);
  }
  parts.push({x:left,y:top,count:size,image:{width,height,data}});
 }
 if(!parts.length)throw Error('No visible parts at this alpha threshold. Try a lower threshold.');
 return parts;
}
export function bleedTransparentRgb(src:Raster,radius:number){
 bounded(src);
 if(!Number.isInteger(radius)||radius<1||radius>32)throw Error('Choose a whole bleed distance from 1 to 32 pixels.');
 const n=src.width*src.height,q=new Int32Array(n),owner=new Int32Array(n).fill(-1),step=new Uint8Array(n),data=src.data.slice();
 let end=0,changed=0;
 for(let i=0;i<n;i++){
  if(data[i*4+3]){owner[i]=i;q[end++]=i;}
  else data.fill(0,i*4,i*4+3);
 }
 if(!end||end===n)throw Error('Use a PNG that contains both visible and fully transparent pixels.');
 for(let i=0;i<end;i++){
  const at=q[i];
  if(step[at]===radius)continue;
  const from=owner[at]*4;
  neighbors(at,src.width,n,j=>{
   if(owner[j]!==-1)return;
   owner[j]=owner[at];step[j]=step[at]+1;q[end++]=j;
   const dst=j*4;data.set(src.data.subarray(from,from+3),dst);changed++;
  });
 }
 return {image:{...src,data},changed};
}
const crcTable=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=(n>>>1)^((n&1)?0xedb88320:0);return n;});
function pngChunk(type:string,data:Uint8Array<ArrayBuffer>){
 const out=new Uint8Array(data.length+12),v=new DataView(out.buffer);
 v.setUint32(0,data.length);out.set(new TextEncoder().encode(type),4);out.set(data,8);
 let crc=0xffffffff;for(let i=4;i<out.length-4;i++)crc=(crc>>>8)^crcTable[(crc^out[i])&255];
 v.setUint32(out.length-4,(crc^0xffffffff)>>>0);return out;
}
export async function encodeRgba(r:Raster){
 bounded(r);
 const stride=r.width*4+1,scan=new Uint8Array(stride*r.height);
 for(let row=0;row<r.height;row++)scan.set(r.data.subarray(row*r.width*4,(row+1)*r.width*4),row*stride+1);
 const idat=new Uint8Array(await new Response(new Blob([scan]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
 const ihdr=new Uint8Array(13),dims=new DataView(ihdr.buffer);dims.setUint32(0,r.width);dims.setUint32(4,r.height);ihdr[8]=8;ihdr[9]=6;
 return new Blob([new Uint8Array([137,80,78,71,13,10,26,10]),pngChunk('IHDR',ihdr),pngChunk('IDAT',idat),pngChunk('IEND',new Uint8Array())],{type:'image/png'});
}
const open=(f:File)=>openStillPng(f,1024,limit);
export async function makeClonePatch(f:File,sx:number,sy:number,dx:number,dy:number,w:number,h:number){
 const r=clonePatch(await open(f),sx,sy,dx,dy,w,h);
 return {summary:'Copied '+w+' × '+h+' pixels into ('+dx+', '+dy+'). Canvas remains '+r.width+' × '+r.height+'.',download:await encodeRgba(r),filename:'pdf-studio-png-clone-patch.png'};
}
export async function makePartZip(f:File,minimum:number){
 const src=await open(f),parts=splitVisibleParts(src,minimum);
 const index=parts.map((p,i)=>({name:'part-'+String(i+1).padStart(2,'0')+'.png',x:p.x,y:p.y,width:p.image.width,height:p.image.height,pixels:p.count}));
 const entries:{file:File;name:string}[]=[];
 for(let i=0;i<parts.length;i++)entries.push({name:index[i].name,file:new File([await encodeRgba(parts[i].image)],index[i].name,{type:'image/png'})});
 const manifest=JSON.stringify({sourceWidth:src.width,sourceHeight:src.height,minAlpha:minimum,parts:index},null,2)+'\n';
 entries.push({name:'part-positions.json',file:new File([manifest],'part-positions.json',{type:'application/json'})});
 const {createZip}=await import('./local-archive.ts');
 const zip=await createZip(entries);
 if(zip.size>zipLimit)throw Error('The result exceeded the 12 MiB archive limit.');
 return {summary:parts.length+' part(s) extracted. Original positions are in part-positions.json.',download:zip,filename:'pdf-studio-png-visible-parts.zip'};
}
export async function makeBleed(f:File,radius:number){
 const {image,changed}=bleedTransparentRgb(await open(f),radius);
 return {summary:changed+' transparent pixels received edge colors. Opacity and canvas size are unchanged.',download:await encodeRgba(image),filename:'pdf-studio-png-transparent-color-bleed.png'};
}
