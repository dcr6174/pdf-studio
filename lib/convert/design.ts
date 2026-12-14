import type { Photo } from './photo-formats';
import { readZipManifest } from '../zip-manifest-compare.ts';
import JSZip from 'jszip';

const view = (bytes: Uint8Array) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
const tag = (b: Uint8Array, p: number) => String.fromCharCode(...b.subarray(p, p + 4));
const invalid = (): never => {
  throw Error('Choose a complete design file with an embedded image.');
};

// Read only the flattened image. Do not unpack layers, links, scripts or brushes.
async function composite(bytes: Uint8Array, format: 'ora' | 'kra') {
  const { entries } = await readZipManifest(new Blob([new Uint8Array(bytes)]));
  const main = entries.find((f) => f.path === 'mergedimage.png');
  if (
    !entries.some((f) => f.path === (format === 'ora' ? 'stack.xml' : 'maindoc.xml')) ||
    !main ||
    main.bytes < 33 ||
    main.bytes > 16 * 1024 * 1024
  )
    throw Error('Choose a project saved with a merged image up to 16 MiB.');
  const zip = await JSZip.loadAsync(bytes);
  const entry = zip.file('mergedimage.png');
  if (!entry) return invalid();
  // JSZip's streaming API lets us enforce the cap even when the directory lies.
  const source = (
    entry as typeof entry & { internalStream: (type: 'uint8array') => JSZip.JSZipStreamHelper<Uint8Array> }
  ).internalStream('uint8array');
  const out = new Uint8Array(main.bytes);
  const lut = Uint32Array.from({ length: 256 }, (_, n) => {
    for (let bit = 0; bit < 8; bit++) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0);
    return n;
  });
  return new Promise<Uint8Array>((resolve, reject) => {
    let pos = 0,
      crc = -1;
    source
      .on('data', (chunk) => {
        if (pos + chunk.length > out.length) {
          source.pause();
          reject(Error('The merged image is larger than declared.'));
          return;
        }
        for (const octet of chunk) crc = lut[(crc ^ octet) & 255] ^ (crc >>> 8);
        out.set(chunk, pos);
        pos += chunk.length;
      })
      .on('error', reject)
      .on('end', () => {
        if (
          pos !== out.length ||
          ~crc >>> 0 !== parseInt(main.crc32, 16) ||
          view(out).getUint32(0) !== 0x89504e47
        )
          reject(Error('The merged image is damaged.'));
        else resolve(out);
      })
      .resume();
  });
}

function largestIcon(bytes: Uint8Array) {
  const d = view(bytes);
  if (tag(bytes, 0) !== 'icns' || d.getUint32(4) !== bytes.length) return invalid();
  let best: Uint8Array | undefined,
    area = 0;
  for (let p = 8; p < bytes.length; ) {
    const size = d.getUint32(p + 4);
    if (size < 8 || p + size > bytes.length) return invalid();
    if (size >= 41 && d.getUint32(p + 8) === 0x89504e47 && tag(bytes, p + 20) === 'IHDR') {
      const pixels = d.getUint32(p + 24) * d.getUint32(p + 28);
      if (pixels > area) {
        area = pixels;
        best = bytes.subarray(p + 8, p + size);
      }
    }
    p += size;
  }
  if (!best) throw Error('Choose a modern ICNS file with a PNG image.');
  return best;
}

// Select the first displayed frame from RIFF ACON, including a custom sequence.
function firstCursor(bytes: Uint8Array) {
  const d = view(bytes);
  if (tag(bytes, 8) !== 'ACON' || d.getUint32(4, true) + 8 !== bytes.length) return invalid();
  let first = 0;
  const frames: Uint8Array[] = [];
  function chunks(start: number, end: number, inside: boolean) {
    for (let p = start; p < end; ) {
      const key = tag(bytes, p),
        size = d.getUint32(p + 4, true),
        next = p + 8 + size;
      if (next > end || frames.length > 1024) return invalid();
      if (!inside && key === 'seq ' && size >= 4) first = d.getUint32(p + 8, true);
      if (!inside && key === 'LIST' && tag(bytes, p + 8) === 'fram') chunks(p + 12, next, true);
      if (inside && key === 'icon') frames.push(bytes.subarray(p + 8, next));
      p = next + (size & 1);
    }
  }
  chunks(12, bytes.length, false);
  if (!frames[first]) return invalid();
  return frames[first];
}

export function cursorIcon(bytes: Uint8Array) {
  const d = view(bytes);
  const type = d.getUint16(2, true),
    count = d.getUint16(4, true);
  if (d.getUint16(0, true) || ![1, 2].includes(type) || !count || 6 + count * 16 > bytes.length)
    return invalid();
  if (type === 1) return bytes;
  const copy = new Uint8Array(bytes);
  view(copy).setUint16(2, 1, true);
  for (let i = 0; i < count; i++) {
    view(copy).setUint16(10 + 16 * i, 1, true);
    view(copy).setUint16(12 + 16 * i, 0, true);
  }
  return copy;
}

export async function imagePayload(bytes: Uint8Array, from: Photo) {
  switch (from) {
    case 'kra':
    case 'ora':
      return composite(bytes, from);
    case 'icns':
      return largestIcon(bytes);
    case 'ani':
      return cursorIcon(firstCursor(bytes));
    case 'cur':
      return cursorIcon(bytes);
    default:
      return bytes;
  }
}
