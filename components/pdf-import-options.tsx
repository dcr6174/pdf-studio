'use client';
import {useEffect,useId,useRef,useState,type FormEvent} from 'react';
import {ArrowUpRight,FolderOpen,Link2,LoaderCircle} from 'lucide-react';
import {Dialog,DialogContent,DialogDescription,DialogTitle} from '@/components/ui/dialog';
import {chooseFromDropbox,dropboxChooserReady,DropboxCancelled,preloadDropbox} from '@/lib/dropbox-chooser';
import {chooseFromGoogleDrive,googlePickerReady,GoogleCancelled,preloadGooglePicker} from '@/lib/google-picker';
import {activateHandoff,putHandoff} from '@/lib/file-handoff';
import {importRoute} from '@/lib/import-routing';
import Image from './browser-image';
import './pdf-import-options.css';

const providers = {
  drive: {name:'Google Drive', icon:'/brand/google-drive-v1.png', href:'https://drive.google.com/'},
  dropbox: {name:'Dropbox', icon:'/brand/dropbox-v1.svg', href:'https://www.dropbox.com/home'},
};
type Source = keyof typeof providers | 'link';
type Cloud = keyof typeof providers;
type FileHandler = (file:File)=>void;
type Props = {browse:()=>void; disabled?:boolean; compact?:boolean} & (
  | {onFile:FileHandler; onPDF?:never}
  | {onFile?:never; onPDF:FileHandler}
);
function SourceIcon({source}:{source:Source}) {
  return source==='link' ? <Link2 aria-hidden="true" size={24}/> :
    <Image src={providers[source].icon} width={26} height={26} alt="" aria-hidden="true"/>;
}

export function PdfImportOptions({browse,onPDF,onFile,disabled=false,compact=false}:Props) {
  const [source,setSource]=useState<Source|null>(null);
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(false);
  const [cloudBusy,setCloudBusy]=useState<Cloud|null>(null);
  const [cloudError,setCloudError]=useState<{message:string;cloud:Cloud|null}|null>(null);
  const [note,setNote]=useState('');
  const [cloudSdkReady,setCloudSdkReady]=useState(false);
  const cloudReadyTimer=useRef<number|undefined>(undefined);
  const link=useRef<HTMLInputElement>(null);
  const trigger=useRef<HTMLButtonElement|null>(null);
  const id=useId();
  const active=useRef<Worker|null>(null);
  const timeout=useRef<number|undefined>(undefined);
  const mounted=useRef(true);
  const cloud=source && source!=='link' ? providers[source] : null;

  function stop(){
    active.current?.terminate();
    active.current=null;
    window.clearTimeout(timeout.current);
    window.clearInterval(cloudReadyTimer.current);
  }
  useEffect(()=>stop,[]);
  useEffect(()=>{
    // The Dropbox Chooser has to be ready before the first click. Its pop-up only
    // opens inside the click itself, so a click that lands before dropins.js has
    // loaded drops to the device file picker instead. Load it as soon as the
    // picker mounts rather than waiting for a hover or an idle window.
    preloadDropbox();
    // The Google Picker is heavier and only needed once someone reaches for Drive,
    // so it still waits for the page to settle; hovering the button warms it sooner.
    const warmDrive=()=>preloadGooglePicker();
    const idleWindow=window as Window&{requestIdleCallback?:(callback:()=>void,options?:{timeout:number})=>number;cancelIdleCallback?:(handle:number)=>void};
    const handle=idleWindow.requestIdleCallback?idleWindow.requestIdleCallback(warmDrive,{timeout:2500}):undefined;
    const timer=handle===undefined?window.setTimeout(warmDrive,2500):undefined;
    return()=>{
      mounted.current=false;
      if(handle!==undefined)idleWindow.cancelIdleCallback?.(handle);
      if(timer!==undefined)window.clearTimeout(timer);
    };
  },[]);
  function close(){
    stop();
    setSource(null);
    setCloudSdkReady(false);
    setError('');
    setLoading(false);
  }
  function fail(message:string){
    stop();
    setLoading(false);
    setError(message);
    requestAnimationFrame(()=>link.current?.focus());
  }
  /** A PDF stays in the tool that is already open. Anything else is handed to the
   * tool that fits it, and a type with no tool says so instead of failing. */
  async function accept(file:File){
    if(onFile){onFile(file);return;}
    const route=importRoute(file);
    if(route.kind==='pdf'){onPDF?.(file);return;}
    if(route.kind==='route'){
      try{
        const ticket=await putHandoff(file,route.path);
        activateHandoff(ticket);
        window.location.assign(route.path);
      }catch{setCloudError({message:'That file could not be handed to '+route.label+'. Choose it again on that page.',cloud:null});}
      return;
    }
  }
  /** The dialog is only shown when a cloud SDK was not loaded yet. Watch for it
   * arriving while the dialog is open, so the dialog can offer the Chooser itself
   * from a fresh click instead of leaving the device picker as the only route. */
  function watchCloudReady(kind:Cloud){
    const ready=kind==='dropbox'?dropboxChooserReady:googlePickerReady;
    window.clearInterval(cloudReadyTimer.current);
    setCloudSdkReady(ready());
    if(ready())return;
    cloudReadyTimer.current=window.setInterval(()=>{
      if(ready()){window.clearInterval(cloudReadyTimer.current);setCloudSdkReady(true);}
    },250);
  }
  async function pickCloud(kind:Cloud,open:()=>Promise<File>,ready:()=>boolean,prepare:()=>void,fromDialog=false){
    if(disabled||cloudBusy)return;
    if(source&&!fromDialog)return;
    setCloudError(null);
    setNote('');
    if(!ready()){
      prepare();
      setSource(kind);
      watchCloudReady(kind);
      return;
    }
    // Opened from the dialog: close it first so the Chooser window is all the
    // visitor sees, and because this click is the gesture that opens it.
    if(fromDialog)setSource(null);
    setCloudBusy(kind);
    try{
      const file=await open();
      if(!mounted.current)return;
      setCloudBusy(null);
      await accept(file);
    }catch(caught){
      if(!mounted.current)return;
      setCloudBusy(null);
      if(caught instanceof DropboxCancelled||caught instanceof GoogleCancelled)return;
      setCloudError({message:caught instanceof Error?caught.message:'That cloud did not return a file.',cloud:kind});
    }
  }
  function warmCloud(kind:Source){
    if(kind==='dropbox')preloadDropbox();
    else if(kind==='drive')preloadGooglePicker();
  }
  function openCloud(kind:Cloud,fromDialog=false){
    return kind==='dropbox'
      ? pickCloud('dropbox',chooseFromDropbox,dropboxChooserReady,preloadDropbox,fromDialog)
      : pickCloud('drive',chooseFromGoogleDrive,googlePickerReady,preloadGooglePicker,fromDialog);
  }
  function start(event:FormEvent) {
    event.preventDefault();
    const value=link.current?.value.trim();
    if(!value || disabled || active.current)return;
    setError('');
    setNote('');
    setLoading(true);
    try{
      const worker=new Worker('/link-fetch-v2.js');
      active.current=worker;
      timeout.current=window.setTimeout(()=>fail('The download timed out. Try again or choose a downloaded copy.'),45000);
      worker.onerror=()=>{if(active.current===worker)fail('Link import is unavailable. Choose a downloaded copy instead.');};
      worker.onmessage=({data})=>{
        if(active.current!==worker)return;
        if(data.error)return fail(data.error);
        close();
        if(data.viaWorker)setNote('That host blocks direct browser access, so pdf-studio.in streamed the file through once. Nothing was stored.');
        void accept(data.file);
      };
      worker.postMessage(value);
    }catch{fail('Link import is unavailable. Choose a downloaded copy instead.');}
  }

  return <div className={'pdf-import'+(compact?' pdf-import-compact':'')} role="group" aria-label="More ways to open a file">
    {!compact&&<div className="pdf-import-divider">or open from</div>}
    <div className="pdf-import-choices">
      {(['drive','dropbox','link'] as const).map(key=>
        <button key={key} type="button" aria-haspopup={key==='link'?'dialog':undefined} disabled={disabled||cloudBusy===key}
          aria-busy={cloudBusy===key||undefined} onPointerEnter={()=>warmCloud(key)} onFocus={()=>warmCloud(key)}
          onClick={e=>{
            if(key==='link'){trigger.current=e.currentTarget;setSource('link');return;}
            void openCloud(key);
          }}>
          {cloudBusy===key?<LoaderCircle aria-hidden="true" className="pdf-import-spin" size={24}/>:<SourceIcon source={key}/>}
          <span>{cloudBusy===key?(key==='dropbox'?'Opening Dropbox':'Opening Drive'):key==='link'?'Paste link':providers[key].name}</span>
        </button>)}
    </div>
    {cloudError&&<p className="pdf-import-status" role="alert">{cloudError.message}{cloudError.cloud&&<> <a href={providers[cloudError.cloud].href} target="_blank" rel="noreferrer noopener">Open {providers[cloudError.cloud].name} <ArrowUpRight size={15}/></a> and download it, then choose it from Downloads.</>}</p>}
    {note&&<p className="pdf-import-status" role="status">{note}</p>}
    <Dialog open={!!source} onOpenChange={open=>{if(!open)close();}}>
      {source&&<DialogContent className="pdf-import-dialog" style={{width:'min(440px, calc(100vw - 28px))'}}
         onCloseAutoFocus={e=>{e.preventDefault();trigger.current?.focus({preventScroll:true});}}>
        <DialogTitle className="pdf-import-title"><SourceIcon source={source}/>{cloud?'Open from '+cloud.name:'Open a link'}</DialogTitle>
        {cloud ? <>
          <DialogDescription>{cloudSdkReady
            ? <>{cloud.name} is ready. <strong>Open {cloud.name}</strong> picks a file there, and <strong>Browse files</strong> picks one from this device.</>
            : <>Still getting {cloud.name} ready. <strong>Browse files</strong> works now, and the picker inside {cloud.name} appears in a moment.</>}</DialogDescription>
          {cloudSdkReady ? <>
            <button type="button" className="pdf-import-primary" onClick={()=>void openCloud(source as Cloud,true)}><SourceIcon source={source}/>Open {cloud.name}</button>
            <button type="button" className="pdf-import-cancel" onClick={()=>{close();browse();}}><FolderOpen size={19}/>Browse files</button>
          </> : <>
            <button type="button" className="pdf-import-primary" onClick={()=>{close();browse();}}><FolderOpen size={19}/>Browse files</button>
            <p className="pdf-import-status" role="status">Preparing {cloud.name}…</p>
          </>}
          <p>Can’t see {cloud.name}? <a href={cloud.href} target="_blank" rel="noreferrer noopener">Open {cloud.name} <ArrowUpRight size={15}/></a> and download your file. Then choose it from Downloads.</p>
        </> : <>
          <DialogDescription>Paste a link to a file. Your browser downloads it directly from its host, and if that host blocks browser access pdf-studio.in streams it through once. Nothing is stored, up to 50 MB.</DialogDescription>
          <form onSubmit={start} aria-busy={loading}>
            <label htmlFor={id}>File link</label>
            <input id={id} ref={link} required type="url" inputMode="url" autoComplete="off" spellCheck={false} autoCapitalize="none"
              placeholder="https://example.com/report.pdf" readOnly={loading} aria-invalid={!!error} aria-describedby={error?id+'-error':undefined}
              onChange={()=>setError('')} />
            {error&&<p role="alert" id={id+'-error'}>{error}</p>}
            <button className="pdf-import-primary" disabled={loading||disabled} type="submit">
              {loading?<LoaderCircle aria-hidden="true" size={18}/>:<Link2 aria-hidden="true" size={18}/>}
              {loading?'Downloading…':'Open file'}
            </button>
            {loading&&<button className="pdf-import-cancel" type="button" onClick={close}>Cancel download</button>}
          </form>
          <span className="sr-only" role="status">{loading?'Downloading…':''}</span>
        </>}
      </DialogContent>}
    </Dialog>
  </div>;
}
