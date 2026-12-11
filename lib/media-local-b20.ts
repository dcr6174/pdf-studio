import {decodeWav,type WavAudio} from './wav-audio.ts';
type Cue={id?:string;start:number;end:number;text:string;positionTail?:string};
export function auditWindowPolarity({rate,channels,samples}:WavAudio,windowFrames:number){
 if(channels!==2)throw Error('Choose stereo PCM16 WAV.');
 if(!Number.isInteger(windowFrames)||windowFrames<2||windowFrames>1048576)throw Error('Use 2 to 1,048,576 frames per window.');
 const frames=samples.length/2;
 if(Math.ceil(frames/windowFrames)>2048)throw Error('Use a larger window to keep the report within 2,048 rows.');
 const windows=[];
 let negative=0,undefinedCount=0;
 for(let startFrame=0;startFrame<frames;startFrame+=windowFrames){
  const endFrameExclusive=Math.min(frames,startFrame+windowFrames),count=endFrameExclusive-startFrame;
  let left=0,right=0;
  for(let i=startFrame;i<endFrameExclusive;i++){left+=samples[2*i];right+=samples[2*i+1];}
  left/=count;right/=count;
  let ll=0,rr=0,lr=0;
  for(let i=startFrame;i<endFrameExclusive;i++){
   const l=samples[2*i]-left,r=samples[2*i+1]-right;
   ll+=l*l;rr+=r*r;lr+=l*r;
  }
  const signedCorrelation=ll&&rr?Math.max(-1,Math.min(1,lr/Math.sqrt(ll*rr))):null;
  const correlation=signedCorrelation===null?null:Math.round(signedCorrelation*1000)/1000||0;
  if(correlation===null)undefinedCount++;else if(correlation<0)negative++;
  windows.push({startFrame,endFrameExclusive,correlation});
 }
 return {rateHz:rate,frames,windowFrames,negative,undefinedCount,windows};
}
export async function reportWindowPolarity(file:File,windowFrames:number){
 const report=auditWindowPolarity(decodeWav(await file.arrayBuffer()),windowFrames);
 return {summary:report.windows.length+' window(s) · '+report.negative+' negative · '+report.undefinedCount+' no correlation. This measures centered sample correlation, not guaranteed cancellation.',filename:'pdf-studio-wav-window-polarity-audit.json',download:new Blob([JSON.stringify(report,null,2)+'\n'],{type:'application/json'})};
}
export function dropSoundOnly<C extends Cue>(cues:readonly C[]){
 const rows=cues.filter(cue=>!(/^(?:\[[^\[\]\r\n]+\]|\([^()\r\n]+\))$/.test(cue.text.trim())&&cue.text.trim().slice(1,-1).trim()&&!/[<>]/.test(cue.text)));
 if(!rows.length)throw Error('Every cue matches this rule. No empty subtitle file was made.');
 return {rows,removed:cues.length-rows.length};
}
export function srtToLrc(cues:readonly Cue[]){
 let previousEnd=-1,previousTick=-1;
 const rows=cues.map((cue,i)=>{
  if(cue.start<previousEnd)throw Error('Cue row '+(i+1)+' overlaps or is out of order. Use a chronological, non-overlapping track.');
  const text=cue.text.trim(),tick=Math.floor(cue.start/10);
  if(tick===previousTick)throw Error('Two cues share one centisecond timestamp. Separate their starts before conversion.');
  if(cue.positionTail||/[\r\n]/.test(cue.text)||/^[\[\]]|<\/?[a-zA-Z]/.test(text))throw Error('Cue row '+(i+1)+' needs one unstyled line, without position settings or a leading bracket.');
  if(tick>=600000)throw Error('Use start times under 100 minutes.');
  previousEnd=cue.end;previousTick=tick;
  const pad=(n:number)=>String(n).padStart(2,'0');
  return '['+pad(Math.floor(tick/6000))+':'+pad(Math.floor(tick/100)%60)+'.'+pad(tick%100)+']'+text;
 });
 return rows.join('\n')+'\n';
}
