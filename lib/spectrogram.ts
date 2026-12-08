import type {WavAudio} from './wav-audio';

export type SpectrumChannel='both'|'left'|'right';
export type Spectrogram={levels:Float32Array;columns:number;bins:number;seconds:number;rate:number;fftSize:number;limited:boolean};
export const spectrumSizes=[512,1024,2048,4096] as const;
const maxColumns=720;

export function analyzeSpectrum(audio:WavAudio,fftSize:number,channel:SpectrumChannel):Spectrogram{
 if(!spectrumSizes.some(n=>n===fftSize))throw Error('Choose a supported window size.');
 if(!['both','left','right'].includes(channel)||channel==='right'&&audio.channels!==2)throw Error('The selected channel is unavailable.');
 const {samples,rate,channels}=audio,frames=samples.length/channels;
 if(!Number.isInteger(frames)||!frames||![1,2].includes(channels)||!Number.isFinite(rate)||rate<8000||rate>192000)throw Error('Invalid PCM WAV data.');
 const half=fftSize/2,bins=half+1,maxStart=Math.max(0,frames-fftSize);
 const dense=Math.ceil(maxStart/half)+1,columns=Math.min(maxColumns,dense);
 const levels=new Float32Array(columns*bins).fill(-120);
 const window=new Float64Array(fftSize);
 const bitReverse=new Uint16Array(fftSize);
 let gain=0;
 // For short clips the nonzero segment gets its own window instead of being attenuated by the padded tail.
 const active=Math.min(fftSize,frames);
 for(let i=0;i<fftSize;i++){
  window[i]=i>=active?0:active<3?1:.5-.5*Math.cos(2*Math.PI*i/(active-1));gain+=window[i];
  bitReverse[i]=i===0?0:(bitReverse[i>>1]>>1)|((i&1)*half);
 }
 const real=new Float64Array(fftSize),imag=new Float64Array(fftSize);
 const cos=new Float64Array(half),sin=new Float64Array(half);
 for(let k=0;k<half;k++){const theta=-2*Math.PI*k/fftSize;cos[k]=Math.cos(theta);sin[k]=Math.sin(theta);}
 const picks=channel==='both'&&channels===2?[0,1]:[channel==='right'?1:0];
 for(let x=0;x<columns;x++){
  const start=columns===1?0:Math.round(maxStart*x/(columns-1));
  for(const ch of picks){
   imag.fill(0);
   for(let i=0;i<fftSize;i++)real[bitReverse[i]]=i<active?samples[(start+i)*channels+ch]*window[i]/32768:0;
   for(let size=2;size<=fftSize;size*=2){
    const hop=size/2,step=fftSize/size;
    for(let s=0;s<fftSize;s+=size)for(let j=0;j<hop;j++){
     const a=s+j,b=a+hop,k=j*step;
     const r=real[b]*cos[k]-imag[b]*sin[k],q=real[b]*sin[k]+imag[b]*cos[k];
     real[b]=real[a]-r;imag[b]=imag[a]-q;real[a]+=r;imag[a]+=q;
    }
   }
   for(let k=0;k<bins;k++){
    const magnitude=Math.hypot(real[k],imag[k])*(k===0||k===half?1:2)/gain;
    const level=Math.min(0,20*Math.log10(Math.max(1e-6,magnitude)));
    const i=x*bins+k;levels[i]=Math.max(level,levels[i]);
   }
  }
 }
 return {levels,columns,bins,seconds:frames/rate,rate,fftSize,limited:dense>maxColumns};
}
