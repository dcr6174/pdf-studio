import {makeWaveBands,type WaveBand} from './audio-waveform';
type Reply={bands:WaveBand[][]}|{error:string};
const scope=self as unknown as {onmessage:((event:MessageEvent<Float32Array[]>)=>void)|null;postMessage:(reply:Reply)=>void};
scope.onmessage=({data})=>{
 try{
  if(!data.length||data.length>2)throw Error('Use mono or stereo audio.');
  scope.postMessage({bands:data.map(channel=>makeWaveBands(channel))});
 }catch(e){scope.postMessage({error:e instanceof Error?e.message:'The waveform could not be read.'});}
};
