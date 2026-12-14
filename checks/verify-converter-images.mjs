// Exercises the same WebAssembly codec as photo.worker.ts with synthetic images only.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { imagePayload } from '../lib/convert/design.ts';
import { mkdtemp, rm, writeFile, readFile } from 'node:fs/promises';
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
const fixtures = await mkdtemp(join(tmpdir(), 'design-'));
execFileSync('python', [fileURLToPath(new URL('./converter-design-fixtures.py', import.meta.url)), fixtures]);
const prepared = ['kra', 'ora', 'icns', 'ani', 'cur', 'apng', 'mpo', 'tim', 'macpaint', 'scr', 'pix', 'cut'];
const verified = new Set();
let count = 0;
for (const [width, height] of [
  [64, 48],
  [73, 51],
]) {
  const sample = fixture(width, height);
  for (const from of photos) {
    const input = prepared.includes(from)
      ? await readFile(join(fixtures, width + '.' + from))
      : ImageMagick.read(sample, 'PPM', (image) => {
          image.depth = 8;
          return image.write(codecName(from), (bytes) => new Uint8Array(bytes));
        });
    if (from !== 'kra' && from !== 'ora') checkHeader(from, input);
    const buffer = await imagePayload(input, from);
    if (process.env.DUMP_IMAGES) await writeFile(join(process.env.DUMP_IMAGES, width + '.' + from), input);
    for (const to of destinations(from)) {
      if (!usesImageCodec(from, to)) continue;
      const id = from + '->' + to;
      const result = transcodeImage(buffer, from, to, { ...defaults, cursorPoint: 'center' });
      const [w, h] =
        to === 'hrz' || from === 'hrz'
          ? [256, 240]
          : from === 'icns'
            ? width === 64
              ? [64, 64]
              : [128, 128]
            : from === 'scr'
              ? [256, 192]
              : from === 'macpaint'
                ? to === 'cur' || to === 'ico'
                  ? [205, 256]
                  : [576, 720]
                : [width, height];
      if (to === 'cur') {
        const header = new DataView(result.output.buffer);
        assert.equal(header.getUint16(10, true), Math.floor(w / 2));
        assert.equal(header.getUint16(12, true), Math.floor(h / 2));
      }
      if (process.env.DUMP_IMAGES)
        await writeFile(
          join(process.env.DUMP_IMAGES, width + '-' + from + '-to-' + to + '.' + to),
          result.output,
        );
      checkHeader(to, result.output);
      assert.deepEqual([result.width, result.height], [w, h], id);
      ImageMagick.read(result.preview, 'PNG', (image) =>
        image.getPixels((pixels) => {
          const intensity = (x) =>
            pixels
              .toByteArray(Math.floor(image.width * x), Math.floor(image.height / 4), 6, 6, 'RGB')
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
await assert.rejects(imagePayload(new Uint8Array(16), 'kra'));
await assert.rejects(imagePayload(new Uint8Array(16), 'ani'));
await assert.rejects(imagePayload(new Uint8Array(16), 'icns'));
await rm(fixtures, { recursive: true, force: true });
assert.equal(count, 2 * verified.size);
assert.throws(() => transcodeImage(new Uint8Array(10), 'psd', 'png', defaults));
assert.throws(() => transcodeImage(fixture(16, 16), 'ppm', 'ppm', defaults));
console.log(verified.size, 'extended image directions passed with', count, 'conversions');
