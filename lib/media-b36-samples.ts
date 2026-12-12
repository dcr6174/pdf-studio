import {encodeWav} from './wav-audio.ts';
export function mediaB36Sample(kind:'gain'|'beep'|'captions'){
 if(kind==='captions')return [new File(['7\n00:00:00,200 --> 00:00:01,100\nMIRA: Welcome to the rehearsal.\n\n19\n00:00:01,300 --> 00:00:02,200\nDEV: Please bring the blue folder.\nMIRA: Yes, I will.\n\n22\n00:00:02,300 --> 00:00:03,100\nThanks, Mira.\n'],'session-transcript.srt',{type:'application/x-subrip'})];
 const rate=8000,frames=kind==='gain'?8000:9600;
 const samples=Int16Array.from({length:frames},(_,i)=>kind==='gain'?(i%20<10?10400:-10400):(i%15<7?4800:-4800));
 return [new File([encodeWav({rate,channels:1,samples})],kind==='gain'?'speech-gain-mono.wav':'interview-excerpts.wav',{type:'audio/wav'})];
}
