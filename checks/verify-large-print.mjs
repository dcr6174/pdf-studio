// Large print must wrap on whole words, never lose text, mark every source page,
// and never overflow an output page.
import assert from 'node:assert/strict';
import {build} from 'vite';

await build({configFile:false,logLevel:'error',build:{ssr:'lib/large-print.ts',outDir:'.large-print-check',emptyOutDir:true,rollupOptions:{output:{entryFileNames:'lp.mjs'}}}});
const {wrapParagraph, flowLines, paginate} = await import('../.large-print-check/lp.mjs');

// A predictable measure: 10 points per character at this size.
const measure = (text) => text.length * 10;
const options = {maxWidth: 100, fontSize: 20, measure};

// Whole words are kept, and a line never exceeds the width.
const lines = wrapParagraph('alpha bravo charlie delta echo', options);
assert.ok(lines.length > 1, 'the paragraph wraps onto more than one line');
for (const line of lines) assert.ok(measure(line) <= 100, 'line fits: ' + line);
assert.equal(lines.join(' ').replace(/\s+/g, ' '), 'alpha bravo charlie delta echo', 'no word is lost or duplicated');

// A word wider than the line still comes out whole rather than being cut.
const long = wrapParagraph('supercalifragilistic', {maxWidth: 50, fontSize: 20, measure});
assert.deepEqual(long, ['supercalifragilistic'], 'a word wider than the line is kept whole');

// An empty paragraph produces no lines.
assert.deepEqual(wrapParagraph('   ', options), [], 'blank text wraps to nothing');

// Every source page is marked, including a page with no text.
const flow = flowLines([{page: 1, paragraphs: ['First page text.']}, {page: 2, paragraphs: []}], options);
assert.equal(flow[0].text, 'Page 1', 'the first line marks the source page');
assert.ok(flow.some((line) => line.text === 'Page 2'), 'the empty page is still marked');
assert.ok(flow.some((line) => /no selectable text/.test(line.text)), 'an empty page says so instead of vanishing');
assert.equal(flow.filter((line) => !line.text.startsWith('Page ') && !line.text.startsWith('(')).map((line) => line.text).join(' '), 'First page text.', 'the text is carried over whole');

// Pagination keeps every line and never overflows a page.
const many = Array.from({length: 200}, (_, index) => ({text: 'line ' + index, gapBefore: 0}));
const pages = paginate(many, {lineHeight: 20, pageHeight: 200, top: 20, bottom: 20});
assert.ok(pages.length > 1, 'a long flow needs more than one page');
assert.equal(pages.flat().length, many.length, 'every line lands on exactly one page');
for (const page of pages) assert.ok(page.length * 20 <= 160 + 0.001, 'a page never overflows its room');
assert.equal(pages[0][0].text, 'line 0', 'the first line starts the first page');
assert.equal(pages.flat()[199].text, 'line 199', 'the last line is kept');

// A page with no room is refused rather than producing an empty file.
assert.throws(() => paginate(many, {lineHeight: 20, pageHeight: 40, top: 20, bottom: 20}), /no room/, 'a page without room is refused');
assert.throws(() => paginate(many, {lineHeight: 0, pageHeight: 200, top: 20, bottom: 20}), /line height/, 'a zero line height is refused');

console.log('PASS: large print wraps whole words, keeps every line, marks each source page and never overflows an output page.');
