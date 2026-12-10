import {decodeWav} from './wav-audio';
import {auditWavQuiet,quietAuditMaxBytes} from './wav-quiet-audit';
self.onmessage=({data}:MessageEvent<{bytes:ArrayBuffer;thresholdDbfs:number;minimumMs:number}>)=>{
 try{
  if(data.bytes.byteLength>quietAuditMaxBytes)throw Error('Choose a WAV of 16 MiB or smaller.');
  self.postMessage({report:auditWavQuiet(decodeWav(data.bytes),data.thresholdDbfs,data.minimumMs)});
 }catch(error){self.postMessage({error:error instanceof Error?error.message:'Could not check the WAV.'});}
};
