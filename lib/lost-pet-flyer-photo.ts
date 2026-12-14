const inputLimit=12*1024*1024;
const pixelLimit=16_000_000;
const png=[137,80,78,71,13,10,26,10];
const frames=new Set([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf]);

export function flyerPhotoDimensions(bytes:Uint8Array){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 let width=0,height=0;
 if(bytes.length>=33&&png.every((v,i)=>bytes[i]===v)&&view.getUint32(8)===13&&view.getUint32(12)===0x49484452){
  width=view.getUint32(16);height=view.getUint32(20);
 }else if(bytes.length>8&&view.getUint16(0)===0xffd8){
  let start=2;
  while(start+4<=bytes.length&&bytes[start]===255){
   while(start<bytes.length&&bytes[start]===255)start++;
   const marker=bytes[start++];
   if(marker===0xda||marker===0xd9||marker===0)break;
   if(start+2>bytes.length)break;
   const size=view.getUint16(start);
   if(size<2||size>bytes.length-start)break;
   if(frames.has(marker)){
    if((marker!==0xc0&&marker!==0xc2)||size<8||width||height)throw Error('Choose a standard JPEG or PNG.');
    height=view.getUint16(start+3);width=view.getUint16(start+5);
   }
   start+=size;
  }
 }
 if(!width||!height)throw Error('Choose a valid JPEG or PNG photo.');
 if(width>8192||height>8192||width*height>pixelLimit)throw Error('This photo is too large. Use a photo up to 16 megapixels.');
 return {width,height};
}

export async function prepareFlyerPhoto(file:Blob,signal:AbortSignal){
 if(!file.size||file.size>inputLimit)throw Error('Choose a JPEG or PNG up to 12 MiB.');
 const source=new Uint8Array(await file.arrayBuffer());
 signal.throwIfAborted();
 flyerPhotoDimensions(source);
 if(typeof createImageBitmap!=='function')throw Error('This browser cannot read photos locally. You can still make a text-only flyer.');
 let image:ImageBitmap;
 try{image=await createImageBitmap(file,{imageOrientation:'from-image'});}
 catch{throw Error('This photo could not be opened. Try another JPEG or PNG.');}
 try{
  signal.throwIfAborted();
  if(!image.width||!image.height||image.width*image.height>pixelLimit)throw Error('This photo is too large. Use a photo up to 16 megapixels.');
  const scale=Math.min(1,1400/Math.max(image.width,image.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw Error('This browser cannot prepare the photo. Try a text-only flyer.');
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(image,0,0,canvas.width,canvas.height);
  const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(result=>result&&result.type==='image/jpeg'?resolve(result):reject(Error('Could not make a printable photo copy.')),'image/jpeg',.90));
  signal.throwIfAborted();
  const jpeg=new Uint8Array(await blob.arrayBuffer());
  signal.throwIfAborted();
  return {jpeg};
 }finally{image.close();}
}
