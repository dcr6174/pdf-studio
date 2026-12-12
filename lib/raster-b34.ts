import {auditPngMetadata} from './png-metadata-audit.ts';
import {openStillPng} from './raster-b28.ts';
import {encodeRgba} from './raster-b30.ts';

type Raster={width:number;height:number;data:Uint8ClampedArray};
type Cube={size:number;values:Float64Array};
const sideLimit=1024,pixelLimit=524288,pngLimit=4*1024*1024,cubeLimit=512*1024;
const render=(width:number,height:number)=>({width,height,data:new Uint8ClampedArray(width*height*4)});
function checked(raster:Raster,gray=false){
 const {width,height,data}=raster;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>sideLimit||height>sideLimit||width*height>pixelLimit||data.length!==width*height*4)
  throw Error('Use up to 1,024 pixels per side and 524,288 pixels total.');
 for(let i=0;i<data.length;i+=4){
  if(data[i+3]!==255)throw Error('Choose a fully opaque PNG.');
  if(gray&&(data[i]!==data[i+1]||data[i]!==data[i+2]))throw Error('Every height pixel must be grayscale. Convert the image to grayscale first.');
 }
}
async function open(file:File,gray=false){
 if(!file.size||file.size>pngLimit)throw Error('Choose one nonempty PNG up to 4 MiB.');
 const m=await auditPngMetadata(file);
 if(m.bitDepth!==8||![0,2,4,6].includes(m.colorType)||m.trailingBytes||m.exifChunks||m.animationChunks||
    m.ancillaryChunks.some(c=>['iCCP','gAMA','cHRM','cICP','mDCV','cLLI','sBIT','sTER'].includes(c.type)||(gray&&c.type==='sRGB')))
  throw Error(gray?'Use a still 8-bit grayscale PNG without color profile, gamma, EXIF or appended bytes.':'Use a still 8-bit ordinary PNG without an embedded color profile, gamma, HDR, EXIF or appended bytes.');
 return openStillPng(file,sideLimit,pixelLimit);
}
export function heightMapNormal(raster:Raster,strength:number,direction:string){
 checked(raster,true);
 if(!Number.isInteger(strength)||strength<1||strength>8||!['Green up','Green down'].includes(direction))throw Error('Choose whole-number Strength 1–8 and a green-channel direction.');
 const {width:w,height:h,data}=raster,out=render(w,h),scale=strength/510, flip=direction==='Green down'?-1:1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const q=(y*w+x)*4, dx=(data[(y*w+Math.min(x+1,w-1))*4]-data[(y*w+Math.max(x-1,0))*4])*scale;
  const dy=(data[(Math.min(y+1,h-1)*w+x)*4]-data[(Math.max(y-1,0)*w+x)*4])*scale;
  const inv=1/Math.sqrt(1+dx*dx+dy*dy);
  out.data[q]=Math.round(127.5*(1-dx*inv));out.data[q+1]=Math.round(127.5*(1+dy*inv*flip));
  out.data[q+2]=Math.round(127.5*(1+inv));out.data[q+3]=255;
 }
 return out;
}
const decimal=/^[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[Ee][+-]?[0-9]{1,3})?$/;
function cubeNumber(token:string){
 if(token.length>24||!decimal.test(token))throw Error('LUT rows must contain three ordinary decimal numbers.');
 const n=Number(token);
 if(!Number.isFinite(n)||n<0||n>1)throw Error('Supported LUT values range from 0 through 1.');
 return n;
}
export function parseCube(source:string):Cube{
 if(!source.length||source.length>cubeLimit||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(source))throw Error('Use a nonempty, plain-text CUBE LUT up to 512 KiB.');
 let size=0,values:Float64Array|undefined,written=0;
 const seen=new Set<string>();
 for(const raw of source.replace(/^\uFEFF/,'').split(/\r\n?|\n/)){
  const row=raw.trim();
  if(row.length>512)throw Error('LUT lines must be at most 512 characters.');
  if(!row||row.startsWith('#'))continue;
  const fields=row.split(/[ \t]+/),type=fields[0];
  if(['LUT_3D_SIZE','TITLE','DOMAIN_MIN','DOMAIN_MAX'].includes(type)){
   if(written||seen.has(type))throw Error('Use one header of each type before all LUT rows.');
   seen.add(type);
   if(type==='LUT_3D_SIZE'){
    if(fields.length!==2||!/^\d{1,2}$/.test(fields[1])||Number(fields[1])<2||Number(fields[1])>17)throw Error('Choose a 3D CUBE LUT with 2–17 points per axis.');
    size=Number(fields[1]);values=new Float64Array(3*size**3);
   }else if(type==='TITLE'){
    if(!/^TITLE[ \t]+"[^"\r\n]{0,120}"$/.test(row))throw Error('Use a quoted title of no more than 120 characters.');
   }else if(fields.length!==4||fields.slice(1).some(v=>cubeNumber(v)!==(type==='DOMAIN_MIN'?0:1)))
    throw Error('Only the ordinary 0-to-1 LUT domain is supported.');
   continue;
  }
  if(!values||fields.length!==3||written>=values.length)throw Error('Provide only a 3D LUT header followed by exactly size³ RGB rows.');
  for(const token of fields)values[written++]=cubeNumber(token);
 }
 if(!values||written!==values.length)throw Error('The LUT has a missing size or incomplete RGB table.');
 return {size,values};
}
export function applyCube(raster:Raster,cube:Cube){
 checked(raster);
 const {width,height,data}=raster,{size:n,values}=cube;
 if(!Number.isInteger(n)||n<2||n>17||values.length!==3*n**3)throw Error('The LUT grid does not match its declared size.');
 const out=render(width,height),factor=(n-1)/255,index=(r:number,g:number,b:number)=>3*(r+n*(g+n*b));
 const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
 for(let i=0;i<data.length;i+=4){
  const r=data[i]*factor,g=data[i+1]*factor,b=data[i+2]*factor;
  const x=Math.floor(r),y=Math.floor(g),z=Math.floor(b),x1=Math.min(x+1,n-1),y1=Math.min(y+1,n-1),z1=Math.min(z+1,n-1);
  const a=index(x,y,z),bb=index(x1,y,z),c=index(x,y1,z),d=index(x1,y1,z);
  const e=index(x,y,z1),f=index(x1,y,z1),h=index(x,y1,z1),j=index(x1,y1,z1);
  for(let k=0;k<3;k++){
   const low=lerp(lerp(values[a+k],values[bb+k],r-x),lerp(values[c+k],values[d+k],r-x),g-y);
   const high=lerp(lerp(values[e+k],values[f+k],r-x),lerp(values[h+k],values[j+k],r-x),g-y);
   out.data[i+k]=Math.round(255*lerp(low,high,b-z));
  }
  out.data[i+3]=255;
 }
 return out;
}
export function exposureOverlay(raster:Raster,low:number,high:number){
 checked(raster);
 if(!Number.isInteger(low)||!Number.isInteger(high)||low<0||high>255||low>=high)throw Error('Set whole-number thresholds from 0 to 255, with shadow below highlight.');
 const {width,height,data}=raster,out=render(width,height);
 let shadows=0,highlights=0;
 for(let i=0;i<data.length;i+=4){
  const luma=Math.floor((2126*data[i]+7152*data[i+1]+722*data[i+2]+5000)/10000);
  if(luma<=low){out.data[i+1]=96;out.data[i+2]=255;shadows++;}
  else if(luma>=high){out.data[i]=255;out.data[i+1]=64;out.data[i+2]=32;highlights++;}
  else continue;
  out.data[i+3]=176;
 }
 return {out,shadows,highlights};
}
export async function makeHeightNormal(file:File,strength:number,direction:string){
 const r=heightMapNormal(await open(file,true),strength,direction);
 return {summary:r.width+' × '+r.height+' normal map · '+direction+'. Import as normal data rather than a color texture.',download:await encodeRgba(r),filename:'pdf-studio-normal-map.png'};
}
export async function makeCubeGrade(file:File,table:File){
 if(!table.size||table.size>cubeLimit)throw Error('Choose a nonempty CUBE LUT up to 512 KiB.');
 let source:string;
 try{source=new TextDecoder('utf-8',{fatal:true}).decode(await table.arrayBuffer());}catch{throw Error('The CUBE file must be valid UTF-8 plain text.');}
 const cube=parseCube(source),r=applyCube(await open(file),cube);
 return {summary:r.width+' × '+r.height+' PNG · '+cube.size+'-point 3D LUT. Channels interpolate in ordinary encoded RGB.',download:await encodeRgba(r),filename:'pdf-studio-cube-graded.png'};
}
export async function makeExposureOverlay(file:File,low:number,high:number){
 const {out,shadows,highlights}=exposureOverlay(await open(file),low,high);
 return {summary:out.width+' × '+out.height+' overlay · '+shadows+' blue shadow pixels · '+highlights+' orange highlight pixels. Other pixels are transparent.',download:await encodeRgba(out),filename:'pdf-studio-exposure-overlay.png'};
}
