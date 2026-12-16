import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BULK_LIMIT,bulkIndexCsv,bulkSvg,bulkZip,parseBulkLines} from '../lib/bulk-qr.ts';
import {crc32,zipStore} from '../lib/zip-store.ts';
import {bulkQr,bulkQrGuides} from '../lib/bulk-qr-info.ts';

const entries = parseBulkLines('https://a.example.com/x\nhttps://a.example.com/x\n\nhello world');
assert.equal(entries.length, 3, 'blank lines are dropped and duplicates kept');
assert.deepEqual(entries.map(entry => entry.file), ['001-a-example-com-x.png','002-a-example-com-x-2.png','003-hello-world.png'], 'duplicate names get a suffix instead of overwriting');
assert.deepEqual(entries.map(entry => entry.index), [1,2,3]);
assert.equal(entries[2].payload, 'hello world');
assert.equal(parseBulkLines('https://a.example.com/x', 'link')[0].payload, 'https://a.example.com/x');
assert.throws(() => parseBulkLines(''), /Paste one value per line/);
assert.throws(() => parseBulkLines(Array.from({length:BULK_LIMIT + 1}, (_, i) => 'line' + i).join('\n')), /Make up to 200 codes at a time/);
assert.throws(() => parseBulkLines('x'.repeat(421)), /longer than 420 bytes/);
assert.throws(() => parseBulkLines('not a url', 'link'), /Enter a link starting with https/, 'link mode checks each line');
assert.equal(parseBulkLines('https://example.com/' + 'a'.repeat(60))[0].file.length <= 48, true, 'long values shorten to a usable name');

const csv = bulkIndexCsv(entries);
assert.match(csv, /^file,value\n/);
assert.match(csv, /"001-a-example-com-x\.png","https:\/\/a\.example\.com\/x"/, 'the index quotes values with commas or quotes');
assert.match(bulkIndexCsv([{index:1,line:'a,"b"',payload:'a,"b"',file:'001-a-b.png'}]), /"a,""b"""/, 'quotes inside a value are doubled');

const bytes = new TextEncoder().encode('payload');
assert.equal(crc32(bytes), 0x422c6a15, 'CRC32 of "payload" matches zlib.crc32');
assert.equal(crc32(new TextEncoder().encode('hello')), 0x3610a686, 'CRC32 of "hello" matches zlib.crc32');
const zip = bulkZip(entries, () => bytes, new Date('2026-12-16T09:00:00Z'));
const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
assert.equal(view.getUint32(0, true), 0x04034b50, 'archive starts with a local file header');
assert.equal(view.getUint32(zip.length - 22, true), 0x06054b50, 'archive ends with the end-of-directory record');
assert.equal(view.getUint16(zip.length - 22 + 10, true), 4, 'three codes plus the index are listed');
const text = new TextDecoder('latin1').decode(zip);
assert.ok(text.includes('index.csv'), 'the archive carries the index');
assert.ok(text.includes('001-a-example-com-x.png'), 'the archive carries the first code');
assert.throws(() => zipStore([{name:'a',bytes},{name:'a',bytes}]), /Duplicate file name/);
assert.match(bulkSvg(entries[0]), /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);

assert.equal(bulkQr.slug, 'bulk-qr-codes');
assert.equal(bulkQrGuides.length, 2);
for (const guide of bulkQrGuides) assert.ok(guide.title && guide.intro && guide.check && guide.steps.length >= 3, 'guide ' + guide.slug + ' is incomplete');
assert.match(await readFile('app/utilities/bulk-qr-codes/page.tsx', 'utf8'), /BulkQrWorkspace/);
assert.match(await readFile('app/utilities/qr-guides/[slug]/page.tsx', 'utf8'), /bulkQrGuides/, 'the QR guide route must serve the bulk guides');
assert.match(await readFile('lib/utility-groups.ts', 'utf8'), /'bulk-qr-codes': \[\]/, 'the bulk maker needs a utility page registration');
assert.match(await readFile('lib/utility-catalog.ts', 'utf8'), /bulkQr/, 'site search must list the bulk maker');
assert.match(await readFile('lib/utility-examples.ts', 'utf8'), /bulk-qr-codes/, 'the sitemap must map the bulk guides to their page');
assert.match(await readFile('scripts/generate-site-assets.mjs', 'utf8'), /bulkQr/, 'the sitemap must list the bulk maker');
assert.match(await readFile('components/qr-generator-workspace.tsx', 'utf8'), /\/utilities\/bulk-qr-codes/, 'the generator must link to the bulk maker');

console.log('PASS: bulk list parsing, the 200-line and 420-byte limits, file naming, the index CSV, the store-only ZIP structure and CRC, the SVG output, and every registration and link.');
