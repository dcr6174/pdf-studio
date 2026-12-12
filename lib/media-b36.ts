import type {WavAudio} from './wav-audio.ts';

export const mediaB36WavLimit=6*1024*1024;
export const mediaB36SrtLimit=512*1024;
const maxDuration=30;

function validateAudio(audio:WavAudio){
 const {rate,channels,samples}=audio,frames=samples.length/channels;
 if(!Number.isInteger(rate)||rate<8000||rate>48000||![1,2].includes(channels)||!Number.isInteger(frames)||frames<1||frames>maxDuration*rate)
  throw Error('Use a mono or stereo PCM16 WAV at 8–48 kHz, up to 30 seconds.');
 return frames;
}
function pairs(raw:string,form:string,limit=24){
 if(!raw||raw.length>512)throw Error('Enter '+form+' using no more than 512 characters.');
 const parts=raw.split(';');
 if(parts.length>limit)throw Error('Use at most '+limit+' entries.');
 return parts.map(part=>{
  const pair=/^[ \t]*(\d{1,5})[ \t]*:[ \t]*(\d{1,5})[ \t]*$/u.exec(part);
  if(!pair)throw Error('Use '+form+' separated by semicolons.');
  return [Number(pair[1]),Number(pair[2])] as const;
 });
}
function sampleFrame(ms:number,rate:number,frames:number){
 if(ms*rate>frames*1000)throw Error('A timeline point falls after the end of the WAV.');
 return Math.round(ms*rate/1000);
}
export function gainCurve(audio:WavAudio,raw:string){
 const frames=validateAudio(audio),{rate,channels,samples}=audio;
 const markers=pairs(raw,'time in ms : gain percent').map(([ms,gain])=>{
  if(gain>400)throw Error('Enter gain percentages from 0 to 400.');
  return {at:sampleFrame(ms,rate,frames),gain};
 });
 if(markers.length<2||markers.some((row,i)=>i>0&&row.at<=markers[i-1].at))
  throw Error('Enter at least two gain points in increasing time order, with no duplicates.');
 const output=new Int16Array(samples.length);
 let i=0,clipped=0;
 for(let frame=0;frame<frames;frame++){
  while(i<markers.length-1&&frame>=markers[i+1].at)i++;
  const a=markers[i],b=markers[i+1];
  const span=b&&frame>a.at?b.at-a.at:1,offset=b&&frame>a.at?frame-a.at:0;
  const numerator=a.gain*span+(b?(b.gain-a.gain)*offset:0);
  for(let c=0;c<channels;c++){
   const at=frame*channels+c,y=Math.round(samples[at]*numerator/(100*span));
   if(y< -32768||y>32767)clipped++;
   output[at]=Math.max(-32768,Math.min(32767,y));
  }
 }
 return {audio:{rate,channels,samples:output},frames,points:markers.length,clipped};
}

export function replaceWithBeep(audio:WavAudio,raw:string,hz:number){
 const frames=validateAudio(audio),{rate,channels,samples}=audio;
 if(![440,880,1000].includes(hz))throw Error('Choose one of the offered beep frequencies.');
 const intervals=pairs(raw,'start ms : end ms',16).map(([start,end])=>{
  if(end-start<20)throw Error('Make each interval at least 20 ms long, with the end after the start.');
  return {a:sampleFrame(start,rate,frames),b:sampleFrame(end,rate,frames)};
 });
 if(intervals.some((r,i)=>i>0&&r.a<intervals[i-1].b))throw Error('Put intervals in time order without overlaps.');
 const output=samples.slice(),ramp=Math.round(rate*.005),period=2*Math.PI*hz/rate;
 let replaced=0;
 for(const {a,b} of intervals){
  const length=b-a;
  replaced+=length;
  for(let f=0;f<length;f++){
   // The leading and trailing taper applies to the generated tone only. No source audio is mixed in.
   const edge=Math.min(f,length-1-f,ramp),gain=.5-.5*Math.cos(Math.PI*edge/ramp);
   const y=Math.round(8231*gain*Math.sin(period*f));
   for(let c=0;c<channels;c++)output[(a+f)*channels+c]=y;
  }
 }
 return {audio:{rate,channels,samples:output},frames,intervals:intervals.length,replaced};
}

const timestamp=/^\d{2,4}:[0-5]\d:[0-5]\d,\d{3}$/u;
function ms(value:string){
 if(!timestamp.test(value))throw Error('Use standard SRT comma-millisecond timestamps.');
 const parts=value.split(/[:,]/u).map(Number);
 return ((parts[0]*60+parts[1])*60+parts[2])*1000+parts[3];
}

export function pseudonymizeSrt(input:string){
 if(!input.trim()||new TextEncoder().encode(input).length>mediaB36SrtLimit||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(input))
  throw Error('Choose a nonempty UTF-8 SRT up to 512 KiB without control characters.');
 const lines=input.split(/(\r\n|\r|\n)/u);
 const labels=new Map<string,string>();
 let state:'id'|'timing'|'body'='id',cues=0,replaced=0,bodyLines=0;
 for(let i=0;i<lines.length;i+=2){
  const line=lines[i],plain=(i===0?line.replace(/^\ufeff/u,''):line).trim();
  if(!plain){
   if(state==='timing'||state==='body'&&!bodyLines)throw Error('Every numbered cue needs timing and at least one dialogue line.');
   state='id';bodyLines=0;continue;
  }
  if(state==='id'){
   if(!/^\d{1,9}$/u.test(plain)||++cues>2000)throw Error('Use numbered SRT with no more than 2,000 cues.');
   state='timing';continue;
  }
  if(state==='timing'){
   const match=/^(\S+)\s+-->\s+(\S+)(?:\s+(?:[XY][12]:\d{1,6}\s*){1,4})?$/u.exec(plain);
   if(!match||ms(match[1])>=ms(match[2]))throw Error('Use valid SRT cue timing with the end after the start.');
   state='body';continue;
  }
  if(/^\d{1,9}$/u.test(plain)&&lines[i+2]?.includes('-->'))throw Error('Put a blank line between numbered cues.');
  if(++bodyLines>30||line.length>2000)throw Error('Use no more than 30 lines per cue and 2,000 characters per line.');
  if(/^[ \t]*(?:-[ \t]+)?speaker +[1-9]\d* *:/iu.test(line))throw Error('Numbered Speaker aliases already exist. Use the unedited original.');
  const match=/^([ \t]*(?:-[ \t]+)?)([\p{L}\p{M}\p{N} ._'’-]{1,40})([ \t]*:[ \t]+\S.*)$/u.exec(line);
  const name=match?.[2].trim();
  if(!match||!name||!/\p{Lu}/u.test(name)||/\p{Ll}/u.test(name))continue;
  const key=name.normalize('NFC').replace(/ +/gu,' ');
  if(!labels.has(key)){
   if(labels.size===99)throw Error('Use at most 99 distinct explicit speaker labels.');
   labels.set(key,'Speaker '+(labels.size+1));
  }
  // Keep whitespace around the label, cue timing, dialogue, and line separators.
  lines[i]=match[1]+match[2].slice(0,match[2].length-match[2].trimStart().length)+labels.get(key)+match[2].slice(match[2].trimEnd().length)+match[3];
  replaced++;
 }
 if(state==='timing'||state==='body'&&!bodyLines)throw Error('Every numbered cue needs timing and at least one dialogue line.');
 if(!replaced)throw Error('No supported uppercase speaker prefixes were found. Example: HOST: Hello.');
 return {text:lines.join(''),cues,labels:labels.size,replaced};
}
