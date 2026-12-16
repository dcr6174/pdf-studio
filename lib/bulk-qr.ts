// Turns a pasted list into one QR code per line, with names you can find again.
import {makeQr,qrPayload,qrSvg,type QrMode,type QrValues} from './qr-generate.ts';
import {zipStore,type ZipEntry} from './zip-store.ts';

export const BULK_LIMIT = 200;
export type BulkEntry = {index: number; line: string; payload: string; file: string};

const slugOf = (line: string) => {
  const slug = line.toLowerCase().replace(/^https?:\/\//, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/g, '');
  return slug || 'code';
};

export function parseBulkLines(text: string, mode: QrMode = 'text'): BulkEntry[] {
  const lines = text.split(/\r\n?|\n/).map(line => line.trim()).filter(Boolean);
  if (!lines.length) throw new Error('Paste one value per line, then make the codes.');
  if (lines.length > BULK_LIMIT) throw new Error('That is ' + lines.length + ' lines. Make up to ' + BULK_LIMIT + ' codes at a time, then run the rest as a second batch.');
  const used = new Map<string, number>();
  return lines.map((line, position) => {
    const payload = mode === 'text' ? line : qrPayload(mode, mode === 'link' ? {link: line} : ({text: line} as QrValues));
    if (new TextEncoder().encode(payload).length > 420) throw new Error('Line ' + (position + 1) + ' is longer than 420 bytes, which is the most one code here can carry.');
    const base = slugOf(line);
    const seen = used.get(base) ?? 0;
    used.set(base, seen + 1);
    const file = String(position + 1).padStart(3, '0') + '-' + base + (seen ? '-' + (seen + 1) : '') + '.png';
    return {index: position + 1, line, payload, file};
  });
}

export function bulkIndexCsv(entries: readonly BulkEntry[]) {
  const quote = (value: string) => '"' + value.replaceAll('"', '""') + '"';
  return ['file,value', ...entries.map(entry => quote(entry.file) + ',' + quote(entry.line))].join('\n') + '\n';
}

export function bulkZip(entries: readonly BulkEntry[], png: (entry: BulkEntry) => Uint8Array, now = new Date()) {
  const encoder = new TextEncoder();
  const files: ZipEntry[] = entries.map(entry => ({name: entry.file, bytes: png(entry)}));
  files.push({name: 'index.csv', bytes: encoder.encode(bulkIndexCsv(entries))});
  return zipStore(files, now);
}

export function bulkSvg(entry: BulkEntry, correction: 'M' | 'Q' = 'M') {
  return qrSvg(makeQr(entry.payload, correction));
}
