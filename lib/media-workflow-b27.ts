import {decodeWav,encodeWav,type WavAudio} from './wav-audio.ts';

function measure(samples:Int16Array){
 let squares=0,peak=0;
 for(const sample of samples){squares+=sample*sample;peak=Math.max(peak,Math.abs(sample));}
 return {rms:Math.sqrt(squares/samples.length),peak};
}

export function matchReferenceRms(reference:WavAudio,source:WavAudio,ceiling:number){
 if(!Number.isInteger(ceiling)||ceiling<1||ceiling>32767)throw Error('Enter a peak ceiling from 1 to 32,767 PCM units.');
 if(reference.channels!==source.channels)throw Error('Reference and source must have the same channel count.');
 const target=measure(reference.samples),original=measure(source.samples);
 if(!target.rms||!original.rms)throw Error('Choose a non-silent reference and source.');
 const requestedGain=target.rms/original.rms,ceilingGain=ceiling/original.peak;
 const gain=Math.min(requestedGain,ceilingGain,16);
 const samples=source.samples.map(value=>Math.max(-ceiling,Math.min(ceiling,Math.round(value*gain))));
 return {audio:{...source,samples},targetRms:target.rms,sourceRms:original.rms,output:measure(samples),gain,
  limit:requestedGain>gain?(ceilingGain<=16?'peak ceiling':'16× gain guard'):null};
}

export function wavDifferenceMonitor(reference:WavAudio,candidate:WavAudio){
 if(reference.rate!==candidate.rate||reference.channels!==candidate.channels||reference.samples.length!==candidate.samples.length)
  throw Error('Use aligned WAV files with the same sample rate, channel count and number of frames.');
 let peakDelta=0,changedFrames=0;
 const samples=new Int16Array(reference.samples.length);
 for(let i=0;i<samples.length;i+=reference.channels){
  let changed=false;
  for(let c=0;c<reference.channels;c++){
   const delta=candidate.samples[i+c]-reference.samples[i+c];
   changed||=delta!==0;
   peakDelta=Math.max(peakDelta,Math.abs(delta));
   // Full PCM16 subtraction can overflow. A half-difference with truncation is symmetric and in range.
   samples[i+c]=Math.trunc(delta/2);
  }
  if(changed)changedFrames++;
 }
 return {audio:{...reference,samples},peakDelta,changedFrames};
}

async function readPcm(file:File){
 if(file.size>4*1024*1024)throw Error('Choose PCM16 WAV files up to 4 MiB each.');
 return decodeWav(await file.arrayBuffer());
}
function wavOutput(audio:WavAudio,summary:string,slug:string){
 return {summary,download:new Blob([encodeWav(audio)],{type:'audio/wav'}),filename:'pdf-studio-'+slug+'.wav'};
}
export async function exportWavRmsMatch(ref:File,source:File,ceiling:number){
 const r=matchReferenceRms(await readPcm(ref),await readPcm(source),ceiling);
 return wavOutput(r.audio,'Source RMS '+r.sourceRms.toFixed(2)+' · reference RMS '+r.targetRms.toFixed(2)+' · output RMS '+r.output.rms.toFixed(2)+' PCM units. Gain '+r.gain.toFixed(4)+'×; output peak '+r.output.peak+(r.limit?'. Match limited by '+r.limit+'.':'. RMS uses all samples, including silence.'),'wav-match-reference-rms');
}
export async function exportWavDifference(ref:File,source:File){
 const r=wavDifferenceMonitor(await readPcm(ref),await readPcm(source));
 return wavOutput(r.audio,r.changedFrames+' changed frame(s) · largest exact difference '+r.peakDelta+' PCM units. WAV contains half of candidate minus reference; odd differences round toward zero.','wav-difference-monitor');
}

type SplitCue={start:number;end:number;text:string;settings:boolean};
export function splitSrtAtCut(rows:readonly SplitCue[],cut:number){
 const max=36_000_000_000-1;
 if(!Number.isSafeInteger(cut)||cut<1||cut>max)throw Error('Enter the cut as whole milliseconds after the start, within the SRT time limit.');
 if(!rows.length||rows.length>10000)throw Error('Choose a numbered SRT with 1 to 10,000 cues.');
 const first:SplitCue[]=[],second:SplitCue[]=[];
 let previousEnd=0,crossing=0;
 for(const cue of rows){
  if(!Number.isSafeInteger(cue.start)||!Number.isSafeInteger(cue.end)||cue.start<previousEnd||cue.end<=cue.start||cue.end>max)
   throw Error('Sort captions and resolve overlapping times before splitting.');
  if(cue.settings||/<[^>\n]*>/.test(cue.text))throw Error('Use plain SRT captions without markup or position settings.');
  previousEnd=cue.end;
  if(cue.start<cut)first.push({...cue,end:Math.min(cut,cue.end)});
  if(cue.end>cut)second.push({...cue,start:Math.max(cut,cue.start)-cut,end:cue.end-cut});
  if(cue.start<cut&&cue.end>cut)crossing++;
 }
 if(!first.length||!second.length)throw Error('Place the cut where there is at least one caption in each part.');
 return {first,second,crossing};
}
