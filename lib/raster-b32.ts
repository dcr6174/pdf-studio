import {openStillPng} from './raster-b28.ts';
import {encodeRgba} from './raster-b30.ts';

type Raster={width:number;height:number;data:Uint8ClampedArray};
const pixelsLimit=524288, bytesLimit=4*1024*1024;
function dimensions(width:number,height:number){
 if(!Number.isInteger(width)||!Number.isInteger(height)||Math.min(width,height)<1||Math.max(width,height)>1024||width*height>pixelsLimit)throw Error('Use at most 1,024 pixels per side and 524,288 total pixels.');
}
function fileBound(b:Uint8Array){
 if(!b.length||b.length>bytesLimit)throw Error('Use a nonempty file up to 4 MiB.');
}
export function decodeTga(b:Uint8Array):Raster{
 fileBound(b);if(b.length<18)throw Error('The TGA header is incomplete.');
 const view=new DataView(b.buffer,b.byteOffset,b.byteLength),type=b[2],w=view.getUint16(12,true),h=view.getUint16(14,true),depth=b[16],desc=b[17];
 if(b[1]!==0||![2,10].includes(type)||![24,32].includes(depth)||(desc&192)||(desc&15)!==(depth===32?8:0))throw Error('Use unmapped 24-bit BGR or 32-bit BGRA true-color TGA (raw or RLE), with no interleaving.');
 dimensions(w,h);
 const count=w*h,bytes=depth/8,data=new Uint8ClampedArray(count*4);
 let pos=18+b[0],end=b.length,at=0;
 const signature='TRUEVISION-XFILE.\0';
 if(end>=26&&Array.from(b.subarray(end-18)).every((v,i)=>v===signature.charCodeAt(i))){
  if(view.getUint32(end-26,true)||view.getUint32(end-22,true))throw Error('This TGA has extension or developer metadata; export a basic true-color TGA first.');
  end-=26;
 }
 const write=(p:number)=>{
  if(p+bytes>end)throw Error('The TGA pixel data is incomplete.');
  const sx=at%w,sy=Math.floor(at/w),x=desc&16?w-1-sx:sx,y=desc&32?sy:h-1-sy,i=(y*w+x)*4;
  data[i]=b[p+2];data[i+1]=b[p+1];data[i+2]=b[p];data[i+3]=bytes===4?b[p+3]:255;at++;
 };
 if(type===2)while(at<count){write(pos);pos+=bytes;}
 else while(at<count){
  if(pos>=end)throw Error('The TGA RLE packet is incomplete.');
  const hdr=b[pos++],n=(hdr&127)+1;
  if(at+n>count)throw Error('A TGA RLE packet exceeds the declared pixel count.');
  if(hdr&128){for(let i=0;i<n;i++)write(pos);pos+=bytes;}
  else for(let i=0;i<n;i++){write(pos);pos+=bytes;}
 }
 if(pos!==end)throw Error('Unexpected trailing TGA data.');
 return {width:w,height:h,data};
}
const whitespace=(v:number)=>v===9||v===10||v===11||v===12||v===13||v===32;
export function decodePpm(b:Uint8Array):Raster{
 fileBound(b);let p=0;
 const skip=()=>{while(p<b.length){if(whitespace(b[p])){p++;continue;}if(b[p]===35){while(p<b.length&&b[p]!==13&&b[p]!==10)p++;continue;}break;}};
 const uint=()=>{
  skip();let n=0,size=0;
  while(p<b.length&&b[p]>=48&&b[p]<=57){if(++size>5)throw Error('A PPM number is too long.');n=n*10+b[p++]-48;}
  if(!size||p<b.length&&!whitespace(b[p])&&b[p]!==35)throw Error('The PPM header or text samples are invalid.');
  return n;
 };
 if(b[0]!==80||![51,54].includes(b[1])||!whitespace(b[2]))throw Error('Use a P3 or P6 RGB PPM file.');
 const binary=b[1]===54;p=2;
 const w=uint(),h=uint(),max=uint();dimensions(w,h);
 if(max<1||max>65535)throw Error('PPM maximum sample must be 1 through 65,535.');
 const channels=w*h*3,data=new Uint8ClampedArray(w*h*4),wide=max>255?2:1;
 if(binary){
  if(!whitespace(b[p]))throw Error('The binary PPM header requires a separator after its maximum sample.');
  const crlf=b[p]===13&&b[p+1]===10&&b.length-p===channels*wide+2;p+=crlf?2:1;
  if(b.length-p!==channels*wide)throw Error('Binary PPM must contain exactly one image and no trailing bytes.');
 }
 for(let i=0;i<w*h;i++){
  for(let c=0;c<3;c++){
   const n=!binary?uint():wide===1?b[p++]:b[p++]*256+b[p++];
   if(n>max)throw Error('A sample exceeds the PPM maximum.');
   data[i*4+c]=Math.round(n*255/max);
  }
  data[i*4+3]=255;
 }
 if(!binary){skip();if(p!==b.length)throw Error('Text PPM must contain exactly one image.');}
 return {width:w,height:h,data};
}
export function repairPoints(r:Raster,input:string){
 dimensions(r.width,r.height);
 if(r.data.length!==r.width*r.height*4||input.length>1792)throw Error('Use up to 128 coordinates.');
 const tokens=input.trim().split(/\s*;\s*/), points=new Set<number>();
 if(tokens.length>128)throw Error('Use up to 128 coordinates.');
 for(const token of tokens){
  const match=/^(\d{1,4})\s*,\s*(\d{1,4})$/.exec(token),x=Number(match?.[1]),y=Number(match?.[2]);
  if(!match||x>=r.width||y>=r.height)throw Error('Enter in-bounds x,y pixel coordinates, separated by semicolons.');
  const i=y*r.width+x;
  if(points.has(i))throw Error('Remove duplicate repair coordinates.');
  if(r.data[i*4+3]!==255)throw Error('Each selected pixel must be opaque.');
  points.add(i);
 }
 const data=r.data.slice();
 for(const i of points){
  const x=i%r.width,y=Math.floor(i/r.width),neighbors:number[]=[];
  for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
   const nx=x+dx,ny=y+dy,n=ny*r.width+nx;
   if(nx>=0&&nx<r.width&&ny>=0&&ny<r.height&&!points.has(n)&&r.data[n*4+3]===255)neighbors.push(n);
  }
  if(neighbors.length<2)throw Error('Each repair needs at least two unselected, opaque direct neighbors.');
  for(let c=0;c<3;c++){
   const v=neighbors.map(n=>r.data[n*4+c]).sort((a,b)=>a-b);
   data[i*4+c]=Math.round((v[Math.floor((v.length-1)/2)]+v[Math.floor(v.length/2)])/2);
  }
 }
 return {image:{...r,data},count:points.size};
}
async function foreignToPng(f:File,decoder:(data:Uint8Array)=>Raster,format:string){
 if(f.size>bytesLimit)throw Error('Use a file up to 4 MiB.');
 const image=decoder(new Uint8Array(await f.arrayBuffer()));
 return {summary:format+' decoded to '+image.width+' × '+image.height+' PNG.',download:await encodeRgba(image),filename:'pdf-studio-'+format.toLowerCase()+'.png'};
}
export const makeTga=(f:File)=>foreignToPng(f,decodeTga,'TGA');
export const makePpm=(f:File)=>foreignToPng(f,decodePpm,'PPM');
export async function makePointRepair(f:File,points:string){
 const result=repairPoints(await openStillPng(f,1024,pixelsLimit),points);
 return {summary:'Rebuilt '+result.count+' selected opaque pixel(s) from unselected direct neighbors. Canvas unchanged.',download:await encodeRgba(result.image),filename:'pdf-studio-point-repair.png'};
}
