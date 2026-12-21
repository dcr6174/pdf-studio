// The signature generator must find exactly the ink, size it in real
// millimetres, and refuse a blank canvas.
import assert from 'node:assert/strict';
import {build} from 'vite';

await build({configFile:false,logLevel:'error',build:{ssr:'lib/signature-maker.ts',outDir:'.signature-check',emptyOutDir:true,rollupOptions:{output:{entryFileNames:'sig.mjs'}}}});
const {inkBounds, exportSize, sourceBox} = await import('../.signature-check/sig.mjs');

// A canvas with one opaque rectangle, and nothing else.
const width = 40;
const height = 20;
const alpha = new Uint8ClampedArray(width * height);
for (let y = 5; y <= 9; y += 1) for (let x = 10; x <= 19; x += 1) alpha[y * width + x] = 255;
const bounds = inkBounds(alpha, width, height);
assert.deepEqual(bounds, {x: 10, y: 5, width: 10, height: 5}, 'the box is exactly the drawn rectangle');

// A blank canvas has no ink, and must not export.
assert.equal(inkBounds(new Uint8ClampedArray(width * height), width, height), undefined, 'a blank canvas has no bounds');

// Faint anti-aliasing below the threshold does not count as ink.
const faint = new Uint8ClampedArray(width * height);
faint[0] = 4;
assert.equal(inkBounds(faint, width, height), undefined, 'almost-transparent pixels are not ink');
faint[0] = 200;
assert.deepEqual(inkBounds(faint, width, height), {x: 0, y: 0, width: 1, height: 1}, 'one real pixel is ink');

// A single pixel at the far corner is found, not lost.
const corner = new Uint8ClampedArray(width * height);
corner[width * height - 1] = 255;
assert.deepEqual(inkBounds(corner, width, height), {x: width - 1, y: height - 1, width: 1, height: 1}, 'the last pixel is inside the box');

// Sizing: 50 mm at 300 dpi is 591 px wide, and the height follows the ink.
const size = exportSize({x: 0, y: 0, width: 100, height: 40}, 50, 300, 0);
assert.equal(size.width, 591, '50 mm at 300 dpi is 591 pixels wide');
assert.equal(size.height, 236, 'the height keeps the shape of the ink');
assert.ok(Math.abs(size.mm.width - 50) < 0.01, 'the reported width is the width asked for');

// A tall signature does not get a zero height.
const tall = exportSize({x: 0, y: 0, width: 2, height: 400}, 30, 300, 0);
assert.ok(tall.height > 1000, 'a tall signature keeps its height');

// The source box is padded, and never runs off the canvas.
const box = sourceBox({x: 10, y: 5, width: 10, height: 5}, width, height, 0.2);
assert.ok(box.x < 10 && box.y < 5, 'padding is added on the left and top');
assert.ok(box.x + box.width > 20 && box.y + box.height > 10, 'padding is added on the right and bottom');
const edge = sourceBox({x: 0, y: 0, width: 40, height: 20}, width, height, 0.2);
assert.equal(edge.x, 0);
assert.equal(edge.y, 0);
assert.ok(edge.x + edge.width <= width && edge.y + edge.height <= height, 'the box stays inside the canvas');

// Bad input is refused rather than exported as a broken file.
assert.throws(() => inkBounds(new Uint8ClampedArray(4), 0, 0), /no size/, 'a canvas without a size is refused');
assert.throws(() => inkBounds(new Uint8ClampedArray(4), 10, 10), /do not match/, 'mismatched pixels are refused');
assert.throws(() => exportSize({x: 0, y: 0, width: 10, height: 5}, 0), /width in millimetres/, 'a zero width is refused');

console.log('PASS: signature geometry finds the ink, sizes it in millimetres, stays inside the canvas and refuses a blank or broken canvas.');
