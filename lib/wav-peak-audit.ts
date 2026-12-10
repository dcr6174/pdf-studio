import type {WavAudio} from './wav-audio';
export const peakAuditMaxBytes=16*1024*1024;
export type ChannelAudit={channel:'Mono'|'Left'|'Right';peakDbfs:number|null;rmsDbfs:number|null;railSamples:number;railRuns:number;longestRunSamples:number;firstRailSeconds:number|null};
export function auditWavPeaks({rate,channels,samples}:WavAudio){
  const frames=samples.length/channels;
  if(!Number.isInteger(frames)||!frames||rate<8000||rate>192000||![1,2].includes(channels)||samples.byteLength>peakAuditMaxBytes)throw Error('Choose a supported PCM16 WAV up to 16 MiB.');
  const report:ChannelAudit[]=[];
  for(let c=0;c<channels;c++){
    let peak=0,power=0,railSamples=0,railRuns=0,longestRunSamples=0,firstRailSeconds:number|null=null,run=0,lastRail=0;
    for(let f=0;f<frames;f++){
      const value=samples[f*channels+c],magnitude=Math.abs(value);
      peak=Math.max(peak,magnitude);power+=value*value;
      if(value===32767||value===-32768){
        railSamples++;
        firstRailSeconds??=f/rate;
        if(value!==lastRail){railRuns++;run=0;}
        longestRunSamples=Math.max(longestRunSamples,++run);
        lastRail=value;
      }else{run=0;lastRail=0;}
    }
    // Use signed 16-bit full scale (32768). Positive rail alone is just under 0 dBFS.
    report.push({channel:channels===1?'Mono':c===0?'Left':'Right',
      peakDbfs:peak?20*Math.log10(peak/32768):null,
      rmsDbfs:power?10*Math.log10(power/frames/32768**2):null,
      railSamples,railRuns,longestRunSamples,firstRailSeconds});
  }
  return {sampleRate:rate,frames,durationSeconds:frames/rate,channels:report};
}
