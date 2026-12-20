// Every sheet of printable paper must stay inside its margins, carry the right
// geometry for its type, and come out as one vector page at the real size.
import assert from 'node:assert/strict';
import {build} from 'vite';
import {PDFDocument} from 'pdf-lib';

await build({configFile:false,logLevel:'error',build:{ssr:'lib/paper-patterns.ts',outDir:'.paper-check',emptyOutDir:true,rollupOptions:{output:{entryFileNames:'paper.mjs'}}}});
const {paperShapes, paperPdf, PAPERS, MARGIN} = await import('../.paper-check/paper.mjs');
const mm = (value) => (value * 72) / 25.4;

const a4 = {width: 595.276, height: 841.89};
const letter = {width: 612, height: 792};

assert.equal(new Set(PAPERS.map((p) => p.id)).size, PAPERS.length, 'paper types are unique');
assert.ok(Math.abs(MARGIN - mm(12)) < 0.01, 'a 12 mm print margin is reserved, got ' + (MARGIN / mm(1)).toFixed(1) + ' mm');
assert.equal(PAPERS.length, 6, 'six paper types ship');

for (const {id} of PAPERS) {
  const shapes = paperShapes(id, 'a4');
  assert.ok(shapes.length > 20, id + ' should produce a full sheet of shapes, got ' + shapes.length);
  for (const shape of shapes) {
    const points = shape.kind === 'line' ? [[shape.x1, shape.y1], [shape.x2, shape.y2]]
      : shape.kind === 'dot' ? [[shape.x, shape.y]]
      : shape.kind === 'poly' ? shape.points
      : [[shape.x, shape.y]];
    for (const [x, y] of points) {
      assert.ok(x >= 0 && x <= a4.width + 0.01, id + ' stays inside the page width, found x=' + x);
      assert.ok(y >= 0 && y <= a4.height + 0.01, id + ' stays inside the page height, found y=' + y);
      assert.ok(x >= MARGIN - 0.01 && x <= a4.width - MARGIN + 0.01, id + ' keeps the print margin, found x=' + x);
    }
  }
}

// The grid is 5 mm squares with a heavier line every fifth one.
const grid = paperShapes('grid', 'a4');
const verticals = grid.filter((s) => s.kind === 'line' && Math.abs(s.x1 - s.x2) < 0.01);
const heavy = verticals.filter((s) => s.weight > 0.5);
const expectedColumns = Math.floor((a4.width - 2 * MARGIN) / mm(5)) + 1;
assert.equal(verticals.length, expectedColumns, 'one vertical line every 5 mm across the printable width');
assert.equal(heavy.length, Math.ceil(verticals.length / 5), 'every fifth line is heavier, got ' + heavy.length + ' of ' + verticals.length);
const gaps = verticals.map((s) => s.x1).sort((a, b) => a - b).slice(1).map((x, i) => x - verticals.map((s) => s.x1).sort((a, b) => a - b)[i]);
assert.ok(gaps.every((gap) => Math.abs(gap - mm(5)) < 0.05), 'grid lines sit exactly 5 mm apart');

// Dots are a lattice, not lines.
const dots = paperShapes('dots', 'a4');
assert.ok(dots.every((s) => s.kind === 'dot'), 'the dot grid has no lines');
const xs = new Set(dots.map((s) => Math.round(s.x)));
assert.ok(dots.length === xs.size * new Set(dots.map((s) => Math.round(s.y))).size, 'the dot grid is a complete lattice');

// Hexagons have six sides and never overlap the margin.
const hex = paperShapes('hex', 'a4');
assert.ok(hex.every((s) => s.kind === 'poly' && s.points.length === 6), 'every hex shape is a six-sided outline');

// Isometric carries three directions: horizontal and two diagonals.
const iso = paperShapes('isometric', 'a4');
const slopes = new Set(iso.map((s) => Math.round(((s.y2 - s.y1) / (s.x2 - s.x1)) * 100) / 100));
assert.ok(slopes.has(0), 'isometric paper has horizontal lines');
assert.ok([...slopes].some((slope) => slope > 1) && [...slopes].some((slope) => slope < -1), 'isometric paper has both diagonals');

// Cornell keeps its three regions and names them.
const cornell = paperShapes('cornell', 'a4');
const labels = cornell.filter((s) => s.kind === 'label').map((s) => s.text);
assert.deepEqual(labels, ['Cue', 'Notes', 'Summary'], 'the three Cornell regions are named');
const divider = cornell.find((s) => s.kind === 'line' && Math.abs(s.x1 - s.x2) < 0.01 && Math.abs(s.x1 - (MARGIN + mm(60))) < 0.5);
assert.ok(divider, 'the cue column divider sits 60 mm from the left margin');
const summaryLine = cornell.find((s) => s.kind === 'line' && Math.abs(s.y1 - s.y2) < 0.01 && Math.abs(s.y1 - (MARGIN + mm(55))) < 0.5);
assert.ok(summaryLine, 'the summary band starts 55 mm above the bottom margin');
assert.ok(Math.abs(divider.y1 - summaryLine.y1) < 0.5 && Math.abs(divider.y2 - (a4.height - MARGIN)) < 0.5, 'the cue divider stops at the summary band and runs to the top margin');

// Staves: twelve groups of five lines.
const music = paperShapes('music', 'a4');
const staffLines = music.filter((s) => s.kind === 'line');
assert.equal(staffLines.length % 5, 0, 'staves come in fives');
assert.equal(staffLines.length, 60, 'twelve staves of five lines, got ' + staffLines.length);

// A different sheet changes the extents, not the pattern.
const onLetter = paperShapes('grid', 'letter');
const letterWidths = new Set(onLetter.filter((s) => s.kind === 'line').map((s) => Math.round(s.x2)));
assert.ok(letterWidths.has(Math.round(letter.width - MARGIN)), 'Letter paper ends at the Letter margin');
assert.ok(!letterWidths.has(Math.round(a4.width - MARGIN)), 'Letter paper is not laid out as A4');

// The PDF is one page at the sheet size.
const result = await paperPdf('dots', 'a4');
assert.ok(result.shapes > 100, 'the PDF draws every shape');
const out = await PDFDocument.load(result.bytes);
assert.equal(out.getPageCount(), 1, 'one page per sheet');
const {width, height} = out.getPages()[0].getSize();
assert.ok(Math.abs(width - a4.width) < 0.01 && Math.abs(height - a4.height) < 0.01, 'the page is A4 at true size');

// An unknown type is refused rather than drawn as a blank sheet.
assert.throws(() => paperShapes('graph-paper-deluxe', 'a4'), /Unknown paper type/, 'an unknown paper type throws');

console.log('PASS: paper patterns stay inside their margins, hold the right geometry, and print as one vector page at true size.');
