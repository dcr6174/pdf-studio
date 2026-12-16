'use client';
import {useEffect,useState} from 'react';
import {usePathname} from 'next/navigation';
import {HANDOFF_READY,handoffForPath,takeHandoffFiles,purgeExpiredTransfers,discardExpiredHandoff} from '@/lib/file-handoff';

function accepts(input: HTMLInputElement, ticket: {extension?: string; mime?: string}) {
 if (input.disabled || input.hasAttribute('capture')) return false;
 const extension = ticket.extension ?? '.pdf';
 const mime = ticket.mime ?? 'application/pdf';
 return input.accept.toLowerCase().split(',').some(value => {
  const type = value.trim();
  return !type || type === '*/*' || type === extension || type === mime ||
   (type.endsWith('/*') && mime.startsWith(type.slice(0, -1)));
 });
}

/** Claim the transfer once the destination has mounted its matching file picker. */
export function HandoffInjector(){
 const pathname=usePathname()||'/';
 return pathname==='/' ? null : <TransferListener key={pathname} pathname={pathname}/>;
}

function TransferListener({pathname}:{pathname:string}){
 const [notice,warn]=useState('');
 useEffect(()=>{
  if(pathname==='/read')void purgeExpiredTransfers().catch(()=>warn('Temporary transfer storage is unavailable. Choose the file again.'));
 },[pathname]);
 useEffect(()=>{
  let timer:number|undefined;
  const begin=()=>{
   if(timer!==undefined)window.clearInterval(timer);
   const path=window.location.pathname;
   if(path==='/')return;
   if(discardExpiredHandoff(path)){
    warn('This file transfer expired. Choose the file again on this page.');
    void purgeExpiredTransfers().catch(()=>{});
    return;
   }
   const ticket=handoffForPath(path);
   if(!ticket)return;
   const failed=()=>{if(window.location.pathname===path)warn('Could not open the transferred file. Choose it again on this page.');};
   timer=window.setInterval(()=>{
    if(window.location.pathname!==path){window.clearInterval(timer);return;}
    if(ticket.expiresAt<=Date.now()){window.clearInterval(timer);discardExpiredHandoff(path);failed();void purgeExpiredTransfers().catch(failed);return;}
    if(handoffForPath(path)?.id!==ticket.id){window.clearInterval(timer);return;}
    // Do not hand a transferred file to the default tool while the selected
    // preset is still loading from the fragment.
    const mode=window.location.hash.match(/^#mode-([a-z0-9-]+)$/)?.[1];
    const scope=mode&&path.startsWith('/utilities/')?document.querySelector('[data-utility-workspace="'+mode+'"]'):document;
    if(!scope)return;
    const input=[...scope.querySelectorAll<HTMLInputElement>('input[type=file]')].find(input=>accepts(input,ticket));
    if(!input)return;
    window.clearInterval(timer);
    void takeHandoffFiles(ticket).then(files=>{
     if(!files||(files.length>1&&!input.multiple)||!input.isConnected||window.location.pathname!==path){failed();return;}
     const dt=new DataTransfer();for(const file of files)dt.items.add(file);input.files=dt.files;
     input.dispatchEvent(new Event('change',{bubbles:true}));
    }).catch(failed);
   },200);
  };
  const first=window.setTimeout(begin,0);
  window.addEventListener(HANDOFF_READY,begin);
  return()=>{window.clearTimeout(first);window.clearInterval(timer);window.removeEventListener(HANDOFF_READY,begin);};
 },[pathname]);
 return notice ? <div role="alert" style={{position:'fixed',bottom:20,left:16,right:16,zIndex:1000,background:'#192e2a',color:'white',padding:16,borderRadius:12}}>{notice} <button onClick={()=>warn('')}>Dismiss</button></div> : null;
}
