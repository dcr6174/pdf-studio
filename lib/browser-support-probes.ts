import {normalizeViewport,type ProbeStatus,type SupportSnapshot} from './browser-support-report.ts';

export function getViewport():SupportSnapshot['viewport']{
  return normalizeViewport({
    width:window.innerWidth,height:window.innerHeight,screenWidth:window.screen?.width,screenHeight:window.screen?.height,
    dpr:window.devicePixelRatio,touch:(navigator.maxTouchPoints??0)>0,
  });
}
function tryCanvas():ProbeStatus{
  try{
    const canvas=document.createElement('canvas');canvas.width=2;canvas.height=2;
    const ctx=canvas.getContext('2d');
    if(!ctx)return 'unavailable';
    ctx.fillStyle='#d83456';ctx.fillRect(0,0,1,1);
    const [r,g,b,a]=ctx.getImageData(0,0,1,1).data;
    return r===216&&g===52&&b===86&&a===255?'worked':'unavailable';
  }catch{return 'unavailable';}
}
function tryGraphics():ProbeStatus{
  const canvas=document.createElement('canvas');canvas.width=2;canvas.height=2;
  try{
    const gl=canvas.getContext('webgl2')??canvas.getContext('webgl');
    if(!gl)return 'unavailable';
    gl.clear(gl.COLOR_BUFFER_BIT);
    const ok=gl.getError()===gl.NO_ERROR && !gl.isContextLost();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return ok?'worked':'unavailable';
  }catch{return 'unavailable';}
}
async function tryLocalFile():Promise<ProbeStatus>{
  try{
    const probe=new File([Uint8Array.from([11,73,93])],'local-browser-test.bin');
    const bytes=new Uint8Array(await probe.arrayBuffer());
    return bytes.length===3&&bytes[0]===11&&bytes[1]===73&&bytes[2]===93?'worked':'unavailable';
  }catch{return 'unavailable';}
}
function tryWasm():ProbeStatus{
  try{return new WebAssembly.Module(Uint8Array.from([0,97,115,109,1,0,0,0]))?'worked':'unavailable';}
  catch{return 'unavailable';}
}
function tryWorker(signal:AbortSignal):Promise<ProbeStatus>{
  return new Promise(resolve=>{
    if(signal.aborted){resolve('not tested');return;}
    if(typeof Worker!=='function'){resolve('unavailable');return;}
    let worker:Worker|null=null;
    let url:string|null=null;
    let timer:number|undefined;
    let completed=false;
    function finish(value:ProbeStatus){
      if(completed)return;
      completed=true;
      if(timer!==undefined)window.clearTimeout(timer);
      worker?.terminate();
      if(url)URL.revokeObjectURL(url);
      signal.removeEventListener('abort',onAbort);
      resolve(value);
    }
    const onAbort=()=>finish('not tested');
    signal.addEventListener('abort',onAbort,{once:true});
    try{
      url=URL.createObjectURL(new Blob(["self.onmessage=function(event){self.postMessage(event.data===53?91:0)};"],{type:'text/javascript'}));
      worker=new Worker(url);
      worker.onmessage=event=>finish(event.data===91?'worked':'unavailable');
      worker.onerror=event=>{event.preventDefault();finish('unavailable');};
      timer=window.setTimeout(()=>finish('unavailable'),1500);
      worker.postMessage(53);
    }catch{finish('unavailable');}
  });
}
export async function testBrowser(signal:AbortSignal):Promise<SupportSnapshot>{
  const viewport=getViewport();
  const canvas=tryCanvas(),webgl=tryGraphics(),wasm=tryWasm();
  const [file,worker]=await Promise.all([tryLocalFile(),tryWorker(signal)]);
  return {viewport,graphics:{canvas,webgl},local:{file,worker,wasm}};
}
