'use client';
import {useEffect,useRef,useSyncExternalStore} from 'react';
import {createPortal} from 'react-dom';
import {usePathname} from 'next/navigation';
import './festive.css';

/**
 * Festive season window. It is on from `start` and off from `end` (site time, IST),
 * so the snow and the hat switch themselves off without a deploy.
 * Next year: change these two dates, nothing else.
 */
export const FESTIVE_WINDOW={start:'2026-12-24',end:'2027-01-05'};

const IST_OFFSET_MS=5.5*60*60*1000;
const FLAKE_COUNT=40;
const MIN_FRAME_MS=1000/30;
const DAY_RECHECK_MS=10*60*1000;

/** The calendar day in India, where the site is run, as yyyy-mm-dd. */
export function festiveDay(now:Date=new Date()){return new Date(now.getTime()+IST_OFFSET_MS).toISOString().slice(0,10);}

export function inFestiveWindow(now:Date=new Date()){const day=festiveDay(now);return day>=FESTIVE_WINDOW.start&&day<FESTIVE_WINDOW.end;}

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

/** True only in the browser, inside the window, on a page that should show it. */
export function useFestiveSeason(){
 const pathname=usePathname()||'/';
 const clock=useSyncExternalStore(subscribeSeason,getSeasonClock,getServerSeasonClock);
 return clock>0&&inFestiveWindow(new Date(clock))&&isFestivePage(pathname);
}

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

/** Falling snow. Nothing here takes a pointer, and reduced motion turns it off entirely. */
export function FestiveSnow(){
 const on=useFestiveSeason();
 const reduced=useSyncExternalStore(subscribeMotion,getMotion,getServerMotion);
 const mounted=useSyncExternalStore(subscribeNever,clientTrue,serverFalse);
 if(!on||reduced||!mounted)return null;
 return createPortal(<SnowCanvas/>,document.body);
}

type Flake={x:number;y:number;r:number;vy:number;sway:number;phase:number;alpha:number};

function SnowCanvas(){
 const ref=useRef<HTMLCanvasElement|null>(null);
 useEffect(()=>{
  const canvas=ref.current;
  if(!canvas)return;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  let width=0,height=0,raf=0,lastDraw=0,lastTime=0;
  let flakes:Flake[]=[];

  const make=(startOnScreen:boolean):Flake=>{
   const r=Math.random()*1.8+0.8;
   return {x:Math.random()*width,y:startOnScreen?Math.random()*height:-r*2,r,vy:14+r*16+Math.random()*10,sway:6+Math.random()*14,phase:Math.random()*Math.PI*2,alpha:0.55+Math.random()*0.4};
  };
  const isDark=()=>{const root=document.documentElement;return root.dataset.theme==='dark'||root.classList.contains('dark');};
  const fillFor=(dark:boolean,alpha:number)=>dark?`rgba(255,255,255,${alpha})`:`rgba(112,124,158,${alpha*0.75})`;

  const paint=()=>{
   const dark=isDark();
   ctx.clearRect(0,0,width,height);
   for(const f of flakes){
    ctx.beginPath();
    ctx.arc(f.x+Math.sin(f.phase)*f.sway,f.y,f.r,0,Math.PI*2);
    ctx.fillStyle=fillFor(dark,f.alpha);
    ctx.fill();
   }
  };

  const resize=()=>{
   const dpr=Math.min(window.devicePixelRatio||1,2);
   width=window.innerWidth;
   height=window.innerHeight;
   canvas.width=Math.round(width*dpr);
   canvas.height=Math.round(height*dpr);
   ctx.setTransform(dpr,0,0,dpr,0,0);
   if(!flakes.length)flakes=Array.from({length:FLAKE_COUNT},()=>make(true));
   else flakes.forEach(f=>{f.x=Math.min(f.x,width);f.y=Math.min(f.y,height);});
   paint();
  };

  const tick=(now:number)=>{
   raf=window.requestAnimationFrame(tick);
   if(now-lastDraw<MIN_FRAME_MS)return;
   const dt=Math.min(now-(lastTime||now),64);
   lastDraw=now;
   lastTime=now;
   ctx.clearRect(0,0,width,height);
   const dark=isDark();
   for(const f of flakes){
    f.y+=(f.vy*dt)/1000;
    f.phase+=(dt/1000)*0.6;
    if(f.y-f.r>height){Object.assign(f,make(false));continue;}
    ctx.beginPath();
    ctx.arc(f.x+Math.sin(f.phase)*f.sway,f.y,f.r,0,Math.PI*2);
    ctx.fillStyle=fillFor(dark,f.alpha);
    ctx.fill();
   }
  };

  const start=()=>{if(raf)return;lastTime=0;lastDraw=0;raf=window.requestAnimationFrame(tick);};
  const stop=()=>{if(raf)window.cancelAnimationFrame(raf);raf=0;};
  const onVisibility=()=>{if(document.hidden)stop();else start();};

  resize();
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',onVisibility);
  if(!document.hidden)start();
  return()=>{
   stop();
   window.removeEventListener('resize',resize);
   document.removeEventListener('visibilitychange',onVisibility);
  };
 },[]);
 return <canvas ref={ref} className="festive-snow" data-festive-snow aria-hidden="true"/>;
}
