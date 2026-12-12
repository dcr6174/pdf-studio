import {encodeWav} from './wav-audio.ts';
export const museumText='1\n00:00:00,125 --> 00:00:01,700\nEntry & exit\nUse door < 3\n\n8\n00:00:02,050 --> 00:00:03,000\nLighting > normal\n';
export const classText='12\n00:00:10,999 --> 00:00:12,035\nతెలుగు\n\n14\n00:00:12,035 --> 00:00:13,000\nమరో పాఠం\n';
export function b40Wav(kind:'voice'|'stereo'|'bands'|'later'){
 if(kind==='voice')return encodeWav({rate:22050,channels:1,samples:Int16Array.from([-32768,-17,0,19,32767])});
 if(kind==='stereo')return encodeWav({rate:48000,channels:2,samples:Int16Array.from([123,-234,1024,-2048,32767,-32768])});
 if(kind==='bands')return encodeWav({rate:8192,channels:2,samples:Int16Array.from({length:4096},(_,i)=>Math.round(12000*Math.sin(2*Math.PI*(i%2===0?128:2400)*Math.floor(i/2)/8192)))});
 return encodeWav({rate:16000,channels:1,samples:Int16Array.from({length:6144},(_,i)=>i<4096?0:Math.round(12000*Math.sin(2*Math.PI*1000*(i-4096)/16000)))});
}
export function mediaB40Sample(kind:'voice'|'museum'|'bands'){
 return kind==='museum'?[new File([museumText],'museum-caption.srt',{type:'application/x-subrip'})]:
 [new File([b40Wav(kind)],kind==='voice'?'voice-pcm.wav':'split-spectrum.wav',{type:'audio/wav'})];
}
