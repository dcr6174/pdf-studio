import { binaryTable, isTable } from './table-formats';
import { isCaption, type Track } from './caption-formats';
import { detectPhoto } from './photo-formats';
import { hint, limits, type Source } from './formats';
import { readZipManifest } from '../zip-manifest-compare';

import { checkSize, imageSize, csvHeading } from './probe';

export type Details = { track?: Track; dimensions?: string; header?: string; separator?: string };
const MiB = 1024 ** 2;
export async function inspect(file: File, details: Details = {}): Promise<Source> {
  if (!file.size) throw Error('The file is empty.');
  if (file.size > 64 * MiB) throw Error('Choose a file up to 64 MiB.');
  const b = new Uint8Array(await file.slice(0, 65536).arrayBuffer());
  const ascii = (start: number, n: number) => String.fromCharCode(...b.subarray(start, start + n));
  const ext = hint(file, 'converter');
  const photo = detectPhoto(b, ext, file.size);
  let type: Source | undefined;
  if (photo === 'apng' || photo === 'mpo') type = photo;
  else if (ascii(0, 8) === '\x89PNG\r\n\x1a\n') {
    type = 'png';
  } else if (b[0] === 255 && b[1] === 216 && b[2] === 255) type = 'jpg';
  else if (ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP') {
    type = 'webp';
  } else if (ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WAVE') type = 'wav';
  else if (photo) type = photo;
  else if (ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'AVI ') type = 'avi';
  else if (ascii(0, 3) === 'FLV') type = 'flv';
  else if (ascii(0, 4) === 'OggS') type = 'ogg';
  else if (ascii(0, 4) === 'fLaC') type = 'flac';
  else if (b[0] === 255 && (b[1] & 0xf6) === 0xf0) type = 'aac';
  else if (
    ascii(4, 4) === 'ftyp' &&
    /^(heic|heix|mif1)$/.test(ascii(8, 4)) &&
    !/avif|avis/.test(ascii(8, 48))
  ) {
    const head = await file.slice(0, 1024 * 1024).arrayBuffer();
    const view = new DataView(head);
    let verified = false;
    for (let i = 4; i + 16 <= head.byteLength; i++) {
      if (view.getUint32(i) !== 0x69737065 || view.getUint32(i - 4) !== 20) continue;
      checkSize(view.getUint32(i + 8), view.getUint32(i + 12));
      verified = true;
    }
    if (!verified) throw Error('Missing HEIF dimensions. Choose an original, uncorrupted still image.');
    type = 'heic';
  } else if (ascii(4, 4) === 'ftyp' && ascii(8, 4) === 'qt  ') type = 'mov';
  else if (
    ascii(4, 4) === 'ftyp' &&
    (ascii(8, 4) === 'M4A ' || (ext === 'm4a' && /isom|mp4[12]/.test(ascii(8, 4))))
  )
    type = 'm4a';
  else if (ascii(4, 4) === 'ftyp' && !/avif|heic|mif1|heix|avis|M4A /.test(ascii(8, 4))) type = 'mp4';
  else if (ascii(0, 4) === '\x1aE\xdf\xa3' && ascii(0, 128).includes('webm')) type = 'webm';
  else if (ascii(0, 4) === '\x1aE\xdf\xa3' && ascii(0, 128).includes('matroska')) type = 'mkv';
  else if (ext === 'xls' && ascii(0, 8) === '\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1') type = 'xls';
  else if (
    ext === 'dbf' &&
    b.length >= 33 &&
    [2, 3, 4, 48, 49, 50, 67, 99, 131, 139, 203, 245].includes(b[0])
  )
    type = 'dbf';
  else if (ascii(0, 3) === 'ID3' || (b[0] === 255 && (b[1] & 0xe6) === 0xe2)) type = 'mp3';
  else if (ascii(0, 4) === 'PK\x03\x04') {
    const { entries } = await readZipManifest(file);
    if (
      (ext === 'kra' || ext === 'ora') &&
      entries.some((e) => e.path === (ext === 'kra' ? 'maindoc.xml' : 'stack.xml'))
    ) {
      if (!entries.some((e) => e.path === 'mergedimage.png'))
        throw Error('Save the project with a merged image first.');
      if (file.size > limits[ext] * MiB) throw Error('Choose a project up to ' + limits[ext] + ' MiB.');
      return ext;
    }
    if (entries.reduce((sum, item) => sum + item.bytes, 0) > 48 * MiB)
      throw Error('This document is too large when unpacked. Split it first.');
    if (
      ext === 'ods' &&
      entries.some((e) => e.path === 'content.xml') &&
      entries.some((e) => e.path === 'META-INF/manifest.xml')
    ) {
      if (entries.some((e) => /^(?:Scripts|Basic)\//i.test(e.path)))
        throw Error('Choose a workbook without macros.');
      type = 'ods';
    } else if (
      !entries.some((e) => e.path === '[Content_Types].xml') ||
      entries.some((e) => /vbaProject\.bin$/i.test(e.path))
    )
      throw Error('Choose a DOCX, XLSX or PPTX file without macros.');
    else if (entries.some((e) => e.path === 'xl/workbook.bin')) type = 'xlsb';
    else if (entries.some((e) => e.path === 'xl/workbook.xml')) type = 'xlsx';
    else if (entries.some((e) => e.path === 'word/document.xml')) type = 'docx';
    else if (entries.some((e) => e.path === 'ppt/presentation.xml')) type = 'pptx';
  } else if (ascii(0, 1024).includes('%PDF-')) type = 'pdf';
  else if (ext && isCaption(ext)) type = ext;
  else if (ext === 'txt' || (ext && isTable(ext) && !binaryTable(ext))) type = ext;
  if (!type) throw Error('Unsupported file. Choose a format listed below.');
  if (file.size > limits[type] * MiB)
    throw Error('Choose a ' + type.toUpperCase() + ' file up to ' + limits[type] + ' MiB.');
  if (type === 'jpg' || type === 'png' || type === 'webp') {
    const header =
      type !== 'webp' && file.size > b.length
        ? new Uint8Array(await file.slice(0, 2 * MiB).arrayBuffer())
        : b;
    details.dimensions = imageSize(header, type);
  }
  if (isCaption(type) || type === 'txt' || (isTable(type) && !binaryTable(type))) {
    const utf16 = type === 'txt' && (ascii(0, 2) === '\xff\xfe' || ascii(0, 2) === '\xfe\xff');
    let text: string;
    try {
      const decoder = new TextDecoder(utf16 ? (b[0] === 255 ? 'utf-16le' : 'utf-16be') : 'utf-8', {
        fatal: true,
      });
      text = decoder.decode(await file.arrayBuffer());
    } catch {
      throw Error('Save the file as UTF-8 text and try again.');
    }
    if (
      !text.trim() ||
      [...text.slice(0, 65536)].some((c) => c < ' ' && !['\r', '\n', '\t', '\f'].includes(c))
    )
      throw Error('This file does not contain readable text. Choose a text document.');
    if (isCaption(type)) {
      if (file.name.toLowerCase().endsWith('.sub') && /^\s*\{\d+\}\{\d+\}/.test(text)) type = 'microdvd';
      const { parseCaptions } = await import('./captions');
      details.track = parseCaptions(text, type).summary;
    }
    if (type === 'csv' || type === 'tsv') {
      details.header = text.slice(0, 8192);
      details.separator = type === 'tsv' ? '\t' : csvHeading(details.header).delimiter;
    }
    if (type === 'json' && !text.trimStart().startsWith('['))
      throw Error('Choose a JSON array of flat records.');
  }
  return type;
}
