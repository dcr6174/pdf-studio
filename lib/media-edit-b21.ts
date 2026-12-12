import {decodeWav,encodeWav,type WavAudio} from './wav-audio.ts';

export function swapStereo({rate,channels,samples}:WavAudio):WavAudio{
 if(channels!==2)throw Error('Choose a stereo PCM16 WAV with two channels.');
 const output=new Int16Array(samples.length);
 for(let i=0;i<samples.length;i+=2){output[i]=samples[i+1];output[i+1]=samples[i];}
 return {rate,channels,samples:output};
}
export function invertPolarity({rate,channels,samples}:WavAudio,target:string){
 if(!['All channels','Left only','Right only'].includes(target))throw Error('Select which channel to invert.');
 if(channels===1&&target!=='All channels')throw Error('For mono audio, choose All channels.');
 const output=samples.slice();
 let saturated=0;
 for(let i=0;i<samples.length;i++){
  if(target==='Left only'&&i%2!==0||target==='Right only'&&i%2===0)continue;
  if(samples[i]===-32768){output[i]=32767;saturated++;}
  else output[i]=-samples[i];
 }
 return {audio:{rate,channels,samples:output},saturated};
}
export async function exportStereoSwap(file:File){
 const audio=swapStereo(decodeWav(await file.arrayBuffer()));
 return {summary:audio.samples.length/2+' stereo frame(s) with left and right swapped. Frame order and sample rate are unchanged.',filename:'pdf-studio-wav-swap-stereo-channels.wav',download:new Blob([encodeWav(audio)],{type:'audio/wav'})};
}
export async function exportPolarityInvert(file:File,target:string){
 const {audio,saturated}=invertPolarity(decodeWav(await file.arrayBuffer()),target);
 return {summary:target+' inverted. '+saturated+' sample(s) at −32,768 mapped to +32,767. Frame order and sample rate are unchanged.',filename:'pdf-studio-wav-invert-polarity.wav',download:new Blob([encodeWav(audio)],{type:'audio/wav'})};
}
type Cue={text:string};
export function stripSrtEmphasis<C extends Cue>(cues:readonly C[]){
 let removed=0;
 const rows=cues.map((cue,i)=>{
  const text=cue.text.replace(/<\/?[biu]>/gi,()=>{removed++;return '';});
  if(!text.trim()||text.split('\n').some(line=>!line.trim()))throw Error('Cue row '+(i+1)+' would contain a blank subtitle line after stripping tags.');
  return {...cue,text};
 });
 return {rows,removed};
}
