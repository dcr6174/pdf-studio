import {encodeWav} from './wav-audio.ts';

export const mediaB42Assets=['narrow.wav','wide.wav','little.wav','big.wav','rtl-marks.srt','isolate-marks.srt'] as const;
export type MediaB42Asset=(typeof mediaB42Assets)[number];
export function mediaB42Sample(name:MediaB42Asset){
 if(name==='rtl-marks.srt'||name==='isolate-marks.srt'){
  const body=name==='rtl-marks.srt'?'1\n00:00:00,000 --> 00:00:01,000\nA\u200Fשלום\nB\u061C\n\n2\n00:00:01,000 --> 00:00:02,000\nClean\n':'7\n00:00:00,000 --> 00:00:01,100\n🌿\u2067తెలుగు\u2069\n';
  return [new File([body],name,{type:'application/x-subrip'})];
 }
 const stereo=name!=='little.wav';
 const samples=name==='narrow.wav'?[3000,1000,-500,500,2000,2000]:name==='wide.wav'?[30000,-10000,-32768,32767,1000,-1000]:name==='little.wav'?[-32768,-2,258,32767]:[258,-2,0,32767,-32768,1];
 return [new File([encodeWav({rate:8000,channels:stereo?2:1,samples:Int16Array.from(samples)})],name,{type:'audio/wav'})];
}
