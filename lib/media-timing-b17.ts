import {decodeWav,type WavAudio} from './wav-audio.ts';

const MAX_WAV=4*1024*1024;
const MAX_RUNS=2000;
type Run={channel:number;startFrame:number;endFrameExclusive:number;frameCount:number;sampleValue:number};
export function auditFlatlines({channels,rate,samples}:WavAudio,minimum:number){
 if(!Number.isInteger(minimum)||minimum<2||minimum>100000)throw Error('Use a minimum of 2 to 100,000 frames.');
 const frames=samples.length/channels,runs:Run[]=[];
 let totalRuns=0;
 for(let c=0;c<channels;c++){
  let start=0;
  for(let i=1;i<=frames;i++){
   if(i<frames&&samples[i*channels+c]===samples[start*channels+c])continue;
   const frameCount=i-start,sampleValue=samples[start*channels+c];
   if(sampleValue!==0&&frameCount>=minimum){
    totalRuns++;
    if(runs.length<MAX_RUNS)runs.push({channel:c+1,startFrame:start,endFrameExclusive:i,frameCount,sampleValue});
   }
   start=i;
  }
 }
 return {rateHz:rate,channels,frames,minimumFrames:minimum,totalRuns,omittedRuns:totalRuns-runs.length,runs};
}

export async function reportFlatlines(file:File,minimum:number){
 if(file.size>MAX_WAV)throw Error('Choose a PCM16 WAV up to 4 MiB.');
 const report=auditFlatlines(decodeWav(await file.arrayBuffer()),minimum);
 const body=JSON.stringify(report,null,2)+'\n';
 return {
  summary:report.totalRuns+' qualifying nonzero run(s) across '+report.channels+' channel(s). '+(report.omittedRuns?report.omittedRuns+' omitted from detailed rows. ':'')+'Exact repeats are review clues, not proof of a recording fault.',
  filename:'pdf-studio-wav-flatline-audit.json',
  download:new Blob([body],{type:'application/json'}),
 };
}

type Cue={start:number;end:number;text:string};
export function snapSrtGrid<C extends Cue>(cues:readonly C[],fps:number){
 if(![24,25,30,50,60].includes(fps))throw Error('Choose a supported whole-number frame rate.');
 // Stay below 10,000 hours, the numbered SRT parser's upper boundary.
 const lastFrame=36000000*fps-1;
 const snap=(ms:number)=>Math.round(Math.min(lastFrame,Math.round(ms*fps/1000))*1000/fps);
 let changed=0,preservedShort=0;
 const rows=cues.map(cue=>{
  const start=snap(cue.start),end=snap(cue.end);
  if(end<=start){preservedShort++;return cue;}
  if(cue.start!==start||cue.end!==end)changed++;
  return {...cue,start,end};
 });
 return {rows,changed,preservedShort};
}

export function dropDuplicateSrtCues<C extends Cue>(cues:readonly C[]){
 const seen=new Set<string>();
 const rows=cues.filter(({start,end,text})=>{
  const key=JSON.stringify([start,end,text]);
  if(seen.has(key))return false;
  seen.add(key);return true;
 });
 return {rows,removed:cues.length-rows.length};
}
