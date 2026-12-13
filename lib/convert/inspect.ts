import { hint, limits, type Source } from './formats';
import { readZipManifest } from '../zip-manifest-compare';

const MiB = 1024 ** 2;
export async function inspect(file: File): Promise<Source> {
  if (!file.size) throw Error('The file is empty.');
  if (file.size > 64 * MiB) throw Error('Choose a file up to 64 MiB.');
  const b = new Uint8Array(await file.slice(0, 65536).arrayBuffer());
  const ascii = (start: number, n: number) => String.fromCharCode(...b.subarray(start, start + n));
  const ext = hint(file);
  let type: Source | undefined;
  if (ascii(0, 8) === '\x89PNG\r\n\x1a\n') {
    type = 'png';
    const view = new DataView(b.buffer);
    for (let i = 8; i + 8 <= b.length; i += 8 + view.getUint32(i) + 4) {
      if (ascii(i + 4, 4) === 'IDAT') break;
      if (ascii(i + 4, 4) === 'acTL') throw Error('Animated PNG is unsupported. Choose a still frame first.');
    }
  } else if (b[0] === 255 && b[1] === 216 && b[2] === 255) type = 'jpg';
  else if (ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP') {
    if (ascii(12, 4) === 'VP8X' && b[20] & 2)
      throw Error('Animated WebP is unsupported. Choose a still frame first.');
    type = 'webp';
  } else if (ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WAVE') type = 'wav';
  else if (ascii(4, 4) === 'ftyp' && !/avif|heic|mif1|heix|avis|M4A /.test(ascii(8, 4))) type = 'mp4';
  else if (ascii(0, 4) === '\x1aE\xdf\xa3' && ascii(0, 128).includes('webm')) type = 'webm';
  else if (ascii(0, 3) === 'ID3' || (b[0] === 255 && (b[1] & 0xe6) === 0xe2)) type = 'mp3';
  else if (ascii(0, 4) === 'PK\x03\x04') {
    const { entries } = await readZipManifest(file);
    if (entries.reduce((sum, item) => sum + item.bytes, 0) > 48 * MiB)
      throw Error('This document is too large when unpacked. Split it first.');
    if (entries.some((e) => e.path === 'xl/workbook.xml')) type = 'xlsx';
    else if (entries.some((e) => e.path === 'word/document.xml')) type = 'docx';
  } else if (ascii(0, 1024).includes('%PDF-')) type = 'pdf';
  else if (ext === 'txt' || ext === 'json' || ext === 'csv') type = ext;
  if (!type) throw Error('Unsupported file. Choose a format listed below.');
  if (file.size > limits[type] * MiB)
    throw Error('Choose a ' + type.toUpperCase() + ' file up to ' + limits[type] + ' MiB.');
  return type;
}
