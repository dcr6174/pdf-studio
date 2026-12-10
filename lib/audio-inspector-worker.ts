import {inspectAudio} from './audio-inspector';
self.onmessage=({data}:MessageEvent<ArrayBuffer>)=>{
  try{self.postMessage({report:inspectAudio(new Uint8Array(data))});}
  catch(error){self.postMessage({error:error instanceof Error?error.message:'Could not inspect this audio.'});}
};
