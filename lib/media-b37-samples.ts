import {encodeWav} from './wav-audio.ts';
import {embedWavCueMarkers} from './media-b28.ts';
const shortCaptions='7\n00:00:00,200 --> 00:00:01,900\n<i>Setup narration.</i>\n\n14\n00:00:02,100 --> 00:00:02,600\nUnchanged ending.\n';
const positionCaptions='8\n00:00:00,200 --> 00:00:00,700 X1:20 Y1:30\nతెలుగు captions.\n\n9\n00:00:00,810 --> 00:00:01,330\nOmit this cue.\n\n10\n00:00:01,200 --> 00:00:02,000\nBefore and after.\n';
export function mediaB37Sample(kind:'room'|'stereo'|'caption'|'position'|'sheet'|'many'){
 if(kind==='caption'||kind==='position')return [new File([kind==='caption'?shortCaptions:positionCaptions],kind==='caption'?'sponsor-cue.srt':'bilingual-pause.srt',{type:'application/x-subrip'})];
 const toWav=(rate:number,channels:1|2,n:number,values:(i:number)=>number)=>encodeWav({rate,channels,samples:Int16Array.from({length:n*channels},(_,i)=>values(i))});
 const wav=(buffer:ArrayBuffer,name:string)=>new File([buffer],name,{type:'audio/wav'});
 if(kind==='room')return [
  wav(toWav(8000,1,8000,i=>i%10<5?2500:-3200),'rehearsal-base.wav'),
  wav(toWav(8000,1,800,i=>i%200-130),'foyer-tone.wav'),
 ];
 if(kind==='stereo')return [
  wav(toWav(16000,2,16000,i=>i%14<7?4400:-2800),'stereo-base.wav'),
  wav(toWav(16000,2,1600,i=>i%2===0?(i>>1)%250-155:180-(i>>1)%191),'quiet-stereo-bed.wav'),
 ];
 const rate=8000,raw=toWav(rate,1,8000,()=>0);
 const rows=kind==='sheet'?'101\tDoor close\n3200\tRoom pickup\n7200\tLast line':Array.from({length:30},(_,i)=>(i*233)+'\tStation '+(i+1)).join('\n');
 const marked=embedWavCueMarkers(raw,rows);
 return [wav(marked.output,kind==='sheet'?'foley-check.wav':'station-cues.wav')];
}
