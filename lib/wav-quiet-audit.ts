import type {WavAudio} from './wav-audio';
export const quietAuditMaxBytes=16*1024*1024;
export function auditWavQuiet({rate,channels,samples}:WavAudio,thresholdDbfs:number,minimumMs:number){
 if(!Number.isInteger(rate)||rate<8000||rate>192000||(channels!==1&&channels!==2)||samples.length<1||samples.length%channels||samples.byteLength>quietAuditMaxBytes)throw Error('Use mono or stereo PCM16 WAV up to 16 MiB.');
 if(!Number.isInteger(thresholdDbfs)||thresholdDbfs< -90||thresholdDbfs> -1)throw Error('Set a whole-number threshold from −90 to −1 dBFS.');
 if(!Number.isInteger(minimumMs)||minimumMs<100||minimumMs>120_000)throw Error('Set a whole-number minimum from 100 to 120,000 ms.');
 const frames=samples.length/channels,maximumQuietCode=Math.floor(32768*10**(thresholdDbfs/20)),minimumFrames=Math.ceil(rate*minimumMs/1000);
 const ranges:{startFrame:number;endFrameExclusive:number;durationFrames:number;startSeconds:number;endSeconds:number;durationSeconds:number}[]=[];
 let runStart=-1,excludedLeadingFrames=0,excludedTrailingFrames=0,totalInternalQuietFrames=0;
 for(let f=0,i=0;f<frames;f++,i+=channels){
  const quiet=Math.abs(samples[i])<=maximumQuietCode&&(channels===1||Math.abs(samples[i+1])<=maximumQuietCode);
  if(quiet){if(runStart===-1)runStart=f;continue;}
  if(runStart===0)excludedLeadingFrames=f;
  else if(runStart>0&&f-runStart>=minimumFrames){
   const durationFrames=f-runStart;
   ranges.push({startFrame:runStart,endFrameExclusive:f,durationFrames,startSeconds:runStart/rate,endSeconds:f/rate,durationSeconds:durationFrames/rate});totalInternalQuietFrames+=durationFrames;
  }
  runStart=-1;
 }
 const allFramesQuiet=runStart===0;
 if(allFramesQuiet)excludedLeadingFrames=frames;
 else if(runStart>0)excludedTrailingFrames=frames-runStart;
 return {sampleRate:rate,channels,frames,thresholdDbfs,maximumQuietCode,minimumMs,minimumFrames,allFramesQuiet,
  excludedLeadingFrames,excludedTrailingFrames,totalInternalQuietFrames,ranges};
}
