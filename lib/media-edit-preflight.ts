import {decodeWav,type WavAudio} from './wav-audio.ts';

async function readPcm(file:File){
 if(file.size>4*1024*1024)throw Error('Choose a PCM16 WAV of 4 MiB or smaller.');
 return decodeWav(await file.arrayBuffer());
}

const json=(summary:string,value:unknown,filename:string)=>({summary,download:new Blob([JSON.stringify(value,null,2)+'\n'],{type:'application/json'}),filename});
function integer(n:number,min:number,max:number,name:string){
 if(!Number.isSafeInteger(n)||n<min||n>max)throw Error(name+' must be an integer from '+min+' to '+max+'.');
}

export function measureOnsets({rate,channels,samples}:WavAudio,threshold:number,sustain:number){
 integer(threshold,1,32768,'Sample threshold');
 integer(sustain,1,10000,'Consecutive frame count');
 const frames=samples.length/channels;
 const labels=channels===1?['Mono']:['Left','Right'];
 const found=labels.map((channel,c)=>{
  let count=0;
  for(let frame=0;frame<frames;frame++){
   count=Math.abs(samples[frame*channels+c])>=threshold?count+1:0;
   if(count===sustain){const firstFrame=frame-sustain+1;return {channel,firstFrame,seconds:firstFrame/rate};}
  }
  return {channel,firstFrame:null,seconds:null};
 });
 const left=found[0].firstFrame,right=found[1]?.firstFrame;
 const rightMinusLeftFrames=left!==null&&typeof right==='number'?right-left:null;
 return {sampleRate:rate,sourceFrames:frames,thresholdPcmUnits:threshold,sustainFrames:sustain,found,rightMinusLeftFrames};
}

export async function auditWavOnsets(file:File,threshold:number,sustain:number){
 const report=measureOnsets(await readPcm(file),threshold,sustain);
 const rows=report.found.map(x=>x.channel+': '+(x.firstFrame===null?'no qualifying run':'frame '+x.firstFrame+' ('+x.seconds.toFixed(6)+' s)'));
 const difference=report.rightMinusLeftFrames===null?'':'\nRight minus left: '+report.rightMinusLeftFrames+' frames.';
 return json(rows.join('\n')+difference+'\nThreshold crossings do not prove that channels are out of sync.',report,'pdf-studio-wav-onset-audit.json');
}

export function measureNearestCut({rate,channels,samples}:WavAudio,selected:string,target:number,radius:number){
 const frames=samples.length/channels;
 if(frames<2)throw Error('Use a WAV with at least two audio frames.');
 integer(target,1,frames-1,'Target cut before frame');
 integer(radius,1,50000,'Search radius');
 if(selected!=='First'&&selected!=='Second')throw Error('Select the first or second channel.');
 const c=selected==='Second'?1:0;
 if(c>=channels)throw Error('The second channel requires a stereo WAV.');
 const get=(frame:number)=>samples[frame*channels+c];
 const start=Math.max(1,target-radius),end=Math.min(frames-1,target+radius);
 let nearest:{beforeFrame:number;seconds:number;distanceFrames:number;kind:'sign-change'|'touches-zero'}|null=null;
 for(let frame=start;frame<=end;frame++){
  const a=get(frame-1),b=get(frame);
  if(a===0&&b===0)continue;
  const signChange=a<0&&b>0||a>0&&b<0;
  if(!signChange&&a!==0&&b!==0)continue;
  const distanceFrames=Math.abs(frame-target);
  if(!nearest||distanceFrames<nearest.distanceFrames){
   nearest={beforeFrame:frame,seconds:frame/rate,distanceFrames,kind:signChange?'sign-change':'touches-zero'};
  }
 }
 return {sampleRate:rate,sourceFrames:frames,channel:channels===1?'Mono':c===0?'Left':'Right',targetBeforeFrame:target,searchedBeforeFrames:[start,end],nearest};
}

export async function locateWavCut(file:File,selected:string,target:number,radius:number){
 const report=measureNearestCut(await readPcm(file),selected,target,radius);
 const match=report.nearest;
 const summary=match?'Nearest candidate: cut before frame '+match.beforeFrame+' ('+match.distanceFrames+' frames from target, '+(match.kind==='sign-change'?'sign change':'touches zero')+').':'No sign change or zero edge within the selected window.';
 return json(report.channel+' · '+summary+'\nCheck both channels and listen in your editor; no waveform is edited.',report,'pdf-studio-wav-zero-cut.json');
}

type Cue={id?:string;start:number;end:number};
export function buildCueIndex(cues:Cue[]){
 const header='file_order,cue_id,start_ms,end_ms,duration_ms,gap_after_previous_ms';
 const lines=cues.map(({id,start,end},index)=>{
  if(!id||!/^[0-9]{1,16}$/.test(id))throw Error('Cue IDs must contain 1 to 16 decimal digits.');
  return [index+1,id,start,end,end-start,index?start-cues[index-1].end:''].join(',');
 });
 return [header,...lines].join('\r\n')+'\r\n';
}
