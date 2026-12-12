import {readWavCueTable} from './media-b29.ts';
import {parseReconcileCsv} from './csv-key-reconcile.ts';
import type {WavAudio} from './wav-audio.ts';

export function alignNamedCue(reference:ArrayBuffer,target:ArrayBuffer,label:string){
 if(!/^[\x20-\x7e]{0,80}$/u.test(label)||label.trim()!==label)throw Error('Use the exact printable ASCII label without surrounding spaces.');
 if(reference.byteLength>6*1024*1024||target.byteLength>6*1024*1024)throw Error('Choose two WAV files up to 6 MiB each.');
 const a=readWavCueTable(reference),b=readWavCueTable(target);
 const {rate,channels}=a.audio;
 if(rate!==b.audio.rate||channels!==b.audio.channels||rate<8000||rate>48000||a.total>30*rate||b.total>30*rate)
  throw Error('Use matching PCM16 WAV files (sample rate and channels), 8–48 kHz and up to 30 seconds each.');
 const named=(x:typeof a)=>{
  const result=new Map<string,number[]>();
  for(const marker of x.markers){const name=x.labels.get(marker.id);if(!name)continue;const frames=result.get(name)??[];frames.push(marker.frame);result.set(name,frames);}
  return result;
 };
 const x=named(a),y=named(b);
 const common=[...x].filter(([key,frames])=>frames.length===1&&y.get(key)?.length===1).map(([key])=>key);
 const chosen=label|| (common.length===1?common[0]:'');
 if(!chosen||!common.includes(chosen))throw Error('Choose a cue label appearing exactly once in each WAV, or leave it blank if there is only one unique shared label.');
 const anchor=x.get(chosen)![0],offset=anchor-y.get(chosen)![0];
 const srcFrom=Math.max(0,-offset),dstFrom=Math.max(0,offset),copied=Math.min(a.total-dstFrom,b.total-srcFrom);
 const samples=new Int16Array(a.total*channels);
 samples.set(b.audio.samples.subarray(srcFrom*channels,(srcFrom+copied)*channels),dstFrom*channels);
 return {audio:{rate,channels,samples},anchor,offset,trimmed:b.total-copied,padded:a.total-copied};
}

const MAX_TIME=86400000;
function time(input:string){
 if(!/^\d{1,8}$/.test(input)||Number(input)>MAX_TIME)throw Error('Timestamps must be whole milliseconds within one day.');
 return Number(input);
}
function timestamp(ms:number){
 return [Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':')+'.'+String(ms%1000).padStart(3,'0');
}
const escapeWord=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function timedWordsVtt(csv:string){
 if(csv.length>512*1024||new TextEncoder().encode(csv).length>512*1024)throw Error('Use a UTF-8 CSV up to 512 KiB.');
 const {headers,rows}=parseReconcileCsv(csv);
 if(headers.join(',')!=='cue,start_ms,end_ms,word_ms,word'||!rows.length||rows.length>3000)
  throw Error('Use cue,start_ms,end_ms,word_ms,word and 1–3,000 word rows.');
 const cues:string[]=[],seen=new Set<string>();
 let active='',start=0,end=0,last=0,words:string[]=[],total=0;
 const flush=()=>{if(words.length)cues.push(timestamp(start)+' --> '+timestamp(end)+'\n'+words.join(' '));words=[];};
 for(const [id,s,e,t,word] of rows){
  if(!/^[A-Za-z0-9_-]{1,32}$/.test(id)||!word||word.length>100||word.trim()!==word||/[\s\p{Cc}\p{Cs}\u2028\u2029]/u.test(word))
   throw Error('Use a short cue ID and one nonblank word token with no spaces or control characters per row.');
  const a=time(s),b=time(e),at=time(t);
  if(id!==active){
   const previousEnd=end;
   flush();
   if(seen.has(id)||seen.size>=500||a<previousEnd||b<=a||at!==a)
    throw Error('Keep all rows for each cue together, without overlapping cues, and start its first word at the cue start.');
   active=id;seen.add(id);start=a;end=b;last=a;
   words.push(escapeWord(word));
  }else{
   if(a!==start||b!==end||at<=last||at>=end||words.length>=60)
    throw Error('Repeat the cue bounds on every row; later word times must increase strictly inside the cue. Use at most 60 words per cue.');
   last=at;words.push('<'+timestamp(at)+'>'+escapeWord(word));total++;
  }
 }
 flush();
 return {text:'WEBVTT\n\n'+cues.join('\n\n')+'\n',cues:cues.length,words:rows.length,tags:total};
}

const notes=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
export function estimateWavPitch(audio:WavAudio){
 const {channels,rate,samples}=audio;
 if(channels!==1||!Number.isInteger(rate)||rate<8000||rate>48000||samples.length<rate/2||samples.length>4*rate)
  throw Error('Choose 0.5–4 seconds of mono PCM16 WAV at 8–48 kHz.');
 // Average nearby frames to reduce the analysis data to about 8–12 kHz.
 const stride=Math.max(1,Math.round(rate/10000)),hzRate=rate/stride,length=Math.floor(samples.length/stride),signal=new Float64Array(length);
 for(let i=0;i<length;i++){let s=0;for(let j=0;j<stride;j++)s+=samples[i*stride+j];signal[i]=s/stride/32768;}
 const minLag=2,maxLag=Math.ceil(hzRate/75),window=Math.floor(.16*hzRate);
 const estimates:number[]=[],periodicity:number[]=[];
 for(const fraction of [.23,.50,.77]){
  const offset=Math.min(length-window-maxLag-1,Math.max(0,Math.round(length*fraction-window/2)));
  let mean=0,energy=0;
  for(let i=0;i<window;i++)mean+=signal[offset+i];
  mean/=window;
  for(let i=0;i<window;i++)energy+=(signal[offset+i]-mean)**2;
  if(Math.sqrt(energy/window)<.008)throw Error('The selected sound is too quiet or has silent sections. Use one sustained note.');
  const cmnd=new Float64Array(maxLag+1),difference=new Float64Array(maxLag+1);let cumulative=0;
  for(let lag=1;lag<=maxLag;lag++){
   let v=0;
   for(let i=0;i<window;i++)v+=(signal[offset+i]-signal[offset+i+lag])**2;
   difference[lag]=v;cumulative+=v;cmnd[lag]=cumulative?v*lag/cumulative:1;
  }
  let best=0;
  for(let lag=minLag;lag<maxLag;lag++){
   if(cmnd[lag]<.13&&cmnd[lag]<=cmnd[lag+1]&&cmnd[lag]<cmnd[lag-1]){best=lag;break;}
  }
  if(!best)throw Error('No consistently periodic note found. Try a clean recording of a single sustained note.');
  const previous=difference[best-1],center=difference[best],next=difference[best+1];
  const curvature=previous-2*center+next;
  const lag=best+(curvature>0?Math.max(-.5,Math.min(.5,(previous-next)/(2*curvature))):0);
  const hz=hzRate/lag;
  if(hz<79.5||hz>1001)throw Error('Use a fundamental near 80–1,000 Hz.');
  estimates.push(hz);periodicity.push(1-cmnd[best]);
 }
 const low=Math.min(...estimates),high=Math.max(...estimates);
 if(high/low>2**(30/1200))throw Error('Pitch varies across the clip. Select a stable, single sustained note.');
 const hz=estimates.sort((a,b)=>a-b)[1],midi=69+12*Math.log2(hz/440),nearest=Math.round(midi);
 return {frequencyHz:Number(hz.toFixed(2)),note:notes[nearest%12]+(Math.floor(nearest/12)-1),centsFromNearest:Math.round((midi-nearest)*100),referenceA4Hz:440,minimumPeriodicity:Number(Math.min(...periodicity).toFixed(3))};
}
