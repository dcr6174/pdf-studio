import type { Book, Leaf } from './model';
import { readerExtensions, pictures, MB } from './formats';
import { leaf, markup, paginate, paragraphs, picture } from './content';

export async function openBook(
  file: File,
  signal: AbortSignal,
  password: (retry: boolean, accept: (s: string) => void) => void,
): Promise<Book> {
  const format = file.name.split('.').at(-1)?.toLowerCase() ?? '';
  if (!readerExtensions.includes(format))
    throw Error('Unsupported format. Try a PDF, unencrypted EPUB, DOCX, text file or CBZ.');
  if (!file.size || file.size > 128 * MB) throw Error('Choose a non-empty file up to 128 MB.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  const id = Array.from(new Uint8Array(hash), (n) => n.toString(16).padStart(2, '0')).join('');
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
      if (!magic.includes('%PDF-')) throw Error('This file does not have a PDF header.');
      const pdfjs = await import('pdfjs-dist');
      signal.throwIfAborted();
      pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
      const task = pdfjs.getDocument({
        data: bytes,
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
      const first = (await book.pdf.getPage(1)).getViewport({ scale: 1 });
      const ratio = first.width / first.height;
      if (!Number.isFinite(ratio) || ratio < 0.05 || ratio > 20) throw Error('Unsupported PDF page dimensions.');
      book.pages = Array.from({ length: book.pdf.numPages }, (_, i) => ({
        ...leaf('Page ' + (i + 1), []),
        ratio,
      }));
    } else if (['epub', 'cbz', 'docx', 'pptx', 'xlsx', 'odt'].includes(format)) {
      if (!magic.startsWith('PK')) throw Error('Choose a valid, unencrypted ' + book.format + ' file.');
      const { archive } = await import('./archives');
      const content = await archive(file, format, urls, signal);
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
        if (format.startsWith('m')) raw = (await import('marked')).marked.parse(raw, { async: false });
        book.pages = paginate(markup(raw).filter((b) => b.kind !== 'image'));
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
      const page = await book.pdf.getPage(i + 1),
        view = page.getViewport({ scale: 1 });
      const content = await page.getTextContent();
      const text = content.items.map((t) => ('str' in t ? t.str + (t.hasEOL ? '\n' : '') : '')).join('');
      size += text.length;
      if (size > 16000000) break;
      const ratio = view.width / view.height;
      batch.set(i, { ...book.pages[i], text, ratio: ratio >= 0.05 && ratio <= 20 ? ratio : 1 });
    } catch {
      /* Keep scanned pages available to OCR even when the text stream fails. */
    }
    if (i === 0 || i % 12 === 0 || i + 1 === book.pages.length) {
      signal.throwIfAborted();
      for (const [n, leaf] of batch) book.pages[n] = leaf;
      book.indexed = i + 1;
      update(batch, i + 1);
      batch = new Map();
      await new Promise((resolve) => setTimeout(resolve, 18));
    }
  }
}
