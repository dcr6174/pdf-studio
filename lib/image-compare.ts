const maxBytes=8*1024*1024;
const maxPixels=4_000_000;
const dimensionError='Use images up to 4096 px per side and 4 million pixels.';
function dimensions(w:number,h:number){
 if(w<1||h<1||w>4096||h>4096||w*h>maxPixels)throw Error(dimensionError);
}
export function checkedImageType(buffer:ArrayBuffer){
 if(!buffer.byteLength||buffer.byteLength>maxBytes)throw Error('Choose a non-empty image no larger than 8 MiB.');
 const b=new Uint8Array(buffer),view=new DataView(buffer);
 if(b.length>=33&&b[0]===137&&b[1]===80&&b[2]===78&&b[3]===71&&b[4]===13&&b[5]===10&&b[6]===26&&b[7]===10){
  if(view.getUint32(8)!==13||view.getUint32(12)!==0x49484452)throw Error('PNG header is invalid.');
  dimensions(view.getUint32(16),view.getUint32(20));
  let ended=false;
  for(let offset=8;offset+12<=b.length;){
   const count=view.getUint32(offset),type=view.getUint32(offset+4),end=offset+12+count;
   if(end>b.length)throw Error('PNG data is incomplete.');
   if(type===0x6163544c)throw Error('Animated PNG is not supported. Export one still frame first.');
   if(type===0x49454e44){ended=true;break;}
   offset=end;
  }
  if(!ended)throw Error('PNG data is incomplete.');
  return 'image/png';
 }
 if(b.length>=4&&b[0]===0xff&&b[1]===0xd8){
  let sizeSet=false;
  for(let offset=2;offset+3<b.length;){
   if(b[offset++]!==0xff)throw Error('JPEG header is invalid.');
   while(b[offset]===0xff)offset++;
   const tag=b[offset++];
   if(tag===0xd9)break;
   if(offset+2>b.length)break;
   const count=view.getUint16(offset);
   if(count<2||offset+count>b.length)throw Error('JPEG data is incomplete.');
   if(tag===0xda&&sizeSet)return 'image/jpeg';
   if(tag>=0xc0&&tag<=0xcf&&![0xc4,0xc8,0xcc].includes(tag)){
    if(sizeSet||count<8||![0xc0,0xc1,0xc2].includes(tag))throw Error('Use a standard still RGB or grayscale JPEG.');
    dimensions(view.getUint16(offset+5),view.getUint16(offset+3));
    sizeSet=true;
   }
   offset+=count;
  }
  throw Error('JPEG dimensions are missing.');
 }
 throw Error('Choose a still JPG or PNG image. Other formats are not accepted.');
}

export async function openComparisonImage(file:Blob){
 if(!file.size||file.size>maxBytes)throw Error('Choose a non-empty image no larger than 8 MiB.');
 const bytes=await file.arrayBuffer(),type=checkedImageType(bytes);
 const bitmap=await createImageBitmap(new Blob([bytes],{type}));
 try{dimensions(bitmap.width,bitmap.height);return bitmap;}
 catch(error){bitmap.close();throw error;}
}

export function differenceMask(a:Uint8ClampedArray,b:Uint8ClampedArray){
 if(a.length!==b.length||a.length%4)throw Error('Image sizes must match.');
 const mask=new Uint8ClampedArray(a.length);
 let count=0;
 for(let i=0;i<a.length;i+=4){
  if(a[i+3]===b[i+3]&&(a[i+3]===0||(a[i]===b[i]&&a[i+1]===b[i+1]&&a[i+2]===b[i+2])))continue;
  mask[i]=218;mask[i+1]=29;mask[i+2]=135;mask[i+3]=255;
  count++;
 }
 return {count,mask};
}
export function canvas2d(canvas:HTMLCanvasElement,read=false){
 const ctx=canvas.getContext('2d',{willReadFrequently:read});
 if(!ctx)throw Error('A browser image canvas is unavailable.');
 return ctx;
}

export function buildDifference(a:ImageBitmap,b:ImageBitmap){
 const {width:w,height:h}=a;
 if(w!==b.width||h!==b.height)throw Error('Choose images with the same dimensions for a pixel map.');
 dimensions(w,h);
 const scratch=document.createElement('canvas');scratch.width=w;scratch.height=h;
 const ctx=canvas2d(scratch,true);
 ctx.drawImage(a,0,0);
 const reference=ctx.getImageData(0,0,w,h);
 ctx.clearRect(0,0,w,h);ctx.drawImage(b,0,0);
 const latest=ctx.getImageData(0,0,w,h);
 const {count,mask}=differenceMask(reference.data,latest.data);
 reference.data.set(mask);ctx.putImageData(reference,0,0);
 return {count,total:w*h,canvas:scratch};
}
