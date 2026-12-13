import type { Book, RecordData, Stored } from './model';

const stores = ['shelf', 'files', 'reading'];
type OpenStore = 'shelf' | 'files' | 'reading';
async function transaction<T>(
  names: OpenStore[],
  mode: IDBTransactionMode,
  run: (tx: IDBTransaction) => IDBRequest<T> | void,
) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('pdf-studio-reader', 1);
    request.onupgradeneeded = () => stores.forEach((name) => request.result.createObjectStore(name));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(Error('Storage is busy.'));
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(names, mode);
      tx.onabort = () => reject(tx.error);
      const request = run(tx);
      tx.oncomplete = () => resolve(request?.result as T);
    });
  } finally {
    db.close();
  }
}
function read<T>(store: OpenStore, id: string) {
  return transaction<T | undefined>([store], 'readonly', (tx) => tx.objectStore(store).get(id));
}
export const getFile = (id: string) => read<File>('files', id);
export const getProgress = (id: string) => read<RecordData>('reading', id);
export const progress = (id: string, record: RecordData) =>
  transaction(['reading'], 'readwrite', (tx) => tx.objectStore('reading').put(record, id));
export const listBooks = () => transaction<Stored[]>(['shelf'], 'readonly', (tx) => tx.objectStore('shelf').getAll());
export const updateBook = (item: Stored) =>
  transaction(['shelf'], 'readwrite', (tx) => tx.objectStore('shelf').put(item, item.id));
export async function saveBook({ id, title, author, format, file }: Book) {
  const item: Stored = { id, title, author, format, size: file.size, saved: Date.now(), favorite: false };
  await transaction(['shelf', 'files'], 'readwrite', (tx) => {
    tx.objectStore('shelf').put(item, id);
    tx.objectStore('files').put(file, id);
  });
  return item;
}
export function forget(id?: string) {
  return transaction(['shelf', 'files', 'reading'], 'readwrite', (tx) => {
    for (const name of stores) {
      const store = tx.objectStore(name);
      if (id) store.delete(id);
      else store.clear();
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
