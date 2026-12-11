import {decodeWav,encodeWav,type WavAudio} from './wav-audio.ts';

const MAX_WAV=4*1024*1024;
async function readWav(file:File){
 if(file.size>MAX_WAV)throw Error('Choose a PCM16 WAV up to 4 MiB.');
 return decodeWav(await file.arrayBuffer());
}
const save=(audio:WavAudio,summary:string,filename:string)=>({summary,filename,download:new Blob([encodeWav(audio)],{type:'audio/wav'})});

export function duplicateMono(audio:WavAudio):WavAudio{
 if(audio.channels!==1)throw Error('Choose a mono PCM16 WAV. This tool will not downmix stereo input.');
 if(44+audio.samples.length*4>MAX_WAV)throw Error('The stereo WAV would exceed 4 MiB. Choose a shorter clip.');
 const samples=new Int16Array(audio.samples.length*2);
 for(let i=0;i<audio.samples.length;i++)samples[i*2]=samples[i*2+1]=audio.samples[i];
 return {...audio,channels:2,samples};
}
export async function makeDualMono(file:File){
 const audio=duplicateMono(await readWav(file));
 return save(audio,'Copied '+audio.samples.length/2+' mono frame(s) to both stereo channels. No gain, delay, or simulated width. Source metadata is not copied.','pdf-studio-dual-mono.wav');
}

export function bridgeGap(audio:WavAudio,start:number,count:number):WavAudio{
 const {channels,samples}=audio,frames=samples.length/channels;
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(count)||start<1||count<1||count>Math.floor(audio.rate/20)||start+count>=frames)
  throw Error('Choose a gap of at most 50 ms with an unchanged frame on both sides.');
 const result=samples.slice(),denominator=count+1;
 for(let c=0;c<channels;c++){
  const a=samples[(start-1)*channels+c],b=samples[(start+count)*channels+c];
  for(let n=1;n<=count;n++)result[(start+n-1)*channels+c]=Math.round((a*(denominator-n)+b*n)/denominator);
 }
 return {...audio,samples:result};
}
export async function repairWavGap(file:File,start:number,count:number){
 const audio=bridgeGap(await readWav(file),start,count);
 return save(audio,'Interpolated '+count+' frame(s) starting at frame '+start+'. All other frames, duration, sample rate and channel order are unchanged. This creates a bridge, not a reconstruction of the original waveform. Source metadata is not copied.','pdf-studio-gap-bridge.wav');
}

export function renumberSrt<C extends {id?:string}>(cues:readonly C[],first:number){
 const last=first+cues.length-1;
 if(!Number.isSafeInteger(first)||first<1||last>999999)throw Error('Choose a first ID that keeps every output cue from 1 to 999999.');
 const rows=cues.map((cue,i)=>({...cue,id:String(first+i)}));
 return {rows,last,changed:rows.reduce((n,row,i)=>n+Number(row.id!==cues[i].id),0)};
}
