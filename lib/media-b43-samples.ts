import {encodeWav} from './wav-audio.ts';
export const mediaB43Assets=['speech-peaks.wav','stereo-recovery.wav','padded-mono24.wav','mixed-stereo16.wav','rolling-steps.srt','gap-and-repeat.srt'] as const;
export type MediaB43Asset=(typeof mediaB43Assets)[number];

function pcm24Mono(samples:number[]){
 const length=samples.length*3,buffer=new ArrayBuffer(44+length+length%2),v=new DataView(buffer);
 for(const [offset,tag] of [[0,'RIFF'],[8,'WAVE'],[12,'fmt '],[36,'data']] as const){
  for(let i=0;i<tag.length;i++)v.setUint8(offset+i,tag.charCodeAt(i));
 }
 v.setUint32(4,buffer.byteLength-8,true);v.setUint32(16,16,true);
 v.setUint16(20,1,true);v.setUint16(22,1,true);
 v.setUint32(24,8000,true);v.setUint32(28,24000,true);v.setUint16(32,3,true);v.setUint16(34,24,true);v.setUint32(40,length,true);
 samples.forEach((s,i)=>{v.setUint16(44+3*i,s&65535,true);v.setUint8(46+3*i,(s>>>16)&255);});
 return buffer;
}

export function mediaB43Sample(name:MediaB43Asset){
 if(name==='rolling-steps.srt'||name==='gap-and-repeat.srt'){
  const body=name==='rolling-steps.srt'?['Open','Open the panel','Open the panel now']:['వినండి','వినండి మళ్లీ','వినండి మళ్లీ','వినండి మళ్లీ ఇప్పుడు'];
  const av=(i:number)=>'00:00:0'+i+',000';
  const text=body.map((s,i)=>String(i+1)+'\n'+av(i+(i===3?1:0))+' --> '+av(i+1+(i===3?1:0))+'\n'+s).join('\n\n')+'\n';
  return [new File([text],name,{type:'application/x-subrip'})];
 }
 const wav=(channels:1|2,samples:number[])=>encodeWav({channels,rate:8000,samples:Int16Array.from(samples)});
 const body=name==='speech-peaks.wav'?wav(1,[1000,16000,30000,-30000,1000]):
            name==='stereo-recovery.wav'?wav(2,[30000,15000,-30000,-15000,8000,4000,8000,4000]):
            name==='padded-mono24.wav'?pcm24Mono([0,256,-512,8388352,-8388608]):
            wav(2,[4,0,-8,0,12,0]);
 return [new File([body],name,{type:'audio/wav'})];
}


// An audible starter sample for the workspace. The two tiny guide fixtures
// remain unchanged so readers can reproduce the exact PCM arithmetic there.
export function peakCompressorDemo(){
 const rate=16000,samples=new Int16Array(rate*2);
 const notes=[196,246.94,220,293.66],gain=[0.28,0.86,0.32,0.76];
 for(let i=0;i<samples.length;i++){
  const seconds=i/rate,n=Math.floor(seconds*2),t=seconds-n/2;
  const envelope=Math.min(1,t/0.025,(0.5-t)/0.035);
  const angle=2*Math.PI*notes[n]*t;
  const tone=0.88*Math.sin(angle)+0.12*Math.sin(2*angle);
  samples[i]=Math.round(32767*tone*gain[n]*envelope);
 }
 return [new File([encodeWav({channels:1,rate,samples})],'demo-volume-peaks.wav',{type:'audio/wav'})];
}
