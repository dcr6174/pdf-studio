import {encodeWav} from './wav-audio.ts';
import {embedWavCueMarkers} from './media-b28.ts';
const csv1='cue,start_ms,end_ms,word_ms,word\nintro,200,1750,200,Set\nintro,200,1750,680,the\nintro,200,1750,1110,pace.\n';
const csv2='cue,start_ms,end_ms,word_ms,word\nintro,0,1600,0,తెలుగు\nintro,0,1600,700,A&B\nsecond,1900,3400,1900,"Look,"\nsecond,1900,3400,2250,<left>\nsecond,1900,3400,2700,now.\n';
const wav=(rate:number,channels:1|2,n:number,f:(i:number)=>number)=>encodeWav({rate,channels,samples:Int16Array.from({length:n*channels},(_,i)=>f(i))});
const file=(buffer:ArrayBuffer,name:string)=>new File([buffer],name,{type:'audio/wav'});
export function mediaB38Sample(kind:'align'|'trim'|'caption'|'bilingual'|'a'|'c'){
 if(kind==='caption'||kind==='bilingual')return [new File([kind==='caption'?csv1:csv2],kind==='caption'?'paced-reading.csv':'bilingual-cues.csv',{type:'text/csv'})];
 if(kind==='align')return [
  file(embedWavCueMarkers(wav(8000,1,8000,()=>0),'1200\tClap').output,'clap-reference.wav'),
  file(embedWavCueMarkers(wav(8000,1,7600,i=>i===600?20000:i%256-128),'600\tClap').output,'clap-target.wav'),
 ];
 if(kind==='trim')return [
  file(embedWavCueMarkers(wav(16000,2,9000,()=>0),'2000\tBeat\n4000\tTail').output,'beat-reference.wav'),
  file(embedWavCueMarkers(wav(16000,2,10000,i=>i===6000?19000:i===6001?-19000:i%511-255),'3000\tBeat\n7100\tTail').output,'beat-target.wav'),
 ];
 const rate=kind==='a'?16000:44100,hz=kind==='a'?440:266;
 return [file(wav(rate,1,rate,i=>Math.round(Math.sin(2*Math.PI*i*hz/rate)*12000+(kind==='c'?Math.sin(4*Math.PI*i*hz/rate)*2400+350:0))),kind==='a'?'a440-practice.wav':'sharp-c-practice.wav')];
}
