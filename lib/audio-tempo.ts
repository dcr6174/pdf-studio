import {decodeWav,encodeWav} from './wav-audio.ts';

export const tempoMaxBytes=8*1024*1024;
export const tempoMaxSeconds=90;
export const tempoMinSeconds=.25;
export const tempoRates=[.75,.85,1,1.1,1.25,1.5] as const;
const asset='/vendor/signalsmith-stretch-1.3.2/SignalsmithStretch.mjs';
type StretchNode=AudioWorkletNode&{
 addBuffers(channels:Float32Array[],transfer:ArrayBuffer[]):Promise<number>;
 schedule(args:{active:boolean;output:number;input:number;rate:number;semitones:number}):Promise<{active:boolean;rate:number;semitones:number}>;
};
type StretchFactory={
 (context:OfflineAudioContext,options:AudioWorkletNodeOptions):Promise<StretchNode>;
 moduleUrl:string;
};
function limit<T>(promise:Promise<T>,phase:string,ms=10_000):Promise<T>{
 return new Promise<T>((resolve,reject)=>{
  const timer=window.setTimeout(()=>reject(Error(phase+' timed out. Try a shorter clip or another browser.')),ms);
  promise.then(value=>{window.clearTimeout(timer);resolve(value);},error=>{window.clearTimeout(timer);reject(error);});
 });
}
export function openTempoWav(bytes:ArrayBuffer){
 if(bytes.byteLength>tempoMaxBytes)throw Error('Choose a WAV file of 8 MiB or smaller.');
 const source=decodeWav(bytes);
 const seconds=source.samples.length/source.channels/source.rate;
 if(seconds<tempoMinSeconds||seconds>tempoMaxSeconds)throw Error('Choose a recording from 0.25 to 90 seconds.');
 if(source.rate<16000||source.rate>48000)throw Error('Choose a WAV sample rate from 16 to 48 kHz.');
 return source;
}
export async function renderTempoWav(source:ReturnType<typeof openTempoWav>,rate:number,semitones=0){
 if(!Number.isFinite(rate)||rate<.75||rate>1.5)throw Error('Choose a tempo from 0.75× to 1.5×.');
 if(!Number.isInteger(semitones)||semitones< -12||semitones>12)throw Error('Choose a whole semitone shift from −12 to +12.');
 const frames=Math.round(source.samples.length/source.channels/rate);
 if(frames*source.channels*2>Math.ceil(tempoMaxBytes/.75))throw Error('The slowed WAV is too large. Trim it first.');
 if(rate===1&&semitones===0)return {bytes:encodeWav(source),seconds:frames/source.rate,clipped:0};
 if(typeof OfflineAudioContext==='undefined')throw Error('This browser does not support offline audio rendering.');
 const context=new OfflineAudioContext(source.channels,frames,source.rate);
 if(!context.audioWorklet)throw Error('This browser does not support offline audio worklets.');
 const moduleUrl=new URL(asset,window.location.origin).href;
 const {default:factory}=await limit(import(/* @vite-ignore */ moduleUrl) as Promise<{default:StretchFactory}>,'Audio engine');
 factory.moduleUrl=moduleUrl;
 const node=await limit(factory(context,{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[source.channels]}),'Audio worklet');
 const samples=Array.from({length:source.channels},(_,channel)=>Float32Array.from({length:source.samples.length/source.channels},(_,i)=>source.samples[i*source.channels+channel]/32768));
 node.connect(context.destination);
 try{
  await limit(node.addBuffers(samples,samples.map(channel=>channel.buffer as ArrayBuffer)),'Preparing audio');
  const schedule=await limit(node.schedule({active:true,output:0,input:0,rate,semitones}),'Setting audio adjustment');
  if(!schedule.active||schedule.rate!==rate||schedule.semitones!==semitones)throw Error('The browser did not apply the audio adjustment.');
  const rendered=await limit(context.startRendering(),'Rendering WAV',40_000);
  if(rendered.length!==frames||rendered.numberOfChannels!==source.channels)throw Error('The audio engine returned an unexpected WAV layout.');
  const output=new Int16Array(frames*source.channels);
  let clipped=0,peak=0;
  for(let channel=0;channel<source.channels;channel++){
   const track=rendered.getChannelData(channel);
   for(let i=0;i<frames;i++){
    const n=track[i];
    if(!Number.isFinite(n))throw Error('The audio engine returned invalid samples.');
    peak=Math.max(peak,Math.abs(n));
    if(n>32767/32768||n<-1)clipped++;
    output[i*source.channels+channel]=Math.round(Math.max(-1,Math.min(32767/32768,n))*32768);
   }
  }
  if(peak<1/32768&&source.samples.some(value=>Math.abs(value)>4))throw Error('The audio engine unexpectedly returned silence.');
  return {bytes:encodeWav({samples:output,rate:source.rate,channels:source.channels}),seconds:frames/source.rate,clipped};
 }finally{node.disconnect();}
}
