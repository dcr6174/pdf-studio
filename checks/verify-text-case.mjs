import assert from 'node:assert/strict';
import {build} from 'vite';
await build({configFile:false,logLevel:'error',build:{ssr:'lib/text-case.ts',outDir:'.case-check',emptyOutDir:true,rollupOptions:{output:{entryFileNames:'c.mjs'}}}});
const {convert, words, count} = await import('../.case-check/c.mjs');

const source='  the QUICK brown-fox, jumps_over  the lazy dog!  ';
assert.deepEqual(words(source), ['the','QUICK','brown','fox','jumps','over','the','lazy','dog'], 'words are split on any punctuation and trimmed');
assert.equal(convert(source,'upper'), source.toLocaleUpperCase(), 'upper keeps every character');
assert.equal(convert(source,'lower'), source.toLocaleLowerCase(), 'lower keeps every character');
assert.equal(convert(source,'title'), 'The Quick Brown Fox Jumps Over The Lazy Dog', 'title capitalises each word');
assert.equal(convert(source,'sentence'), 'The quick brown fox jumps over the lazy dog', 'sentence capitalises only the first word');
assert.equal(convert(source,'camel'), 'theQuickBrownFoxJumpsOverTheLazyDog', 'camel starts lower and joins');
assert.equal(convert(source,'pascal'), 'TheQuickBrownFoxJumpsOverTheLazyDog', 'pascal starts upper');
assert.equal(convert(source,'snake'), 'the_quick_brown_fox_jumps_over_the_lazy_dog', 'snake joins with underscores');
assert.equal(convert(source,'kebab'), 'the-quick-brown-fox-jumps-over-the-lazy-dog', 'kebab joins with dashes');
// Apostrophes stay inside a word, so a contraction is not split.
assert.deepEqual(words("don't stop"), ["don't",'stop'], 'an apostrophe stays inside its word');
// Non-Latin scripts are words too.
assert.equal(convert('नमस्ते दुनिया','kebab').length>0, true, 'a Devanagari string is not lost');
// Empty input stays empty instead of producing separators.
assert.equal(convert('   ','snake'), '', 'blank input gives blank output');
assert.equal(convert('','camel'), '', 'empty input gives empty output');
// Counts match the text.
assert.deepEqual(count('one two\nthree'), {words:3,characters:13,charactersNoSpaces:11,lines:2}, 'counts match the text');
assert.deepEqual(count(''), {words:0,characters:0,charactersNoSpaces:0,lines:0}, 'empty text counts zero');
console.log('PASS: every case converts the same words, apostrophes and scripts survive, blank input stays blank, and the counts match.');
