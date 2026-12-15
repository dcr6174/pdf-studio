/**
 * One audio upload, the stored-property checks that need no setting.
 * The checks read decoded PCM16 samples, so an MP3, a float WAV or a file above
 * the sample limit says so and the format report still covers the file.
 * Nothing leaves the browser.
 */
import {summarizeChecks,type CheckSection} from './check-report.ts';
import {decodeWav,type WavAudio} from './wav-audio.ts';
import {auditWavPeaks} from './wav-peak-audit.ts';
import {auditStereoWav} from './wav-stereo-audit.ts';
import {measureWavBias} from './wav-bias-and-matrix.ts';
import {auditWavBitUse} from './media-b43.ts';

export type AudioCheckSection=CheckSection;
const checkLimit=16*1024*1024;

export function audioFileCheck(bytes:ArrayBuffer){
 let decoded:WavAudio|undefined;
 const pcm=()=>{
  if(decoded)return decoded;
  if(bytes.byteLength>checkLimit)throw Error('These checks read PCM WAV files up to 16 MiB. The format report above still covers this file.');
  decoded=decodeWav(bytes);
  return decoded;
 };
 const checks:{key:string;label:string;run:()=>unknown}[]=[
  {key:'peak',label:'Peak, RMS and clipping (PCM WAV)',run:()=>auditWavPeaks(pcm())},
  {key:'stereo',label:'Stereo correlation and mono fold (stereo PCM WAV)',run:()=>auditStereoWav(pcm())},
  {key:'dc-bias',label:'DC bias per channel (PCM WAV)',run:()=>measureWavBias(pcm())},
  {key:'bit-use',label:'Sample bit use (integer PCM WAV)',run:()=>auditWavBitUse(bytes)},
 ];
 const sections:AudioCheckSection[]=checks.map(check=>{
  try{return {key:check.key,label:check.label,report:check.run()};}
  catch(error){return {key:check.key,label:check.label,error:error instanceof Error?error.message:'This property could not be read from the file.'};}
 });
 return {sections,summary:summarizeChecks(sections,'Stored properties only: no sample values, waveform or audio are printed.')};
}
