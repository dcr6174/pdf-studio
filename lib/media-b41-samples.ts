import {encodeWav} from './wav-audio.ts';
export type MediaB41Kind='dc'|'step'|'mono'|'stereo'|'srt'|'uni';
export function mediaB41Fixture(kind:MediaB41Kind):string|ArrayBuffer{
 if(kind==='srt')return '7\n00:00:00,200 --> 00:00:01,500\nMeet at Hall 27\nthen leave Hall 27.\n\n9\n00:00:02,000 --> 00:00:03,000\nHall 28 stays.\n';
 if(kind==='uni')return '1\n00:00:10,100 --> 00:00:11,123\nతెలుగు: పేరు సీత\n\n2\n00:00:11,123 --> 00:00:12,000\nపేరు రవి\n';
 const channels=kind==='step'||kind==='stereo'?2:1;
 const samples=kind==='dc'?[2000,2000,2000,2000,2000,2000]:kind==='step'?[0,1500,1000,1500,1000,1500,1000,1500,1000,1500,1000,1500]:kind==='mono'?[100,110,28000,120,130,140,-29000,150,160,170]:[0,500,0,510,25000,515,0,520,0,525,0,530,0,-26000,0,540,0,550,0,560];
 return encodeWav({rate:8000,channels,samples:Int16Array.from(samples)});
}
export function mediaB41Sample(kind:MediaB41Kind){
 const subtitle=kind==='srt'||kind==='uni';
 return [new File([mediaB41Fixture(kind)],'media-example'+(subtitle?'.srt':'.wav'),{type:subtitle?'application/x-subrip':'audio/wav'})];
}
