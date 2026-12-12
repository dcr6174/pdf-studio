import {decodeWav,encodeWav} from './wav-audio.ts';

type Cue={start:number;end:number;text:string;positionTail?:string};
export function crossfadeLoop(source:ArrayBuffer, raw:string){
 if(source.byteLength>16*1024*1024)throw Error('Use a PCM16 WAV within 16 MiB.');
 const a=decodeWav(source), frames=a.samples.length/a.channels;
 if(!/^\d{1,4}$/.test(raw))throw Error('Enter a whole number of milliseconds from 1 to 1000.');
 const ms=Number(raw);
 if(ms<1||ms>1000)throw Error('Enter a whole number of milliseconds from 1 to 1000.');
 const n=Math.round(ms*a.rate/1000);
 if(n*2>=frames)throw Error('The loop needs more than twice the crossfade length.');
 const mixed=new Int16Array((frames-n)*a.channels);
 mixed.set(a.samples.subarray(n*a.channels,(frames-n)*a.channels));
 for(let j=0;j<n;j++)for(let c=0;c<a.channels;c++){
  const tail=a.samples[(frames-n+j)*a.channels+c],head=a.samples[j*a.channels+c];
  mixed[(frames-n*2+j)*a.channels+c]=Math.round((tail*(n-1-j)+head*j)/(n-1));
 }
 return {output:encodeWav({...a,samples:mixed}),frames:frames-n,overlap:n,rate:a.rate};
}
export function cuesForSpeaker<T extends Cue>(cues:T[],speaker:string){
 const key=speaker.trim().normalize('NFC');
 if(!key||key.length>64||/[:\u0000-\u001F\u007F]/.test(key))throw Error('Enter one speaker name, without a colon.');
 const found=cues.filter(c=>{const first=c.text.split('\n',1)[0],at=first.indexOf(':');return at>0&&first.slice(0,at).trim().normalize('NFC')===key;});
 if(!found.length)throw Error('No cue begins with that exact speaker label.');
 return found;
}
function seconds(ms:number){return Math.floor(ms/1000)+'.'+String(ms%1000).padStart(3,'0');}
export function audacityRegions(cues:Cue[]){
 return cues.map(c=>{
  if(c.positionTail||/<[^>\n]*>/u.test(c.text))throw Error('Use plain SRT without markup or position settings.');
  const label=c.text.split(/\s+/u).filter(Boolean).join(' ');
  if(!label)throw Error('Every region needs a nonempty label.');
  return seconds(c.start)+'\t'+seconds(c.end)+'\t'+label;
 }).join('\n')+'\n';
}
