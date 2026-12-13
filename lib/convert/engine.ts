import tableWorkerUrl from './data.worker.ts?worker&url';
import { formats, matches, type Format, type Source, type Settings } from './formats';
import { exportFilename } from '../export-filename';

export type Result = { blob: Blob; name: string; note?: string };
export type Task = {
  file: File;
  from: Source;
  to: Format;
  options: Settings;
  signal: AbortSignal;
  progress: (value: number) => void;
};
type Payload = { blob: Blob; note?: string; zip?: boolean };

export function canvasBlob(canvas: HTMLCanvasElement, mime: string, quality = 0.9) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => {
        if (!blob?.size || blob.type !== mime)
          reject(
            Error(
              'This browser cannot export ' +
                mime.split('/')[1].toUpperCase() +
                '. Choose a different format.',
            ),
          );
        else resolve(blob);
      },
      mime,
      quality,
    ),
  );
}

function createCanvas(w: number, h: number) {
  if (!w || !h || w * h > 24000000 || Math.max(w, h) > 16384)
    throw Error('Use an image up to 24 megapixels and 16,384 pixels per edge.');
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext('2d');
  if (!context) throw Error('The image is too large for this device.');
  return { canvas, context };
}

async function bitmap(file: Blob) {
  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    image.src = url;
    await image.decode();
    return image;
  } catch {
    throw Error('This image could not be decoded. Try a different file.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function photo({ file, from, to, options, signal }: Task): Promise<Payload> {
  const image = await bitmap(file);
  signal.throwIfAborted();
  const { canvas, context } = createCanvas(image.naturalWidth, image.naturalHeight);
  try {
    if (to === 'jpg') {
      context.fillStyle = options.matte;
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    context.drawImage(image, 0, 0);
    if (to === 'pdf') {
      const { PDFDocument } = await import('pdf-lib');
      const pdf = await PDFDocument.create();
      const source = from === 'jpg' ? 'image/jpeg' : 'image/png';
      const bytes = await (await canvasBlob(canvas, source, 0.97)).arrayBuffer();
      const embedded = source === 'image/png' ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
      const [w, h] = canvas.width > canvas.height ? [842, 595] : [595, 842];
      const size = embedded.scaleToFit(w - 48, h - 48);
      pdf.addPage([w, h]).drawImage(embedded, { ...size, x: (w - size.width) / 2, y: (h - size.height) / 2 });
      return { blob: new Blob([new Uint8Array(await pdf.save())], { type: 'application/pdf' }) };
    }
    const blob = await canvasBlob(canvas, formats[to][2], options.quality / 100);
    const result = await bitmap(blob);
    if (result.naturalWidth !== canvas.width || result.naturalHeight !== canvas.height)
      throw Error('Image verification failed. Try a smaller file.');
    return { blob, note: canvas.width + ' × ' + canvas.height + ' px' };
  } finally {
    canvas.width = canvas.height = 0;
  }
}

async function documentOutput({ file, from, to, signal, progress }: Task): Promise<Payload> {
  const data = await file.arrayBuffer();
  const { decodeTextFile, textToPDF } = await import('../text-document');
  const text =
    from === 'docx'
      ? (await (await import('mammoth/mammoth.browser.js')).extractRawText({ arrayBuffer: data })).value
      : decodeTextFile(new Uint8Array(data));
  if (!text.trim()) throw Error('There is no readable text in this document.');
  if (to === 'txt') return { blob: new Blob([text], { type: 'text/plain' }) };
  if (text.length > 200000) throw Error('Split this document into sections under 200,000 characters.');
  signal.throwIfAborted();
  const font = await fetch('/fonts/NotoSans-Regular.ttf', { signal });
  if (!font.ok) throw Error('The local document font is unavailable. Reload and retry.');
  progress(32);
  const output = await textToPDF(text, new Uint8Array(await font.arrayBuffer()), { signal });
  return { blob: new Blob([new Uint8Array(output)], { type: 'application/pdf' }) };
}

async function pdfOutput({ file, to, options, signal, progress }: Task): Promise<Payload> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const { renderer, ranges } = await import('../pdf-engine');
  signal.throwIfAborted();
  if (to === 'docx') {
    const { convertWord } = await import('../word-conversion');
    const word = await convertWord(
      bytes,
      'document',
      { wordMode: options.appearance ? 'appearance' : 'editable' },
      progress,
      signal,
    );
    return { blob: word.blob, note: word.warnings?.join(' ') };
  }
  const doc = await renderer(bytes);
  try {
    if (doc.numPages > 5000 || options.pages.length > 120) throw Error('Use fewer pages or a shorter range.');
    const selected = ranges(options.pages, doc.numPages);
    if (!selected.length || selected.length > (to === 'txt' ? 1000 : 80))
      throw Error('Select up to ' + (to === 'txt' ? 1000 : 80) + ' pages at a time.');
    const pages: string[] = [];
    const missing: number[] = [];
    const images: Result[] = [];
    let size = 0;
    for (const i of selected) {
      signal.throwIfAborted();
      const page = await doc.getPage(i + 1);
      try {
        if (to === 'txt') {
          const text = (await page.getTextContent()).items
            .map((run) => ('str' in run ? run.str + (run.hasEOL ? '\n' : ' ') : ''))
            .join('')
            .trim();
          if (!text) missing.push(i + 1);
          pages.push(text);
        } else {
          const viewport = page.getViewport({ scale: 1.6 });
          const { canvas, context } = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
          try {
            const render = page.render({ canvasContext: context, viewport, background: '#ffffff' });
            const cancel = () => render.cancel();
            signal.addEventListener('abort', cancel, { once: true });
            try {
              await render.promise;
            } finally {
              signal.removeEventListener('abort', cancel);
            }
            const blob = await canvasBlob(canvas, formats[to][2], options.quality / 100);
            size += blob.size;
            if (size > 100 * 1024 * 1024)
              throw Error('Export fewer pages at a time. This selection exceeds 100 MiB.');
            images.push({ blob, name: 'page-' + String(i + 1).padStart(4, '0') + '.' + to });
          } finally {
            canvas.width = canvas.height = 0;
          }
        }
      } finally {
        page.cleanup();
      }
      progress(Math.round(((images.length + pages.length) / selected.length) * 92));
    }
    if (to === 'txt') {
      if (missing.length === pages.length) throw Error('No selectable text. Use Searchable PDF (OCR) first.');
      return {
        blob: new Blob([pages.join('\n\n\f\n\n')], { type: 'text/plain' }),
        note: missing.length ? 'No text on pages ' + missing.join(', ') + '. Use OCR for scans.' : undefined,
      };
    }
    if (images.length === 1) return { blob: images[0].blob };
    return { blob: await zipResults(images, signal), zip: true, note: images.length + ' pages in a ZIP' };
  } finally {
    await doc.destroy();
  }
}

function table(task: Task): Promise<Payload> {
  const { file, from, to, options, signal } = task;
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL(tableWorkerUrl, window.location.origin), { type: 'module' });
    const cleanup = () => {
      signal.removeEventListener('abort', cancel);
      worker.terminate();
    };
    const cancel = () => {
      cleanup();
      reject(Error('Cancelled'));
    };
    signal.addEventListener('abort', cancel, { once: true });
    worker.onerror = () => {
      cleanup();
      reject(Error('Could not open the data converter. Reload and retry.'));
    };
    worker.onmessage = (e) => {
      cleanup();
      if (e.data.error) reject(Error(e.data.error));
      else resolve(e.data);
    };
    worker.postMessage({ file, from, to, options });
  });
}

export async function zipResults(results: Result[], signal: AbortSignal) {
  if (results.reduce((sum, item) => sum + item.blob.size, 0) > 128 * 1024 * 1024)
    throw Error('The ZIP would be too large. Download the files individually.');
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  const used = new Set<string>();
  for (const { name, blob } of results) {
    const safe = name.replace(/[/\\]/g, '-');
    let candidate = safe;
    let suffix = 2;
    while (used.has(candidate.toLowerCase())) candidate = safe.replace(/(\.[^.]+)$/, ' (' + suffix++ + ')$1');
    used.add(candidate.toLowerCase());
    zip.file(candidate, blob);
  }
  signal.throwIfAborted();
  return zip.generateAsync({ type: 'blob' });
}

export async function convert(task: Task): Promise<Result> {
  const { from, to, file, signal } = task;
  signal.throwIfAborted();
  if (!matches(from, to)) throw Error('Choose another destination for this file.');
  let payload: Payload;
  switch (formats[from][0]) {
    case 'Images':
      payload = await photo(task);
      break;
    case 'Documents':
      payload = from === 'pdf' ? await pdfOutput(task) : await documentOutput(task);
      break;
    case 'Data':
      payload = await table(task);
      break;
    default:
      payload = await (await import('./media')).mediaOutput(task);
  }
  signal.throwIfAborted();
  const { blob, note, zip } = payload;
  if (!blob?.size) throw Error('No output was created. Try another file.');
  const ext = zip ? 'zip' : to;
  const name = exportFilename('Converted', 'output.' + ext, '', file.name);
  return { blob, name, note };
}
