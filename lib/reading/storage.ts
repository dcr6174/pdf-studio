import type { Book, RecordData, Stored } from './model';

import { emptyJournal, thumbnail, type Journal } from './personal';
const stores = ['shelf', 'files', 'reading'];
type OpenStore = 'shelf' | 'files' | 'reading';
export async function transaction<T>(
  profile: string,
  names: OpenStore[],
  mode: IDBTransactionMode,
  run: (tx: IDBTransaction) => IDBRequest<T> | void,
) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('pdf-studio-reader' + profile, 1);
    request.onupgradeneeded = () => stores.forEach((name) => request.result.createObjectStore(name));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(Error('Storage is busy.'));
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(names, mode);
      tx.onabort = () => reject(tx.error);
      let request: IDBRequest<T> | void;
      try {
        request = run(tx);
      } catch (e) {
        tx.abort();
        reject(e);
        return;
      }
      tx.oncomplete = () => resolve(request?.result as T);
    });
  } finally {
    db.close();
  }
}
function read<T>(store: OpenStore, id: string, profile: string) {
  return transaction<T | undefined>(profile, [store], 'readonly', (tx) => tx.objectStore(store).get(id));
}
export const getFile = (id: string, profile: string) => read<File>('files', id, profile);
export const getProgress = (id: string, profile: string) => read<RecordData>('reading', id, profile);
export const progress = (id: string, record: RecordData, profile = '') =>
  transaction(profile, ['reading'], 'readwrite', (tx) => tx.objectStore('reading').put(record, id));
export const listBooks = (profile: string) =>
  transaction<Stored[]>(profile, ['shelf'], 'readonly', (tx) => tx.objectStore('shelf').getAll());
export const updateBook = (item: Stored, profile: string) =>
  transaction(profile, ['shelf'], 'readwrite', (tx) => tx.objectStore('shelf').put(item, item.id));
export async function saveBook(book: Book) {
  const { id, title, author, format, file, profile = '' } = book;
  const item: Stored = {
    id,
    title,
    author,
    format,
    size: file.size,
    saved: Date.now(),
    favorite: false,
    cover: await thumbnail(book).catch(() => undefined),
  };
  await transaction(profile, ['shelf', 'files'], 'readwrite', (tx) => {
    tx.objectStore('shelf').put(item, id);
    tx.objectStore('files').put(file, id);
  });
  return item;
}
// The journal is stored alongside hash-keyed progress, preserving the original v1 database.
export async function journal(profile: string) {
  return (await read<Journal>('reading', 'journal', profile)) ?? emptyJournal();
}
export async function editJournal(profile: string, change: (data: Journal) => void) {
  let result = emptyJournal();
  await transaction(profile, ['reading'], 'readwrite', (tx) => {
    const store = tx.objectStore('reading');
    const req = store.get('journal');
    req.onsuccess = () => {
      result = req.result ?? emptyJournal();
      change(result);
      store.put(result, 'journal');
    };
  });
  return result;
}
export async function records(profile: string) {
  const entries: [string, RecordData][] = [];
  await transaction(profile, ['reading'], 'readonly', (tx) => {
    const cursor = tx.objectStore('reading').openCursor();
    cursor.onsuccess = () => {
      const row = cursor.result;
      if (!row) return;
      if (row.key !== 'journal') entries.push([String(row.key), row.value]);
      row.continue();
    };
  });
  return entries;
}
export function forget(profile: string, id?: string) {
  return transaction(profile, ['shelf', 'files', 'reading'], 'readwrite', (tx) => {
    for (const name of stores) {
      const store = tx.objectStore(name);
      if (id) store.delete(id);
      else store.clear();
    }
    if (id) {
      const reading = tx.objectStore('reading'),
        req = reading.get('journal');
      req.onsuccess = () => {
        const data: Journal | undefined = req.result;
        if (data) reading.put({ ...data, words: data.words.filter((w) => w.source !== id) }, 'journal');
      };
    }
  });
}
export function exportMarks(book: Book, record: RecordData, json: boolean) {
  const text = json
    ? JSON.stringify({ title: book.title, format: book.format, bookId: book.id, ...record }, null, 2)
    : '# ' +
      book.title +
      '\n\n' +
      record.marks
        .map(
          (m) =>
            '## ' +
            m.kind +
            ' · ' +
            book.pages[m.page].label +
            '\n\nColor: ' + m.color + ' · Created: ' + new Date(m.time).toISOString() +
            (m.quote ? '\n\n> ' + m.quote.replaceAll('\n', '\n> ') : '') +
            '\n\n' +
            m.note,
        )
        .join('\n\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: json ? 'application/json' : 'text/markdown' }));
  a.download = 'pdf-studio-reading-notes.' + (json ? 'json' : 'md');
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
