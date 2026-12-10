import {decodeWav} from './wav-audio';
import {auditWavPeaks,peakAuditMaxBytes} from './wav-peak-audit';
self.onmessage=({data}:MessageEvent<ArrayBuffer>)=>{
  try{
    if(data.byteLength>peakAuditMaxBytes)throw Error('Choose a supported PCM16 WAV up to 16 MiB.');
    self.postMessage({report:auditWavPeaks(decodeWav(data))});
  }catch(err){self.postMessage({error:err instanceof Error?err.message:'Could not audit this WAV.'});}
};
