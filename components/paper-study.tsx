'use client';

import {useState, type MouseEvent, type PointerEvent} from 'react';
import {ArrowUpRight, FileStack, ImageIcon, AudioLines} from 'lucide-react';
import Image from './browser-image';
import {homeTools, type HomeTool} from '@/lib/home-catalog';

// Only the artwork and button contents move. The controls' hit areas stay still.
export function pointerMotion(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== 'mouse' || !matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return;
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty('--drift-x', ((event.clientX - rect.left) / rect.width - .5) * 10 + 'px');
  el.style.setProperty('--drift-y', ((event.clientY - rect.top) / rect.height - .5) * 8 + 'px');
}
export function resetMotion(event: PointerEvent<HTMLElement>) {
  event.currentTarget.style.removeProperty('--drift-x');
  event.currentTarget.style.removeProperty('--drift-y');
}

const stations = [
  {name: 'Documents', icon: FileStack, x: 40, y: 26, paths: ['/tools/merge-pdf','/tools/split-pdf','/tools/compress-pdf']},
  {name: 'Images', icon: ImageIcon, x: 54, y: 49, paths: ['/lab/image-resizer','/lab/image-crop','/lab/image-compressor']},
  {name: 'Media', icon: AudioLines, x: 75, y: 30, paths: ['/media/video-to-gif','/media/video-frame-capture','/media/wav-trim']},
] as const;

export function ToolAtlas({onOpen}: {onOpen: (event: MouseEvent<HTMLAnchorElement>, tool: HomeTool) => void}) {
  const [index, setIndex] = useState(0);
  const active = stations[index];
  return <section className="atlas" aria-label="Tool atlas">
    <div className="atlas-heading"><h2>Tool atlas</h2><span>Select a region</span></div>
    <div className="atlas-map" onPointerMove={pointerMotion} onPointerLeave={resetMotion}>
      <Image src="/home/atlas-terrain.svg" alt="" width={640} height={350} fetchPriority="high"/>
      {stations.map(({name,icon:Icon,x,y},i)=><button type="button" key={name}
        style={{left:x+'%',top:y+'%'}} aria-pressed={index===i} aria-controls="atlas-tools" onClick={()=>setIndex(i)}>
        <Icon size={14} aria-hidden="true"/>{name}</button>)}
    </div>
    <div id="atlas-tools" className="atlas-tools" aria-label={active.name+' tools'}>
      {active.paths.map(path=>{const tool=homeTools.find(item=>item.href===path); return tool && <a key={path} href={path} onClick={e=>onOpen(e,tool)}>{tool.title}<ArrowUpRight size={14} aria-hidden="true"/></a>;})}
    </div>
  </section>;
}
