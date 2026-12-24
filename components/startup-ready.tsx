'use client';
import {useEffect} from 'react';
/** Tells the startup guard (lib/startup-guard.ts) that the app's JavaScript is running. Renders nothing. */
export function StartupReady(){
 useEffect(()=>{
  document.documentElement.dataset.ready='1';
  document.getElementById('startup-guard')?.remove();
  /* The app started, so the tab is usable again: the one automatic recovery the guard allows is available
     once more, for the next deploy this tab lives through. Without this it was once per tab. */
  try{sessionStorage.removeItem('ps-chunk-reload')}catch{/* Storage can be blocked; recovery then stays spent. */}
 },[]);
 return null;
}
