import assert from 'node:assert/strict';
import {build} from 'vite';
await build({configFile:false,logLevel:'error',build:{ssr:'lib/timestamp-converter.ts',outDir:'.ts-check',emptyOutDir:true,rollupOptions:{output:{entryFileNames:'t.mjs'}}}});
const {parseStamp, read, epochs, relative} = await import('../.ts-check/t.mjs');

// Ten digits or fewer are seconds; more are milliseconds. Both land on the same instant.
assert.equal(parseStamp('1700000000'), 1700000000000, 'ten digits are seconds');
assert.equal(parseStamp('1700000000000'), 1700000000000, 'thirteen digits are milliseconds');
assert.equal(parseStamp(' 1700000000 '), 1700000000000, 'surrounding spaces are ignored');
assert.equal(parseStamp('2023-11-14T22:13:20Z'), 1700000000000, 'an ISO date parses to the same instant');
assert.equal(parseStamp('0'), 0, 'zero is a real timestamp, not empty');
// Bad input is refused with something a person can act on.
assert.throws(() => parseStamp(''), /Enter a timestamp/, 'empty input is refused');
assert.throws(() => parseStamp('yesterday'), /not a date/, 'a word that is not a date is refused');
assert.throws(() => parseStamp('999999999999999999'), /outside the range/, 'an instant past the range of a date is refused');
assert.throws(() => parseStamp('1e30'), /not a date/, 'a scientific-notation number is treated as text and refused');
// The same instant reads correctly in UTC and in India time.
const r = read(1700000000000);
assert.equal(r.utc, '14 Nov 2023, 22:13:20 UTC', 'UTC reads back exactly');
assert.equal(r.ist, '15 Nov 2023, 03:43:20 IST', 'India time is five and a half hours ahead');
assert.equal(r.iso, '2023-11-14T22:13:20.000Z', 'the ISO form is the one logs and APIs accept');
// Both epoch forms come back, and seconds are whole.
assert.deepEqual(epochs(1700000000123), {seconds: 1700000000, milliseconds: 1700000000123}, 'seconds are whole and milliseconds are exact');
// Relative time reads naturally in both directions and gets the plural right.
const now = 1700000000000;
assert.equal(relative(now - 1000, now), '1 second ago', 'one second in the past');
assert.equal(relative(now - 90000, now), '1 minute ago', 'ninety seconds rounds to one minute');
assert.equal(relative(now + 2 * 3600 * 1000, now), '2 hours from now', 'a future instant says from now');
assert.equal(relative(now, now), '0 seconds ago', 'the same instant is zero seconds');
console.log('PASS: seconds and milliseconds both parse, UTC and India time read back exactly, the ISO form matches, bad input is refused and relative time reads naturally.');
