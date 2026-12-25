import {PDFDocument} from 'pdf-lib';
import {render, renderer, textPages} from './pdf-engine';
import {recognizePages} from './ocr-document';
import {classifyPage, type ScanPage} from './sort-scanned-documents';

/** A mixed pile, not a library: one pass of paper in a single scan. */
export const scanLimits = {bytes: 150 * 1024 * 1024, pages: 60, ocrPages: 40};

const words = (text: string) => {
  let count = 0;
  for (const _ of text.matchAll(/[\p{L}\p{N}]/gu)) { void _; count++; }
  return count;
};

function readable(bytes: Uint8Array) {
  return new TextDecoder().decode(bytes.subarray(0, 1024)).includes('%PDF-');
}

/** Read every page: its own text layer where there is one, recognition where there is not. */
export async function readScan(
  bytes: Uint8Array,
  file: {name: string; type: string; size: number},
  signal: AbortSignal | undefined,
  onStatus: (message: string) => void
): Promise<ScanPage[]> {
  if (file.size === 0 || file.size > scanLimits.bytes) throw new Error('Choose a PDF up to 150 MB.');
  if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) throw new Error('Choose the PDF your scanner made.');
  signal?.throwIfAborted();
  if (!readable(bytes)) throw new Error('This file is not a readable PDF. Choose the scan again.');
  signal?.throwIfAborted();

  let count = 0;
  try {
    const probe = await renderer(bytes);
    count = probe.numPages;
    await probe.destroy();
  } catch (error) {
    if (error instanceof Error && error.name === 'PasswordException') {
      throw new Error('This PDF is password-protected. Choose an unlocked copy you own.');
    }
    throw new Error('This PDF could not be opened. Try a fresh scan of the same pages.');
  }
  if (count > scanLimits.pages) {
    throw new Error('This PDF has ' + count + ' pages. Read up to ' + scanLimits.pages + ' pages at once; split the pile and sort each part.');
  }
  signal?.throwIfAborted();

  onStatus('Reading the text on each page…');
  let texts: string[];
  try {
    texts = await textPages(bytes);
  } catch {
    throw new Error('The text layer could not be read. Try a fresh scan of the same pages.');
  }
  signal?.throwIfAborted();

  const recognised = new Map<number, string>();
  const scanned = texts.map((text, index) => ({index, characters: words(text)})).filter(row => row.characters < 20).map(row => row.index);
  if (scanned.length > scanLimits.ocrPages) {
    throw new Error('This pile has ' + scanned.length + ' pages without text. Read up to ' + scanLimits.ocrPages + ' at once; split the pile and sort each part.');
  }
  if (scanned.length) {
    const pages = await recognizePages(bytes, scanned, {
      language: 'eng',
      scale: 1.6,
      skipText: false,
      signal,
      progress: message => onStatus(message.replace(/^Reading page/, 'Reading scan of page'))
    });
    for (const page of pages) {
      const lines = [...page.rows]
        .sort((a, b) => a.y - b.y || a.x - b.x)
        .map(row => row.text.trim())
        .filter(Boolean);
      recognised.set(page.index, lines.join('\n'));
    }
  }
  signal?.throwIfAborted();

  return texts.map((text, index) => {
    const recognisedText = recognised.get(index);
    return {index, ...classifyPage(recognisedText ?? text, recognisedText !== undefined)};
  });
}

async function sourceDocument(bytes: Uint8Array) {
  try {
    return await PDFDocument.load(bytes, {updateMetadata: false});
  } catch {
    throw new Error('This PDF is locked or damaged. Choose an unlocked copy you own.');
  }
}

async function documentBytes(source: PDFDocument, pages: number[], title: string) {
  const out = await PDFDocument.create();
  const copies = await out.copyPages(source, pages);
  for (const page of copies) out.addPage(page);
  out.setTitle(title);
  out.setProducer('PDF Studio');
  return out.save();
}

/** One PDF per document, zipped, or the single PDF when the pile held one. */
export async function exportDocuments(
  bytes: Uint8Array,
  documents: {pages: number[]; name: string}[],
  signal?: AbortSignal
): Promise<{blob: Blob; single: boolean}> {
  const source = await sourceDocument(bytes);
  if (documents.length === 1) {
    const only = documents[0];
    const data = await documentBytes(source, only.pages, only.name.replace(/\.pdf$/i, ''));
    signal?.throwIfAborted();
    return {blob: new Blob([data as BlobPart], {type: 'application/pdf'}), single: true};
  }
  const {default: JSZip} = await import('jszip');
  const zip = new JSZip();
  for (const document of documents) {
    signal?.throwIfAborted();
    const data = await documentBytes(source, document.pages, document.name.replace(/\.pdf$/i, ''));
    zip.file(document.name, data);
  }
  const blob = await zip.generateAsync({type: 'blob', compression: 'STORE'});
  signal?.throwIfAborted();
  return {blob, single: false};
}

/** Small pictures of the pages, so the grouping can be seen before saving. */
export async function pagePreviews(
  bytes: Uint8Array,
  indices: number[],
  signal: AbortSignal | undefined,
  onEach: (index: number, url: string) => void
): Promise<void> {
  for (const index of indices) {
    signal?.throwIfAborted();
    const canvas = await render(bytes, index, 0.22, undefined, 0, signal);
    try {
      onEach(index, canvas.toDataURL('image/jpeg', 0.72));
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }
  }
}
