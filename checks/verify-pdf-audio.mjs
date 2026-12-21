// Reading a PDF aloud needs the right pages, and utterances short enough for a
// browser speech queue to keep.
import assert from 'node:assert/strict';
import {build} from 'vite';

await build({configFile:false,logLevel:'error',build:{ssr:'lib/pdf-audio.ts',outDir:'.pdf-audio-check',emptyOutDir:true,rollupOptions:{output:{entryFileNames:'a.mjs'}}}});
const {parsePages, utterances, buildQueue} = await import('../.pdf-audio-check/a.mjs');

// Ranges, single pages and a mixed list.
assert.deepEqual(parsePages('', 5), [1, 2, 3, 4, 5], 'an empty range means every page');
assert.deepEqual(parsePages('2', 5), [2], 'a single page');
assert.deepEqual(parsePages('1-3', 5), [1, 2, 3], 'an inclusive range');
assert.deepEqual(parsePages('1-3, 5', 5), [1, 2, 3, 5], 'a mixed list, in order');
assert.deepEqual(parsePages('3-1', 5), [1, 2, 3], 'a reversed range still reads forwards');
assert.deepEqual(parsePages('4-99', 5), [4, 5], 'a range past the end is clamped');
assert.throws(() => parsePages('9', 5), /outside this 5-page/, 'a page outside the document is refused');
assert.throws(() => parsePages('one', 5), /look like 1-3, 5/, 'words are refused');
assert.throws(() => parsePages('1-2', 0), /no pages/, 'a document with no pages is refused');

// Sentences are kept whole where they fit.
assert.deepEqual(utterances('Alpha. Bravo! Charlie?'), ['Alpha.', 'Bravo!', 'Charlie?'], 'sentences are separate utterances');
assert.deepEqual(utterances('   '), [], 'blank text speaks nothing');

// A long sentence is cut at spaces, never mid-word, and never over the limit.
const long = utterances('alpha bravo charlie delta echo foxtrot golf hotel india juliet kilo lima', 30);
assert.ok(long.length > 1, 'a long sentence is split');
for (const part of long) assert.ok(part.length <= 30, 'utterance within the limit: ' + part);
assert.equal(long.join(' ').replace(/\s+/g, ' '), 'alpha bravo charlie delta echo foxtrot golf hotel india juliet kilo lima', 'no word is lost or doubled');
for (const part of long) assert.ok(!part.startsWith(' ') && !part.endsWith(' '), 'no padding spaces: ' + part);

// A word longer than the limit still comes out whole.
const huge = utterances('supercalifragilisticexpialidocious', 10);
assert.deepEqual(huge, ['supercalifragilisticexpialidocious'], 'an over-long word is kept whole');

// The queue keeps page order and drops pages with nothing to say.
const queue = buildQueue([{page: 2, text: 'Second page.'}, {page: 1, text: 'First page.'}, {page: 3, text: '   '}]);
assert.deepEqual(queue.map((entry) => entry.page), [2, 1], 'pages keep the order given and silent pages are dropped');
assert.deepEqual(queue[0].utterances, ['Second page.'], 'utterances are attached to their page');

console.log('PASS: pdf audio reads the right pages, refuses nonsense, keeps sentences whole and never exceeds the utterance limit.');
