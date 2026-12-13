import { useEffect, useRef } from 'react';
import type { Book } from '@/lib/reading/model';
import { acquireReaderRender } from '@/lib/reader-render-queue';

function Thumb({ book, n }: { book: Book; n: number }) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = panel.current!,
      pdf = book.pdf;
    if (!pdf) return;
    let stop = () => {};
    const observer = new IntersectionObserver(
      ([entry]) => {
        stop();
        if (!entry.isIntersecting) return;
        const controller = new AbortController(),
          signal = controller.signal;
        let task: { cancel: () => void } | undefined;
        stop = () => {
          controller.abort();
          task?.cancel();
          host.replaceChildren();
        };
        void (async () => {
          const unlock = await acquireReaderRender(signal);
          try {
            const p = await pdf.getPage(n + 1);
            if (signal.aborted) return;
            const base = p.getViewport({ scale: 1 });
            const viewport = p.getViewport({ scale: Math.min(190 / base.width, 255 / base.height) });
            const canvas = document.createElement('canvas');
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            const job = p.render({ canvasContext: canvas.getContext('2d')!, viewport });
            task = job;
            await job.promise;
            if (!signal.aborted) host.replaceChildren(canvas);
          } finally {
            unlock();
          }
        })().catch(() => {
          /* Page labels remain usable if preview rendering fails. */
        });
      },
      { root: host.closest('dialog'), rootMargin: '150px' },
    );
    observer.observe(host);
    return () => {
      observer.disconnect();
      stop();
    };
  }, [book, n]);
  return <div className="rr-preview" aria-hidden="true" ref={panel} />;
}
export function Previews({ book, page, jump }: { book: Book; page: number; jump: (n: number) => void }) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    row.current?.querySelector('[aria-current=page]')?.scrollIntoView({ block: 'nearest' });
  }, [page]);
  return (
    <div ref={row} className="rr-previews">
      {book.pages.map((leaf, i) => (
        <button key={i} aria-current={page === i ? 'page' : undefined} onClick={() => jump(i)}>
          <Thumb book={book} n={i} />
          {leaf.label}
        </button>
      ))}
    </div>
  );
}
