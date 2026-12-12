'use client';
import {useState} from 'react';
import './export-stamp.css';

/** The check stays drawn when the animation finishes or motion is reduced. */
export function ExportStamp(){
 const [play,replay]=useState(0);
 return <button className="export-stamp" type="button" aria-label="Replay completion animation" title="Replay animation" onClick={()=>replay(n=>n+1)}>
  <svg key={play} aria-hidden="true" viewBox="0 0 128 100" fill="none">
   <g className="stamp-sheets">
    <rect x="34" y="19" width="51" height="68" rx="9" transform="rotate(-11 59 53)" fill="currentColor" opacity=".25"/>
    <path d="M48 12h26l16 16v45a8 8 0 0 1-8 8H48a8 8 0 0 1-8-8V20a8 8 0 0 1 8-8Z" fill="var(--card)" stroke="currentColor" strokeWidth="2.5"/>
    <path d="M74 13v10a6 6 0 0 0 6 6h9" stroke="currentColor" strokeWidth="2.5"/>
    <path d="M51 35h13M51 46h25M51 57h16" stroke="currentColor" opacity=".55" strokeWidth="4" strokeLinecap="round"/>
   </g>
   <g className="stamp-seal">
    <circle cx="84" cy="70" r="20" fill="#138158" stroke="var(--card)" strokeWidth="4"/>
    <path className="stamp-tick" d="m75 70 6 6 12-13" pathLength="1" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
   </g>
   <g className="stamp-burst" strokeWidth="3.5" strokeLinecap="round">
    <path d="m20 36-6-3m87 6 6-5m3 26 7-1M18 65l-6 3" stroke="currentColor"/>
    <path d="m30 16-3-6m68 8 4-6m-65 68-4 5" stroke="#eea538"/>
   </g>
  </svg>
 </button>;
}
