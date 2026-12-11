import {decodeWav,encodeWav,type WavAudio} from './wav-audio.ts';

const limit=4*1024*1024;
async function pcm(file:File){
 if(file.size>limit)throw Error('Choose a PCM16 WAV up to 4 MiB.');
 return decodeWav(await file.arrayBuffer());
}
const wav=(audio:WavAudio,summary:string,filename:string)=>({summary,filename,download:new Blob([encodeWav(audio)],{type:'audio/wav'})});

export function punchIn(base:WavAudio,take:WavAudio,frame:number){
 if(base.rate!==take.rate||base.channels!==take.channels)throw Error('Both WAVs must have the same sample rate and channel count.');
 const start=frame*base.channels;
 if(!Number.isSafeInteger(frame)||frame<0||start>base.samples.length-take.samples.length)throw Error('The full replacement take must fit inside the base WAV.');
 const samples=base.samples.slice();
 samples.set(take.samples,start);
 return {...base,samples};
}
export async function replaceTake(baseFile:File,takeFile:File,frame:number){
 const [base,take]=await Promise.all([pcm(baseFile),pcm(takeFile)]);
 const corrected=punchIn(base,take,frame);
 const length=take.samples.length/take.channels;
 return wav(corrected,'Replaced '+length+' frame(s), from '+frame+' through '+(frame+length-1)+'. All other samples and the original duration are unchanged. Container metadata is not copied.','pdf-studio-punch-in.wav');
}

export function quantizeSamples(source:WavAudio,bits:number){
 if(!Number.isInteger(bits)||bits<2||bits>15)throw Error('Choose an integer target from 2 to 15 bits.');
 const step=2**(16-bits);
 const samples=new Int16Array(source.samples.length);
 let changed=0,edge=0;
 for(let i=0;i<samples.length;i++){
  const nearest=Math.round(source.samples[i]/step)*step;
  const value=Math.min(32768-step,nearest);
  samples[i]=value;
  if(value!==source.samples[i])changed++;
  if(value!==nearest)edge++;
 }
 return {audio:{...source,samples},changed,edge,step};
}
export async function auditionQuantized(file:File,bits:number){
 const {audio,changed,edge,step}=quantizeSamples(await pcm(file),bits);
 return wav(audio,bits+'-bit amplitude grid · '+step+' PCM units per step · '+changed+' sample(s) changed · '+edge+' rounded value(s) limited at the positive edge. Output is PCM16 WAV, without dither or copied metadata.','pdf-studio-quantized.wav');
}

export function cueNumberIntegrity(cues:readonly {id?:string}[]){
 const counts=new Map<bigint,number[]>();
 const descendingPairs:{previousRow:number;currentRow:number;previousId:string;currentId:string}[]=[];
 let previous:bigint|null=null;
 cues.forEach(({id},i)=>{
  if(!id||!/^[0-9]{1,16}$/.test(id))throw Error('Use cue numbers of 1 to 16 decimal digits.');
  const n=BigInt(id),row=i+1,locations=counts.get(n);
  if(locations)locations.push(row);else counts.set(n,[row]);
  if(previous!==null&&n<previous)descendingPairs.push({previousRow:row-1,currentRow:row,previousId:String(previous),currentId:String(n)});
  previous=n;
 });
 const one=BigInt(1);
 const sorted=[...counts.keys()].sort((a,b)=>a<b?-1:a>b?1:0);
 const duplicates:{id:string;rows:number[]}[]=[];
 const missingRanges:{firstId:string;lastId:string;count:string}[]=[];
 for(let i=0;i<sorted.length;i++){
  const n=sorted[i],rows=counts.get(n)!;
  if(rows.length>1)duplicates.push({id:String(n),rows});
  if(i&&n-sorted[i-1]>one)missingRanges.push({firstId:String(sorted[i-1]+one),lastId:String(n-one),count:String(n-sorted[i-1]-one)});
 }
 return {cueCount:cues.length,uniqueCount:counts.size,duplicates,descendingPairs,missingRanges};
}
