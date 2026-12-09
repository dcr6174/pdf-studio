export const WAVEFORM_COLUMNS=960;
export const MAX_WAVEFORM_FRAMES=10_000_000;
export type WaveBand={min:number;max:number};
export function makeWaveBands(samples:Float32Array,columns=WAVEFORM_COLUMNS):WaveBand[]{
 if(!Number.isInteger(columns)||columns<1||columns>4096||!samples.length||samples.length>MAX_WAVEFORM_FRAMES)throw Error('This audio is too large or empty.');
 return Array.from({length:Math.min(columns,samples.length)},(_,i)=>{
  const blocks=Math.min(columns,samples.length);
  const start=Math.floor(i*samples.length/blocks),end=Math.floor((i+1)*samples.length/blocks);
  let min=1,max=-1;
  for(let at=start;at<end;at++){
   const value=Number.isFinite(samples[at])?Math.min(1,Math.max(-1,samples[at])):0;
   min=Math.min(min,value);max=Math.max(max,value);
  }
  return {min,max};
 });
}
