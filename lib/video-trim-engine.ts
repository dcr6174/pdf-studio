/** Browser-local re-encoding of a short video excerpt; does not copy the source audio track. */
export const maxClipSeconds=20;
export function clipRange(start:number,duration:number,total:number){
 if(![start,duration,total].every(Number.isFinite)||start<0||duration<.5||duration>maxClipSeconds||start>=total||start+duration>total+.000001)throw Error('Choose a 0.5–20 second clip that fits inside the video.');
 return {start,end:Math.min(total,start+duration),duration:Math.min(total-start,duration)};
}
export function clipDimensions(width:number,height:number,longest=1280){
 if(![width,height].every(x=>Number.isInteger(x)&&x>0))throw Error('Video dimensions could not be determined.');
 const scale=Math.min(1,longest/Math.max(width,height),Math.sqrt(921600/(width*height)));
 // Even dimensions improve compatibility with WebM encoders without stretching the source.
 const even=(size:number)=>Math.max(2,2*Math.floor(size*scale/2));
 return {width:even(width),height:even(height)};
}
export async function recordSilentClip(video:HTMLVideoElement,range:ReturnType<typeof clipRange>,signal:AbortSignal,onProgress:(done:number,total:number)=>void,edit?:{width:number;height:number;paint:(ctx:CanvasRenderingContext2D)=>void}){
 signal.throwIfAborted();
 const canvas=document.createElement('canvas');
 const dimensions=edit??clipDimensions(video.videoWidth,video.videoHeight);
 canvas.width=dimensions.width;
 canvas.height=dimensions.height;
 const ctx=canvas.getContext('2d');
 if(!ctx||typeof MediaRecorder==='undefined'||typeof canvas.captureStream!=='function')throw Error('This browser cannot export WebM clips. On a compatible browser, try again with this file.');
 const mime=['video/webm;codecs=vp8','video/webm;codecs=vp9','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
 if(!mime)throw Error('WebM recording is not supported in this browser.');
 if(document.hidden)throw Error('Keep this tab visible during video export.');
 const paint=()=>{if(edit)edit.paint(ctx);else ctx.drawImage(video,0,0,canvas.width,canvas.height);};
 paint();
 const stream=canvas.captureStream(30);
 let recorder:MediaRecorder|undefined;
 try{
  recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:2300000});
  const result=await new Promise<Blob>((resolve,reject)=>{
   let finished=false,stopping=false,raf=0,bytes=0,lastReported=-1;
   const chunks:Blob[]=[];
   const cleanup=()=>{clearTimeout(timeout);cancelAnimationFrame(raf);video.pause();signal.removeEventListener('abort',abort);document.removeEventListener('visibilitychange',hidden);};
   function fail(error:unknown){
    if(finished)return;finished=true;cleanup();
    if(recorder?.state==='recording')try{recorder.stop();}catch{/* Track cleanup follows. */}
    reject(error);
   }
   function abort(){fail(new DOMException('Cancelled','AbortError'));}
   function hidden(){if(document.hidden)fail(Error('Video export stopped because the tab was hidden. Keep it visible and try again.'));}
   function stop(){
    if(finished||stopping)return;stopping=true;video.pause();cancelAnimationFrame(raf);
    try{recorder!.stop();}catch(e){fail(e);}
   }
   const timeout=setTimeout(()=>fail(Error('Video export timed out. Choose a shorter clip and try again.')),(range.duration+14)*1000);
   const total=Math.round(range.duration*1000);
   function frame(){
    if(finished||stopping)return;
    if(video.currentTime>=range.end||video.ended){onProgress(total,total);stop();return;}
    if(video.readyState>=2)try{paint();}catch(e){fail(e);return;}
    const done=Math.max(0,Math.round((video.currentTime-range.start)*1000));
    if(done-lastReported>=120){onProgress(Math.min(done,total),total);lastReported=done;}
    raf=requestAnimationFrame(frame);
   }
   signal.addEventListener('abort',abort,{once:true});
   document.addEventListener('visibilitychange',hidden);
   recorder!.ondataavailable=e=>{
    if(finished||!e.data.size)return;bytes+=e.data.size;
    if(bytes>20*1024*1024)fail(Error('The output exceeded 20 MiB. Use a shorter interval.'));
    else chunks.push(e.data);
   };
   recorder!.onerror=()=>fail(Error('The browser could not finish encoding this clip.'));
   recorder!.onstop=()=>{
    if(finished)return;finished=true;cleanup();
    if(!stopping||!bytes)reject(Error('The clip did not contain any output frames. Choose a longer interval or another file.'));
    else resolve(new Blob(chunks,{type:'video/webm'}));
   };
   video.muted=true;video.playbackRate=1;
   void video.play().then(()=>{
    if(finished)return;
    try{recorder!.start(100);frame();}catch(e){fail(e);}
   },()=>fail(Error('The browser could not play this interval. Try a different video.')));
  });
  signal.throwIfAborted();
  return {blob:result,width:canvas.width,height:canvas.height};
 }finally{video.pause();for(const t of stream.getTracks())t.stop();canvas.width=canvas.height=0;}
}
