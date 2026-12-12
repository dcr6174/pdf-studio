import {encodeWav} from './wav-audio.ts';
const comments='4\n00:00:00,100 --> 00:00:00,420\nA short greeting\n\n9\n00:00:01,500 --> 00:00:02,550\nThe next topic\n';
const close='31\n00:00:00,400 --> 00:00:00,650 X1:80 X2:600 Y1:420 Y2:460\nతెలుగు, <i>reading</i>\nAnother line\n\n38\n00:00:01,000 --> 00:00:01,280\nReturn to the demo\n';
const lessons='start_ms,end_ms,title\n0,12501,Introduction\n12501,28000,Practice\n28000,45200,Review\n';
const interview='start_ms,end_ms,title\n400,10000,"Q #1, setup"\n12000,25999,"తెలుగు = take; C:\\Audio"\n';
function stereo(rate:number,lag:number,invert:boolean){
 const n=rate/2,noise=new Int16Array(n);
 let state=802109321;
 for(let i=0;i<n;i++){state=(Math.imul(1664525,state)+1013904223)>>>0;noise[i]=(state>>>17)-16384;}
 const samples=new Int16Array(2*n);
 for(let i=0;i<n;i++){
  samples[2*i]=noise[i];
  const r=noise[i-lag]??0;samples[2*i+1]=invert?-r:r;
 }
 return encodeWav({rate,channels:2,samples});
}
const file=(data:string|ArrayBuffer,name:string,type:string)=>[new File([data],name,{type})];
export function mediaB39Sample(kind:'hold'|'tight'|'lessons'|'interview'|'right'|'left'){
 if(kind==='hold'||kind==='tight')return file(kind==='hold'?comments:close,kind==='hold'?'greeting-track.srt':'dense-bilingual-track.srt','application/x-subrip');
 if(kind==='lessons'||kind==='interview')return file(kind==='lessons'?lessons:interview,kind==='lessons'?'lesson-chapters.csv':'interview-chapters.csv','text/csv');
 return kind==='right'?file(stereo(8000,24,false),'right-delayed-test.wav','audio/wav'):file(stereo(16000,-80,true),'left-delayed-inverted.wav','audio/wav');
}
