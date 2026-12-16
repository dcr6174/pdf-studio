import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {CODE128_PATTERNS,code128Decode,code128Encode,code128Mode,code128Modules} from '../lib/code128.ts';
import {code128PairSvg} from '../lib/barcode-pair.ts';

// The table: 107 symbols, each 11 modules of alternating bar and space runs.
assert.equal(CODE128_PATTERNS.length, 107, 'Code 128 has 107 symbols');
assert.equal(new Set(CODE128_PATTERNS).size, 107, 'every symbol pattern is unique');
const widthsOf = (pattern) => {
  const runs = [];
  let previous = pattern[0], count = 0;
  for (const bit of pattern) { if (bit === previous) count++; else { runs.push(count); previous = bit; count = 1; } }
  runs.push(count);
  return runs;
};
CODE128_PATTERNS.forEach((pattern, value) => {
  assert.match(pattern, /^[01]{11}$/, 'symbol ' + value + ' is 11 modules');
  assert.equal(pattern[0], '1', 'symbol ' + value + ' starts with a bar');
  assert.equal(pattern.at(-1), '0', 'symbol ' + value + ' ends with a space');
  const runs = widthsOf(pattern);
  assert.equal(runs.length, 6, 'symbol ' + value + ' has three bars and three spaces');
  const bars = runs.filter((_, index) => index % 2 === 0);
  assert.equal(bars.reduce((total, width) => total + width, 0) % 2, 0, 'symbol ' + value + ' has an even bar width total');
  assert.ok(runs.every(width => width >= 1 && width <= 4), 'symbol ' + value + ' uses run lengths of one to four modules');
});
assert.equal(CODE128_PATTERNS[103], '11010000100', 'Start A');
assert.equal(CODE128_PATTERNS[104], '11010010000', 'Start B');
assert.equal(CODE128_PATTERNS[105], '11010011100', 'Start C');
assert.equal(CODE128_PATTERNS[106], '11000111010', 'Stop');
assert.ok(CODE128_PATTERNS.includes('10100011000'), 'the published worked example pattern is in the table');

// Encode then decode: every printable ASCII character on its own, then mixed strings.
for (let code = 32; code <= 126; code++) {
  const character = String.fromCharCode(code);
  const encoded = code128Encode(character);
  const decoded = code128Decode(encoded.modules);
  assert.ok(decoded.ok, 'decode failed for ' + JSON.stringify(character));
  assert.equal(decoded.text, character, 'round trip failed for ' + JSON.stringify(character));
}
for (const text of ['PDF Studio', 'Hello, World!', 'ASSET-0001/A', '~!@#$%^&*()_+{}|:"<>?', 'x'.repeat(40)]) {
  const encoded = code128Encode(text);
  const decoded = code128Decode(encoded.modules);
  assert.ok(decoded.ok && decoded.text === text, 'round trip failed for ' + text);
  assert.equal(decoded.check, encoded.check, 'the decoder recovers the checksum for ' + text);
}

// Code set C for digit runs, B otherwise, and the checksum arithmetic itself.
assert.equal(code128Mode('1234567890'), 'C');
assert.equal(code128Mode('123456'), 'C');
assert.equal(code128Mode('12345'), 'B', 'an odd digit count cannot use set C');
assert.equal(code128Mode('1234a'), 'B');
const digits = code128Encode('1234567890');
assert.equal(digits.mode, 'C');
assert.equal(digits.values[0], 105, 'set C starts with Start C');
assert.deepEqual(digits.values.slice(1, 6), [12, 34, 56, 78, 90], 'set C packs two digits per symbol');
const sum = 105 + digits.values.slice(1, 6).reduce((total, value, index) => total + value * (index + 1), 0);
assert.equal(digits.check, sum % 103, 'the checksum is the weighted sum modulo 103');
const letters = code128Encode('AB');
assert.equal(letters.mode, 'B');
assert.deepEqual(letters.values.slice(1, 3), [33, 34], 'set B maps a character to its code minus 32');

// A damaged symbol must be refused, not silently read as something else.
const good = code128Encode('PDF Studio').modules;
const flipped = good.slice(0, 20) + (good[20] === '1' ? '0' : '1') + good.slice(21);
assert.equal(code128Decode(flipped).ok, false, 'a flipped module is caught');
assert.equal(code128Decode('11010010000').ok, false, 'a symbol stream without a stop pattern is caught');
const noStop = good.slice(0, good.length - 13);
assert.equal(code128Decode(noStop).ok, false, 'a truncated barcode is caught');
const wrongCheck = good.slice(0, 33) + CODE128_PATTERNS[11] + good.slice(44);
assert.equal(code128Decode(wrongCheck).ok, false, 'a wrong checksum symbol is caught');

// Refusals on input the symbology cannot carry.
assert.throws(() => code128Encode(''), /Enter the text/);
assert.throws(() => code128Encode('caf\u00e9'), /printable ASCII/);
assert.throws(() => code128Encode('two\nlines'), /printable ASCII/);
assert.equal(code128Modules('A').length, code128Encode('A').modules.length + 20, 'the artwork adds a ten-module quiet zone on each side');

// The artwork the tool ships.
const svg = code128PairSvg('PDF Studio', 'Asset tag 12', 60);
assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
assert.match(svg, /viewBox="0 0 165 99"/, 'quiet zones and the caption band are in the viewBox');
assert.match(svg, /Asset tag 12/, 'the caption is drawn under the bars');
assert.equal((svg.match(/<rect x=/g) ?? []).length, [...code128Modules('PDF Studio')].filter(bit => bit === '1').length, 'one bar per dark module');
assert.match(await readFile('components/barcode-pair-workspace.tsx', 'utf8'), /code128PairSvg/, 'the tool page offers Code 128');
assert.match(await readFile('lib/utility-examples.ts', 'utf8'), /encode-an-asset-tag-with-code-128/, 'the Code 128 guide is mapped into the sitemap');
assert.match(await readFile('lib/barcode-pair-info.ts', 'utf8'), /Code 128/, 'the tool description names Code 128');

console.log('PASS: the 107-symbol table, 95 single-character round trips, mixed and digit-run encodings, the checksum arithmetic, three kinds of damage refused, input refusals, the quiet zone and the shipped artwork.');
