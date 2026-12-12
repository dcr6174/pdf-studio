import {encodeRgba} from './b35-raster-archive.ts';
import {openBoundedRgbPng} from './raster-b38.ts';
import {auditPngMetadata} from './png-metadata-audit.ts';
import {jpegEncoding} from './image-declarations.ts';

type Raster={width:number;height:number;data:Uint8Array};
function integer(n:number,min:number,max:number,label:string){
 if(!Number.isInteger(n)||n<min||n>max)throw Error(label+' must be a whole number from '+min+' to '+max+'.');
}
export async function photoAttachmentCheck(files:File[],format:string,width:number,height:number,ceiling:number){
 if(files.length<1||files.length>8||files.some(f=>f.size>8*1048576)||files.reduce((total,f)=>total+f.size,0)>24*1048576)throw Error('Choose 1–8 files, up to 8 MiB each and 24 MiB together.');
 if(!['PNG or JPEG','PNG only','JPEG only'].includes(format))throw Error('Choose an allowed format.');
 integer(width,1,12000,'Width');integer(height,1,12000,'Height');integer(ceiling,1,8388608,'Maximum bytes');
 const entries=[];
 for(const [index,file] of files.entries()){
  const bytes=new Uint8Array(await file.slice(0,8).arrayBuffer());
  let actualFormat:string|null=null,storedWidth:number|null=null,storedHeight:number|null=null;
  const issues:string[]=[];
  try{
   if(bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71){
    const info=await auditPngMetadata(file);
    if(info.animationChunks||info.trailingBytes)throw Error('Expected still PNG.');
    ({width:storedWidth,height:storedHeight}=info);actualFormat='PNG';
   }else if(bytes[0]===255&&bytes[1]===216){
    const info=await jpegEncoding(file);
    if(info.trailingBytes)throw Error('Expected one complete JPEG.');
    ({width:storedWidth,height:storedHeight}=info);actualFormat='JPEG';
   }else throw Error('Unrecognized file format.');
  }catch{issues.push('Unsupported or unreadable image structure');}
  if(actualFormat&&format!=='PNG or JPEG'&&format!==actualFormat+' only')issues.push('Format differs');
  if(actualFormat&&(storedWidth!==width||storedHeight!==height))issues.push('Stored dimensions differ');
  if(file.size>ceiling)issues.push('Exceeds maximum bytes');
  entries.push({fileNumber:index+1,format:actualFormat,width:storedWidth,height:storedHeight,bytes:file.size,matches:issues.length===0,issues});
 }
 return {rules:{format,width,height,maximumBytes:ceiling},matched:entries.filter(row=>row.matches).length,entries};
}

export function isolateAlpha(src:Raster,x:number,y:number,threshold:number){
 const {width:w,height:h,data}=src;
 integer(x,0,w-1,'Seed X');integer(y,0,h-1,'Seed Y');integer(threshold,1,255,'Alpha threshold');
 const start=y*w+x;
 if(data[start*4+3]<threshold)throw Error('Choose a seed pixel at or above the alpha threshold.');
 const seen=new Uint8Array(w*h),queue=new Uint32Array(w*h),output=new Uint8Array(data.length);
 let count=1;queue[0]=start;seen[start]=1;
 const add=(p:number)=>{if(!seen[p]&&data[p*4+3]>=threshold){seen[p]=1;queue[count++]=p;}};
 for(let read=0;read<count;read++){
  const p=queue[read],col=p%w;
  output.set(data.subarray(p*4,p*4+4),p*4);
  if(col>0)add(p-1);if(col+1<w)add(p+1);if(p>=w)add(p-w);if(p+w<w*h)add(p+w);
 }
 return {width:w,height:h,data:output,count};
}

export function ringStrip(src:Raster,x:number,y:number,inner:number,outer:number,width:number){
 integer(x,0,src.width-1,'Center X');integer(y,0,src.height-1,'Center Y');
 integer(inner,0,767,'Inner radius');integer(outer,1,768,'Outer radius');integer(width,8,1024,'Output columns');
 if(outer<=inner||outer>Math.min(x,y,src.width-1-x,src.height-1-y))throw Error('Use increasing radii and keep the outer circle inside the image.');
 const height=outer-inner+1,output=new Uint8Array(width*height*4);
 for(let col=0;col<width;col++){
  const angle=2*Math.PI*col/width,c=Math.cos(angle),s=Math.sin(angle);
  for(let row=0;row<height;row++){
   const radius=inner+row,from=(Math.round(y+s*radius)*src.width+Math.round(x+c*radius))*4;
   output.set(src.data.subarray(from,from+4),(row*width+col)*4);
  }
 }
 return {width,height,data:output};
}

async function pngOutput(result:Raster,name:string,summary:string){
 return {summary,filename:'pdf-studio-'+name+'.png',download:new Blob([await encodeRgba(result.width,result.height,result.data)],{type:'image/png'})};
}
export async function makeIsolate(file:File,x:number,y:number,threshold:number){
 const result=isolateAlpha(await openBoundedRgbPng(file),x,y,threshold);
 return pngOutput(result,'connected-region',result.count+' connected pixel(s) retained · '+result.width+' × '+result.height+' px.');
}
export async function makeRing(file:File,x:number,y:number,inner:number,outer:number,width:number){
 const result=ringStrip(await openBoundedRgbPng(file),x,y,inner,outer,width);
 return pngOutput(result,'ring-strip',result.width+' × '+result.height+' px · rightward ray first, clockwise across the strip.');
}
