import {decodeWav,encodeWav,type WavAudio} from './wav-audio.ts';

async function readPcm(file:File){
 if(file.size>4*1024*1024)throw Error('Choose a PCM16 WAV of 4 MiB or smaller.');
 return decodeWav(await file.arrayBuffer());
}

export function measureWavBias({channels,rate,samples}:WavAudio){
 const frames=samples.length/channels;
 const stats=Array.from({length:channels},(_,channel)=>{
  let sum=0;
  for(let i=channel;i<samples.length;i+=channels)sum+=samples[i];
  const mean=sum/frames;
  return {channel:channels===1?'Mono':channel===0?'Left':'Right',mean,percentFullScale:mean/32768*100};
 });
 return {sampleRate:rate,frames,stats};
}

export async function reportWavBias(file:File){
 const report=measureWavBias(await readPcm(file));
 return {summary:report.frames+' frames at '+report.sampleRate+' Hz.\n'+report.stats.map(s=>s.channel+': '+s.mean.toFixed(3)+' PCM units ('+s.percentFullScale.toFixed(4)+'% of full scale)').join('\n')+'\nThe averages measure this clip only; they do not identify the cause.',filename:'pdf-studio-wav-dc-bias.json',download:new Blob([JSON.stringify(report,null,2)+'\n'],{type:'application/json'})};
}

export const matrixModes=['Left/right → Mid/side','Mid/side → Left/right'] as const;
export function applyWavMatrix(source:WavAudio,mode:string){
 if(source.channels!==2)throw Error('Choose a stereo WAV. Both matrix channels are required.');
 const encode=mode===matrixModes[0];
 if(!encode&&mode!==matrixModes[1])throw Error('Choose a matrix direction.');
 const samples=new Int16Array(source.samples.length);
 let clipped=0,rounded=0;
 const store=(index:number,value:number)=>{
  if(!Number.isInteger(value))rounded++;
  const integer=value<0?-Math.round(-value):Math.round(value);
  if(integer< -32768||integer>32767)clipped++;
  samples[index]=Math.max(-32768,Math.min(32767,integer));
 };
 for(let i=0;i<samples.length;i+=2){
  const a=source.samples[i],b=source.samples[i+1];
  store(i,encode?(a+b)/2:a+b);
  store(i+1,encode?(a-b)/2:a-b);
 }
 return {audio:{...source,samples},clipped,rounded};
}

export async function convertWavMatrix(file:File,mode:string){
 const {audio,clipped,rounded}=applyWavMatrix(await readPcm(file),mode);
 const toMs=mode===matrixModes[0];
 const summary=(toMs?'Channel 1: Mid · Channel 2: Side':'Channel 1: Left · Channel 2: Right')+'\n'+audio.samples.length/2+' frames at '+audio.rate+' Hz. '+rounded+' rounded · '+clipped+' clipped sample(s). Treat a mid/side file as two matrix tracks, not normal stereo playback.';
 return {summary,filename:toMs?'pdf-studio-mid-side.wav':'pdf-studio-left-right.wav',download:new Blob([encodeWav(audio)],{type:'audio/wav'})};
}
