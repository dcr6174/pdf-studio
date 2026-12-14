import type {Screenshot} from './screenshot-redaction-browser.ts';
import type {PixelRect} from './screenshot-redaction-core.ts';
import type {RedactionJob,RedactionOutput,RedactionReply} from './screenshot-redaction.worker.ts';

const hasBackgroundCanvas=()=>typeof Worker==='function'&&typeof OffscreenCanvas==='function';
function run(job:RedactionJob,signal:AbortSignal):Promise<Exclude<RedactionReply,{kind:'error'}>>{
 signal.throwIfAborted();
 return new Promise((resolve,reject)=>{
  const worker=new Worker(new URL('./screenshot-redaction.worker.ts',import.meta.url),{type:'module'});
  const stop=()=>{signal.removeEventListener('abort',onAbort);worker.terminate();};
  const onAbort=()=>{stop();reject(signal.reason);};
  signal.addEventListener('abort',onAbort,{once:true});
  worker.onmessage=({data}:MessageEvent<RedactionReply>)=>{
   stop();
   if(data.kind==='error')reject(Error(data.message));
   else if(data.kind!==job.kind){if(data.kind==='read')data.value.bitmap.close();reject(Error('The screenshot processing result did not match.'));}
   else resolve(data);
  };
  worker.onerror=worker.onmessageerror=()=>{stop();reject(Error('Could not start background PNG processing. Reload the page and try again.'));};
  try{worker.postMessage(job);}catch(error){stop();reject(error);}
 });
}
export async function readScreenshotLocally(file:File,signal:AbortSignal):Promise<Screenshot>{
 if(!hasBackgroundCanvas())return (await import('./screenshot-redaction-browser')).openStillScreenshot(file,signal);
 const reply=await run({kind:'read',file},signal);
 if(reply.kind!=='read')throw Error('Could not open the screenshot.');
 if(signal.aborted){reply.value.bitmap.close();signal.throwIfAborted();}
 return reply.value;
}
export async function exportScreenshotLocally(file:File,source:Screenshot,regions:readonly PixelRect[],signal:AbortSignal):Promise<RedactionOutput>{
 if(!hasBackgroundCanvas())return (await import('./screenshot-redaction-browser')).redactScreenshot(source,regions,signal);
 const reply=await run({kind:'export',file,regions},signal);
 if(reply.kind!=='export')throw Error('Could not export the screenshot.');
 signal.throwIfAborted();
 return reply.value;
}
