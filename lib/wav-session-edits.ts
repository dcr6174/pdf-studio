import JSZip from 'jszip';
import {decodeWav,encodeWav,type WavAudio} from './wav-audio.ts';

const count=(a:WavAudio)=>a.samples.length/a.channels;
const boundary=(a:WavAudio,ms:number)=>Math.round(ms*a.rate/1000);
const delivery=(a:WavAudio,name:string,summary:string)=>({summary,download:new Blob([encodeWav(a)],{type:'audio/wav'}),filename:'pdf-studio-'+name+'.wav'});
const range=(size:number,max:number)=>{if(size<1||size>max)throw Error('That edit exceeds the permitted file or timeline size.');};
export async function editWavSession(job:'overlay'|'split'|'mute',files:File[],values:Record<string,string>){
 const a=decodeWav(await files[0].arrayBuffer());
 const frames=count(a);
 if(job==='overlay'){
  const b=decodeWav(await files[1].arrayBuffer());
  if(a.rate!==b.rate||a.channels!==b.channels)throw Error('Both WAVs must use the same sample rate and channel count.');
  const start=boundary(a,Number(values.offset)), end=start+count(b);
  if(start>=frames)throw Error('The overlay must start before the base recording ends.');
  const size=Math.max(frames,end)*a.channels;
  range(size,4*1024*1024);
  const samples=new Int16Array(size);
  samples.set(a.samples);
  let clipped=0;
  for(let i=0;i<b.samples.length;i++){
   const at=start*a.channels+i,n=samples[at]+Math.round(b.samples[i]*Number(values.volume)/100);
   if(n>32767||n< -32768)clipped++;
   samples[at]=Math.max(-32768,Math.min(32767,n));
  }
  return delivery({...a,samples},'wav-overlay',(size/a.channels)+' frames · Overlay starts at frame '+start+' · '+clipped+' clipped sample(s).');
 }
 if(job==='split'){
  const cut=boundary(a,Number(values.cut));
  if(cut<1||cut>=frames)throw Error('Pick a split time strictly inside the recording.');
  const zip=new JSZip();
  zip.file('pdf-studio-part-01.wav',encodeWav({...a,samples:a.samples.subarray(0,cut*a.channels)}));
  zip.file('pdf-studio-part-02.wav',encodeWav({...a,samples:a.samples.subarray(cut*a.channels)}));
  const archive=await zip.generateAsync({type:'arraybuffer',compression:'STORE'});
  return {summary:'2 WAV parts · '+cut+' frames + '+(frames-cut)+' frames.',download:new Blob([archive],{type:'application/zip'}),filename:'pdf-studio-wav-split.zip'};
 }
 const start=boundary(a,Number(values.start)),end=boundary(a,Number(values.end));
 if(start>=end||end>frames)throw Error('Use an increasing mute interval that fits inside the WAV.');
 const samples=a.samples.slice();
 samples.fill(0,start*a.channels,end*a.channels);
 return delivery({...a,samples},'wav-muted',(end-start)+' frames muted · '+frames+' total frames retained.');
}
