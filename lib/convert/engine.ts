import photoWorkerUrl from './photo.worker.ts?worker&url';
import { usesImageCodec } from './photo-formats';
import heicWorkerUrl from './heic.worker.ts?worker&url';
import imageWorkerUrl from './image.worker.ts?worker&url';
import { execute } from './worker-task';
import { rasterize, type Raster } from './raster';
import { checkSize } from './probe';
import { readZipManifest } from '../zip-manifest-compare';
import tableWorkerUrl from './data.worker.ts?worker&url';
import { formats, matches, transcodes, type Format, type Source, type Settings } from './formats';
import { exportFilename } from '../export-filename';

export type Result = { blob: Blob; name: string; note?: string; preview?: string[][] | Blob };
export type Task = {
  jobId: number;
  generation: number;
  file: File;
  from: Source;
  to: Format;
  options: Settings;
  signal: AbortSignal;
  progress: (value: number) => void;
};
type Payload = Omit<Result, 'name'> & { zip?: boolean };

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
  checkSize(w, h);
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

async function photo(task: Task): Promise<Payload> {
  const { file, to, options, signal, progress } = task;
  let raster: Raster | undefined;
  if (task.from === 'heic') {
    if (
      typeof OffscreenCanvas === 'undefined' ||
      typeof Worker === 'undefined' ||
      typeof createImageBitmap !== 'function'
    )
      throw Error('HEIC needs a browser with offscreen image decoding. Update your browser and retry.');
    raster = await execute<Raster>(heicWorkerUrl, task);
  } else if (
    typeof OffscreenCanvas !== 'undefined' &&
    typeof createImageBitmap === 'function' &&
    typeof Worker !== 'undefined'
  ) {
    const answer = await execute<Raster | { fallback: true }>(imageWorkerUrl, task);
    if (!('fallback' in answer)) raster = answer;
  }
  if (!raster) {
    const image = await bitmap(file);
    signal.throwIfAborted();
    raster = await rasterize(task, image, false);
  }
  signal.throwIfAborted();
  progress(60);
  const { blob, width, height } = raster;
  if (to !== 'pdf') {
    const result = await bitmap(blob);
    if (result.naturalWidth !== width || result.naturalHeight !== height)
      throw Error('Image verification failed. Try a smaller file.');
    return { blob, note: width + ' × ' + height + ' px' };
  }
  const { PDFDocument } = await import('pdf-lib');
  const pdf = await PDFDocument.create();
  const bytes = await blob.arrayBuffer();
  signal.throwIfAborted();
  const embedded = blob.type === 'image/png' ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
  const landscape = options.orientation === 'auto' ? width > height : options.orientation === 'landscape';
  const page = options.paper === 'letter' ? [612, 792] : [595, 842];
  const [w, h] = landscape ? page.reverse() : page;
  const size = embedded.scaleToFit(w - options.margin * 2, h - options.margin * 2);
  pdf.addPage([w, h]).drawImage(embedded, { ...size, x: (w - size.width) / 2, y: (h - size.height) / 2 });
  return {
    blob: new Blob([new Uint8Array(await pdf.save())], { type: 'application/pdf' }),
    note: options.paper.toUpperCase() + ' · ' + (landscape ? 'Landscape' : 'Portrait'),
  };
}
// Preserve PDF page boundaries in exported TXT. Replace form feeds only when
// wrapping a UTF-8 text file into a new flowing PDF, never inside UTF-16 units.
function textBytes(data: ArrayBuffer) {
  const bytes = new Uint8Array(data);
  if (!((bytes[0] === 255 && bytes[1] === 254) || (bytes[0] === 254 && bytes[1] === 255))) {
    for (let i = 0; i < bytes.length; i++) if (bytes[i] === 12) bytes[i] = 10;
  }
  return bytes;
}

async function documentOutput({ file, from, to, signal, progress, options }: Task): Promise<Payload> {
  const data = await file.arrayBuffer();
  signal.throwIfAborted();
  if (from === 'pptx') {
    const { renderVisualPptx } = await import('../powerpoint-visual');
    const output = await renderVisualPptx(new Uint8Array(data), {
      signal,
      progress: (fraction) => progress(12 + 78 * fraction),
    });
    return {
      blob: new Blob([new Uint8Array(output)], { type: 'application/pdf' }),
      note: 'Original slide size. Helvetica replaces source fonts; review the PDF before sharing.',
    };
  }
  if (from === 'docx' && to === 'pdf' && options.structuredWordPdf) {
    const { renderStructuredDocx } = await import('../docx-structured-pdf');
    progress(20);
    const { pdf, pages, tables } = await renderStructuredDocx(
      new Uint8Array(data),
      options.paper === 'letter' ? 'US Letter' : 'A4',
      signal,
    );
    signal.throwIfAborted();
    return {
      blob: new Blob([new Uint8Array(pdf)], { type: 'application/pdf' }),
      note: `${pages} ${pages === 1 ? 'page' : 'pages'} · ${tables} ${tables === 1 ? 'table' : 'tables'} · Reflowed layout. Review before sharing.`,
    };
  }
  const { decodeTextFile, textToPDF } = await import('../text-document');
  const text =
    from === 'docx'
      ? (await (await import('mammoth/mammoth.browser.js')).extractRawText({ arrayBuffer: data })).value
      : decodeTextFile(textBytes(data));
  if (!text.trim()) throw Error('There is no readable text in this document.');
  if (to === 'txt') return { blob: new Blob([text], { type: 'text/plain' }) };
  if (text.length > 200000) throw Error('Split this document into sections under 200,000 characters.');
  signal.throwIfAborted();
  const font = await fetch('/fonts/NotoSans-Regular.ttf', { signal });
  if (!font.ok) throw Error('The local document font is unavailable. Reload and retry.');
  progress(32);
  const output = await textToPDF(text, new Uint8Array(await font.arrayBuffer()), {
    signal,
    paper: options.paper,
    size: options.fontSize,
  });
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
          const viewport = page.getViewport({ scale: options.dpi / 72 });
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
    return {
      blob: await zipResults(images, signal),
      zip: true,
      preview: images[0].blob,
      note: images.length + ' pages in a ZIP',
    };
  } finally {
    await doc.destroy();
  }
}

export async function zipResults(results: Result[], signal: AbortSignal, manifest = false) {
  if (results.reduce((sum, item) => sum + item.blob.size, 0) > 128 * 1024 * 1024)
    throw Error('The ZIP would be too large. Download the files individually.');
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  const used = new Set<string>();
  const files: { name: string; bytes: number; type: string }[] = [];
  for (const { name, blob } of results) {
    const safe = name.replace(/[/\\]/g, '-');
    let candidate = safe;
    let suffix = 2;
    while (used.has(candidate.toLowerCase())) candidate = safe.replace(/(\.[^.]+)$/, ' (' + suffix++ + ')$1');
    used.add(candidate.toLowerCase());
    files.push({ name: candidate, bytes: blob.size, type: blob.type });
    zip.file(candidate, blob);
  }
  signal.throwIfAborted();
  if (manifest) zip.file('manifest.json', JSON.stringify({ files }, null, 2));
  const blob = await zip.generateAsync({ type: 'blob' });
  signal.throwIfAborted();
  const { entries } = await readZipManifest(blob);
  if (
    entries.length !== files.length + Number(manifest) ||
    files.some((f) => !entries.some((e) => e.path === f.name && e.bytes === f.bytes))
  )
    throw Error('ZIP verification failed. Download the individual files.');
  return blob;
}

export async function convert(task: Task): Promise<Result> {
  const { from, to, file, signal } = task;
  signal.throwIfAborted();
  if (!matches(from, to)) throw Error('Choose another destination for this file.');
  let payload: Payload;
  if (transcodes(to)) payload = await (await import('./transcode')).transcode(task);
  else
    switch (formats[from][0]) {
      case 'Images':
        payload = usesImageCodec(from, to) ? await execute<Payload>(photoWorkerUrl, task) : await photo(task);
        break;
      case 'Documents':
        payload = from === 'pdf' ? await pdfOutput(task) : await documentOutput(task);
        break;
      case 'Captions': {
        const { convertCaptions } = await import('./captions');
        signal.throwIfAborted();
        payload = convertCaptions(await file.text(), from, to, task.options);
        break;
      }
      case 'Data':
        payload = await execute<Payload>(tableWorkerUrl, task);
        break;
      default:
        payload = await (await import('./media')).mediaOutput(task);
    }
  signal.throwIfAborted();
  const { blob, note, zip } = payload;
  if (!blob?.size) throw Error('No output was created. Try another file.');
  task.progress(99);
  if (!zip) {
    if (to === 'pdf') {
      const { PDFDocument } = await import('pdf-lib');
      const document = await PDFDocument.load(await blob.arrayBuffer(), { updateMetadata: false });
      if (!document.getPageCount()) throw Error('The PDF has no pages.');
    } else if (to === 'docx' || to === 'xlsx') {
      const { entries } = await readZipManifest(blob);
      const required = to === 'xlsx' ? 'xl/workbook.xml' : 'word/document.xml';
      if (!entries.some((e) => e.path === required && e.bytes > 0))
        throw Error('Could not verify the document.');
    } else if (to === 'wav') {
      const header = await blob.slice(0, 12).text();
      if (!header.startsWith('RIFF') || !header.endsWith('WAVE') || blob.size <= 44)
        throw Error('Invalid audio output.');
    } else if (formats[to][0] === 'Images' && formats[from][0] !== 'Images') {
      if (blob.type !== formats[to][2]) throw Error('Unexpected image format.');
      await bitmap(blob);
    }
  }
  signal.throwIfAborted();
  const ext = zip ? 'zip' : to === 'sylk' ? 'slk' : to;
  const name = exportFilename('Converted', 'output.' + ext, '', file.name);
  return { blob, name, note, preview: payload.preview };
}
