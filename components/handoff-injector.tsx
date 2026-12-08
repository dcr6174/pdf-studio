'use client';
import {useEffect} from 'react';
import {usePathname} from 'next/navigation';
import {HANDOFF_READY,handoffForPath,takeHandoff} from '@/lib/file-handoff';

/** Wait for the destination tool to mount its PDF input before claiming its transfer. */
export function HandoffInjector(){
 const pathname=usePathname()||'/';
 useEffect(()=>{
  let timer:number|undefined;
  const begin=()=>{
   if(timer!==undefined)window.clearInterval(timer);
   const path=window.location.pathname;
   if(path==='/')return;
   const ticket=handoffForPath(path);
   if(!ticket)return;
   let tries=0;
   timer=window.setInterval(()=>{
    if(++tries>50||window.location.pathname!==path||handoffForPath(path)?.id!==ticket.id){window.clearInterval(timer);return;}
    const input=[...document.querySelectorAll<HTMLInputElement>('input[type=file]')].find(i=>/pdf/i.test(i.accept||''));
    if(!input)return;
    window.clearInterval(timer);
    void takeHandoff(ticket).then(file=>{
     if(!file||!input.isConnected||window.location.pathname!==path)return;
     const dt=new DataTransfer();dt.items.add(file);input.files=dt.files;
     input.dispatchEvent(new Event('change',{bubbles:true}));
    }).catch(()=>undefined);
   },200);
  };
  begin();
  window.addEventListener(HANDOFF_READY,begin);
  return()=>{window.clearInterval(timer);window.removeEventListener(HANDOFF_READY,begin);};
 },[pathname]);
 return null;
}
