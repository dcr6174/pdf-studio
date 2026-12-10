import {decodeWav} from './wav-audio';
import {auditStereoWav,maxStereoAuditBytes} from './wav-stereo-audit';
self.onmessage=({data}:MessageEvent<ArrayBuffer>)=>{
 try{
  if(data.byteLength>maxStereoAuditBytes)throw Error('Choose a stereo WAV of 16 MiB or smaller.');
  self.postMessage({report:auditStereoWav(decodeWav(data))});
 }catch(error){self.postMessage({error:error instanceof Error?error.message:'Could not inspect WAV.'});}
};
