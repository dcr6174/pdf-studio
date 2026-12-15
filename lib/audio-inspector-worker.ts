import {inspectAudio} from './audio-inspector';
import {audioFileCheck,type AudioCheckSection} from './audio-file-check';
self.onmessage=({data}:MessageEvent<ArrayBuffer>)=>{
  try{
    const report=inspectAudio(new Uint8Array(data));
    const checks=audioFileCheck(data);
    self.postMessage({report,checks:checks.sections,checkSummary:checks.summary});
  }
  catch(error){self.postMessage({error:error instanceof Error?error.message:'Could not inspect this audio.'});}
};
export type AudioWorkerResult={report?:import('./audio-inspector').AudioReport;checks?:AudioCheckSection[];checkSummary?:string;error?:string};
