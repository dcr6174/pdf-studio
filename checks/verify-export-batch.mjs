import assert from 'node:assert/strict';
import { csv, excelTemplate, readSheet, review, report, template } from '../lib/export-batch.ts';
import * as x from 'xlsx';
const read = (text) => readSheet(new File([text], 'test.csv'));
const [header, a, b, c] = template;
const row = (values) => header.map((key, i) => values[key] ?? a[i]);
const batch = review(await readSheet(new File([await excelTemplate()], 'test.xlsx')));
assert.equal(batch.issues.length, 0);
assert.deepEqual(
  batch.shipments.map((s) => s.rows.length),
  [2, 1],
);
assert.deepEqual(await read(csv(template)), template);
assert.deepEqual(
  review([header, c, a, b]).shipments.map((s) => s.reference),
  ['INV-043', 'INV-042'],
);
assert.deepEqual(await read(csv([header, row({ goods: 'Blue, "fine" shirts' })])), [
  header,
  row({ goods: 'Blue, "fine" shirts' }),
]);
assert.throws(() => review([header.slice(1), a]), /reference/);
assert.throws(() => review([[...header, 'price'], a]), /Duplicate/);
await assert.rejects(read('a,"bad'), /Unclosed/);
assert.match(report(review([header, row({ price: '1.20', packedQty: '10' })])), /Price discrepancy/);
assert.match(report(review([header, row({ price: '1.20', packedQty: '10' })])), /Quantity discrepancy/);
assert.match(report(review([header, a, row({ buyer: 'Example GmbH' })])), /Conflicting/);
assert.match(report(review([header, a, a])), /Duplicate SKU/);
assert.match(report(review([header, row({ date: '2026-02-30' })])), /real date/);
assert.match(report(review([header, row({ sku: '=formula' })])), /"'=formula"/);
assert.equal(review([header, row({ agreedPrice: '', packedQty: '' })]).quantityChecks, 0);
const many = Array.from({ length: 100 }, (_, i) => row({ reference: 'IN-' + i }));
assert.equal(review([header, ...many]).shipments.length, 100);
assert.throws(() => review([header, ...many, c]), /100 invoice/);
const book = x.utils.book_new(),
  sheet = x.utils.aoa_to_sheet(template);
x.utils.book_append_sheet(book, sheet, 'Orders');
const open = () => readSheet(new File([x.write(book, { type: 'array', bookType: 'xlsx' })], 'data.xlsx'));
sheet.B2 = { t: 'n', v: 46023, z: 'yyyy-mm-dd' };
assert.equal((await open())[1][1], '2026-01-01');
sheet.O2.f = '2+2';
await assert.rejects(open(), /formulas/);
delete sheet.O2.f;
x.utils.book_append_sheet(book, sheet, 'Extra');
await assert.rejects(open(), /one worksheet/);
console.log('PASS shipment import, comparison, date, formula, worksheet and batch limits');
