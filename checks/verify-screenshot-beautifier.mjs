import assert from 'node:assert/strict';
import {build} from 'vite';

await build({configFile:false,logLevel:'error',build:{ssr:'lib/screenshot-beautifier.ts',outDir:'.shot-check',emptyOutDir:true,rollupOptions:{output:{entryFileNames:'s.mjs'}}}});
const {planFrame, framedFileName} = await import('../.shot-check/s.mjs');

// Padding and shadow sit on every side, and the picture keeps its own size.
const plain = planFrame(1200, 800, {padding: 48, radius: 16, shadow: 24});
assert.deepEqual({w: plain.width, h: plain.height}, {w: 1344, h: 944}, 'padding and shadow are added on both sides');
assert.deepEqual(plain.image, {x: 72, y: 72, width: 1200, height: 800, radius: 16}, 'the picture sits inside the frame');
// No padding and no shadow means no change at all.
const bare = planFrame(600, 400, {padding: 0, radius: 0, shadow: 0});
assert.deepEqual({w: bare.width, h: bare.height}, {w: 600, h: 400}, 'a bare frame is the picture itself');
// A radius bigger than the picture is clamped to half its short side.
assert.equal(planFrame(300, 200, {padding: 0, radius: 900, shadow: 0}).image.radius, 100, 'the radius is clamped to half the short side');
// A very wide capture is scaled down to the limit, and every part scales with it.
const wide = planFrame(9000, 1000, {padding: 100, radius: 0, shadow: 50});
assert.equal(wide.width, 4000, 'a wide capture is scaled to the limit');
assert.ok(wide.height < 1000, 'the height scales with it');
assert.ok(wide.image.x === wide.image.y, 'the image stays centred in the frame');
// Broken sizes are refused rather than drawn.
assert.throws(() => planFrame(0, 10, {padding: 10, radius: 0, shadow: 0}), /no readable size/, 'a zero width is refused');
assert.throws(() => planFrame(10, Number.NaN, {padding: 10, radius: 0, shadow: 0}), /no readable size/, 'a broken height is refused');

// The download name keeps the picture name and the framed size, and never a path.
assert.equal(framedFileName('Screenshot 2026-12-26.png', 1344, 944), 'Screenshot 2026-12-26 - pdf-studio.in - 1344x944.png', 'the name carries the framed size');
assert.equal(framedFileName('../../tmp/shot.jpg', 100, 200), 'shot - pdf-studio.in - 100x200.png', 'a path never reaches the name');
assert.equal(framedFileName('', 10, 20), 'screenshot - pdf-studio.in - 10x20.png', 'a nameless capture still gets a name');

console.log('PASS: the frame adds padding and shadow on every side, clamps the radius, scales a huge capture to the limit, refuses a broken size and names the download safely.');
