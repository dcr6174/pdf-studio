import {decodeWav,encodeWav,type WavAudio} from './wav-audio.ts';

export type ChannelJob='pair'|'delay'|'quiet';
const maxBytes=4*1024*1024;
const count=(audio:WavAudio)=>audio.samples.length/audio.channels;
function deliver(audio:WavAudio,name:string,summary:string){
 return {summary,download:new Blob([encodeWav(audio)],{type:'audio/wav'}),filename:'pdf-studio-wav-'+name+'.wav'};
}
function whole(text:string|undefined,min:number,max:number,label:string){
 if(!text||!/^[-]?\d+$/.test(text)||!Number.isSafeInteger(Number(text))||Number(text)<min||Number(text)>max)throw Error(label+' must be a whole number from '+min+' to '+max+'.');
 return Number(text);
}
export async function editWavChannels(job:ChannelJob,files:File[],values:Record<string,string>){
 if(files.length!==(job==='pair'?2:1)||files.some(f=>f.size>maxBytes))throw Error('Choose the expected number of WAV files, each up to 4 MiB.');
 const first=decodeWav(await files[0].arrayBuffer());
 const frames=count(first);
 if(job==='pair'){
  const right=decodeWav(await files[1].arrayBuffer());
  if(first.channels!==1||right.channels!==1||first.rate!==right.rate)throw Error('Choose two mono WAVs with matching sample rates.');
  const length=Math.max(frames,count(right)),samples=new Int16Array(length*2);
  for(let f=0;f<length;f++){samples[2*f]=first.samples[f]??0;samples[2*f+1]=right.samples[f]??0;}
  const padding=Math.abs(frames-count(right));
  return deliver({rate:first.rate,channels:2,samples},'stereo-pair',length+' stereo frames · '+padding+' frame(s) of silence added to the shorter track.');
 }
 if(job==='delay'){
  if(first.channels!==2)throw Error('Choose a stereo WAV with left and right channels.');
  const offset=whole(values.frames,1,100000,'Delay');
  if(offset>=frames)throw Error('Set the delay shorter than the recording.');
  if(values.channel!=='Left'&&values.channel!=='Right')throw Error('Choose Left or Right to delay.');
  const channel=values.channel==='Left'?0:1,samples=first.samples.slice();
  for(let f=0;f<frames;f++)samples[2*f+channel]=f<offset?0:first.samples[2*(f-offset)+channel];
  return deliver({...first,samples},'channel-delay',values.channel+' delayed by '+offset+' frame(s) · '+frames+' total frames retained · '+offset+' source frame(s) dropped from the selected channel’s tail.');
 }
 const thresholdDb=whole(values.threshold,-70,-6,'Threshold');
 const windowMs=whole(values.window,10,200,'Window');
 const reductionDb=whole(values.reduction,1,30,'Reduction');
 const limit=32768*32768*10**(thresholdDb/10),gain=10**(-reductionDb/20);
 const span=Math.max(1,Math.round(windowMs*first.rate/1000)),samples=first.samples.slice();
 let blocks=0,altered=0;
 for(let start=0;start<frames;start+=span){
  const end=Math.min(start+span,frames);
  // Both channels share gain, but a strong channel must keep its whole window.
  let left=0,right=0;
  for(let f=start;f<end;f++){
   left+=samples[f*first.channels]**2;
   if(first.channels===2)right+=samples[2*f+1]**2;
  }
  if(Math.max(left,right)>=(end-start)*limit)continue;
  blocks++;altered+=end-start;
  for(let i=start*first.channels;i<end*first.channels;i++)samples[i]=Math.round(samples[i]*gain);
 }
 return deliver({...first,samples},'quiet-blocks',blocks+' quiet block(s) · gain reduced over '+altered+' of '+frames+' frames.');
}
