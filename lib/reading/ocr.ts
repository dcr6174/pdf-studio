import type { Book } from './model';
import { ocrWorkerOptions } from '../ocr-worker-options';

export async function recognize(
  book: Book,
  index: number,
  lang: string,
  signal: AbortSignal,
  report: (message: string) => void,
) {
  if (!['eng', 'hin', 'tel'].includes(lang)) throw Error('Choose a supported language.');
  const { createWorker } = await import('tesseract.js');
  const canvas = document.createElement('canvas');
  let input: HTMLCanvasElement | HTMLImageElement = canvas;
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
    signal.addEventListener('abort', () => task.cancel(), { once: true });
    await task.promise;
  } else {
    const image = new Image();
    image.src = book.pages[index].image!;
    await image.decode();
    const scale = Math.min(1, Math.sqrt(6000000 / (image.naturalWidth * image.naturalHeight)));
    if (scale === 1) input = image;
    else {
      canvas.width = image.naturalWidth * scale;
      canvas.height = image.naturalHeight * scale;
      canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
    }
  }
  signal.throwIfAborted();
  const worker = await createWorker(lang, 1, {
    ...ocrWorkerOptions,
    langPath: location.origin + '/vendor/ocr',
    cacheMethod: 'none',
    logger: (m) => {
      if (!signal.aborted && m.status === 'recognizing text')
        report('Recognizing text · ' + Math.round(m.progress * 100) + '%');
    },
  });
  const stop = () => {
    void worker.terminate();
  };
  signal.addEventListener('abort', stop, { once: true });
  try {
    signal.throwIfAborted();
    const { data } = await worker.recognize(input);
    return { text: data.text.trim(), confidence: Math.round(data.confidence) };
  } finally {
    signal.removeEventListener('abort', stop);
    canvas.width = 0;
    canvas.height = 0;
    await worker.terminate().catch(() => {});
  }
}
