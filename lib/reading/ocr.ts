import type { Book } from './model';
import { ocrWorkerOptions } from '../ocr-worker-options';
import { cleanLight } from './scan';
export type Line = { x: number; y: number; w: number; h: number };
export type Recognition = { text: string; confidence: number; lines: Line[] };
export async function raster(book: Book, index: number, signal: AbortSignal) {
  const canvas = document.createElement('canvas');
  signal.throwIfAborted();
  if (book.pdf) {
    const page = await book.pdf.getPage(index + 1),
      view = page.getViewport({ scale: 1 });
    const scale = Math.min(
      2.5,
      Math.sqrt(6000000 / (view.width * view.height)),
      8192 / Math.max(view.width, view.height),
    );
    const viewport = page.getViewport({ scale });
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const task = page.render({ canvasContext: canvas.getContext('2d')!, viewport });
    const cancel = () => task.cancel();
    signal.addEventListener('abort', cancel, { once: true });
    try {
      await task.promise;
    } finally {
      signal.removeEventListener('abort', cancel);
    }
  } else {
    const image = new Image();
    image.src = book.pages[index].image!;
    await image.decode();
    const scale = Math.min(
      1,
      Math.sqrt(6000000 / (image.naturalWidth * image.naturalHeight)),
      8192 / Math.max(image.naturalWidth, image.naturalHeight),
    );
    canvas.width = image.naturalWidth * scale;
    canvas.height = image.naturalHeight * scale;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  }
  return canvas;
}
export async function recognizeBatch(
  book: Book,
  indices: number[],
  lang: string,
  signal: AbortSignal,
  report: (message: string) => void,
  save: (index: number, result: Recognition) => void,
  options: { skip: boolean; clean: boolean; hand: boolean },
) {
  if (!['eng', 'tel', 'hin', 'tam', 'kan', 'mal', 'spa', 'fra'].includes(lang))
    throw Error('Choose a supported language.');
  const { createWorker, PSM } = await import('tesseract.js');
  signal.throwIfAborted();
  let label = '',
    read = 0,
    skipped = 0,
    failed = 0;
  const worker = await createWorker(lang, 1, {
    ...ocrWorkerOptions,
    langPath: location.origin + '/vendor/ocr',
    cacheMethod: 'none',
    logger: (m) => {
      if (!signal.aborted && m.status === 'recognizing text')
        report(label + ' · ' + Math.round(m.progress * 100) + '%');
    },
  });
  let rejectStop: (err: unknown) => void = () => {};
  const stopped = new Promise<never>((_, reject) => {
    rejectStop = reject;
  });
  void stopped.catch(() => {});
  const stop = () => {
    rejectStop(signal.reason);
    void worker.terminate().catch(() => {});
  };
  signal.addEventListener('abort', stop, { once: true });
  try {
    signal.throwIfAborted();
    if (options.hand)
      await Promise.race([
        worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT, preserve_interword_spaces: '1' }),
        stopped,
      ]);
    for (const index of indices) {
      signal.throwIfAborted();
      label = 'Page ' + (index + 1) + ' of ' + book.pages.length;
      report(label);
      let canvas: HTMLCanvasElement | undefined;
      try {
        if (options.skip && book.pdf) {
          const items = await (await book.pdf.getPage(index + 1)).getTextContent();
          if (items.items.some((t) => 'str' in t && t.str.trim())) {
            skipped++;
            continue;
          }
        }
        canvas = await raster(book, index, signal);
        signal.throwIfAborted();
        if (options.clean) cleanLight(canvas);
        const { data } = await Promise.race([
          worker.recognize(canvas, {}, { blocks: true, text: true }),
          stopped,
        ]);
        signal.throwIfAborted();
        const lines: Line[] = [],
          texts: string[] = [];
        for (const block of data.blocks ?? [])
          for (const para of block.paragraphs)
            for (const line of para.lines) {
              if (!line.text.trim()) continue;
              const { x0, x1, y0, y1 } = line.bbox;
              texts.push(line.text.trim());
              lines.push({
                x: x0 / canvas.width,
                y: y0 / canvas.height,
                w: (x1 - x0) / canvas.width,
                h: (y1 - y0) / canvas.height,
              });
            }
        const text = texts.join('\n') || data.text.trim();
        if (!text) {
          failed++;
          continue;
        }
        read++;
        save(index, { text, lines, confidence: Math.round(data.confidence) });
      } catch {
        signal.throwIfAborted();
        failed++;
      } finally {
        if (canvas) canvas.width = canvas.height = 0;
      }
      await new Promise((resolve) => setTimeout(resolve, 12));
    }
    return { read, skipped, failed };
  } finally {
    signal.removeEventListener('abort', stop);
    if (!signal.aborted) await worker.terminate().catch(() => {});
  }
}
