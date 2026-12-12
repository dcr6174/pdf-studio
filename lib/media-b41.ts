import {decodeWav,encodeWav} from './wav-audio.ts';
const ceiling=8*1024*1024;
const pcm=(n:number)=>Math.min(32767,Math.max(-32768,Math.round(n)));
function read(bytes:ArrayBuffer){
 if(bytes.byteLength>ceiling)throw Error('Choose a PCM16 WAV up to 8 MiB.');
 return decodeWav(bytes);
}
export function highPassWav(bytes:ArrayBuffer,hz:number){
 const original=read(bytes),{samples,rate,channels}=original;
 if(!Number.isInteger(hz)||hz<20||hz>300)throw Error('Choose a cutoff from 20 to 300 Hz.');
 const out=new Int16Array(samples.length),alpha=Math.exp(-2*Math.PI*hz/rate);
 let clipped=0;
 for(let c=0;c<channels;c++){
  let input=samples[c],output=0;
  for(let i=c+channels;i<samples.length;i+=channels){
   const next=samples[i];
   output=alpha*(output+next-input);
   if(Math.round(output)<-32768||Math.round(output)>32767)clipped++;
   out[i]=pcm(output);
   input=next;
  }
 }
 return {buffer:encodeWav({...original,samples:out}),clipped,frames:samples.length/channels};
}
export function repairClicksWav(bytes:ArrayBuffer,threshold:number){
 const original=read(bytes),{samples,channels}=original;
 if(!Number.isInteger(threshold)||threshold<1000||threshold>32000)throw Error('Choose a jump threshold from 1,000 to 32,000 PCM units.');
 if(samples.length<5*channels)throw Error('Choose WAV audio containing at least five frames.');
 const out=samples.slice(),near=Math.floor(threshold/4);
 let repairs=0;
 for(let i=channels*2;i<samples.length-channels*2;i++){
  const z=samples[i],a=samples[i-channels],b=samples[i+channels];
  if(Math.abs(a-b)>near||Math.abs(samples[i-2*channels]-a)>near||Math.abs(samples[i+2*channels]-b)>near)continue;
  if((z-a>=threshold&&z-b>=threshold)||(a-z>=threshold&&b-z>=threshold)){
   out[i]=pcm((a+b)/2);repairs++;
  }
 }
 return {buffer:encodeWav({...original,samples:out}),repairs};
}
