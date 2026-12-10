'use client';

import {useState, type MouseEvent, type PointerEvent} from 'react';
import {ArrowUpRight, Layers, RotateCw, Scissors} from 'lucide-react';
import Image from './browser-image';
import {pdfEntries, type HomeTool} from '@/lib/home-catalog';

const studies = [
  {id: 'merge', label: 'Merge', icon: Layers, description: 'Bring separate PDFs into one document.'},
  {id: 'split', label: 'Split', icon: Scissors, description: 'Extract the pages you need.'},
  {id: 'rotate', label: 'Rotate', icon: RotateCw, description: 'Turn selected pages in your PDF.'},
] as const;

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

export function PaperStudy({onOpen}: {onOpen: (event: MouseEvent<HTMLAnchorElement>, tool: HomeTool) => void}) {
  const [selected, setSelected] = useState(0);
  const study = studies[selected];
  const tool = pdfEntries.find(entry => entry.pdfId === study.id)!;
  return <div className="paper-study" role="group" aria-label="Interactive PDF tool preview">
    <div className="study-stage" onPointerMove={pointerMotion} onPointerLeave={resetMotion}>
      <div className="study-field" aria-hidden="true"><i/><i/><i/><i/></div>
      <div className="study-object">
        <Image key={study.id} src={'/home/folio-' + study.id + '.webp'}
          srcSet={'/home/folio-' + study.id + '-small.webp 520w, /home/folio-' + study.id + '.webp 1000w'}
          sizes="(max-width: 700px) 89vw, (max-width: 1360px) 48vw, 650px"
          width={1000} height={800} alt="" fetchPriority={selected === 0 ? 'high' : 'auto'}/>
      </div>
    </div>
    <div className="study-console">
      <div className="study-switch" role="group" aria-label="Preview an operation">
        {studies.map(({id, label, icon: Icon}, index) => <button type="button" key={id}
          aria-pressed={selected === index} onClick={() => setSelected(index)}>
          <Icon size={15} aria-hidden="true"/>{label}</button>)}
      </div>
      <div className="study-caption" aria-live="polite" aria-atomic="true">
        <span>{study.description}</span>
        <a href={tool.href} onClick={e => onOpen(e, tool)}>Open {tool.title} <ArrowUpRight size={14} aria-hidden="true"/></a>
      </div>
    </div>
  </div>;
}
