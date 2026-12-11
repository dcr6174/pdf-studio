import {decodeWav,type WavAudio} from './wav-audio.ts';

type Cue={id?:string;start:number;end:number;text:string;positionTail?:string};
const cueId=(cue:Cue)=>cue.id&&cue.id.length<=32?cue.id:null;
export function auditSampleJumps({rate,channels,samples}:WavAudio,minDelta:number){
 if(!Number.isInteger(minDelta)||minDelta<1||minDelta>65535)throw Error('Use a minimum change of 1 to 65,535 PCM units.');
 const frames=samples.length/channels;
 const rows:{channel:number;frame:number;absoluteDelta:number}[]=[];
 let matches=0;
 for(let frame=1;frame<frames;frame++){
  for(let c=0;c<channels;c++){
   const absoluteDelta=Math.abs(samples[frame*channels+c]-samples[(frame-1)*channels+c]);
   if(absoluteDelta<minDelta)continue;
   matches++;
   if(rows.length<2000)rows.push({channel:c+1,frame,absoluteDelta});
  }
 }
 return {rateHz:rate,channels,frames,minimumDelta:minDelta,matches,omitted:matches-rows.length,rows};
}
export async function reportSampleJumps(file:File,minDelta:number){
 const r=auditSampleJumps(decodeWav(await file.arrayBuffer()),minDelta);
 return {summary:r.matches+' adjacent-sample change(s) at or above your threshold. '+(r.omitted?r.omitted+' omitted from detail. ':'')+'Abrupt changes can be intentional; listen before editing.',filename:'pdf-studio-wav-sample-jump-audit.json',download:new Blob([JSON.stringify(r,null,2)+'\n'],{type:'application/json'})};
}
export function shiftFromRow<C extends Cue>(cues:readonly C[],firstRow:number,offsetMs:number){
 if(!Number.isInteger(firstRow)||firstRow<1||firstRow>cues.length)throw Error('Choose an existing first affected source row.');
 if(!Number.isInteger(offsetMs)||!offsetMs||Math.abs(offsetMs)>3600000)throw Error('Choose a nonzero whole offset within ±3,600,000 ms.');
 const moved=cues.map((cue,i)=>{
  if(i<firstRow-1)return cue;
  const start=cue.start+offsetMs,end=cue.end+offsetMs;
  if(start<0||end>=36000000000)throw Error('The shift puts a cue beyond the supported timeline.');
  return {...cue,start,end};
 });
 if(firstRow>1&&moved[firstRow-1].start<moved[firstRow-2].start)throw Error('The first shifted cue would start before the preceding row.');
 return moved;
}
export function auditInlineStyles(cues:readonly Cue[]){
 const flagged=cues.flatMap((cue,i)=>{
  const stack:string[]=[];
  let unexpectedClosing=0,unsupported=0;
  // Match only tag-like sequences; a plain mathematical "<" is not a tag.
  for(const m of cue.text.matchAll(/<\/?[A-Za-z][^<>\r\n]*(?:>|(?=<|\r|\n|$))/g)){
   const tag=/^<(\/?)([biu])>$/i.exec(m[0]);
   if(!tag){unsupported++;continue;}
   const name=tag[2].toLowerCase();
   if(!tag[1])stack.push(name);
   else if(stack.at(-1)===name)stack.pop();
   else unexpectedClosing++;
  }
  return unexpectedClosing||stack.length||unsupported?[{row:i+1,cueId:cueId(cue),unexpectedClosing,unclosed:stack.length,unsupported}]:[];
 });
 return {cueCount:cues.length,flaggedCount:flagged.length,flagged};
}
