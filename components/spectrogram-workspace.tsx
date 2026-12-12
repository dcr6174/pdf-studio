'use client';
import {StudioGlyph} from '@/components/studio-glyph';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,AudioLines,Download,FlaskConical,LockKeyhole,UploadCloud} from 'lucide-react';
import Link from '@/components/browser-link';
import {encodeWav,MAX_WAV_BYTES} from '@/lib/wav-audio';
import {spectrumSizes,type Spectrogram,type SpectrumChannel} from '@/lib/spectrogram';
import type {SpectrogramJob,SpectrogramReply} from '@/lib/spectrogram.worker';
import workerURL from '@/lib/spectrogram.worker.ts?worker&url';
import './audio-studio.css';
import './spectrogram.css';

const sample=()=>{
 const rate=16000,samples=new Int16Array(rate*3);
 for(let i=0;i<samples.length;i++){
  const f=i<rate?440:i<2*rate?980:1960,t=i%rate;
  samples[i]=Math.round(12000*Math.sin(2*Math.PI*f*t/rate)*Math.min(1,t/500,(rate-1-t)/500));
 }
 return new File([encodeWav({rate,channels:1,samples})],'Sample tones.wav',{type:'audio/wav'});
};
const colors=[[16,21,47],[64,44,117],[151,61,148],[233,102,113],[255,198,100],[255,247,179]];
function pixel(t:number){
 const z=Math.min(4.999999,Math.max(0,t)*5),k=Math.floor(z),a=colors[k],b=colors[k+1],f=z-k;
 return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f];
}
function draw(canvas:HTMLCanvasElement,result:Spectrogram){
 const g=canvas.getContext('2d');if(!g)return;
 const left=92,top=52,w=900,h=370,bar=left+w+24;
 canvas.width=1110;canvas.height=482;
 const img=g.createImageData(w,h);
 for(let y=0;y<h;y++){
  const low=Math.floor((h-1-y)/h*result.bins),high=Math.max(low+1,Math.floor((h-y)/h*result.bins));
  for(let x=0;x<w;x++){
   const k=Math.min(result.columns-1,Math.floor(x/w*result.columns))*result.bins;
   let db=-120;for(let f=low;f<high;f++)db=Math.max(db,result.levels[k+f]);
   const [r,b,c]=pixel((db+90)/90),i=(y*w+x)*4;
   img.data[i]=r;img.data[i+1]=b;img.data[i+2]=c;img.data[i+3]=255;
  }
 }
 g.fillStyle='#11182d';g.fillRect(0,0,canvas.width,canvas.height);g.putImageData(img,left,top);
 g.fillStyle='#fff';g.font='600 23px system-ui';g.fillText('WAV spectrogram',left,33);
 g.font='17px system-ui';g.fillText('Time (seconds)',left+2,top+h+49);
 g.save();g.translate(20,top+h*.65);g.rotate(-Math.PI/2);g.fillText('Frequency (Hz)',0,0);g.restore();
 g.font='15px system-ui';g.textAlign='right';
 for(let j=0;j<=4;j++){
  const y=top+h*(1-j/4);g.fillText(Math.round(result.rate*j/8).toString(),left-10,y+5);
  g.strokeStyle='#ffffff30';g.beginPath();g.moveTo(left,y);g.lineTo(left+w,y);g.stroke();
 }
 g.textAlign='center';for(let j=0;j<=4;j++)g.fillText(Number((result.seconds*j/4).toPrecision(3))+'',left+w*j/4,top+h+23);
 for(let y=0;y<h;y++){const [r,b,c]=pixel(1-y/(h-1));g.fillStyle='rgb('+[r,b,c].join(' ')+')';g.fillRect(bar,top+y,15,1);}
 g.textAlign='left';g.fillStyle='#fff';g.fillText('dBFS',bar,33);
 for(let j=0;j<=3;j++)g.fillText(String(-j*30),bar+20,top+h*j/3+5);
}
export function SpectrogramWorkspace(){
 const fileInput=useRef<HTMLInputElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const active=useRef<Worker|null>(null),request=useRef(0),downloadURL=useRef<string|null>(null);
 const [file,setFile]=useState<File|null>(null),[size,setSize]=useState(2048),[channel,setChannel]=useState<SpectrumChannel>('both');
 const [result,setResult]=useState<Spectrogram|null>(null),[channels,setChannels]=useState<1|2|null>(null);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[cursor,setCursor]=useState(0);
 useEffect(()=>()=>{request.current++;active.current?.terminate();if(downloadURL.current)URL.revokeObjectURL(downloadURL.current);},[]);
 useEffect(()=>{if(result&&canvas.current)draw(canvas.current,result);},[result]);
 function cancel(){
  request.current++;active.current?.terminate();active.current=null;setBusy(false);
 }
 function clear(){cancel();setFile(null);setResult(null);setChannels(null);setChannel('both');setError('');if(fileInput.current)fileInput.current.value='';}
 async function analyze(source:File,preferred=channel,preserveChannelCount=true){
  cancel();const id=request.current;setBusy(true);setError('');setResult(null);if(!preserveChannelCount)setChannels(null);
  try{
   if(source.size>MAX_WAV_BYTES)throw Error('Choose a WAV file no larger than 32 MiB.');
   const bytes=await source.arrayBuffer();if(id!==request.current)return;
   const worker=new Worker(new URL(workerURL,window.location.origin),{type:'module'});active.current=worker;
   const fail=()=>{if(id!==request.current)return;cancel();setError('The analysis could not finish. Try again.');};
   worker.onerror=fail;worker.onmessageerror=fail;
   worker.onmessage=({data}:MessageEvent<SpectrogramReply>)=>{
    if(id!==request.current)return;cancel();
    if('error' in data){setError(data.error);return;}
    setResult(data.result);setChannels(data.channels);setCursor(0);
   };
   worker.postMessage({bytes,size,channel:preferred} satisfies SpectrogramJob,[bytes]);
  }catch(e){if(id===request.current){cancel();setError(e instanceof Error?e.message:'Could not read the WAV file.');}}
 }
 function choose(next:File){setFile(next);setChannel('both');void analyze(next,'both',false);}
 function settings(){cancel();setError('');setResult(null);}
 function download(){
  if(!result||!canvas.current)return;
  canvas.current.toBlob(blob=>{
   if(!blob)return;
   if(downloadURL.current)URL.revokeObjectURL(downloadURL.current);
   const url=URL.createObjectURL(blob);downloadURL.current=url;
   const a=document.createElement('a');a.href=url;a.download='pdf-studio-spectrogram.png';a.click();
  });
 }
 const column=result?Math.min(cursor,result.columns-1):0;
 let strongest=0,level=-120;
 if(result)for(let i=1;i<result.bins;i++){
  const value=result.levels[column*result.bins+i];
  if(value>level){strongest=i;level=value;}
 }
 const at=result?Math.max(0,result.seconds-result.fftSize/result.rate)*column/Math.max(1,result.columns-1):0;
 return <main className="audio-page spectrogram-page">
  <Link className="audio-back" href="/media"><ArrowLeft size={17} aria-hidden="true"/> Media Studio</Link>
  <header className="audio-heading"><div><p className="audio-eyebrow">AUDIO ANALYSIS</p><StudioGlyph id={'wav-spectrogram'} category="media" size={46}/><h1>WAV spectrogram</h1><p>See how frequencies change over time. Brighter colors mark louder frequencies.</p></div><span className="audio-local"><LockKeyhole size={15} aria-hidden="true"/> On this device</span></header>
  <section className="audio-panel spectrogram-setup" aria-label="Audio and analysis settings">
   <div><input ref={fileInput} type="file" accept=".wav,audio/wav" hidden onChange={e=>{const next=e.target.files?.[0];if(next)choose(next);e.target.value='';}}/>
    <button className="audio-drop" onClick={()=>fileInput.current?.click()}><UploadCloud size={24} aria-hidden="true"/><strong>{file?'Choose another WAV':'Choose a WAV file'}</strong><span>PCM 16-bit · mono or stereo · up to 32 MiB</span></button>
    <div className="audio-actions"><button onClick={()=>choose(sample())}><FlaskConical size={17} aria-hidden="true"/> Try sample</button>{file&&<button onClick={clear}>Clear</button>}</div>
    {file&&<p className="audio-filename"><AudioLines size={17} aria-hidden="true"/> {file.name}</p>}
   </div>
   <div><h2>Analysis settings</h2><div className="audio-fields">
    <label>Window size<select value={size} onChange={e=>{setSize(Number(e.target.value));settings();}}>{spectrumSizes.map(n=><option value={n} key={n}>{n} samples{n===512?' · finer timing':n===4096?' · finer frequency':''}</option>)}</select></label>
    <label>Channel<select value={channel} onChange={e=>{setChannel(e.target.value as SpectrumChannel);settings();}}><option value="both">Both (stronger channel)</option><option value="left">Left / mono</option><option value="right" disabled={channels!==2}>Right</option></select></label>
   </div>{busy?<button className="audio-primary" onClick={cancel}>Cancel analysis</button>:<button className="audio-primary" disabled={!file} onClick={()=>file&&void analyze(file)}>Analyze WAV</button>}</div>
  </section>
  <p role="status">{busy?'Analyzing locally…':result?'Spectrogram ready.':''}</p>{error&&<p className="audio-error" role="alert">{error}</p>}
  {result&&<section className="audio-panel spectrogram-result" aria-labelledby="spectrogram-chart"><h2 id="spectrogram-chart">Frequency over time</h2>
   <p>{result.seconds.toFixed(2)} s · {result.rate.toLocaleString()} Hz sample rate · up to {(result.rate/2).toLocaleString()} Hz displayed</p>
   <canvas ref={canvas} role="img" aria-label={'Spectrogram for '+file?.name+', frequency over '+result.seconds.toFixed(2)+' seconds'}/>
   <div className="spectrogram-explore"><label>Inspect a time window<input type="range" min={0} max={Math.max(1,result.columns-1)} value={column} disabled={result.columns===1} onChange={e=>setCursor(Number(e.target.value))}/></label>
    <p>Window starts at {at.toFixed(2)} s · {level>-90?'Strongest non-DC bin: '+Math.round(strongest*result.rate/result.fftSize).toLocaleString()+' Hz ('+level.toFixed(1)+' dBFS)':'No frequency above −90 dBFS'}</p></div>
   <p className="audio-meta">Color scale: −90 to 0 dBFS. {result.limited?'Long recordings use spaced analysis windows; brief events between windows may not appear. ':''}Stereo “Both” keeps the stronger channel at each frequency.</p>
   <button className="audio-primary" onClick={download}><Download size={18} aria-hidden="true"/> Download PNG</button>
  </section>}
  <p className="audio-footnote">The WAV and image stay in this browser. The chart is an approximate visualization, not a calibrated measurement.</p>
 </main>;
}
