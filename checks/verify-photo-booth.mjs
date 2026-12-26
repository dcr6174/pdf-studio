import assert from 'node:assert/strict';
import {build} from 'vite';
await build({configFile:false,logLevel:'error',build:{ssr:'lib/photo-booth.ts',outDir:'.booth-check',emptyOutDir:true,rollupOptions:{output:{entryFileNames:'b.mjs'}}}});
const {planStrip, countdown, stripFileName} = await import('../.booth-check/b.mjs');

// Four shots stack down the strip with a gap between them and a margin all round.
const four = planStrip(4, 640, 480, {gap: 12, margin: 24, footer: 60});
assert.deepEqual(four.cells.map(c => c.y), [24, 516, 1008, 1500], 'each shot sits below the last');
assert.deepEqual(four.cells.map(c => c.x), [24, 24, 24, 24], 'every shot starts at the left margin');
assert.equal(four.width, 640 + 48, 'the width is the shot plus both margins');
assert.equal(four.height, 4 * 480 + 3 * 12 + 48 + 60, 'the height counts shots, gaps, margins and the footer');
// A single shot is a frame, not a strip.
const one = planStrip(1, 640, 480, {gap: 12, margin: 24, footer: 0});
assert.equal(one.cells.length, 1, 'one shot is one cell');
assert.equal(one.height, 480 + 48, 'no gaps and no footer for a single shot');
// No margin and no gap means the shots touch.
const tight = planStrip(3, 100, 100, {gap: 0, margin: 0, footer: 0});
assert.deepEqual(tight.cells.map(c => c.y), [0, 100, 200], 'a tight strip stacks without a gap');
assert.equal(tight.height, 300, 'a tight strip is exactly three shots');
// A count of zero is still one shot, and a broken picture size is refused.
assert.equal(planStrip(0, 10, 10, {gap: 0, margin: 0, footer: 0}).cells.length, 1, 'zero shots is still one frame');
assert.throws(() => planStrip(4, 0, 480, {gap: 0, margin: 0, footer: 0}), /no picture size/, 'a camera that gave no width is refused');
assert.throws(() => planStrip(4, 640, Number.NaN, {gap: 0, margin: 0, footer: 0}), /no picture size/, 'a broken height is refused');
// The countdown ends on the shot, not on zero.
assert.deepEqual(countdown(3), ['3', '2', '1', 'Smile'], 'three seconds counts down and ends on the shot');
assert.deepEqual(countdown(0), ['Smile'], 'no countdown still says when to smile');
// The file name carries the shot count and the moment, and no path.
const name = stripFileName(new Date(2026, 11, 26, 14, 5), 4);
assert.equal(name, 'Photo booth 4 shots 2026-12-26 14.05 - pdf-studio.in.png', 'the name carries the shots and the time');
assert.equal(stripFileName(new Date(2026, 0, 2, 9, 7), 1), 'Photo booth 1 shot 2026-01-02 09.07 - pdf-studio.in.png', 'one shot is singular');
console.log('PASS: the strip stacks with gaps and margins, a single shot is a frame, a tight strip touches, a broken size is refused, the countdown ends on the shot and the name carries the moment.');
