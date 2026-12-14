import type { PDFPageProxy } from 'pdfjs-dist';
import { acquireReaderRender } from '@/lib/reader-render-queue';

// Keep a low-resolution page underneath while the visible crop is rendered.
// Even at 10x zoom, the extra bitmap is bounded by the pane, not the page.
export function sharpen(root: HTMLDivElement, page: PDFPageProxy, scale: number, rotation = page.rotate) {
  const scroll = root.closest<HTMLElement>('.rr-scroll')!;
  const viewport = page.getViewport({ scale, rotation });
  let timer = 0,
    stopped = false;
  let previous: HTMLCanvasElement | undefined;
  let cancel = () => {};
  async function draw() {
    if (stopped) return;
    const crop = scroll.getBoundingClientRect(),
      full = root.getBoundingClientRect();
    const x = Math.max(0, Math.floor(crop.left - full.left) - 100),
      y = Math.max(0, Math.floor(crop.top - full.top) - 100);
    const w = Math.min(viewport.width - x, crop.width + 200),
      h = Math.min(viewport.height - y, crop.height + 200);
    if (w <= 0 || h <= 0 || full.top > crop.bottom || full.left > crop.right) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(4000000 / (w * h)), 8192 / w, 8192 / h);
    const controller = new AbortController(),
      signal = controller.signal;
    let render: ReturnType<typeof page.render> | undefined;
    cancel = () => {
      controller.abort();
      render?.cancel();
    };
    const release = await acquireReaderRender(signal);
    try {
      signal.throwIfAborted();
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(w * ratio);
      canvas.height = Math.ceil(h * ratio);
      canvas.setAttribute('aria-hidden', 'true');
      canvas.className = 'rr-detail';
      Object.assign(canvas.style, {
        left: x + 'px',
        top: y + 'px',
        width: w + 'px',
        height: h + 'px',
        pointerEvents: 'none',
      });
      render = page.render({
        canvasContext: canvas.getContext('2d')!,
        viewport,
        transform: [ratio, 0, 0, ratio, -x * ratio, -y * ratio],
      });
      await render.promise;
      if (!signal.aborted && !stopped) {
        previous?.remove();
        previous = canvas;
        root.insertBefore(canvas, root.firstElementChild?.nextSibling ?? null);
      }
    } finally {
      release();
    }
  }
  function request() {
    cancel();
    clearTimeout(timer);
    timer = window.setTimeout(() => void draw().catch(() => {}), 110);
  }
  scroll.addEventListener('scroll', request, { passive: true });
  const resize = new ResizeObserver(request);
  resize.observe(scroll);
  return () => {
    stopped = true;
    cancel();
    clearTimeout(timer);
    resize.disconnect();
    scroll.removeEventListener('scroll', request);
    previous?.remove();
  };
}
