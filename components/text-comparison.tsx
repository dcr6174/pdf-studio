'use client';

import { useLayoutEffect, useRef } from 'react';
import type { TextView, TextEditResult } from '@/lib/text-worker-protocol';

export type Comparison = {
  readOnly?: boolean;
  before: TextView;
  after: TextView;
  result: TextEditResult;
  top: number;
  bottom: number;
};

function Excerpt({ view, top, bottom }: { view: TextView; top: number; bottom: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const canvas = ref.current!;
    canvas.width = view.width;
    canvas.height = Math.ceil(view.height * (bottom - top));
    const offset = Math.floor(view.height * top);
    const pixels = new Uint8ClampedArray(
      view.rgba.slice(offset * view.width * 4, (offset + canvas.height) * view.width * 4),
    );
    canvas.getContext('2d')!.putImageData(new ImageData(pixels, view.width), 0, 0);
  }, [view, top, bottom]);
  return <canvas ref={ref} />;
}

export function TextComparison({
  preview,
  back,
  save,
}: {
  preview: Comparison;
  back: () => void;
  save: () => void;
}) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {ref.current?.focus();}, []);
  return (
    <section className="nt-compare" ref={ref} tabIndex={-1} aria-label="Compare PDF changes"
      onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();back();}}}>
      <h2>Check your edit</h2>
      <p>{preview.result.fontStatus}</p>
      <div className="nt-excerpts">
        {(['before', 'after'] as const).map((key) => (
          <figure key={key}>
            <figcaption>{key === 'before' ? 'Before' : 'After'}</figcaption>
            <Excerpt view={preview[key]} top={preview.top} bottom={preview.bottom} />
          </figure>
        ))}
      </div>
      <footer>
        <button onClick={back}>{preview.readOnly ? 'Close' : 'Keep editing'}</button>
        {!preview.readOnly && (
          <button className="nt-primary" onClick={save}>
            Use this change
          </button>
        )}
      </footer>
    </section>
  );
}
