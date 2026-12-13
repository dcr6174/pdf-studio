import {encodeWav} from './wav-audio.ts';

// ITU-T Q.23 frequency grid. Extended A–D symbols are available by typing.
const keys=['123A','456B','789C','*0#D'];
const low=[697,770,852,941],high=[1209,1336,1477,1633];
export const dtmfRate=16000;
export const dtmfMaxKeys=32;
export const dtmfDefault={digits:'',tone:'120',gap:'70'};
export function dtmfFrequencies(key:string):[number,number]{
 if(!/^[0-9*#A-D]$/.test(key))throw Error('Use a keypad digit, * or #, or A–D.');
 const row=keys.findIndex(value=>value.includes(key));
 return [low[row],high[keys[row].indexOf(key)]];
}
export function dtmfSettings(digits:string,tone:string,gap:string){
 const sequence=digits.toUpperCase();
 if(!/^[0-9*#A-D]{1,32}$/.test(sequence))throw Error('Enter 1–32 keypad symbols: 0–9, * and #, or A–D.');
 if(!/^\d{2,3}$/.test(tone)||+tone<50||+tone>500)throw Error('Use 50 to 500 ms for each tone.');
 if(!/^\d{1,3}$/.test(gap)||+gap<20||+gap>500)throw Error('Use 20 to 500 ms between tones.');
 return {sequence,toneMs:+tone,gapMs:+gap,duration:sequence.length*+tone+(sequence.length-1)*+gap};
}
export function dtmfWav(settings:ReturnType<typeof dtmfSettings>):ArrayBuffer{
 const {sequence,toneMs,gapMs,duration}=dtmfSettings(settings.sequence,String(settings.toneMs),String(settings.gapMs));
 const frames=toneMs*dtmfRate/1000,gapFrames=gapMs*dtmfRate/1000;
 const samples=new Int16Array(duration*dtmfRate/1000);
 const fadeFrames=dtmfRate*0.004;
 for(const [index,key] of [...sequence].entries()){
  const [a,b]=dtmfFrequencies(key);
  const wa=2*Math.PI*a/dtmfRate,wb=2*Math.PI*b/dtmfRate;
  const first=index*(frames+gapFrames);
  for(let i=0;i<frames;i++){
   const gain=Math.min(1,i/fadeFrames,(frames-1-i)/fadeFrames);
   samples[first+i]=Math.round(3300*gain*(Math.sin(i*wa)+Math.sin(i*wb)));
  }
 }
 return encodeWav({channels:1,rate:dtmfRate,samples});
}
