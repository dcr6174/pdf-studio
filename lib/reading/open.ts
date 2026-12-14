import type { Book, Leaf } from './model';
import { cleanLines } from './search';
import { sha256 } from '@noble/hashes/sha2.js';
import { readerExtensions, pictures, MB } from './formats';
import { leaf, markup, paginate, paragraphs, picture } from './content';

export async function openBook(
  file: File,
  signal: AbortSignal,
  password: (retry: boolean, accept: (s: string) => void) => void,
  report?: (percent: number) => void,
): Promise<Book> {
  const format = file.name.split('.').at(-1)?.toLowerCase() ?? '';
  if (!readerExtensions.includes(format))
    throw Error('Unsupported format. Try a PDF, unencrypted EPUB, DOCX, text file or CBZ.');
  if (!file.size || file.size > 500 * MB) throw Error('Choose a non-empty file up to 500 MB.');
  const largePDF = format === 'pdf' && file.size > 32 * MB;
  const chunk = MB;
  // Check the signature before hashing and never materialize a large PDF on the UI thread.
  const bytes = new Uint8Array(
    await file.slice(0, largePDF ? chunk : Math.min(file.size, 32 * MB)).arrayBuffer(),
  );
  if (format === 'pdf' && !new TextDecoder('latin1').decode(bytes.subarray(0, 1024)).includes('%PDF-'))
    throw Error('This file does not have a PDF header.');
  if (pictures.test(file.name) && file.size > 30 * MB)
    throw Error('Use an image up to 30 megapixels and 30 MB.');
  if (
    !['pdf', 'epub', 'cbz', 'docx', 'pptx', 'xlsx', 'odt'].includes(format) &&
    !pictures.test(file.name) &&
    file.size > 4 * MB
  )
    throw Error('Choose a plain text or markup file up to 4 MB.');
  const id = await fingerprint(file, bytes, signal, report);
  const urls: string[] = [];
  const book: Book = {
    id,
    title: file.name.replace(/\.[^.]+$/, '') || file.name,
    author: '',
    format: format.toUpperCase(),
    file,
    pages: [],
    dispose() {
      urls.forEach((url) => URL.revokeObjectURL(url));
      void book.pdf?.destroy().catch(() => {});
    },
  };
  signal.throwIfAborted();
  try {
    const magic = new TextDecoder('latin1').decode(bytes.subarray(0, 1024));
    if (format === 'pdf') {
      const pdfjs = await import('pdfjs-dist');
      signal.throwIfAborted();
      pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
      class FileRanges extends pdfjs.PDFDataRangeTransport {
        private closed = false;
        requestDataRange(begin: number, end: number) {
          void file
            .slice(begin, end)
            .arrayBuffer()
            .then((data) => {
              if (!this.closed) this.onDataRange(begin, new Uint8Array(data));
            })
            .catch(() => {
              if (!this.closed) this.onDataRange(begin, null);
            });
        }
        abort() {
          this.closed = true;
        }
      }
      const task = pdfjs.getDocument({
        ...(largePDF
          ? {
              range: new FileRanges(file.size, bytes, true),
              length: file.size,
              rangeChunkSize: chunk,
              disableAutoFetch: true,
              disableStream: true,
            }
          : { data: bytes }),
        cMapUrl: '/cmaps/',
        cMapPacked: true,
        standardFontDataUrl: '/standard_fonts/',
        isEvalSupported: false,
        maxImageSize: 30000000,
        canvasMaxAreaInBytes: 24000000,
        enableXfa: false,
      });
      const abort = () => {
        void task.destroy().catch(() => {});
      };
      signal.addEventListener('abort', abort, { once: true });
      task.onPassword = (accept: (s: string) => void, reason: number) =>
        password(reason === pdfjs.PasswordResponses.INCORRECT_PASSWORD, accept);
      try {
        book.pdf = await task.promise;
      } catch {
        abort();
        throw Error('This PDF is damaged or uses unsupported encryption.');
      } finally {
        signal.removeEventListener('abort', abort);
      }
      if (book.pdf.numPages > 3000) throw Error('Choose a PDF of up to 3,000 pages.');
      const metadata = await book.pdf.getMetadata().catch(() => null);
      const info = metadata?.info as { Title?: string; Author?: string } | undefined;
      const title = typeof info?.Title === 'string' ? info.Title.trim() : '';
      if (title && !/^(untitled|untitled document|document\d*)$/i.test(title))
        book.title = title.slice(0, 200);
      if (typeof info?.Author === 'string') book.author = info.Author.trim().slice(0, 160);
      const first = (await book.pdf.getPage(1)).getViewport({ scale: 1 });
      const ratio = first.width / first.height;
      if (!Number.isFinite(ratio) || ratio < 0.05 || ratio > 20)
        throw Error('Unsupported PDF page dimensions.');
      book.pages = Array.from({ length: book.pdf.numPages }, (_, i) => ({
        ...leaf('Page ' + (i + 1), []),
        ratio,
      }));
    } else if (['epub', 'cbz', 'docx', 'pptx', 'xlsx', 'odt'].includes(format)) {
      if (!magic.startsWith('PK')) throw Error('Choose a valid, unencrypted ' + book.format + ' file.');
      const { archive } = await import('./archives');
      const content = await archive(file, format, urls, signal);
      book.warning = content.warning;
      book.title = content.title || book.title;
      book.author = content.author;
      book.pages = content.pages;
    } else if (pictures.test(file.name)) {
      book.pages = [{ ...leaf('Image', []), ...picture(bytes, file.name, urls) }];
    } else {
      if (file.size > 4 * MB || magic.startsWith('PK\x03\x04') || magic.startsWith('%PDF-'))
        throw Error('Choose a plain text or markup file up to 4 MB.');
      const encoding =
        bytes[0] === 255 && bytes[1] === 254
          ? 'utf-16le'
          : bytes[0] === 254 && bytes[1] === 255
            ? 'utf-16be'
            : 'utf-8';
      let raw: string;
      try {
        raw = new TextDecoder(encoding, { fatal: true }).decode(bytes);
      } catch {
        throw Error('Save the text as UTF-8 or Unicode with a byte order mark.');
      }
      if (raw.includes('\0')) throw Error('This appears to be a binary file.');
      if (['md', 'markdown', 'html', 'htm'].includes(format)) {
        if (format.startsWith('m')) {
          book.raw = raw;
          raw = (await import('marked')).marked.parse(raw, { async: false });
        }
        book.pages = paginate(
          markup(raw).map((b) =>
            b.kind === 'image'
              ? { kind: 'p' as const, text: '[Image unavailable in local reading view]' }
              : b,
          ),
        );
      } else book.pages = paginate(paragraphs(raw, format === 'csv' || format === 'tsv'));
    }
    signal.throwIfAborted();
    if (
      !book.pages.length ||
      (!book.pdf && !book.pages.some((p) => p.text.trim() || p.image || p.blocks.some((b) => b.src)))
    )
      throw Error('No readable pages found. For image-only slides, try exporting to PDF.');
    if (book.pages.length > 3000 || book.pages.reduce((n, p) => n + p.blocks.length, 0) > 50000)
      throw Error('This book has too many sections to display safely.');
    return book;
  } catch (error) {
    book.dispose();
    throw error;
  }
}

// Use the same source offsets for selection, notes and search in both views.
export async function readLeaf(book: Book, i: number) {
  const page = await book.pdf!.getPage(i + 1);
  const view = page.getViewport({ scale: 1 });
  const content = await page.getTextContent();
  const lines: string[] = [];
  const paragraphs = new Set<number>();
  // Keep wide column boundaries out of the selectable text offsets.
  const columns: string[] = [];
  let right: number | undefined;
  let hasColumns = false;
  let length = 0,
    lastY: number | undefined,
    lastSize = 0;
  for (const part of content.items) {
    if (!('str' in part)) continue;
    if (part.str.trim() && lastY !== undefined && lines.at(-1)?.endsWith('\n')) {
      const gap = Math.abs(part.transform[5] - lastY);
      if (
        gap > Math.max(lastSize, part.height) * 1.65 ||
        Math.abs(lastSize - part.height) > Math.max(2, lastSize * 0.2)
      )
        paragraphs.add(length - 1);
    }
    const str = part.str + (part.hasEOL ? '\n' : '');
    if (part.str.trim()) {
      if (right !== undefined && part.transform[4] - right > Math.max(6, part.height * 0.75)) {
        columns.push('\t');
        hasColumns = true;
      }
      right = part.transform[4] + part.width;
    }
    if (part.hasEOL) right = undefined;
    columns.push(str);
    lines.push(str);
    length += str.length;
    if (part.str.trim()) {
      lastY = part.transform[5];
      lastSize = part.height;
    }
  }
  const text = lines.join(''),
    ratio = view.width / view.height;
  return {
    ...book.pages[i],
    text,
    ...cleanLines(text, paragraphs),
    grid: hasColumns ? columns.join('') : undefined,
    ratio: ratio >= 0.05 && ratio <= 20 ? ratio : 1,
  };
}

export async function indexPDF(
  book: Book,
  signal: AbortSignal,
  update: (batch: Map<number, Leaf>, count: number) => void,
) {
  if (!book.pdf) return;
  let batch = new Map<number, Leaf>(),
    size = book.pages.reduce((total, p) => total + p.text.length, 0);
  for (let i = book.indexed ?? 0; i < book.pages.length; i++) {
    signal.throwIfAborted();
    try {
      const result = book.pages[i].clean !== undefined ? book.pages[i] : await readLeaf(book, i);
      size += result.text.length;
      if (size > 16000000) break;
      batch.set(i, result);
    } catch {
      /* Keep scanned pages available to OCR even when the text stream fails. */
    }
    if (i === 0 || i === 12 || i % 32 === 0 || i + 1 === book.pages.length) {
      signal.throwIfAborted();
      for (const [n, leaf] of batch) book.pages[n] = leaf;
      book.indexed = i + 1;
      update(batch, i + 1);
      batch = new Map();
      await new Promise((resolve) => setTimeout(resolve, 18));
    }
  }
}

export async function fingerprint(
  file: File,
  bytes: Uint8Array,
  signal: AbortSignal,
  report?: (percent: number) => void,
) {
  // Preserve existing library keys. For newly supported sizes, hash every
  // fixed-size chunk with native Web Crypto and bind its size and order.
  const digest = sha256.create();
  if (file.size > 128 * MB) {
    digest.update(new TextEncoder().encode('reader-8m-v1/' + file.size + '/'));
    for (let at = 0; at < file.size; at += 8 * MB) {
      signal.throwIfAborted();
      const chunk = await file.slice(at, at + 8 * MB).arrayBuffer();
      digest.update(new Uint8Array(await crypto.subtle.digest('SHA-256', chunk)));
      if (!signal.aborted) report?.(Math.min(99, Math.floor((100 * (at + chunk.byteLength)) / file.size)));
    }
  } else {
    digest.update(bytes);
    for (let at = bytes.length; at < file.size; at += 2 * MB) {
      signal.throwIfAborted();
      digest.update(new Uint8Array(await file.slice(at, at + 2 * MB).arrayBuffer()));
      if (!signal.aborted) report?.(Math.floor((100 * at) / file.size));
    }
  }
  const id = Array.from(digest.digest(), (n) => n.toString(16).padStart(2, '0')).join('');
  return id;
}
