import {decodeWav,encodeWav,type WavAudio} from './wav-audio.ts';

const LIMIT=4*1024*1024;
async function readWav(file:File){
 if(file.size>LIMIT)throw Error('Choose a PCM16 WAV up to 4 MiB.');
 return decodeWav(await file.arrayBuffer());
}
const exportWav=(audio:WavAudio,summary:string,filename:string)=>({summary,filename,download:new Blob([encodeWav(audio)],{type:'audio/wav'})});

/** Subtract a constant integer per channel. Clamp the correction, not individual samples. */
export function centerWav(source:WavAudio){
 const frames=source.samples.length/source.channels;
 const corrections=Array.from({length:source.channels},(_,channel)=>{
  let sum=0,min=32767,max=-32768;
  for(let i=channel;i<source.samples.length;i+=source.channels){
   const n=source.samples[i];sum+=n;min=Math.min(min,n);max=Math.max(max,n);
  }
  const desired=Math.round(sum/frames);
  const shift=Math.min(min+32768,Math.max(max-32767,desired));
  return {shift,limited:shift!==desired,before:sum/frames,after:sum/frames-shift};
 });
 const samples=source.samples.map((n,i)=>n-corrections[i%source.channels].shift);
 return {audio:{...source,samples},corrections};
}
export async function removeWavDc(file:File){
 const {audio,corrections}=centerWav(await readWav(file));
 const summary=corrections.map((c,i)=>(audio.channels===1?'Mono':i?'Right':'Left')+': subtracted '+c.shift+' PCM units; mean '+c.before.toFixed(2)+' → '+c.after.toFixed(2)+(c.limited?' (limited to avoid clipping)':'')+'.').join('\n');
 return exportWav(audio,summary+'\nRate, channels and duration preserved. Source metadata is not copied.','pdf-studio-centered.wav');
}

export function insertSilence(source:WavAudio,position:number,count:number){
 const length=source.samples.length/source.channels;
 if(!Number.isSafeInteger(position)||position<0||position>length)throw Error('Choose a position from frame 0 through '+length+' (the end).');
 if(!Number.isSafeInteger(count)||count<1||count>source.rate*30)throw Error('Add at least one frame and no more than 30 seconds.');
 const final=(length+count)*source.channels;
 if(44+final*2>LIMIT)throw Error('The edited WAV would exceed 4 MiB. Reduce the insert length.');
 const start=position*source.channels,samples=new Int16Array(final);
 samples.set(source.samples.subarray(0,start));
 samples.set(source.samples.subarray(start),start+count*source.channels);
 return {...source,samples};
}
export async function insertWavSilence(file:File,position:number,count:number){
 const audio=insertSilence(await readWav(file),position,count);
 return exportWav(audio,'Inserted '+count+' silent frame(s) before frame '+position+'. Existing audio after that point moved later without changing any source sample values. Rate and channels preserved; source metadata is not copied.','pdf-studio-silence-insert.wav');
}

export function sortSrtCues<C extends {start:number}>(source:readonly C[]){
 const sorted=source.map((cue,index)=>({cue,index})).sort((a,b)=>a.cue.start-b.cue.start||a.index-b.index);
 return {cues:sorted.map(row=>row.cue),moved:sorted.filter((row,i)=>i!==row.index).length};
}
