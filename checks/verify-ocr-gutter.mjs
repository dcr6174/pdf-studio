import assert from 'node:assert/strict';
import {build} from 'vite';
await build({configFile:false,logLevel:'error',build:{ssr:'lib/reading/ocr-layout.ts',outDir:'.gutter-check',emptyOutDir:true,rollupOptions:{output:{entryFileNames:'g.mjs'}}}});
const {gutterFromWords} = await import('../.gutter-check/g.mjs');

const box = (x0, x1) => ({x0, x1});
// Two columns of text with a gutter in the middle: the gutter is found near the centre.
const twoColumns = [];
for (let row = 0; row < 12; row += 1) {
  twoColumns.push(box(60, 420), box(480, 840));
}
const found = gutterFromWords(twoColumns, 900);
assert.ok(found > 0.47 && found < 0.53, 'a two-column page reports a gutter near the middle, got ' + found);
// A single column of prose runs across the middle, so there is no gutter.
const singleColumn = [];
for (let row = 0; row < 12; row += 1) singleColumn.push(box(60, 840));
assert.equal(gutterFromWords(singleColumn, 900), 0, 'a single column reports no gutter');
// A gap too narrow to be a column break is ignored.
const narrow = [box(60, 440), box(452, 840)];
assert.equal(gutterFromWords(narrow, 900), 0, 'a 1.3% gap is not a column break');
// A gap near the edge is a margin, not a column break.
const edge = [];
for (let row = 0; row < 12; row += 1) edge.push(box(60, 180), box(240, 840));
assert.equal(gutterFromWords(edge, 900), 0, 'a gap that is not in the middle is not a column break');
// Too little text to judge leaves the engine's own order alone.
assert.equal(gutterFromWords([box(60, 420), box(480, 840)], 900), 0, 'four boxes are not enough to judge');
assert.equal(gutterFromWords([], 900), 0, 'no words means no gutter');
assert.equal(gutterFromWords(twoColumns, 0), 0, 'a zero width is refused');
// Three columns still produce a usable middle break rather than nothing.
const threeColumns = [];
for (let row = 0; row < 12; row += 1) threeColumns.push(box(40, 280), box(320, 560), box(600, 860));
const three = gutterFromWords(threeColumns, 900);
assert.ok(three > 0.3 && three < 0.7, 'a three-column page still finds a middle band, got ' + three);
console.log('PASS: a two-column page finds its gutter, a single column does not, a narrow or edge gap is ignored, too little text is refused, and a three-column page still finds a middle band.');
