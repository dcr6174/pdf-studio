// Exercises the same WebAssembly codec as photo.worker.ts with synthetic images only.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { ImageMagick } from '@imagemagick/magick-wasm';
import { defaults, destinations } from '../lib/convert/formats.ts';
import { basic, photos, codecName, detectPhoto, usesImageCodec } from '../lib/convert/photo-formats.ts';
import { setupImageCodec, transcodeImage } from '../lib/convert/photo-codec.ts';

const wasm = new URL(import.meta.resolve('@imagemagick/magick-wasm/magick.wasm'));
await setupImageCodec(await readFile(wasm));
function fixture(w, h) {
  const data = Buffer.alloc(w * h * 3);
  const colors = [
    [22, 26, 39],
    [240, 230, 204],
    [73, 137, 152],
    [203, 60, 97],
  ];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      data.set(colors[Number(x >= w / 2) + 2 * Number(y >= h / 2)], 3 * (y * w + x));
  return Buffer.concat([Buffer.from('P6\n' + w + ' ' + h + '\n255\n'), data]);
}
function checkHeader(id, bytes) {
  if (basic(id)) {
    if (id === 'png') assert.equal(Buffer.from(bytes.subarray(1, 4)).toString(), 'PNG');
    if (id === 'jpg') assert.deepEqual([...bytes.subarray(0, 3)], [255, 216, 255]);
    if (id === 'webp') assert.equal(Buffer.from(bytes.subarray(8, 12)).toString(), 'WEBP');
  } else assert.equal(detectPhoto(bytes, id, bytes.length), id);
}
const verified = new Set();
let count = 0;
for (const [width, height] of [
  [64, 48],
  [73, 51],
]) {
  const sample = fixture(width, height);
  for (const from of photos) {
    const input = ImageMagick.read(sample, 'PPM', (image) => {
      image.depth = 8;
      return image.write(codecName(from), (bytes) => new Uint8Array(bytes));
    });
    checkHeader(from, input);
    for (const to of destinations(from)) {
      if (!usesImageCodec(from, to)) continue;
      const id = from + '->' + to;
      const result = transcodeImage(input, from, to, defaults);
      checkHeader(to, result.output);
      assert.deepEqual([result.width, result.height], [width, height], id);
      ImageMagick.read(result.preview, 'PNG', (image) =>
        image.getPixels((pixels) => {
          const intensity = (x) =>
            pixels
              .toByteArray(Math.floor(width * x), Math.floor(height / 4), 6, 6, 'RGB')
              .reduce((a, b) => a + b, 0);
          assert(
            intensity(0.25) + 500 < intensity(0.75),
            id + ' preview has incorrect contrast or orientation',
          );
        }),
      );
      count++;
      verified.add(id);
    }
  }
}
assert.equal(count, 2 * verified.size);
assert.throws(() => transcodeImage(new Uint8Array(10), 'psd', 'png', defaults));
assert.throws(() => transcodeImage(fixture(16, 16), 'ppm', 'ppm', defaults));
console.log(verified.size, 'extended image directions passed with', count, 'conversions');
