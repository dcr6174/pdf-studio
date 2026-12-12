'use client';
import { useEffect, useRef } from 'react';
import type { TextWorkerClient } from '@/lib/text-worker-client';

type StripProps = {
  render: TextWorkerClient;
  bytes: Uint8Array;
  page: number;
  count: number;
  busy: boolean;
  jump: (next: number) => void;
};

function PagePreview({ render, bytes, page }: Pick<StripProps, 'render' | 'bytes' | 'page'>) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    let active = true;
    node.hidden = true;
    if (bytes.byteLength > 12 * 1024 * 1024) return;
    const task = window.setTimeout(() => {
      if (!active) return;
      void render
        .inspect(bytes, page, 0.22)
        .then(({ width, height, rgba }) => {
          if (!active) return;
          node.width = width;
          node.height = height;
          node
            .getContext('2d')
            ?.putImageData(new ImageData(new Uint8ClampedArray(rgba), width, height), 0, 0);
          node.hidden = false;
        })
        .catch(() => {
          /* Page numbers still allow navigation if a preview fails. */
        });
    }, 200);
    return () => {
      active = false;
      window.clearTimeout(task);
    };
  }, [render, bytes, page]);
  return <canvas aria-hidden="true" ref={canvas} hidden />;
}

/** Bound the preview queue and DOM even on long documents. */
export function TextPageStrip({ render, bytes, page, count, busy, jump }: StripProps) {
  const start = Math.max(0, Math.min(page - 2, count - 5));
  return (
    <nav className="nt-pages" aria-label="Page thumbnails">
      <span>Pages</span>
      {start > 0 && (
        <button disabled={busy} onClick={() => jump(start - 1)}>
          Earlier
        </button>
      )}
      {Array.from({ length: Math.min(5, count) }, (_, n) => start + n).map((i) => (
        <button
          key={i}
          aria-current={i === page ? 'page' : undefined}
          aria-label={'Go to page ' + (i + 1)}
          disabled={busy}
          onClick={() => {
            if (i !== page) jump(i);
          }}
        >
          <PagePreview render={render} bytes={bytes} page={i} />
          {i + 1}
        </button>
      ))}
      {start + 5 < count && (
        <button disabled={busy} onClick={() => jump(start + 5)}>
          Later
        </button>
      )}
    </nav>
  );
}
