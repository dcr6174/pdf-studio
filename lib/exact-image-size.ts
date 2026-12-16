/** Lossless size adjustment after the encoder has found a fitting image.
 * JPEG permits comment segments before EOI and fill bytes before a marker.
 * PNG permits private ancillary chunks before IEND. Neither changes pixels. */
export async function exactImageSize(blob: Blob, target: number): Promise<Blob> {
  const gap = target - blob.size;
  if (!gap) return blob;
  if (!Number.isInteger(gap) || gap < 0 || target > 10_000_000)
    throw Error('Could not reach this exact size. Try a larger target.');
  const extra = new Uint8Array(gap);
  const end = blob.type === 'image/jpeg' ? 2 : 12;
  const trailer = new Uint8Array(await blob.slice(-end).arrayBuffer());
  if (blob.type === 'image/jpeg' && trailer[0] === 0xff && trailer[1] === 0xd9) {
    extra.fill(0x20);
    let offset = 0;
    while (gap - offset >= 4) {
      const length = Math.min(gap - offset - 2, 65535);
      extra.set([0xff, 0xfe, length >>> 8, length & 255], offset);
      offset += length + 2;
    }
    extra.fill(0xff, offset);
  } else if (blob.type === 'image/png' && gap >= 12 &&
             String.fromCharCode(...trailer.slice(4, 8)) === 'IEND') {
    const view = new DataView(extra.buffer);
    view.setUint32(0, gap - 12);
    extra.set([0x6e, 0x70, 0x41, 0x64], 4); // npAd
    let crc = 0xffffffff;
    for (let i = 4; i < gap - 4; ++i) {
      crc = (crc >>> 8) ^ crcTable[(crc ^ extra[i]) & 255];
    }
    view.setUint32(gap - 4, crc ^ 0xffffffff);
  } else {
    throw Error('This image could not be sized exactly. Try JPG or a larger target.');
  }
  const output = new Blob([blob.slice(0, -end), extra, trailer], {type: blob.type});
  if (output.size !== target) throw Error('The exact byte count could not be verified.');
  return output;
}

const crcTable = Uint32Array.from({length: 256}, (_, value) => {
  for (let i = 0; i < 8; i++) value = (value >>> 1) ^ ((value & 1) ? 0xedb88320 : 0);
  return value;
});
