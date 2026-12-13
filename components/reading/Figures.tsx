import { useEffect, useRef, useState } from 'react';
import { Expand } from 'lucide-react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { acquireReaderRender } from '@/lib/reader-render-queue';

// Page artwork can be raster, vector, or a mixture. Preserve the original
// composition and labels, including vector-only diagrams with no image object.
export function Figures({
  pdf,
  n,
  visible,
  text,
}: {
  pdf: PDFDocumentProxy;
  n: number;
  visible: boolean;
  text: string;
}) {
  const [art, setArt] = useState(false);
  const [expanded, expand] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const crop = useRef<number[] | undefined>(undefined);
  const checked = useRef<boolean | null>(null);
  useEffect(() => {
    if (!visible) return;
    const ctl = new AbortController(),
      signal = ctl.signal;
    const root = host.current!;
    let task: { cancel: () => void } | undefined;
    void (async () => {
      const release = await acquireReaderRender(signal);
      try {
        const page = await pdf.getPage(n + 1);
        if (signal.aborted) return;
        if (checked.current === null) {
          const { OPS } = await import('pdfjs-dist');
          const ops = await page.getOperatorList();
          if (signal.aborted) return;
          const pictures = new Set<number>([
            OPS.paintImageXObject,
            OPS.paintInlineImageXObject,
            OPS.paintImageMaskXObject,
            OPS.paintImageXObjectRepeat,
            OPS.paintFormXObjectBegin,
          ]);
          const box = page.getViewport({ scale: 1 });
          const stack: DOMMatrix[] = [];
          let transform = new DOMMatrix(box.transform);
          const xs: number[] = [],
            ys: number[] = [];
          ops.fnArray.forEach((op, i) => {
            const args = ops.argsArray[i];
            if (op === OPS.save) stack.push(transform);
            else if (op === OPS.restore) transform = stack.pop() ?? transform;
            else if (op === OPS.transform) transform = transform.multiply(new DOMMatrix(args));
            else if (op === OPS.constructPath || pictures.has(op)) {
              const bounds = op === OPS.constructPath ? args?.[2] : [0, 0, 1, 1];
              if (!bounds || bounds.length < 4) return;
              const [a, b, c, d] = bounds;
              const corners = [
                [a, b],
                [c, d],
                [a, d],
                [c, b],
              ].map(([x, y]) => transform.transformPoint({ x, y }));
              const left = Math.min(...corners.map((p) => p.x)),
                right = Math.max(...corners.map((p) => p.x)),
                top = Math.min(...corners.map((p) => p.y)),
                bottom = Math.max(...corners.map((p) => p.y));
              if (
                ![left, right, top, bottom].every(Number.isFinite) ||
                right < 0 ||
                bottom < 0 ||
                left > box.width ||
                top > box.height
              )
                return;
              if (right - left > 0.96 * box.width && bottom - top > 0.93 * box.height) return;
              if (right - left < 5 && bottom - top < 5) return;
              xs.push(left, right);
              ys.push(top, bottom);
            }
          });
          if (xs.length && xs.length < 12000) {
            const left = Math.max(0, Math.min(...xs) - 10),
              top = Math.max(0, Math.min(...ys) - 12),
              right = Math.min(box.width, Math.max(...xs) + 10),
              bottom = Math.min(box.height, Math.max(...ys) + 12);
            if (right - left > box.width * 0.15 && bottom - top > box.height * 0.07)
              crop.current = [left, top, right - left, bottom - top];
          }
          checked.current =
            !!crop.current ||
            ops.fnArray.some((i) => pictures.has(i)) ||
            ops.fnArray.filter((i) => i === OPS.constructPath).length >= 3 ||
            /\b(fig(?:ure)?\.?\s*\d|chart|diagram|illustration)\b/i.test(text);
        }
        if (!checked.current) return;
        setArt(true);
        const base = page.getViewport({ scale: 1 });
        const scale = Math.min((expanded ? 1800 : 850) / base.width, 2600 / base.height);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        canvas.setAttribute('aria-label', 'Original illustrations and captions on page ' + (n + 1));
        const job = page.render({ canvasContext: canvas.getContext('2d')!, viewport });
        task = job;
        await job.promise;
        if (signal.aborted) return;
        if (!expanded && crop.current) {
          const [x, y, w, h] = crop.current.map((v) => v * scale);
          const detail = document.createElement('canvas');
          detail.width = Math.ceil(w);
          detail.height = Math.ceil(h);
          detail.setAttribute('aria-label', 'Figure on page ' + (n + 1));
          detail.getContext('2d')!.drawImage(canvas, x, y, w, h, 0, 0, w, h);
          root.replaceChildren(detail);
        } else root.replaceChildren(canvas);
      } finally {
        release();
      }
    })().catch(() => {
      /* The original page is always available in Appearance. */
    });
    return () => {
      ctl.abort();
      task?.cancel();
      root.replaceChildren();
    };
  }, [pdf, n, visible, expanded, text]);
  return (
    <figure hidden={!art} className="rr-figures" data-expanded={expanded}>
      <button
        aria-label={(expanded ? 'Reduce preview' : 'Figures & original layout') + ' · ' + (n + 1)}
        aria-expanded={expanded}
        onClick={() => expand(!expanded)}
      >
        <Expand />
      </button>
      <div ref={host} className="rr-figure-canvas" />
    </figure>
  );
}
