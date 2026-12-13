import {decodeWav} from './wav-audio.ts';

const invalid=/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u;
function vttMs(timestamp:string){
 const m=/^(?:(\d{2,6}):)?([0-5]\d):([0-5]\d)\.(\d{3})$/u.exec(timestamp);
 if(!m)throw Error('Use supported WebVTT cue timestamps with a period before milliseconds.');
 return ((Number(m[1]??0)*60+Number(m[2]))*60+Number(m[3]))*1000+Number(m[4]);
}

/** Remove standalone metadata blocks, not caption payload containing the word NOTE. */
export function removeVttNotes(source:string){
 if(new TextEncoder().encode(source).length>512*1024||invalid.test(source))throw Error('Choose a UTF-8 WebVTT up to 512 KiB without binary control characters.');
 if(!/^\uFEFF?WEBVTT/u.test(source))throw Error('The file must start with a WebVTT header and blank line.');
 const blocks:string[]=[];
 let pending:string[]=[];
 const finish=()=>{if(pending.length){if(blocks.length>=10001)throw Error('Use at most 10,000 WebVTT blocks.');blocks.push(pending.join('\n'));pending=[];}};
 for(const line of source.replace(/^\uFEFF/u,'').split(/\r\n?|\n/u)){
  if(/^[ \t]*$/u.test(line))finish();else pending.push(line);
 }
 finish();
 const header=blocks.shift()??'';
 if(!/^WEBVTT(?:[ \t][^\n]*)?$/u.test(header)||header.includes('-->'))throw Error('Use a one-line WebVTT header followed by a blank line.');
 if(blocks.length>10000)throw Error('Use at most 10,000 WebVTT blocks.');
 let removed=0,retained=0;
 const output=[header];
 for(const block of blocks){
  const lines=block.split('\n'),first=lines[0];
  if(/^NOTE(?:[ \t]|$)/u.test(first)){removed++;continue;}
  if(first==='STYLE'||first==='REGION'){
   if(retained||lines.length<2||block.includes('-->'))throw Error('Use STYLE and REGION blocks before the first cue, with supported declarations.');
   output.push(block);continue;
  }
  const hasTiming=first.includes('-->'),timing=lines[hasTiming?0:1];
  const match=/^([^ \t]+)[ \t]+-->[ \t]+([^ \t]+)(?:[ \t].*)?$/u.exec(timing??'');
  if(!match||lines.length<(hasTiming?2:3)||vttMs(match[2])<=vttMs(match[1]))throw Error('Check that each WebVTT cue has valid start/end times and text.');
  retained++;output.push(block);
 }
 return {text:output.join('\n\n')+(output.length===1?'\n\n':'\n'),removed,cues:retained};
}

export function auditExactPcmBlocks(input:ArrayBuffer,framesPerBlock:number){
 if(input.byteLength>8*1024*1024)throw Error('Choose a PCM16 WAV up to 8 MiB.');
 if(!Number.isSafeInteger(framesPerBlock)||framesPerBlock<8||framesPerBlock>48000)throw Error('Choose 8–48,000 whole frames per block.');
 const {channels,rate,samples}=decodeWav(input);
 const frames=samples.length/channels,complete=Math.floor(frames/framesPerBlock);
 if(!complete||complete>8192)throw Error('Choose a block size producing 1–8,192 complete blocks.');
 const words=framesPerBlock*channels,byKey=new Map<string,number>();
 const repeats:{firstFrame:number;repeatFrame:number}[]=[];
 let silent=0;
 for(let block=0;block<complete;block++){
  const start=block*words,stop=start+words;
  let key='',nonzero=false;
  for(let i=start;i<stop;i+=4096){
   const values=samples.subarray(i,Math.min(stop,i+4096));
   if(!nonzero&&values.some(x=>x!==0))nonzero=true;
   // Each signed sample maps bijectively to one 16-bit code unit. This isn't a probabilistic hash.
   key+=String.fromCharCode(...values);
  }
  if(!nonzero){silent++;continue;}
  const first=byKey.get(key),offset=block*framesPerBlock;
  if(first===undefined)byKey.set(key,offset);
  else repeats.push({firstFrame:first,repeatFrame:offset});
 }
 return {channels,rate,frames,framesPerBlock,completeBlocks:complete,silentBlocks:silent,ignoredTailFrames:frames%framesPerBlock,repeats};
}
