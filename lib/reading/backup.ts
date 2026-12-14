import { z } from 'zod';
import { MB, readerExtensions } from './formats';
import { fingerprint } from './open';
import { transaction, records, listBooks, journal, getFile } from './storage';
import { download } from './workspace';
import type { Profile } from './personal';

const id = z.string().regex(/^[a-f0-9]{64}$/);
const natural = z.number().int().nonnegative();
const fraction = z.number().min(0).max(1);
const view = {
  layout: z.enum(['Page', 'Scroll', 'Horizontal', 'Manga', 'Spread']),
  zoom: z.number().min(50).max(1000),
};
const mark = z.object({
  id: z.string(),
  page: natural,
  fraction,
  start: natural,
  end: natural,
  note: z.string(),
  quote: z.string(),
  color: z.string().regex(/^#[a-f0-9]{6}$/i),
  time: natural.max(8_640_000_000_000_000),
  kind: z.enum(['bookmark', 'note', 'highlight', 'underline', 'strikethrough', 'drawing']),
  drawing: z
    .object({
      tool: z.enum([
        'Pen',
        'Pencil',
        'Marker',
        'Highlighter',
        'Line',
        'Arrow',
        'Rectangle',
        'Ellipse',
        'Callout',
        'Sticky note',
        'Eraser',
      ]),
      width: z.number().positive().max(100),
      points: z.array(z.object({ x: fraction, y: fraction, pressure: fraction })).min(1),
    })
    .optional(),
});
const position = z.object({
  ...view,
  version: z.literal(1),
  page: natural,
  fraction,
  percent: z.number().min(0).max(100),
  marks: z.array(mark),
  reflow: z.boolean(),
  fit: z.enum(['Width', 'Page fit']).optional(),
  updated: natural,
  title: z.string().optional(),
  phone: z.boolean().optional(),
  desktopView: z.object(view).optional(),
  phoneView: z.object(view).optional(),
});
const manifest = z.object({
  format: z.literal('pdf-studio-reader/1'),
  name: z.string().max(60),
  books: z.array(
    z.object({
      id,
      title: z.string(),
      author: z.string(),
      format: z.string(),
      size: natural.positive().max(500 * MB),
      favorite: z.boolean(),
      saved: natural,
      collection: z.string().optional(),
      cover: z
        .string()
        .max(100000)
        .regex(/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/)
        .optional(),
      filename: z.string().max(1024),
      modified: natural,
    }),
  ),
  reading: z.array(z.tuple([id, position])),
  journal: z.object({
    days: z.record(z.string().regex(/^\d{4}-\d\d-\d\d$/), natural),
    goal: natural.positive().max(240),
    words: z.array(
      z.object({
        id: z.string(),
        term: z.string(),
        meaning: z.string(),
        source: id,
        title: z.string(),
        page: natural,
        learned: z.boolean(),
      }),
    ),
  }),
});
const magic = 'PSREADER1\n';
const maxIndex = 32 * MB;
// A small UTF-8 index followed by raw, ordered file slices. No base64 expansion of large PDFs.
export async function backup(profile: Profile, includeFiles: boolean) {
  const items = includeFiles ? await listBooks(profile.id) : [];
  const files: File[] = [];
  const books = [];
  for (const item of items) {
    const file = await getFile(item.id, profile.id);
    if (!file || file.size !== item.size) throw Error('Missing book');
    files.push(file);
    books.push({ ...item, filename: file.name, modified: file.lastModified });
  }
  const index = manifest.parse({
    format: 'pdf-studio-reader/1',
    name: profile.name,
    books,
    reading: await records(profile.id),
    journal: await journal(profile.id),
  });
  const data = new TextEncoder().encode(JSON.stringify(index));
  if (data.length > maxIndex) throw Error('Index too large');
  download(
    new Blob([magic, String(data.length).padStart(8, '0'), data, ...files], {
      type: 'application/octet-stream',
    }),
    'library.psreader',
  );
}
export async function restore(file: File, profile: string, signal: AbortSignal) {
  if (!profile) throw Error('Choose a new profile');
  const offset = magic.length + 8;
  const head = await file.slice(0, offset).text();
  const length = Number(head.slice(magic.length));
  if (!head.startsWith(magic) || !Number.isInteger(length) || length <= 0 || length > maxIndex)
    throw Error('Invalid header');
  let start = length + offset;
  const index = manifest.parse(JSON.parse(await file.slice(offset, start).text()));
  if (start + index.books.reduce((n, b) => n + b.size, 0) !== file.size) throw Error('Incomplete archive');
  const copies = new Map<string, File>();
  for (const item of index.books) {
    signal.throwIfAborted();
    const ext = item.filename.split('.').at(-1)?.toLowerCase() ?? '';
    if (copies.has(item.id) || !readerExtensions.includes(ext) || item.format !== ext.toUpperCase())
      throw Error('Invalid book');
    const copy = new File([file.slice(start, start + item.size)], item.filename, {
      lastModified: item.modified,
    });
    if ((await fingerprint(copy, new Uint8Array(await copy.slice(0, MB).arrayBuffer()), signal)) !== item.id)
      throw Error('File mismatch');
    start += item.size;
    copies.set(item.id, copy);
  }
  signal.throwIfAborted();
  // A single transaction keeps incomplete imports out of the library.
  await transaction(profile, ['reading', 'shelf', 'files'], 'readwrite', (tx) => {
    const reading = tx.objectStore('reading');
    reading.add(index.journal, 'journal');
    for (const [key, value] of index.reading) reading.add(value, key);
    for (const item of index.books) {
      tx.objectStore('files').add(copies.get(item.id), item.id);
      const { id, title, format, author, cover, collection, size, saved, favorite } = item;
      tx.objectStore('shelf').add(
        { id, title, format, author, cover, collection, size, saved, favorite },
        id,
      );
    }
  });
  return index.name;
}
