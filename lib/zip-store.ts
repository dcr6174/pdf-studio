// Minimal store-only ZIP writer: no compression, no dependencies, and nothing
// leaves the device. Enough for a folder of PNGs plus an index.
const table = (() => {
  const values = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let bit = 0; bit < 8; bit++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    values[i] = c >>> 0;
  }
  return values;
})();
export function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = table[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
export type ZipEntry = {name: string; bytes: Uint8Array};
const dosTime = (date: Date) => ((date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2)) & 0xffff;
const dosDate = (date: Date) => (((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate()) & 0xffff;

export function zipStore(entries: readonly ZipEntry[], now = new Date()) {
  const names = new Set<string>();
  for (const entry of entries) {
    if (names.has(entry.name)) throw new Error('Duplicate file name in the archive: ' + entry.name);
    names.add(entry.name);
  }
  const encoder = new TextEncoder();
  const locals: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const entry of entries) {
    const name = encoder.encode(entry.name);
    const crc = crc32(entry.bytes);
    const local = new Uint8Array(30 + name.length);
    const view = new DataView(local.buffer);
    view.setUint32(0, 0x04034b50, true);
    view.setUint16(4, 20, true);
    view.setUint16(6, 0, true);
    view.setUint16(8, 0, true);
    view.setUint16(10, dosTime(now), true);
    view.setUint16(12, dosDate(now), true);
    view.setUint32(14, crc, true);
    view.setUint32(18, entry.bytes.length, true);
    view.setUint32(22, entry.bytes.length, true);
    view.setUint16(26, name.length, true);
    view.setUint16(28, 0, true);
    local.set(name, 30);
    locals.push(local, entry.bytes);
    const record = new Uint8Array(46 + name.length);
    const rec = new DataView(record.buffer);
    rec.setUint32(0, 0x02014b50, true);
    rec.setUint16(4, 20, true);
    rec.setUint16(6, 20, true);
    rec.setUint16(8, 0, true);
    rec.setUint16(10, 0, true);
    rec.setUint16(12, dosTime(now), true);
    rec.setUint16(14, dosDate(now), true);
    rec.setUint32(16, crc, true);
    rec.setUint32(20, entry.bytes.length, true);
    rec.setUint32(24, entry.bytes.length, true);
    rec.setUint16(28, name.length, true);
    rec.setUint32(42, offset, true);
    record.set(name, 46);
    central.push(record);
    offset += local.length + entry.bytes.length;
  }
  const centralSize = central.reduce((sum, part) => sum + part.length, 0);
  const end = new Uint8Array(22);
  const view = new DataView(end.buffer);
  view.setUint32(0, 0x06054b50, true);
  view.setUint16(8, entries.length, true);
  view.setUint16(10, entries.length, true);
  view.setUint32(12, centralSize, true);
  view.setUint32(16, offset, true);
  const total = offset + centralSize + end.length;
  const out = new Uint8Array(total);
  let at = 0;
  for (const part of [...locals, ...central, end]) { out.set(part, at); at += part.length; }
  return out;
}
