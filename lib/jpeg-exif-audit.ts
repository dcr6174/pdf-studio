/** Bounded JPEG APP1/TIFF reader. Never decodes pixels or exports coordinates. */
const headerLimit = 2 * 1024 * 1024;
const malformed = () => new Error('The JPEG metadata is incomplete or malformed.');
type Entry = { type: number; count: number; offset: number };
export type JpegExifAudit = {
  exif: 'found' | 'not found';
  gpsDirectory: 'present' | 'not found';
  cameraMake?: string;
  cameraModel?: string;
  orientation?: number;
  dateTimeOriginal?: string;
  xmpHeader: 'present' | 'not found';
};

function readTiff(bytes: Uint8Array): Omit<JpegExifAudit, 'exif' | 'xmpHeader'> {
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const little = bytes[0] === 0x49 && bytes[1] === 0x49;
  if (bytes.length < 8 || (!little && (bytes[0] !== 0x4D || bytes[1] !== 0x4D))) throw malformed();
  const u16 = (p: number) => d.getUint16(p, little);
  const u32 = (p: number) => d.getUint32(p, little);
  if (u16(2) !== 42) throw malformed();

  const visited = new Set<number>();
  function entries(p: number) {
    if (p < 8 || p > bytes.length - 6 || visited.has(p)) throw malformed();
    visited.add(p);
    const size = u16(p);
    if (size > 512 || p + 6 + size * 12 > bytes.length) throw malformed();
    const out = new Map<number, Entry>();
    for (let i = 0; i < size; i++) {
      const at = p + 2 + 12 * i;
      const tag = u16(at);
      if (out.has(tag)) throw malformed();
      out.set(tag, { type: u16(at + 2), count: u32(at + 4), offset: at + 8 });
    }
    return out;
  }
  function text(entry?: Entry) {
    if (!entry) return;
    if (entry.type !== 2 || entry.count < 1 || entry.count > 512) throw malformed();
    const start = entry.count <= 4 ? entry.offset : u32(entry.offset);
    if (start < 8 || start > bytes.length - entry.count) throw malformed();
    let result = '';
    for (let i = start; i < start + entry.count && bytes[i]; i++) {
      // ASCII EXIF text only. Keep control/bidi characters out of reports.
      result += bytes[i] >= 32 && bytes[i] <= 126 ? String.fromCharCode(bytes[i]) : '�';
    }
    return result.trim() || undefined;
  }
  function location(entry: Entry) {
    if (entry.type !== 4 || entry.count !== 1) throw malformed();
    return u32(entry.offset);
  }
  const primary = entries(u32(4));
  const gps = primary.get(0x8825);
  const info = primary.get(0x8769);
  const sub = info ? entries(location(info)) : undefined;
  if (gps) entries(location(gps));
  const orientationTag = primary.get(0x0112);
  let orientation: number | undefined;
  if (orientationTag) {
    if (orientationTag.type !== 3 || orientationTag.count !== 1) throw malformed();
    orientation = u16(orientationTag.offset);
    if (orientation < 1 || orientation > 8) throw malformed();
  }
  return {
    gpsDirectory: gps ? 'present' : 'not found',
    cameraMake: text(primary.get(0x010F)),
    cameraModel: text(primary.get(0x0110)),
    orientation,
    dateTimeOriginal: text(sub?.get(0x9003)),
  };
}

const matches = (b: Uint8Array, start: number, end: number, prefix: string) =>
  start + prefix.length <= end && Array.from(prefix).every((c, i) => b[start + i] === c.charCodeAt(0));

export async function auditJpegExif(file: File): Promise<JpegExifAudit> {
  if (file.size > 32 * 1024 * 1024) throw new Error('Choose a JPEG up to 32 MiB.');
  const b = new Uint8Array(await file.slice(0, headerLimit).arrayBuffer());
  if (b[0] !== 0xFF || b[1] !== 0xD8) throw new Error('Choose a JPEG image. Other image formats are not supported.');
  const limit = () => file.size > headerLimit
    ? new Error('The JPEG header exceeds 2 MiB. No conclusion can be made about its metadata.')
    : malformed();
  let p = 2;
  let exif: ReturnType<typeof readTiff> | undefined;
  let xmp = false;
  while (p < b.length) {
    if (b[p++] !== 0xFF) throw malformed();
    while (p < b.length && b[p] === 0xFF) p++;
    if (p >= b.length) throw limit();
    const marker = b[p++];
    if (marker === 0xDA || marker === 0xD9) {
      if (marker === 0xDA) {
        if (p + 2 > b.length) throw limit();
        const length = b[p] * 256 + b[p+1];
        if (length < 6) throw malformed();
        if (p + length > b.length) throw limit();
      }
      return { exif: exif ? 'found' : 'not found', ...(exif ?? { gpsDirectory: 'not found' }), xmpHeader: xmp ? 'present' : 'not found' };
    }
    if (marker === 0x00 || marker === 0xD8 || (marker >= 0xD0 && marker <= 0xD7)) throw malformed();
    if (marker === 0x01) continue;
    if (p + 2 > b.length) throw limit();
    const length = b[p] * 256 + b[p+1], end = p + length;
    if (length < 2) throw malformed();
    if (end > b.length) throw limit();
    if (marker === 0xE1 && matches(b, p + 2, end, 'Exif\0\0')) {
      if (exif) throw new Error('This JPEG has more than one EXIF header, so the report would be ambiguous.');
      exif = readTiff(b.subarray(p+8, end));
    }
    if (marker === 0xE1 && (matches(b, p + 2, end, 'http://ns.adobe.com/xap/1.0/\0') ||
      matches(b, p + 2, end, 'http://ns.adobe.com/xmp/extension/\0'))) xmp = true;
    p = end;
  }
  throw limit();
}
