import {decodeWav,encodeWav,type WavAudio} from './wav-audio.ts';

async function readSmallWav(file:File){
 if(file.size>4*1024*1024)throw Error('Choose a PCM16 WAV of 4 MiB or smaller.');
 return decodeWav(await file.arrayBuffer());
}
export async function cleanWavContainer(file:File){
 const audio=await readSmallWav(file),bytes=encodeWav(audio);
 return {summary:audio.channels+' channel(s) · '+audio.rate+' Hz · '+audio.samples.length/audio.channels+' frames. Clean copy contains only format and PCM audio chunks. Review the audio itself before sharing.',download:new Blob([bytes],{type:'audio/wav'}),filename:'pdf-studio-cleaned-audio.wav'};
}

export function inspectLoopBoundary(audio:WavAudio,start:number,end:number){
 const {rate,channels,samples}=audio,frames=samples.length/channels;
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||end>frames||end-start<4)throw Error('Choose a loop with at least four audio frames wholly inside the WAV. The end frame is excluded.');
 const stats=Array.from({length:channels},(_,c)=>{
  const at=(i:number)=>samples[i*channels+c];
  const seam=at(start)-at(end-1),incoming=at(end-1)-at(end-2),outgoing=at(start+1)-at(start);
  return {channel:channels===1?'Mono':c===0?'Left':'Right',jump:Math.abs(seam),jumpPercentFullScale:Math.abs(seam)/32768*100,
   incomingToSeamSlopeChange:Math.abs(seam-incoming),seamToOutgoingSlopeChange:Math.abs(outgoing-seam)};
 });
 return {sampleRate:rate,channels,sourceFrames:frames,startFrame:start,endFrameExclusive:end,loopFrames:end-start,stats};
}

export async function auditWavLoop(file:File,start:number,end:number){
 const report=inspectLoopBoundary(await readSmallWav(file),start,end);
 const lines=report.stats.map(x=>x.channel+' · sample jump '+x.jump+' · slope changes '+x.incomingToSeamSlopeChange+' and '+x.seamToOutgoingSlopeChange);
 return {summary:report.loopFrames+' loop frames · '+report.sampleRate+' Hz.\n'+lines.join('\n')+'\nThese are numerical seam checks, not an audibility guarantee.',download:new Blob([JSON.stringify(report,null,2)+'\n'],{type:'application/json'}),filename:'pdf-studio-wav-loop-audit.json'};
}
