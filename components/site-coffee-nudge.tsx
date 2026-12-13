'use client';

import {useEffect,useState} from 'react';
import {usePathname} from 'next/navigation';
import {Coffee,X} from 'lucide-react';
import {COFFEE_NUDGE_DELAY,COFFEE_NUDGE_SHOWN,COFFEE_NUDGE_STARTED,COFFEE_URL,coffeeVisitStarted} from '@/lib/coffee-nudge';
import './site-coffee-nudge.css';

export function SiteCoffeeNudge(){
 const reading=['/read','/convert'].includes(usePathname()?.replace(/\/$/,'')??'');
 const [show,setShow]=useState(false);
 useEffect(()=>{
  if(reading)return;
  let shown=false,start=Date.now(),timer:number|undefined;
  try{
   if(sessionStorage.getItem(COFFEE_NUDGE_SHOWN)==='yes')return;
   start=coffeeVisitStarted(sessionStorage.getItem(COFFEE_NUDGE_STARTED),start);
   sessionStorage.setItem(COFFEE_NUDGE_STARTED,String(start));
  }catch{/* Keep the clock in memory if browser storage is unavailable. */}
  const check=()=>{
   if(timer!==undefined){window.clearTimeout(timer);timer=undefined;}
   if(shown)return;
   const remaining=COFFEE_NUDGE_DELAY-(Date.now()-start);
   if(remaining>0){timer=window.setTimeout(check,remaining);return;}
   if(document.visibilityState!=='visible')return;
   shown=true;
   try{sessionStorage.setItem(COFFEE_NUDGE_SHOWN,'yes');}catch{/* Nonblocking preference. */}
   setShow(true);
  };
  check();
  document.addEventListener('visibilitychange',check);
  return ()=>{if(timer!==undefined)window.clearTimeout(timer);document.removeEventListener('visibilitychange',check);};
 },[reading]);
 if(reading||!show)return null;
 return <aside className="site-coffee-nudge" aria-label="Support PDF Studio">
  <span className="site-coffee-mark"><Coffee size={23} aria-hidden="true"/></span>
  <div><strong>Finding PDF Studio useful?</strong><p>Help keep the tools free.</p><a href={COFFEE_URL} target="_blank" rel="noopener noreferrer" onClick={()=>setShow(false)}>Buy me a coffee</a></div>
  <button type="button" onClick={()=>setShow(false)} aria-label="Dismiss Buy me a coffee"><X size={17} aria-hidden="true"/></button>
 </aside>;
}
