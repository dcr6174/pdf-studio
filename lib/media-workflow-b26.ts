import {decodeWav,encodeWav,type WavAudio} from './wav-audio.ts';

function integer(n:number,min:number,max:number,label:string){
 if(!Number.isInteger(n)||n<min||n>max)throw Error(label+': enter a whole number from '+min+' to '+max+'.');
 return n;
}
export function shortenWavPauses(source:WavAudio,threshold:number,minMs:number,keepMs:number){
 integer(threshold,0,8192,'Quiet threshold');integer(minMs,1,60000,'Minimum pause');integer(keepMs,0,60000,'Keep duration');
 if(keepMs>=minMs)throw Error('Keep duration must be shorter than the minimum pause.');
 const {rate,channels,samples}=source,frames=samples.length/channels;
 const minimum=Math.ceil(minMs*rate/1000),keep=Math.floor(keepMs*rate/1000);
 function visit(callback:(from:number,to:number)=>void){
  let start=-1;
  for(let i=0;i<=frames;i++){
   const quiet=i<frames&&Math.abs(samples[i*channels])<=threshold&&(channels===1||Math.abs(samples[i*channels+1])<=threshold);
   if(quiet&&start<0)start=i;
   if(!quiet&&start>=0){
    if(start>0&&i<frames&&i-start>=minimum){
     const left=Math.ceil(keep/2),right=keep-left;callback(start+left,i-right);
    }
    start=-1;
   }
  }
 }
 let removed=0,pauses=0;
 visit((a,b)=>{removed+=b-a;pauses++;});
 const output=new Int16Array((frames-removed)*channels);
 let read=0,write=0;
 visit((a,b)=>{output.set(samples.subarray(read,a*channels),write);write+=a*channels-read;read=b*channels;});
 output.set(samples.subarray(read),write);
 return {audio:{rate,channels,samples:output},removed,pauses,keptFrames:keep};
}
export async function shortenWavPauseFile(file:File,threshold:number,minMs:number,keepMs:number){
 const result=shortenWavPauses(decodeWav(await file.arrayBuffer()),threshold,minMs,keepMs);
 return {summary:result.pauses+' internal pause(s) shortened · '+result.removed+' frames removed · '+(result.audio.samples.length/result.audio.channels)+' output frames. Edge silence and retained samples are unchanged.',download:new Blob([encodeWav(result.audio)],{type:'audio/wav'}),filename:'pdf-studio-wav-shorten-pauses.wav'};
}
type Caption={start:number;end:number;text:string;settings:boolean};
export function stackBilingualCaptions(top:readonly Caption[],bottom:readonly Caption[]){
 if(!top.length||top.length!==bottom.length)throw Error('Choose tracks with the same nonzero number of cues and exactly matching timings.');
 let prior=-1;
 return top.map((a,i)=>{
  const b=bottom[i];
  if(a.start!==b.start||a.end!==b.end||a.start<prior)throw Error('Cue row '+(i+1)+' needs the same start and end in both tracks, in non-overlapping order.');
  if(a.settings||b.settings||/<\/?[a-z][^>\n]*>/i.test(a.text+'\n'+b.text))throw Error('Cue row '+(i+1)+' needs plain captions, without inline styles or position settings.');
  prior=a.end;
  return {start:a.start,end:a.end,text:a.text+'\n'+b.text};
 });
}
