// Poster tiling must cover the page, overlap its neighbours, and never ask for
// more sheets than the maths needs.
import assert from 'node:assert/strict';
import {build} from 'vite';
import {PDFDocument, StandardFonts} from 'pdf-lib';

await build({configFile:false,logLevel:'error',build:{ssr:'lib/poster-tiling.ts',outDir:'.poster-check',emptyOutDir:true,rollupOptions:{output:{entryFileNames:'tiling.mjs'}}}});
const {planTiles, tilePdf, SHEETS, MARGIN, OVERLAP} = await import('../.poster-check/tiling.mjs');

// A3 landscape onto A4: two columns, one row, with overlap at the join.
const a3 = planTiles(1190.55, 841.89, 'a4');
assert.equal(a3.columns, 2, 'A3 landscape needs two A4 columns');
assert.equal(a3.rows, 1, 'A3 landscape fits one A4 row');
assert.equal(a3.tiles.length, 2);
const [left, right] = a3.tiles;
assert.ok(Math.abs(left.x + left.width - (right.x + OVERLAP)) < 0.01, 'the join carries one overlap');
assert.ok(left.x === 0, 'the first tile starts at the page edge');
assert.ok(Math.abs(right.x + right.width - 1190.55) < 0.01, 'the last tile ends at the page edge');

// A page smaller than one sheet stays a single sheet.
const small = planTiles(400, 500, 'a4');
assert.equal(small.tiles.length, 1);
assert.ok(small.tiles[0].width === 400 && small.tiles[0].height === 500, 'a small page is not scaled');

// A1 portrait onto Letter: four rows, two columns.
const a1 = planTiles(1683.78, 2383.94, 'letter');
assert.equal(a1.columns, 3, 'A1 portrait needs three Letter columns');
assert.equal(a1.rows, 4, 'A1 portrait needs four Letter rows');
assert.equal(a1.tiles.length, 12);

// Every tile sits inside the page.
for (const sheet of ['a4', 'letter']) {
  const plan = planTiles(1000, 1400, sheet);
  for (const tile of plan.tiles) {
    assert.ok(tile.x >= 0 && tile.y >= 0, 'tile inside the page');
    assert.ok(tile.x + tile.width <= 1000.01 && tile.y + tile.height <= 1400.01, 'tile inside the page');
  }
}

// The union covers the page: no gap between tiles once the overlap is counted.
const cover = planTiles(1000, 1400, 'a4');
for (let row = 0; row < cover.rows; row += 1) {
  const strip = cover.tiles.filter((t) => t.row === row).sort((a, b) => a.x - b.x);
  for (let i = 1; i < strip.length; i += 1) {
    assert.ok(strip[i].x <= strip[i - 1].x + strip[i - 1].width, 'neighbouring tiles touch or overlap');
  }
}

// A real PDF comes back with one sheet per tile and the right sheet size.
const pdf = await PDFDocument.create();
const font = await pdf.embedFont(StandardFonts.Helvetica);
const page = pdf.addPage([1190.55, 841.89]);
page.drawText('POSTER', {x: 80, y: 700, size: 120, font});
page.drawText('bottom right marker', {x: 900, y: 90, size: 24, font});
const result = await tilePdf(await pdf.save(), 'a4');
assert.equal(result.sheets, 2, 'two sheets for an A3 landscape page');
const out = await PDFDocument.load(result.bytes);
assert.equal(out.getPageCount(), 2);
for (const sheetPage of out.getPages()) {
  const {width, height} = sheetPage.getSize();
  assert.ok(Math.abs(width - SHEETS.a4.width) < 0.01 && Math.abs(height - SHEETS.a4.height) < 0.01, 'each sheet is A4');
}
// True size means no inset: a page exactly one sheet wide is one column, and
// tiles carry no margin that would force an extra sheet.
assert.equal(MARGIN, 0, 'no inset, so the print scale stays exactly 1:1');
assert.equal(planTiles(SHEETS.a4.width, SHEETS.a4.height, 'a4').columns, 1, 'a sheet-sized page is one column');
assert.equal(planTiles(SHEETS.a4.width, SHEETS.a4.height, 'a4').rows, 1, 'a sheet-sized page is one row');

console.log('PASS: poster tiling covers the page, overlaps at the joins, keeps true size, and writes one correctly sized sheet per tile.');
