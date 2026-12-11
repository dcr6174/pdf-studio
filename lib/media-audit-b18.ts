import {decodeWav,type WavAudio} from './wav-audio.ts';

type Cue={id?:string;start:number;end:number;positionTail?:string};
const cueId=(cue:Cue)=>cue.id&&cue.id.length<=32?cue.id:null;
export function pcmValueHistogram({rate,channels,samples}:WavAudio,bins:number){
 if(![16,64,256].includes(bins))throw Error('Choose 16, 64 or 256 bins.');
 const binWidth=65536/bins;
 const counts=Array.from({length:channels},()=>Array<number>(bins).fill(0));
 for(let i=0;i<samples.length;i++)counts[i%channels][Math.floor((samples[i]+32768)/binWidth)]++;
 return {rateHz:rate,channels,frames:samples.length/channels,binsPerChannel:bins,rows:counts.flatMap((row,c)=>row.map((count,index)=>({channel:c+1,minimumInclusive:-32768+index*binWidth,maximumInclusive:-32769+(index+1)*binWidth,count})))};
}
export async function reportPcmHistogram(file:File,bins:number){
 const histogram=pcmValueHistogram(decodeWav(await file.arrayBuffer()),bins);
 return {summary:histogram.frames+' frames across '+histogram.channels+' channel(s). Download exact sample counts for '+bins+' signed PCM bins per channel.',filename:'pdf-studio-wav-pcm-value-histogram.json',download:new Blob([JSON.stringify(histogram,null,2)+'\n'],{type:'application/json'})};
}

export function auditCueDurations(cues:readonly Cue[],min:number,max:number){
 if(!Number.isInteger(min)||!Number.isInteger(max)||min<1||max>600000||min>max)throw Error('Use whole milliseconds with 1 ≤ minimum ≤ maximum ≤ 600,000.');
 let belowMinimum=0,aboveMaximum=0;
 const flagged=cues.flatMap((cue,index)=>{
  const durationMs=cue.end-cue.start;
  if(durationMs>=min&&durationMs<=max)return [];
  const finding=durationMs<min?'shorter':'longer';
  if(finding==='shorter')belowMinimum++;else aboveMaximum++;
  return [{row:index+1,cueId:cueId(cue),durationMs,finding}];
 });
 return {cueCount:cues.length,minimumMs:min,maximumMs:max,belowMinimum,aboveMaximum,flagged};
}
export function auditCuePositions(cues:readonly Cue[]){
 const counts={undeclared:0,recognized:0,unrecognized:0};
 const declared=cues.flatMap((cue,index)=>{
  const tail=cue.positionTail?.trim();
  if(!tail){counts.undeclared++;return [];}
  const parts=tail.split(/[ \t]+/,5),keys=['X1','X2','Y1','Y2'];
  const coordinates=new Map<string,number>();
  for(const part of parts){
   const match=/^(X1|X2|Y1|Y2):(\d{1,5})$/.exec(part);
   if(match)coordinates.set(match[1],Number(match[2]));
  }
  const rectangle=parts.length===4&&keys.every(key=>coordinates.has(key))?
   {x1:coordinates.get('X1')!,x2:coordinates.get('X2')!,y1:coordinates.get('Y1')!,y2:coordinates.get('Y2')!}:null;
  const position=rectangle&&rectangle.x1<=rectangle.x2&&rectangle.y1<=rectangle.y2?rectangle:null;
  const status=position?'recognized':'unrecognized';
  counts[status]++;
  return [{row:index+1,cueId:cueId(cue),status,position}];
 });
 return {cueCount:cues.length,...counts,declared};
}
