import {decodeWav,encodeWav} from './wav-audio.ts';

function pcmWav(bytes:ArrayBuffer){
 if(bytes.byteLength>8*1024*1024)throw Error('Choose a PCM16 WAV up to 8 MiB.');
 return decodeWav(bytes);
}

export function setStereoWidth(bytes:ArrayBuffer,percent:number){
 if(!Number.isInteger(percent)||percent<0||percent>200)throw Error('Use a stereo width from 0 to 200 percent.');
 const audio=pcmWav(bytes), {samples,channels}=audio;
 if(channels!==2)throw Error('Choose a stereo PCM16 WAV.');
 const output=new Int16Array(samples.length);
 let limited=0;
 for(let i=0;i<samples.length;i+=2){
  const left=samples[i],right=samples[i+1],sum=left+right;
  const desired=Math.round((sum+(left-right)*percent/100)/2);
  const lower=Math.max(-32768,sum-32767),upper=Math.min(32767,sum+32768);
  const l=Math.min(upper,Math.max(lower,desired));
  if(l!==desired)limited++;
  output[i]=l;output[i+1]=sum-l;
 }
 return {buffer:encodeWav({...audio,samples:output}),limited,frames:samples.length/2};
}

export function wavToRawPcm(bytes:ArrayBuffer,order:string){
 if(order!=='Little-endian'&&order!=='Big-endian')throw Error('Choose little-endian or big-endian byte order.');
 const {samples,channels,rate}=pcmWav(bytes);
 const buffer=new ArrayBuffer(samples.length*2),view=new DataView(buffer);
 for(let i=0;i<samples.length;i++)view.setInt16(i*2,samples[i],order==='Little-endian');
 return {buffer,channels,rate,frames:samples.length/channels};
}
