import JSZip from 'jszip';

// Only normalize files we just generated. Some independent XLSB readers skip
// short cell records with implicit column numbers, losing all but column one.
export async function explicitColumns(bytes: ArrayBuffer, rows: number, columns: number) {
  const zip = await JSZip.loadAsync(bytes);
  const path = 'xl/worksheets/sheet1.bin';
  const data = await zip.file(path)?.async('uint8array');
  const fail = (): never => {
    throw Error('Could not verify every Excel column. Choose XLSX instead.');
  };
  if (!data) return fail();
  const out = new Uint8Array(data.length + 4 * rows * columns);
  const d = new DataView(out.buffer);
  let start = 0,
    pos = 0,
    col = -1,
    seen = 0;
  function number(maxBytes: number) {
    let n = 0;
    for (let i = 0; i < maxBytes && start < data!.length; i++) {
      const byte = data![start++];
      n += (byte & 127) * 2 ** (7 * i);
      if (!(byte & 128)) return n;
    }
    return fail();
  }
  while (start < data.length) {
    const record = start,
      type = number(2),
      length = number(4);
    const end = start + length;
    if (end > data.length) return fail();
    if (type === 0x12) {
      // BrtShortIsst to BrtCellIsst, preserving the style and shared string index.
      if (length !== 8 || col < 0 || col + 1 >= columns) return fail();
      out[pos++] = 7;
      out[pos++] = 12;
      d.setUint32(pos, ++col, true);
      pos += 4;
      out.set(data.subarray(start, end), pos);
      pos += 8;
      seen++;
    } else {
      if (type === 0) col = -1;
      if (type === 7) {
        if (length !== 12) return fail();
        col = new DataView(data.buffer, data.byteOffset + start, length).getUint32(0, true);
        seen++;
      }
      out.set(data.subarray(record, end), pos);
      pos += end - record;
    }
    start = end;
  }
  if (seen !== rows * columns) return fail();
  zip.file(path, out.subarray(0, pos));
  return zip.generateAsync({ type: 'arraybuffer' });
}

// A live dBASE row must start with a space. Some writers fill this byte with zero.
export function activeRows(bytes: ArrayBuffer, rows: number) {
  const view = new DataView(bytes);
  const size = view.getUint16(10, true),
    header = view.getUint16(8, true);
  if (size < 2 || header < 33 || view.getUint32(4, true) !== rows || header + size * rows > bytes.byteLength)
    throw Error('Cannot verify the DBF table.');
  for (let i = 0; i < rows; i++) view.setUint8(header + i * size, 32);
  return bytes;
}
