import {getVideoTool,isVideoTransform} from './video-tools';
export const MAX_VIDEO_BYTES=64*1024*1024;
export type VideoInfo={width:number;height:number;duration:number;bytes:number;name:string;type:string};
export type VideoResult={blob?:Blob;filename?:string;summary:string;kind?:'image'|'video';width?:number;height?:number};
export type VideoSource={element:HTMLVideoElement;url:string;info:VideoInfo;close:()=>void};
function waitEvent(target:HTMLMediaElement,event:string,signal:AbortSignal,action?:()=>void):Promise<void>{
 return new Promise((resolve,reject)=>{
  if(signal.aborted){reject(new DOMException('Cancelled','AbortError'));return;}
  const clean=()=>{clearTimeout(timer);target.removeEventListener(event,success);target.removeEventListener('error',failure);signal.removeEventListener('abort',cancel);};
  const success=()=>{clean();resolve();};
  const failure=()=>{clean();reject(Error('The browser could not decode this video. Try a supported MP4 or WebM file.'));};
  const cancel=()=>{clean();reject(new DOMException('Cancelled','AbortError'));};
  const timer=setTimeout(()=>{clean();reject(Error('Video decoding timed out. Try a smaller file or a different format.'));},15000);
  target.addEventListener(event,success,{once:true});target.addEventListener('error',failure,{once:true});signal.addEventListener('abort',cancel,{once:true});
  try{action?.();}catch(e){clean();reject(e);}
 });
}
export function validateVideoInfo(info:VideoInfo){
 if(!Number.isFinite(info.duration)||info.duration<=0||info.duration>86400||!Number.isInteger(info.width)||!Number.isInteger(info.height)||info.width<1||info.height<1||info.width>8192||info.height>8192||info.width*info.height>24000000)throw Error('Use a finite video up to 24 hours, 8,192 pixels per edge and 24 megapixels.');
 return info;
}
export async function openLocalVideo(file:File,signal:AbortSignal):Promise<VideoSource>{
 if(!file.size||file.size>MAX_VIDEO_BYTES)throw Error('Choose a nonempty video file up to 64 MiB.');
 signal.throwIfAborted();
 const element=document.createElement('video'),url=URL.createObjectURL(file);
 element.preload='auto';element.muted=true;element.playsInline=true;
 let closed=false;const close=()=>{if(closed)return;closed=true;element.pause();element.removeAttribute('src');element.load();URL.revokeObjectURL(url);};
 try{
  await waitEvent(element,'loadeddata',signal,()=>{element.src=url;element.load();});
  signal.throwIfAborted();
  const info=validateVideoInfo({width:element.videoWidth,height:element.videoHeight,duration:element.duration,bytes:file.size,name:file.name,type:file.type||'Unknown'});
  return {element,url,info,close};
 }catch(e){close();throw e;}
}
export function frameDimensions(width:number,height:number,maxWidth:number,maxHeight:number){
 if(![width,height,maxWidth,maxHeight].every(n=>Number.isFinite(n)&&n>0))throw Error('Invalid frame dimensions.');
 const scale=Math.min(1,maxWidth/width,maxHeight/height);
 return {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))};
}
export function videoFrameTimes(duration:number,count:number){
 if(!Number.isFinite(duration)||duration<=0||!Number.isInteger(count)||count<2||count>16)throw Error('Use 2–16 frames and a positive duration.');
 return Array.from({length:count},(_,i)=>duration*(i+.5)/count);
}
export function gifFramePlan(start:number,duration:number,fps:number,total:number){
 if(![start,duration,fps,total].every(Number.isFinite)||start<0||duration<.1||duration>8||!Number.isInteger(fps)||fps<2||fps>12||start>=total||start+duration>total+.000001)throw Error('Choose a 0.1–8 second interval inside the video and 2–12 fps.');
 const count=Math.max(1,Math.ceil(duration*fps-1e-8));
 // GIF delays are centiseconds. Distribute rounding across frames to preserve duration.
 const end=Math.max(count*2,Math.round(duration*100));
 return Array.from({length:count},(_,i)=>({time:start+i*duration/count,delay:(Math.round((i+1)*end/count)-Math.round(i*end/count))*10}));
}
function canvas(w:number,h:number){if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>8192||h>8192||w*h>24000000)throw Error('Output dimensions exceed the canvas budget.');const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Canvas is not available.');return {c,ctx};}
export async function seek(source:VideoSource,t:number,signal:AbortSignal){
 signal.throwIfAborted();const v=source.element;
 if(!Number.isFinite(t)||t<0||t>=source.info.duration)throw Error('Choose a time from zero to just before the video ends.');
 if(Math.abs(v.currentTime-t)<.0001){if(v.seeking)await waitEvent(v,'seeked',signal);else if(v.readyState<2)await waitEvent(v,'loadeddata',signal);return;}
 await waitEvent(v,'seeked',signal,()=>{v.currentTime=t;});
 signal.throwIfAborted();if(v.readyState<2)await waitEvent(v,'loadeddata',signal);
}
const png=(c:HTMLCanvasElement)=>new Promise<Blob>((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('PNG export failed.')),'image/png'));
function value(values:Record<string,string>,key:string,min:number,max:number,integer=false){const raw=values[key],n=Number(raw);if(!raw?.trim()||!Number.isFinite(n)||n<min||n>max||(integer&&!Number.isInteger(n)))throw Error('Enter a valid '+key+' between '+min+' and '+max+'.');return n;}
const yieldBrowser=()=>new Promise<void>(resolve=>setTimeout(resolve,0));
export async function processVideo(source:VideoSource,slug:string,values:Record<string,string>,signal:AbortSignal,progress:(done:number,total:number)=>void):Promise<VideoResult>{
 const info=validateVideoInfo(source.info);
 if(!getVideoTool(slug))throw Error('Unknown video tool.');
 signal.throwIfAborted();
 if(slug==='video-information')return {summary:JSON.stringify({filename:info.name,bytes:info.bytes,durationSeconds:info.duration,width:info.width,height:info.height,browserReportedType:info.type},null,2)};
 if(slug==='video-trim'){
  const {clipRange,recordSilentClip}=await import('./video-trim-engine');
  const start=value(values,'start',0,info.duration),duration=value(values,'duration',.5,20),range=clipRange(start,duration,info.duration);
  await seek(source,start,signal);
  const result=await recordSilentClip(source.element,range,signal,progress);
  return {...result,filename:'pdf-studio-video-clip.webm',kind:'video',summary:'Silent WebM clip · '+result.width+' × '+result.height+' px · requested '+range.duration.toFixed(2)+' seconds. Frame timing can vary slightly.'};
 }
 if(isVideoTransform(slug)){
  const [{clipRange,recordSilentClip},{planVideoTransform,paintVideoTransform}]=await Promise.all([import('./video-trim-engine'),import('./video-transform')]);
  const start=value(values,'start',0,info.duration),duration=value(values,'duration',.5,20),range=clipRange(start,duration,info.duration);
  const plan=planVideoTransform(slug,info.width,info.height,values);
  await seek(source,start,signal);
  const result=await recordSilentClip(source.element,range,signal,progress,{...plan,paint:ctx=>paintVideoTransform(ctx,source.element,plan)});
  return {...result,filename:'pdf-studio-'+slug+'.webm',kind:'video',summary:'Silent WebM · '+result.width+' × '+result.height+' px · requested '+range.duration.toFixed(2)+' seconds. Frame timing can vary slightly.'};
 }
 if(slug==='video-frame-capture'){
  const t=value(values,'time',0,info.duration);await seek(source,t,signal);
  const {c,ctx}=canvas(info.width,info.height);
  try{ctx.drawImage(source.element,0,0);const blob=await png(c);signal.throwIfAborted();return {blob,filename:'pdf-studio-frame.png',kind:'image',width:c.width,height:c.height,summary:'Frame at '+t.toFixed(3)+' seconds.'};}
  finally{c.width=c.height=0;}
 }
 if(slug==='video-contact-sheet'){
  const count=value(values,'count',2,16,true),cols=Math.min(count,value(values,'columns',1,4,true)),width=value(values,'width',100,480,true);
  const size=frameDimensions(info.width,info.height,width,480),rows=Math.ceil(count/cols),gap=8,label=24;
  const {c,ctx}=canvas(cols*(size.width+gap)+gap,rows*(size.height+label+gap)+gap);
  try{ctx.fillStyle='#ffffff';ctx.fillRect(0,0,c.width,c.height);const times=videoFrameTimes(info.duration,count);
   for(let i=0;i<count;i++){await seek(source,times[i],signal);const x=gap+i%cols*(size.width+gap),y=gap+Math.floor(i/cols)*(size.height+label+gap);ctx.drawImage(source.element,x,y,size.width,size.height);ctx.fillStyle='#202432';ctx.font='12px system-ui';ctx.fillText(times[i].toFixed(3)+' s',x,y+size.height+16,size.width);progress(i+1,count);await yieldBrowser();}
   const blob=await png(c);signal.throwIfAborted();return {blob,filename:'pdf-studio-contact-sheet.png',kind:'image',width:c.width,height:c.height,summary:count+' frames sampled at evenly spaced midpoint times.'};
  }finally{c.width=c.height=0;}
 }
 if(slug==='video-to-gif'){
  const start=value(values,'start',0,info.duration),duration=value(values,'duration',.1,8),fps=value(values,'fps',2,12,true),width=value(values,'width',64,480,true);
  const plan=gifFramePlan(start,duration,fps,info.duration),size=frameDimensions(info.width,info.height,width,480);
  if(size.width*size.height*plan.length>24000000)throw Error('Reduce the GIF width, duration or frame rate to fit the processing budget.');
  const {GIFEncoder,quantize,applyPalette}=await import('gifenc');signal.throwIfAborted();
  const {c,ctx}=canvas(size.width,size.height),encoder=GIFEncoder();
  try{for(let i=0;i<plan.length;i++){await seek(source,plan[i].time,signal);ctx.drawImage(source.element,0,0,c.width,c.height);const rgba=ctx.getImageData(0,0,c.width,c.height).data,palette=quantize(rgba,256);encoder.writeFrame(applyPalette(rgba,palette),c.width,c.height,{palette,delay:plan[i].delay,repeat:0,dispose:1});progress(i+1,plan.length);await yieldBrowser();}
   signal.throwIfAborted();encoder.finish();const data=new Uint8Array(encoder.bytes());return {blob:new Blob([data],{type:'image/gif'}),filename:'pdf-studio-animation.gif',kind:'image',width:c.width,height:c.height,summary:plan.length+' GIF frames · '+(plan.reduce((n,f)=>n+f.delay,0)/1000).toFixed(2)+' seconds · no audio.'};
  }finally{c.width=c.height=0;}
 }
 throw Error('Unknown video tool.');
}
