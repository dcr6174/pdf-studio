import {decodeWav,encodeWav,type WavAudio} from './wav-audio.ts';
const boundary=4*1024*1024;
const size=(audio:WavAudio)=>audio.samples.length/audio.channels;
const load=async(file:File)=>{
 if(file.size>boundary)throw Error('Choose WAVs no larger than 4 MiB per file.');
 return decodeWav(await file.arrayBuffer());
};
const rates=[8000,16000,22050,24000,32000,44100,48000,96000];
export async function resampleWav(file:File,rate:number){
 const input=await load(file);
 if(!rates.includes(rate))throw Error('Choose a supported output sample rate.');
 const frames=size(input),c=input.channels,ratio=input.rate/rate,target=Math.max(1,Math.round(frames/ratio));
 if(target*c*2+44>boundary)throw Error('The resampled WAV would exceed 4 MiB. Choose a lower rate or shorten the source.');
 const samples=new Int16Array(target*c);
 for(let i=0;i<target;i++){
  if(ratio<=1){
   const at=Math.min(frames-1,i*ratio),left=Math.floor(at),right=Math.min(frames-1,left+1),frac=at-left;
   for(let j=0;j<c;j++)samples[i*c+j]=Math.round(input.samples[left*c+j]*(1-frac)+input.samples[right*c+j]*frac);
  }else{
   const lo=i*ratio,hi=Math.min((i+1)*ratio,frames),left=Math.floor(lo),right=Math.ceil(hi);
   for(let j=0;j<c;j++){
    let sum=0;
    for(let k=left;k<right;k++)sum+=input.samples[k*c+j]*(Math.min(hi,k+1)-Math.max(lo,k));
    samples[i*c+j]=Math.round(sum/(hi-lo));
   }
  }
 }
 const result=encodeWav({rate,channels:c,samples});
 return {summary:input.rate+' → '+rate+' Hz · '+frames+' → '+target+' frames · '+c+' channel(s).',download:new Blob([result],{type:'audio/wav'}),filename:'pdf-studio-resampled.wav'};
}
export async function compareWavSignals(one:File,two:File){
 const [first,second]=await Promise.all([load(one),load(two)]);
 const {channels,rate}=first;
 if(second.channels!==channels||second.rate!==rate)throw Error('Both WAVs must have the same sample rate and number of channels. Compare aligned exports.');
 const framesA=size(first),framesB=size(second),shared=Math.min(framesA,framesB);
 const channelStats=Array.from({length:channels},(_,i)=>({channel:channels===1?'Mono':i===0?'Left':'Right',changedSamples:0,maxAbsoluteDelta:0,sumSquares:0}));
 let changedFrames=0,firstChangedFrame:number|null=null;
 for(let i=0;i<shared;i++){
  let changed=false;
  for(let j=0;j<channels;j++){
   const delta=Math.abs(first.samples[i*channels+j]-second.samples[i*channels+j]);
   if(!delta)continue;
   changed=true;
   const s=channelStats[j];
   s.changedSamples++;s.maxAbsoluteDelta=Math.max(s.maxAbsoluteDelta,delta);s.sumSquares+=delta*delta;
  }
  if(changed){changedFrames++;firstChangedFrame??=i;}
 }
 if(framesA!==framesB)firstChangedFrame??=shared;
 const report={samePcm:changedFrames===0&&framesA===framesB,sampleRate:rate,channelCount:channels,firstFileFrames:framesA,secondFileFrames:framesB,sharedFrames:shared,changedSharedFrames:changedFrames,unpairedTailFrames:Math.abs(framesA-framesB),firstChangedFrame,channels:channelStats.map(({sumSquares,...s})=>({...s,rmsDelta:Math.sqrt(sumSquares/shared)}))};
 const summary=[report.samePcm?'PCM audio matches exactly.':'PCM audio differs.',shared+' shared frame(s) · '+changedFrames+' changed · '+report.unpairedTailFrames+' unpaired tail frame(s).',firstChangedFrame===null?'No changed frame.':'First changed frame (zero-based): '+firstChangedFrame+'.'].join('\n');
 return {summary,download:new Blob([JSON.stringify(report,null,2)+'\n'],{type:'application/json'}),filename:'pdf-studio-wav-pcm-compare.json'};
}
