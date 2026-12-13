import workerUrl from './application-upload-inspection.worker.ts?worker&url';
import {APPLICATION_MAX_READ_BYTES, type FileObservation} from './application-upload-check.ts';

export function inspectApplicationFile(file: File, signal: AbortSignal): Promise<FileObservation> {
  if (signal.aborted) return Promise.reject(new DOMException('Inspection cancelled.', 'AbortError'));
  if(file.size>APPLICATION_MAX_READ_BYTES) return Promise.resolve({bytes:file.size,issue:'This local check can read files up to 16 MiB.'});
  return new Promise((resolve,reject)=>{
    const worker = new Worker(new URL(workerUrl,window.location.origin),{type:'module'});
    let finished = false;
    const timeout = window.setTimeout(()=>fail(Error('This file took too long to inspect. Try a smaller file.')),9000);
    function cleanup() {
      if (finished) return false;
      finished = true;
      clearTimeout(timeout);
      signal.removeEventListener('abort',abort);
      worker.terminate();
      return true;
    }
    function fail(error: Error) {if(cleanup())reject(error);}
    function abort() {fail(new DOMException('Inspection cancelled.','AbortError'));}
    signal.addEventListener('abort',abort,{once:true});
    if(signal.aborted){abort();return;}
    worker.onmessage=(event:MessageEvent<{result?:FileObservation;error?:string}>)=>{
      const {result,error}=event.data;
      if(!result){fail(Error(error??'No file details were returned.'));return;}
      if(cleanup()) resolve(result);
    };
    worker.onerror=()=>fail(Error('Inspection did not load. Reload and try again.'));
    worker.onmessageerror=()=>fail(Error('The inspection did not return readable details.'));
    try{worker.postMessage(file);}catch{fail(Error('The file could not be opened for local inspection.'));}
  });
}
