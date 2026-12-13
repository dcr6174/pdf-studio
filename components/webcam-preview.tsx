'use client';

import {Camera,CameraOff,Lock,Square} from 'lucide-react';
import {useCallback,useEffect,useRef,useState} from 'react';
import {describeCamera} from '@/lib/webcam-preview';
import './webcam-preview.css';

function cameraError(error:unknown) {
 const name=error instanceof DOMException?error.name:'';
 if(name==='NotAllowedError'||name==='SecurityError')return 'Camera access was blocked. Allow the camera in your browser’s site settings, then try again.';
 if(name==='NotFoundError'||name==='OverconstrainedError')return 'No compatible camera was found. Connect a camera or try the default camera.';
 if(name==='NotReadableError'||name==='AbortError')return 'The camera could not start. Close other apps that may be using it and try again.';
 return 'The preview could not start. Try again in a browser with camera support.';
}

export function WebcamPreview({title,description}:{title:string;description:string}){
 const video=useRef<HTMLVideoElement>(null);
 const stream=useRef<MediaStream|null>(null);
 const attempt=useRef(0);
 const [state,setState]=useState<'off'|'starting'|'live'>('off');
 const [error,setError]=useState('');
 const [facing,setFacing]=useState('');
 const [quality,setQuality]=useState('');
 const [mirror,setMirror]=useState(false);
 const [report,setReport]=useState<ReturnType<typeof describeCamera>>(null);

 const release=useCallback(()=>{
  attempt.current++;
  const active=stream.current;
  stream.current=null;
  active?.getTracks().forEach(track=>track.stop());
  if(video.current)video.current.srcObject=null;
 },[]);
 const stop=useCallback(()=>{
  release();
  setState('off');setReport(null);setError('');
 },[release]);
 const update=useCallback(()=>{
  const element=video.current;
  const settings=stream.current?.getVideoTracks()[0]?.getSettings();
  if(element&&settings)setReport(describeCamera(element.videoWidth,element.videoHeight,settings.frameRate));
 },[]);
 useEffect(()=>{
  const onHide=()=>{if(document.hidden)stop();};
  window.addEventListener('pagehide',stop);
  document.addEventListener('visibilitychange',onHide);
  return ()=>{
   window.removeEventListener('pagehide',stop);
   document.removeEventListener('visibilitychange',onHide);
   release();
  };
 },[release,stop]);

 async function start(){
  if(!navigator.mediaDevices?.getUserMedia || !window.isSecureContext){
   setError('Camera preview needs a secure browser page and camera support.');return;
  }
  stop();
  const id=attempt.current;
  const constraint:MediaTrackConstraints={
   ...(facing?{facingMode:{ideal:facing}}:{}),
   ...(quality?{width:{ideal:Number(quality)},height:{ideal:Number(quality)*9/16}}:{})
  };
  setState('starting');
  try{
   const next=await navigator.mediaDevices.getUserMedia({audio:false,video:constraint});
   const element=video.current;
   if(id!==attempt.current||document.hidden||!element){next.getTracks().forEach(track=>track.stop());return;}
   stream.current=next;
   const track=next.getVideoTracks()[0];
   if(!track)throw Error('No video track');
   track.addEventListener('ended',()=>{
    if(stream.current!==next)return;
    stop();setError('The camera disconnected. Reconnect it and start the preview again.');
   },{once:true});
   element.srcObject=next;
   await element.play();
   if(id===attempt.current){update();setState('live');}
  }catch(cause){
   if(id!==attempt.current)return;
   stop();setError(cameraError(cause));
  }
 }
 const busy=state!=='off';
 return <section className="webcam-test">
  <header className="webcam-heading"><span aria-hidden="true"><Camera size={22}/></span><div><p>Device check</p><h1>{title}</h1><p>{description}</p></div></header>
  <div className="webcam-layout">
   <section className="webcam-card" aria-label="Camera preview">
    <div className="webcam-screen">
     <video ref={video} muted playsInline aria-label="Live camera preview" className={mirror?'webcam-mirror':undefined} onLoadedMetadata={update} onResize={update} hidden={state!=='live'}/>
     {state!=='live'&&<div className="webcam-idle"><CameraOff aria-hidden="true"/><strong>{state==='starting'?'Waiting for camera access…':'Camera is off'}</strong><p>{state==='starting'?'Choose Allow if your browser asks.':'Start the camera to see a private preview.'}</p></div>}
    </div>
    <p className="webcam-live" role="status">{state==='live'?'Camera is on. Nothing is being recorded.':state==='starting'?'Camera access requested.':'Camera is off.'}</p>
    <button type="button" className={busy?'webcam-stop':'webcam-start'} onClick={busy?stop:start}>{busy?<Square size={16} aria-hidden="true"/>:<Camera size={17} aria-hidden="true"/>}{state==='starting'?'Cancel':busy?'Stop camera':'Start camera'}</button>
    {error&&<p className="webcam-error" role="alert">{error}</p>}
   </section>
   <div className="webcam-details">
    <section className="webcam-card" aria-labelledby="camera-feed-title">
     <h2 id="camera-feed-title">Camera feed</h2>
     <dl className="webcam-metrics">
      <div><dt>Resolution</dt><dd>{report?report.resolution+' px':'—'}</dd></div>
      <div><dt>Aspect ratio</dt><dd>{report?.ratio??'—'}</dd></div>
      <div><dt>Reported frame rate</dt><dd>{report?.rate?report.rate+' fps':'—'}</dd></div>
      <div><dt>Megapixels</dt><dd>{report?(report.pixels/1_000_000).toFixed(2)+' MP':'—'}</dd></div>
     </dl>
     <p>Frame rate is reported by your browser, not benchmarked. Other apps can choose different settings.</p>
    </section>
    <details className="webcam-card">
     <summary>Camera options</summary>
     <label>Preferred camera<select value={facing} onChange={e=>setFacing(e.target.value)} disabled={busy}><option value="">Default</option><option value="user">Front</option><option value="environment">Rear</option></select></label>
     <label>Preferred quality<select value={quality} onChange={e=>setQuality(e.target.value)} disabled={busy}><option value="">Browser default</option><option value="1280">720p</option><option value="1920">1080p</option></select></label>
     <label className="webcam-check"><input type="checkbox" checked={mirror} onChange={e=>setMirror(e.target.checked)}/> Mirror preview</label>
     <p>Stop the camera before changing its preferences. Your device may choose a different feed.</p>
    </details>
   </div>
  </div>
  <p className="webcam-privacy"><Lock size={16} aria-hidden="true"/> Video stays on this page. No microphone, recording or uploads. The camera turns off when you leave or hide this page.</p>
 </section>;
}
