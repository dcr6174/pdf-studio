type StillFrame=CanvasImageSource&{displayWidth:number;displayHeight:number;duration?:number|null;close:()=>void};
type Decoder={
 tracks:{ready:Promise<void>;selectedTrack:{frameCount:number}|null};
 decode:(input:{frameIndex:number;completeFramesOnly:boolean})=>Promise<{image:StillFrame}>;
 close:()=>void;
};
type DecoderAPI={new(options:{data:ArrayBuffer;type:string;preferAnimation:boolean}):Decoder;isTypeSupported(type:string):Promise<boolean>};
export const gifLimits={input:8*1024*1024,maxArea:4000000,maxSide:4096,frames:300,group:40,archive:48*1024*1024};
export function gifHeader(bytes:Uint8Array){
 if(bytes.length<13||!['GIF87a','GIF89a'].includes(String.fromCharCode(...bytes.subarray(0,6))))throw Error('Choose a valid GIF file.');
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.length),width=v.getUint16(6,true),height=v.getUint16(8,true);
 if(!width||!height||width>gifLimits.maxSide||height>gifLimits.maxSide||width*height>gifLimits.maxArea)throw Error('Use a GIF up to 4 megapixels with sides no longer than 4,096 pixels.');
 return {width,height};
}
export function frameRange(start:number,end:number,count:number){
 if(![start,end,count].every(Number.isInteger)||start<1||end<start||end>count||end-start+1>gifLimits.group)throw Error('Choose a valid range of up to 40 frames.');
 return Array.from({length:end-start+1},(_,i)=>start+i-1);
}
export function frameName(index:number){return 'pdf-studio-frame-'+String(index+1).padStart(3,'0')+'.png';}
export async function openGIF(file:File){
 if(file.size>gifLimits.input)throw Error('Choose a GIF no larger than 8 MiB.');
 const expected=gifHeader(new Uint8Array(await file.slice(0,13).arrayBuffer()));
 const api=(globalThis as typeof globalThis&{ImageDecoder?:DecoderAPI}).ImageDecoder as DecoderAPI|undefined;
 if(!api||!await api.isTypeSupported('image/gif'))throw Error('This browser cannot decode animated GIF frames. Try a recent version of Chrome or Edge.');
 const decoder=new api({data:await file.arrayBuffer(),type:'image/gif',preferAnimation:true});
 try{
  await decoder.tracks.ready;
  const count=decoder.tracks.selectedTrack?.frameCount??0;
  if(count<1||count>gifLimits.frames)throw Error('Choose a GIF with one to 300 frames.');
  return {decoder,count,...expected};
 }catch(e){decoder.close();throw e;}
}
export type OpenGIF=Awaited<ReturnType<typeof openGIF>>;
export async function paintGIF(gif:OpenGIF,index:number,canvas:HTMLCanvasElement,preview=false){
 if(!Number.isInteger(index)||index<0||index>=gif.count)throw Error('Choose a frame in this GIF.');
 const {image}=await gif.decoder.decode({frameIndex:index,completeFramesOnly:true});
 try{
  if(image.displayWidth!==gif.width||image.displayHeight!==gif.height)throw Error('Unexpected GIF frame dimensions.');
  const scale=preview?Math.min(1,720/Math.max(gif.width,gif.height)):1;
  canvas.width=Math.max(1,Math.round(gif.width*scale));canvas.height=Math.max(1,Math.round(gif.height*scale));
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('Could not open an image canvas.');
  ctx.drawImage(image,0,0,canvas.width,canvas.height);
  return image.duration==null?null:Math.round(image.duration/1000);
 }finally{image.close();}
}
export async function gifFramePNG(gif:OpenGIF,index:number){
 const canvas=document.createElement('canvas');
 try{
  const ms=await paintGIF(gif,index,canvas);
  const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(x=>x?resolve(x):reject(Error('Could not export this PNG.')),'image/png'));
  return {blob,ms};
 }finally{canvas.width=canvas.height=0;}
}
export async function zipGIF(gif:OpenGIF,indices:number[],progress:(count:number)=>void,signal:AbortSignal){
 if(!indices.length||indices.length>gifLimits.group)throw Error('Choose up to 40 frames.');
 signal.throwIfAborted();
 const {default:JSZip}=await import('jszip'),zip=new JSZip(),csv=['frame,file,duration_ms'];
 let total=0;
 for(const i of indices){
  signal.throwIfAborted();
  const {blob,ms}=await gifFramePNG(gif,i);
  total+=blob.size;if(total>gifLimits.archive)throw Error('The ZIP would exceed 48 MiB. Choose fewer frames.');
  signal.throwIfAborted();
  const name=frameName(i);
  zip.file(name,await blob.arrayBuffer());csv.push(`${i+1},${name},${ms??''}`);progress(csv.length-1);
 }
 zip.file('frame-timing.csv',csv.join('\n')+'\n');
 const out=await zip.generateAsync({type:'uint8array'});
 signal.throwIfAborted();
 return new Blob([new Uint8Array(out)],{type:'application/zip'});
}
