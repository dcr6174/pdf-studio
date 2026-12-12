import {parseReconcileCsv} from './csv-key-reconcile.ts';
import type {WavAudio} from './wav-audio.ts';

const DAY_MS=86_400_000;
const CHAPTER_LIMIT=128*1024;
export function makeChapterMetadata(source:string){
 if(source.length>CHAPTER_LIMIT||new TextEncoder().encode(source).length>CHAPTER_LIMIT)
  throw Error('Choose a UTF-8 chapter CSV up to 128 KiB.');
 const {headers,rows}=parseReconcileCsv(source);
 if(headers.join(',')!=='start_ms,end_ms,title'||!rows.length||rows.length>500)
  throw Error('Use these columns in order: start_ms,end_ms,title. Include 1–500 chapter rows.');
 let previousEnd=0;
 const output=[';FFMETADATA1'];
 for(const [index,[a,b,title]] of rows.entries()){
  const start=Number(a),end=Number(b);
  if(!/^\d{1,8}$/u.test(a)||!/^\d{1,8}$/u.test(b)||start<previousEnd||end<=start||end>DAY_MS)
   throw Error('Chapter row '+(index+2)+' needs an increasing end time within one day and must not overlap earlier chapters.');
  if(!title.trim()||[...title].length>200||/[\p{Cc}\p{Cs}\u2028\u2029]/u.test(title))
   throw Error('Chapter row '+(index+2)+' needs a one-line title with at most 200 characters.');
  output.push('[CHAPTER]','TIMEBASE=1/1000','START='+start,'END='+end,'title='+title.replace(/[=;#\\]/gu,'\\$&'));
  previousEnd=end;
 }
 return {text:output.join('\n')+'\n',count:rows.length,lastEndMs:previousEnd};
}

/** Bounded integer lag search. Positive lag means the right-channel signal arrives later. */
export function stereoDelayReport(audio:WavAudio,startMs:number,rangeMs:number){
 const {samples,rate,channels}=audio;
 if(channels!==2||rate<8000||rate>48000)throw Error('Choose a stereo PCM16 WAV from 8 to 48 kHz.');
 if(!Number.isInteger(startMs)||startMs<0||startMs>60_000||!Number.isInteger(rangeMs)||rangeMs<1||rangeMs>20)
  throw Error('Enter a whole start from 0 to 60,000 ms and a delay range from 1 to 20 ms.');
 const start=Math.round(startMs*rate/1000),radius=Math.round(rangeMs*rate/1000),window=Math.round(.25*rate);
 if(start<radius||start+window+radius>samples.length/2)
  throw Error('Choose a 250 ms window with the delay range available before and after it.');
 const stride=Math.max(1,Math.floor(window/1536)),count=Math.ceil(window/stride);
 let leftSum=0,leftSquares=0;
 for(let i=0;i<window;i+=stride){const l=samples[2*(start+i)];leftSum+=l;leftSquares+=l*l;}
 const leftVar=leftSquares-leftSum*leftSum/count;
 const scores=new Float64Array(2*radius+1);
 let bestLag=0,best=0;
 if(leftVar>=64*count) for(let lag=-radius;lag<=radius;lag++){
  let rightSum=0,rightSquares=0,products=0;
  for(let i=0;i<window;i+=stride){
   const offset=2*(start+i),l=samples[offset],r=samples[offset+2*lag+1];
   products+=l*r;rightSum+=r;rightSquares+=r*r;
  }
  const rightVar=rightSquares-rightSum*rightSum/count;
  const score=rightVar>=64*count?Math.max(-1,Math.min(1,(products-leftSum*rightSum/count)/Math.sqrt(leftVar*rightVar))):0;
  scores[lag+radius]=score;
  if(Math.abs(score)>Math.abs(best)){best=score;bestLag=lag;}
 }
 let other=0;
 for(let lag=-radius;lag<=radius;lag++)if(Math.abs(lag-bestLag)>Math.max(2,Math.round(rate/2000)))
  other=Math.max(other,Math.abs(scores[lag+radius]));
 const reason=Math.abs(best)<.7?'Insufficient shared signal':Math.abs(bestLag)===radius?'Best match at search edge':Math.abs(best)-other<.08?'Competing correlation peaks':null;
 return {startMs,windowMs:250,searchRangeMs:rangeMs,rateHz:rate,comparedPoints:count,
  lagFrames:reason?null:bestLag,delayMs:reason?null:Math.round(bestLag*1e6/rate)/1000,
  laterChannel:reason?null:bestLag===0?'Neither':bestLag>0?'Right':'Left',
  correlation:reason?null:Math.round(best*1e6)/1e6,polarity:reason?null:best<0?'Inverted':'Same',reason};
}
