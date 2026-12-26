import { gutterFromWords, inspectPrint, turn } from './ocr-layout';
import type { Book } from './model';
import { ocrWorkerOptions } from '../ocr-worker-options';
import { cleanLight } from './scan';
export type Line = { angle?: number; x: number; y: number; w: number; h: number };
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
  options: { skip: boolean; clean: boolean; hand: boolean; columns?: string },
) {
  if (!['eng', 'tel', 'hin', 'tam', 'kan', 'mal', 'spa', 'fra'].includes(lang))
    throw Error('Choose a supported language.');
  const engine = await import('tesseract.js');
  const { createWorker, PSM } = engine.default ?? engine;
  signal.throwIfAborted();
  let label = '',
    read = 0,
    skipped = 0,
    failed = 0,
    errors = 0;
  const worker = await createWorker(lang, 1, {
    ...ocrWorkerOptions,
    langPath: location.origin + '/vendor/ocr',
    cacheMethod: 'none',
    logger: (m) => {
      if (!signal.aborted && m.status === 'recognizing text')
        report(label + ' · ' + Math.round(m.progress * 100) + '%');
    },
  });
  if (signal.aborted) {
    await worker.terminate().catch(() => {});
    signal.throwIfAborted();
  }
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
        const readImage = async (image: HTMLCanvasElement) => {
          const { data } = await Promise.race([
            worker.recognize(image, {}, { blocks: true, text: true }),
            stopped,
          ]);
          signal.throwIfAborted();
          return data;
        };
        const layout = inspectPrint(canvas);
        let angle = 0;
        let data = await readImage(canvas);
        if (layout.sideways || (!data.text.trim() && !options.hand)) {
          for (const right of [true, false]) {
            const rotated = turn(canvas, right);
            try {
              const candidate = await readImage(rotated);
              if (candidate.text.trim() && (!data.text.trim() || candidate.confidence > data.confidence)) {
                data = candidate;
                angle = right ? 90 : 270;
              }
            } finally {
              rotated.width = rotated.height = 0;
            }
          }
        }
        const width = angle ? canvas.height : canvas.width;
        const height = angle ? canvas.width : canvas.height;
        const regions: { text: string; box: Line; column: number }[] = [];
        // Auto used to rely on the ink projection alone. A narrow gutter (a real
        // two-column page often has one only a few percent wide) slipped under its
        // threshold, so the two columns came back interleaved row by row. The
        // recognised words give the same answer without guessing: a band in the
        // middle that no word crosses is a column break.
        const words = (data.blocks ?? [])
          .flatMap((block) => block.paragraphs)
          .flatMap((para) => para.lines)
          .flatMap((line) => line.words ?? []);
        const detected =
          layout.gutter ||
          gutterFromWords(words.map((word) => ({ x0: word.bbox.x0, x1: word.bbox.x1 })), angle ? canvas.height : canvas.width);
        const split =
          !angle && options.columns !== 'Single'
            ? options.columns === 'Two'
              ? layout.gutter || 0.5
              : detected
            : 0;
        for (const block of data.blocks ?? [])
          for (const para of block.paragraphs)
            for (const line of para.lines) {
              if (!line.text.trim()) continue;
              const pieces =
                split && line.words?.length
                  ? [0, 1].map((col) => {
                      const words = line.words.filter(
                        (word) => Number((word.bbox.x0 + word.bbox.x1) / 2 >= split * width) === col,
                      );
                      if (!words.length) return;
                      return {
                        text: words.map((w) => w.text).join(' '),
                        bbox: { ...line.bbox, x0: words[0].bbox.x0, x1: words[words.length - 1].bbox.x1 },
                        col,
                      };
                    })
                  : [{ text: line.text, bbox: line.bbox, col: 0 }];
              for (const piece of pieces) {
                if (!piece?.text.trim()) continue;
                const { x0, x1, y0, y1 } = piece.bbox;
                const x = x0 / width,
                  y = y0 / height,
                  w = (x1 - x0) / width,
                  h = (y1 - y0) / height;
                const box =
                  angle === 90
                    ? { x: y, y: 1 - x - w, w: h, h: w, angle }
                    : angle === 270
                      ? { x: 1 - y - h, y: x, w: h, h: w, angle }
                      : { x, y, w, h };
                regions.push({ text: piece.text.trim(), box, column: piece.col });
              }
            }
        if (split) regions.sort((a, b) => a.column - b.column || a.box.y - b.box.y);
        const lines = regions.map((r) => r.box);
        const text = regions.map((r) => r.text).join('\n') || data.text.trim();
        if (!text) {
          failed++;
          continue;
        }
        read++;
        save(index, { text, lines, confidence: Math.round(data.confidence) });
      } catch {
        signal.throwIfAborted();
        errors++;
        failed++;
      } finally {
        if (canvas) canvas.width = canvas.height = 0;
      }
      await new Promise((resolve) => setTimeout(resolve, 12));
    }
    return { read, skipped, failed, errors };
  } finally {
    signal.removeEventListener('abort', stop);
    if (!signal.aborted) await worker.terminate().catch(() => {});
  }
}
