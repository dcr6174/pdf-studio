'use client';

import {UtilityExample} from '@/components/utility-example';
import {StudioGlyph} from '@/components/studio-glyph';
import {useEffect, useRef, useState} from 'react';
import {Camera, Copy, Download, LockKeyhole, UploadCloud} from 'lucide-react';
import Link from '@/components/browser-link';
import {qrScanner, qrScannerGuides} from '@/lib/qr-scanner';
import workerURL from '@/lib/qr-scan-worker.ts?worker&url';
import './audio-studio.css';
import './qr-scan.css';

type Reply = {text?: string; failed?: true};
const allowedTypes = ['image/png','image/jpeg','image/webp','image/bmp','image/avif'];
const maxBytes = 15 * 1024 * 1024;
function readFrame(worker: Worker, canvas: HTMLCanvasElement, source: CanvasImageSource, width: number, height: number, limit: number) {
  const scale = Math.min(1, limit / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext('2d', {willReadFrequently:true});
  if (!context) throw new Error('Could not open the image for scanning.');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  const {data} = context.getImageData(0, 0, canvas.width, canvas.height);
  worker.postMessage({rgba:data,width:canvas.width,height:canvas.height}, [data.buffer]);
}

export function QrScanWorkspace() {
  const fileInput = useRef<HTMLInputElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const runtime = useRef({sequence:0, worker:null as Worker|null, stream:null as MediaStream|null, timer:0});
  const [mode, setMode] = useState<'idle'|'image'|'waiting'|'camera'>('idle');
  const [result, setResult] = useState<string|null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => {
    const job=runtime.current;
    return () => {
      job.sequence++;
      window.clearTimeout(job.timer);
      job.worker?.terminate();
      job.stream?.getTracks().forEach(t=>t.stop());
    };
  }, []);
  function stop() {
    const job = runtime.current;
    job.sequence++;
    window.clearTimeout(job.timer);
    job.worker?.terminate();
    job.worker=null;
    job.stream?.getTracks().forEach(t=>t.stop());
    job.stream=null;
    if (video.current) video.current.srcObject=null;
    setMode('idle');
  }
  function fail(message: string) {
    stop();
    setError(message);
  }
  function finish(text: string) {
    stop();
    setResult(text);
    setNotice('QR code read. Review its contents before using them.');
  }
  function newWorker() {
    const worker=new Worker(new URL(workerURL,window.location.origin), {type:'module'});
    runtime.current.worker=worker;
    worker.onerror=()=>fail('The scanner couldn’t start. Reload the page and try again.');
    worker.onmessageerror=()=>fail('The scanner couldn’t read the result. Try again.');
    return worker;
  }
  async function scanImage(file:File|undefined) {
    if (!file) return;
    stop();
    setResult(null);setError('');setNotice('');
    if (!file.size || file.size>maxBytes) { setError('Choose an image smaller than 15 MiB.');return; }
    if (file.type ? !allowedTypes.includes(file.type) : !/\.(png|jpe?g|webp|bmp|avif)$/i.test(file.name)) { setError('Choose a PNG, JPEG, WebP, BMP or AVIF image.');return; }
    const job=runtime.current, seq=job.sequence;
    setMode('image');
    try {
      const bitmap=await createImageBitmap(file);
      try {
        if (job.sequence!==seq) return;
        if (bitmap.width*bitmap.height>40_000_000) throw new Error('Use an image below 40 megapixels or crop around the QR code.');
        const canvas=document.createElement('canvas'), worker=newWorker();
        worker.onmessage=({data}:MessageEvent<Reply>)=>{
          if (job.sequence!==seq) return;
          if (data.text!==undefined) finish(data.text);
          else if (data.failed) fail('The image could not be scanned. Try another image.');
          else fail('No QR code found. Crop around the code with its full border, then try again.');
        };
        readFrame(worker,canvas,bitmap,bitmap.width,bitmap.height,1800);
      } finally { bitmap.close(); }
    } catch(e) { if(job.sequence===seq)fail(e instanceof Error&&e.name==='Error'?e.message:'This browser could not open that image. Try a PNG or JPEG.'); }
  }
  async function startCamera() {
    stop();
    setResult(null);setError('');setNotice('');
    if (!navigator.mediaDevices?.getUserMedia) { setError('Camera access isn’t available here. You can scan an image instead.');return; }
    const job=runtime.current, seq=job.sequence;
    setMode('waiting');
    try {
      const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:960},height:{ideal:720}}});
      if (job.sequence!==seq || !video.current) { stream.getTracks().forEach(t=>t.stop());return; }
      job.stream=stream;
      stream.getVideoTracks().forEach(t=>t.onended=()=>{if(job.sequence===seq)fail('The camera stopped. Restart it or choose an image.');});
      video.current.srcObject=stream;
      await video.current.play();
      if (job.sequence!==seq) return;
      setMode('camera');
      const worker=newWorker(), canvas=document.createElement('canvas');
      const next=()=>{
        if(job.sequence!==seq)return;
        const frame=video.current;
        if(!frame?.videoWidth || frame.readyState<2) { job.timer=window.setTimeout(next,300);return; }
        try{readFrame(worker,canvas,frame,frame.videoWidth,frame.videoHeight,640);}
        catch{fail('The camera preview could not be read. Try choosing an image.');}
      };
      worker.onmessage=({data}:MessageEvent<Reply>)=>{
        if(job.sequence!==seq)return;
        if(data.text!==undefined)finish(data.text);
        else if(data.failed)fail('The camera frame could not be scanned. Try choosing an image.');
        else job.timer=window.setTimeout(next,300);
      };
      next();
    } catch { if(job.sequence===seq)fail('Camera couldn’t start. Check permission or choose an image instead.'); }
  }
  async function copy() {
    if(result===null)return;
    try{await navigator.clipboard.writeText(result);setNotice('Copied to clipboard.');}
    catch{setNotice('Clipboard unavailable. Select the text or download it instead.');}
  }
  function download() {
    if(result===null)return;
    const url=URL.createObjectURL(new Blob([result],{type:'text/plain;charset=utf-8'}));
    const link=document.createElement('a');link.href=url;link.download='pdf-studio-qr-result.txt';link.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <main className="audio-page qr-page">
    <Link className="audio-back" href="/utilities">Back to utilities</Link>
    <header className="audio-heading"><div><p className="audio-eyebrow">PDF STUDIO / UTILITIES</p><StudioGlyph id={qrScanner.slug} category="utilities" size={46}/><h1>{qrScanner.title}</h1><p>{qrScanner.description}</p></div><span className="audio-local"><LockKeyhole size={16} aria-hidden="true"/> On your device</span></header>
    <div className="audio-grid">
      <section className="audio-panel" aria-busy={mode==='image'||mode==='waiting'}><h2>1. Scan a code</h2>
        <input ref={fileInput} hidden type="file" accept={allowedTypes.join(',')} onChange={e=>{void scanImage(e.target.files?.[0]);e.target.value='';}}/>
        <button type="button" className="audio-drop" onClick={()=>fileInput.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void scanImage(e.dataTransfer.files[0]);}}><UploadCloud aria-hidden="true"/><strong>Choose an image</strong><span>PNG, JPEG, WebP, BMP or AVIF · up to 15 MiB</span></button>
        <div className="audio-actions">{mode==='camera'||mode==='waiting'?<button type="button" onClick={stop}>Stop camera</button>:<button type="button" onClick={()=>void startCamera()}><Camera size={16} aria-hidden="true"/> Start camera</button>}{mode==='image' && <button type="button" onClick={stop}>Cancel scan</button>}</div>
        <video ref={video} aria-label="Camera preview" muted playsInline hidden={mode!=='camera'}/>
        {mode==='camera'&&<p>Hold the whole code inside the preview.</p>}
        {error&&<p className="audio-error" role="alert">{error}</p>}
      </section>
      <section className="audio-panel"><h2>2. Review the text</h2>
        {result===null?<p>{mode==='image'?'Reading the image…':'The decoded text appears here. Links never open automatically.'}</p>:<>
          <label className="audio-fields">Decoded QR text<textarea readOnly value={result}/></label>
          <div className="audio-actions"><button type="button" onClick={()=>void copy()}><Copy size={16} aria-hidden="true"/> Copy text</button><button type="button" onClick={download}><Download size={16} aria-hidden="true"/> Download text</button></div>
          <p>Check the destination before opening any link. A scan doesn’t verify whether a link is safe.</p>
        </>}
        <p role="status">{notice}</p>
      </section>
    </div>
    <section aria-label="QR scanner guides"><h2>How to scan a QR code</h2>{qrScannerGuides.map(g=><UtilityExample key={g.slug} guide={g}/>)}<p><Link className="audio-back" href="/utilities/qr-code-checker">Check what a code contains before you trust it</Link></p></section>
  </main>;
}
