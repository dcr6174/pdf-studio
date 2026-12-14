/** Bounds are checked against encoded headers, before allocating a pixel buffer. */
export function checkSize(width: number, height: number) {
  if (!width || !height || width * height > 24_000_000 || Math.max(width, height) > 16384)
    throw Error('Use an image up to 24 megapixels and 16,384 pixels per edge.');
}

export function imageSize(b: Uint8Array, type: 'jpg' | 'png' | 'webp') {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const tag = (pos: number) => String.fromCharCode(...b.subarray(pos, pos + 4));
  const read = (w: number, h: number) => {
    checkSize(w, h);
    return w + ' × ' + h + ' px';
  };
  if (type === 'png' && b.length >= 33 && tag(12) === 'IHDR' && v.getUint32(8) === 13) {
    for (let i = 8; i + 8 <= b.length; i += 12 + v.getUint32(i)) {
      if (tag(i + 4) === 'acTL') throw Error('Animated PNG is unsupported. Choose a still frame first.');
      if (tag(i + 4) === 'IDAT') return read(v.getUint32(16), v.getUint32(20));
    }
  }
  if (type === 'webp' && b.length >= 30) {
    if (tag(12) === 'VP8X') {
      if (b[20] & 2) throw Error('Animated WebP is unsupported. Choose a still frame first.');
      const dim = (pos: number) => 1 + b[pos] + 256 * b[pos + 1] + 65536 * b[pos + 2];
      return read(dim(24), dim(27));
    }
    if (tag(12) === 'VP8L' && b[20] === 47) {
      const bits = v.getUint32(21, true);
      return read((bits & 16383) + 1, ((bits >>> 14) & 16383) + 1);
    }
    if (tag(12) === 'VP8 ') return read(v.getUint16(26, true) & 16383, v.getUint16(28, true) & 16383);
  }
  if (type === 'jpg') {
    let i = 2;
    while (i + 8 < b.length && b[i] === 255) {
      while (b[i] === 255) i++;
      const marker = b[i++];
      if (marker === 218 || i + 7 > b.length) break;
      const length = v.getUint16(i);
      if (length < 2) break;
      if (marker >= 192 && marker <= 207 && ![196, 200, 204].includes(marker))
        return read(v.getUint16(i + 5), v.getUint16(i + 3));
      i += length;
    }
  }
  throw Error('Cannot verify this image header. Save a fresh copy with less metadata.');
}

// Inspect a bounded first CSV record, respecting escaped quotes and embedded line breaks.
export function csvHeading(text: string, separator?: string) {
  const counts: Record<string, number> = { ',': 0, ';': 0, '\t': 0 };
  const fields: string[] = [];
  let quoted = false,
    field = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && (c === '\r' || c === '\n')) break;
    else if (!quoted && Object.hasOwn(counts, c)) {
      counts[c]++;
      if (c === separator) {
        fields.push(field);
        field = '';
      } else field += c;
    } else field += c;
  }
  const delimiter = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
  fields.push(field);
  return { delimiter, fields };
}
