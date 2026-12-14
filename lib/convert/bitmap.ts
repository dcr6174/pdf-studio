import { GIFEncoder, quantize, applyPalette } from 'gifenc';

// BMP uses BGR rows stored bottom to top, padded to a multiple of four bytes.
export function bmp({ width, height, data }: ImageData) {
  const stride = Math.ceil((width * 3) / 4) * 4;
  const bytes = new Uint8Array(54 + stride * height);
  const view = new DataView(bytes.buffer);
  bytes.set([0x42, 0x4d]);
  view.setUint32(2, bytes.length, true);
  view.setUint32(10, 54, true);
  view.setUint32(14, 40, true);
  view.setUint32(18, width, true);
  view.setUint32(22, height, true);
  view.setUint16(26, 1, true);
  view.setUint16(28, 24, true);
  view.setUint32(34, bytes.length - 54, true);
  for (let y = 0; y < height; y++) {
    let i = (height - y - 1) * width * 4,
      j = 54 + stride * y;
    for (let x = 0; x < width; x++, i += 4) {
      bytes[j++] = data[i + 2];
      bytes[j++] = data[i + 1];
      bytes[j++] = data[i];
    }
  }
  return new Blob([bytes], { type: 'image/bmp' });
}

// Little-endian baseline TIFF, one contiguous RGB strip with unassociated alpha.
export function tiff({ width, height, data }: ImageData) {
  const fields = 14;
  const bits = 8 + 2 + fields * 12 + 4;
  const offset = bits + 8 + 16;
  const buffer = new ArrayBuffer(offset);
  const view = new DataView(buffer);
  const u16 = (p: number, v: number) => view.setUint16(p, v, true);
  const u32 = (p: number, v: number) => view.setUint32(p, v, true);
  u16(0, 0x4949);
  u16(2, 42);
  u32(4, 8);
  u16(8, fields);
  let i = 10;
  function tag(id: number, kind: number, n: number, value: number) {
    u16(i, id);
    u16(i + 2, kind);
    u32(i + 4, n);
    u32(i + 8, value);
    i += 12;
  }
  tag(256, 4, 1, width);
  tag(257, 4, 1, height);
  tag(258, 3, 4, bits);
  tag(259, 3, 1, 1);
  tag(262, 3, 1, 2);
  tag(273, 4, 1, offset);
  tag(277, 3, 1, 4);
  tag(278, 4, 1, height);
  tag(279, 4, 1, data.length);
  tag(282, 5, 1, bits + 8);
  tag(283, 5, 1, bits + 16);
  tag(284, 3, 1, 1);
  tag(296, 3, 1, 2);
  tag(338, 3, 1, 2);
  for (let c = 0; c < 4; c++) u16(bits + 2 * c, 8);
  for (const pos of [bits + 8, bits + 16]) {
    u32(pos, 72);
    u32(pos + 4, 1);
  }
  return new Blob([buffer, new Uint8Array(data.buffer as ArrayBuffer, data.byteOffset, data.byteLength)], {
    type: 'image/tiff',
  });
}

export function gif({ width, height, data }: ImageData) {
  const palette = quantize(data, 255);
  const indices = applyPalette(data, palette);
  const transparentIndex = palette.length;
  palette.push([0, 0, 0]);
  for (let i = 0; i < indices.length; i++) if (data[4 * i + 3] < 128) indices[i] = transparentIndex;
  const encoder = GIFEncoder();
  encoder.writeFrame(indices, width, height, {
    palette,
    delay: 0,
    dispose: 0,
    repeat: -1,
    transparent: true,
    transparentIndex,
  });
  encoder.finish();
  return new Blob([new Uint8Array(encoder.bytes())], { type: 'image/gif' });
}
