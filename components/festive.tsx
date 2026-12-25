'use client';
import {useEffect,useRef,useSyncExternalStore} from 'react';
import {createPortal} from 'react-dom';
import {usePathname} from 'next/navigation';
import {SNOW_GREETING,startSnow,type SnowGreeting} from '@/lib/festive-snow';
import './festive.css';

/**
 * Festive season window. It is on from `start` and off from `end` (site time, IST),
 * so the layer switches itself off without a deploy.
 * Next year: change these two dates, nothing else.
 */
export const FESTIVE_WINDOW={start:'2026-12-24',end:'2027-01-05'};

/** Christmas up to and including 25 December; New Year from 26 December to the end of the window. */
export type FestiveMode=SnowGreeting;
export const CHRISTMAS_LAST_DAY='2026-12-25';

const IST_OFFSET_MS=5.5*60*60*1000;
const DAY_RECHECK_MS=10*60*1000;

/** The calendar day in India, where the site is run, as yyyy-mm-dd. */
export function festiveDay(now:Date=new Date()){return new Date(now.getTime()+IST_OFFSET_MS).toISOString().slice(0,10);}

export function inFestiveWindow(now:Date=new Date()){const day=festiveDay(now);return day>=FESTIVE_WINDOW.start&&day<FESTIVE_WINDOW.end;}

/** Which greeting the day calls for. */
export function festiveMode(now:Date=new Date()):FestiveMode{return festiveDay(now)<=CHRISTMAS_LAST_DAY?'christmas':'newyear';}

/** Homepage and guides only: never inside a tool workspace where a document is open. */
export function isFestivePage(pathname:string){const path=(pathname||'/').replace(/\/+$/,'')||'/';return path==='/'||path==='/guides'||path.startsWith('/guides/');}

const subscribeNever=()=>()=>{};
const clientTrue=()=>true;
const serverFalse=()=>false;

// The clock is read in the browser only, so the server never ships the layer and a
// cached page cannot show it out of season. It re-checks while the tab stays open.
let seasonClock=0;
const subscribeSeason=(notify:()=>void)=>{
 const timer=window.setInterval(()=>{seasonClock=Date.now();notify();},DAY_RECHECK_MS);
 return()=>window.clearInterval(timer);
};
const getSeasonClock=()=>seasonClock||(seasonClock=Date.now());
const getServerSeasonClock=()=>0;

/** The mode for this page right now, or null when the layer should not show at all. */
export function useFestiveMode():FestiveMode|null{
 const pathname=usePathname()||'/';
 const clock=useSyncExternalStore(subscribeSeason,getSeasonClock,getServerSeasonClock);
 if(!(clock>0&&inFestiveWindow(new Date(clock))&&isFestivePage(pathname)))return null;
 return festiveMode(new Date(clock));
}

export function useFestiveSeason(){return useFestiveMode()!==null;}

const motionQuery='(prefers-reduced-motion: reduce)';
const subscribeMotion=(notify:()=>void)=>{
 const media=window.matchMedia(motionQuery);
 media.addEventListener('change',notify);
 return()=>media.removeEventListener('change',notify);
};
const getMotion=()=>window.matchMedia(motionQuery).matches;
const getServerMotion=()=>true;

/** A santa hat that sits on the logo tile: white brim across the tile's top edge, tilted red cone, pom at the tip. */
export function FestiveHat({show}:{show:boolean}){
 if(!show)return null;
 return <span className="festive-hat" data-festive-hat aria-hidden="true">
  <svg viewBox="0 0 64 44" xmlns="http://www.w3.org/2000/svg" focusable="false" aria-hidden="true">
   <path d="M6 31C18 20 38 9 52 10c3 .2 3 3 1 5-6 7-13 12-19 16z" fill="#c62839"/>
   <path d="M6 31C18 20 38 9 52 10" fill="none" stroke="#e05a66" strokeWidth="2.6" strokeLinecap="round"/>
   <circle cx="54" cy="11" r="7.5" fill="#fdfdfd"/>
   <rect x="2" y="29" width="44" height="13" rx="6.5" fill="#fdfdfd"/>
   <rect x="2" y="37.6" width="44" height="4.4" rx="2.2" fill="#e4e4ee"/>
  </svg>
 </span>;
}

/** Snow that settles into drifts, plus the New Year strip. Nothing here takes a pointer; reduced motion turns it off. */
export function FestiveSnow(){
 const mode=useFestiveMode();
 const reduced=useSyncExternalStore(subscribeMotion,getMotion,getServerMotion);
 const mounted=useSyncExternalStore(subscribeNever,clientTrue,serverFalse);
 if(!mode||reduced||!mounted)return null;
 return createPortal(<><SnowCanvas mode={mode}/><FestiveGreeting mode={mode}/></>,document.body);
}

function SnowCanvas({mode}:{mode:FestiveMode}){
 const ref=useRef<HTMLCanvasElement|null>(null);
 useEffect(()=>{
  const canvas=ref.current;
  if(!canvas)return;
  const snow=startSnow(canvas,mode);
  return()=>snow.destroy();
 },[mode]);
 return <canvas ref={ref} className="festive-snow" data-festive-snow aria-hidden="true"/>;
}

const STRIP_KEY='ps-newyear-strip-2027';
let stripHidden=false;
const subscribeStrip=(notify:()=>void)=>{
 const on=()=>{stripHidden=true;notify();};
 window.addEventListener('ps:strip-dismiss',on);
 return()=>window.removeEventListener('ps:strip-dismiss',on);
};
const getStripHidden=()=>{
 if(!stripHidden){try{if(window.sessionStorage.getItem(STRIP_KEY)==='1')stripHidden=true;}catch{}}
 return stripHidden;
};
const getServerStripHidden=()=>true;

/**
 * One slim line for the New Year, in New Year mode only. It sits in the page flow
 * directly under the header, so it pushes the page down by its own height instead of
 * floating over anything, and it stays dismissed for the session.
 */
export function FestiveGreeting({mode}:{mode:FestiveMode|null}){
 const hidden=useSyncExternalStore(subscribeStrip,getStripHidden,getServerStripHidden);
 if(mode!=='newyear'||hidden)return null;
 const dismiss=()=>{
  try{window.sessionStorage.setItem(STRIP_KEY,'1');}catch{}
  window.dispatchEvent(new Event('ps:strip-dismiss'));
 };
 return <div className="festive-strip" data-festive-strip>
  <span>{SNOW_GREETING.newyear}</span>
  <button type="button" className="festive-strip-close" aria-label="Dismiss the New Year greeting" onClick={dismiss}>
   <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" focusable="false"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
  </button>
 </div>;
}
