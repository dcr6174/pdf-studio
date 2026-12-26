// Text pulled out of an image must keep its order, lose the noise, and report
// counts that match what is on screen.
import assert from 'node:assert/strict';
import {build} from 'vite';

await build({configFile:false,logLevel:'error',build:{ssr:'lib/image-to-text.ts',outDir:'.image-text-check',emptyOutDir:true,rollupOptions:{output:{entryFileNames:'t.mjs'}}}});
const {assembleText, summarise, textFileName, planCanvasSize} = await import('../.image-text-check/t.mjs');

// Order is kept and each recognised line stays its own line.
assert.equal(assembleText([{text: 'First line'}, {text: 'Second line'}]), 'First line\nSecond line', 'lines keep their order');
// Empty and whitespace-only lines are dropped, not turned into blank rows.
assert.equal(assembleText([{text: 'Alpha'}, {text: '   '}, {text: ''}, {text: 'Bravo'}]), 'Alpha\nBravo', 'blank lines are dropped');
// Runs of spaces and tabs inside a line collapse, and the ends are trimmed.
assert.equal(assembleText([{text: '  spaced    out\ttab  '}]), 'spaced out tab', 'inner whitespace collapses and ends are trimmed');
assert.equal(assembleText([]), '', 'no lines means no text');

// Counts match the text, not the raw rows.
const text = 'Alpha bravo\ncharlie delta';
assert.deepEqual(summarise(text), {characters: 22, words: 4, lines: 2}, 'counts match the assembled text');
assert.deepEqual(summarise(''), {characters: 0, words: 0, lines: 0}, 'empty text counts zero');

// The download name keeps the picture name and never carries a path.
assert.equal(textFileName('Screenshot 2026-12-21.png'), 'Screenshot 2026-12-21 - pdf-studio.in - Text.txt', 'the picture name is kept');
assert.equal(textFileName('../../etc/passwd'), 'passwd - pdf-studio.in - Text.txt', 'a path never reaches the file name');
assert.equal(textFileName(''), 'image - pdf-studio.in - Text.txt', 'a nameless picture still gets a name');

// A picture is drawn at its own size, shrunk only past the limit, and never to zero.
assert.deepEqual(planCanvasSize(1200, 800), {width: 1200, height: 800}, 'a small picture keeps its size');
assert.deepEqual(planCanvasSize(4800, 2400, 2400), {width: 2400, height: 1200}, 'a wide picture is halved past the limit');
assert.deepEqual(planCanvasSize(1000, 4000, 2400), {width: 600, height: 2400}, 'a tall picture is shrunk on its long side');
assert.deepEqual(planCanvasSize(20000, 100), {width: 2400, height: 12}, 'a very thin picture still gets both sides');
assert.throws(() => planCanvasSize(0, 100), /no readable size/, 'a picture with no size is refused');
assert.throws(() => planCanvasSize(Number.NaN, 100), /no readable size/, 'a broken size is refused');

console.log('PASS: image text keeps line order, drops blanks, collapses spaces, counts what it shows and names the file safely.');
