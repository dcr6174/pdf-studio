import type { Loaded, Options, Output, PageItem, Mark } from '@/lib/pdf-client';
import type { ToolKey } from '@/lib/merge-guide/routes';
import { exportFilename } from '@/lib/export-filename';

export type Labels = typeof import('@/locales/en/tools.json').shared;
export type Patch = { index: number; value: string };
export type Stamp = { x: number; y: number; w: number; h: number; image: string };
export type Product = Output & { transcript?: string; note?: string };

export function optionsFor(id: ToolKey): Options {
  return {
    range: '',
    text: '',
    title: '',
    author: '',
    subject: '',
    password: '',
    passwordConfirm: '',
    quality: id === 'jpg' ? '2' : id === 'compress' ? 'images' : 'balanced',
    angle: '90',
    margin: '20',
    start: '1',
    columns: '2',
    fields: {},
    wordMode: 'editable',
    wordOCR: 'auto',
    wordLanguage: 'eng',
    imagePaper: 'original',
    splitOutput: 'one',
  };
}
export function issue(reason: unknown, t: Labels) {
  const message = reason instanceof Error ? reason.message : '';
  if (Object.values(t).includes(message)) return message;
  if (/incorrect|wrong password/i.test(message)) return t.wrong;
  if (/encrypt|password protected/i.test(message)) return t.protected;
  if (/form field|flatten|fillable/i.test(message)) return t.forms;
  if (/large|fewer|megapixel|size limit|memory|5000/i.test(message)) return t.large;
  if (/page range|page numbers/i.test(message)) return t.badRange;
  if (/unsupported|valid PDF|not a PDF|damaged|corrupt|readable pages/i.test(message)) return t.invalid;
  return t.failed;
}
export async function withText<T>(
  file: Loaded,
  read: (doc: import('@/lib/online-text-engine').OnlineTextDocument) => T,
) {
  const { OnlineTextDocument, textEngine } = await import('@/lib/online-text-engine');
  const doc = new OnlineTextDocument(await textEngine(), file.bytes);
  try {
    return read(doc);
  } finally {
    doc.close();
  }
}

export async function runJob(
  id: ToolKey,
  files: Loaded[],
  o: Options,
  page: number,
  patch: Patch | null,
  stamp: Stamp | null,
  t: Labels,
  progress: (p: number) => void,
  signal: AbortSignal,
): Promise<Product> {
  const file = files[0];
  if (id === 'merge' && files.length < 2) throw Error(t.needTwo);
  if (id === 'protect' && (o.password.length < 8 || o.password !== o.passwordConfirm))
    throw Error(t.mismatch);
  if (id === 'unlock' && !o.password) throw Error(t.wrong);
  if (
    id === 'compress' &&
    o.compressTarget &&
    (!Number.isSafeInteger(+o.compressTarget) || +o.compressTarget < 1)
  )
    throw Error(t.badSize);
  if (id === 'edit') {
    if (!patch || !patch.value.trim()) throw Error(t.editHint);
    try {
      const bytes = await withText(file, (doc) => {
        doc.replace(page, patch.index, patch.value);
        return doc.save();
      });
      const { validateSavedPDF } = await import('@/lib/advanced-text-edit');
      await validateSavedPDF(bytes, file.pages);
      return {
        name: exportFilename('native-text', file.name),
        blob: new Blob([bytes.slice().buffer as ArrayBuffer], { type: 'application/pdf' }),
      };
    } catch {
      throw Error(t.editError);
    }
  }
  const { ranges, processPDF } = await import('@/lib/pdf-engine');
  let pages: PageItem[] = files.flatMap((f) =>
    Array.from({ length: f.pages }, (_, index) => ({
      id: f.id + '.' + index,
      fileId: f.id,
      index,
      rotation: 0,
    })),
  );
  if ((id === 'split' || id === 'remove') && !o.range.trim()) throw Error(t.badRange);
  if (id === 'remove') {
    const remove = new Set(ranges(o.range, pages.length));
    pages = pages.filter((_, i) => !remove.has(i));
    if (!pages.length) throw Error(t.keepOne);
  }
  if (id === 'ocr') {
    const indices = ranges(o.range, pages.length);
    const { scan } = await import('./scan');
    return scan(file, indices, o.wordLanguage || 'eng', t, progress, signal);
  }
  const marks: Mark[] = [];
  if (id === 'sign') {
    if (!stamp) throw Error(t.signError);
    marks.push({
      ...stamp,
      kind: 'image',
      pageId: pages[page].id,
      id: crypto.randomUUID(),
      color: '#113661',
      fontSize: 16,
    });
  }
  const engines: Partial<Record<ToolKey, string>> = {
    remove: 'organize',
    protect: 'encrypt',
    unlock: 'decrypt',
  };
  return processPDF(engines[id] ?? id, files, pages, marks, o, progress, signal);
}
