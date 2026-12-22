// node checks/verify-export-hub.mjs (Node 24)
import assert from 'node:assert/strict';
import { example, shipmentDoc, blank, compareRows, extractRows } from '../lib/export-shipment.ts';
import { businessDocPDF, docFonts } from '../lib/business-doc-pdf.ts';
import { readFile } from 'node:fs/promises';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
const fonts = docFonts(
  ...(await Promise.all(
    ['NotoSans-Regular', 'editing/NotoSans-Bold', 'editing/NotoSans-Italic'].map((name) =>
      readFile('public/fonts/' + name + '.ttf'),
    ),
  )),
);
const commercial = 'commercial-invoice',
  packing = 'packing-list',
  quote = 'proforma-invoice';
assert.throws(() => shipmentDoc(blank(), commercial));
assert.throws(() => shipmentDoc({ ...example, expiry: '2025-01-01' }, quote));
const modified = (changes) => ({ ...example, rows: [{ ...example.rows[0], ...changes }] });
for (const price of ['0', '-5', '1.001', 'NaN', '99999999'])
  assert.throws(() => shipmentDoc(modified({ price }), commercial));
assert.throws(() => shipmentDoc(modified({ gross: '22' }), packing));
assert.throws(() => shipmentDoc(modified({ qty: '1.2' }), commercial));
assert.throws(() => compareRows('', ''));
assert.throws(() => compareRows('ABC 1.2', 'ABC 1'));
assert.equal(extractRows('SKU A Qty 2 SKU B').partial, true);
assert.deepEqual(compareRows('A 1\nB 2\nA 4', 'A 5\nC 1'), [
  { sku: 'A', invoice: 5, packed: 5 },
  { sku: 'B', invoice: 2, packed: undefined },
  { sku: 'C', invoice: undefined, packed: 1 },
]);
async function reopen(kind, data = example) {
  const bytes = await businessDocPDF(shipmentDoc(data, kind), { ink: '#164b66' }, fonts);
  const pdf = await getDocument({ data: bytes, isEvalSupported: false }).promise;
  try {
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++)
      pages.push((await (await pdf.getPage(i)).getTextContent()).items.map((x) => x.str).join(' '));
    return pages.join(' ').replace(/\s+/g, ' ');
  } finally {
    await pdf.destroy();
  }
}
const a = await reopen(commercial),
  b = await reopen(packing);
assert.match(a, /EUR 870\.00/);
assert.match(b, /44\.5 kg/);
assert.doesNotMatch(b, /EUR|Payment within/);
assert.match(await reopen(quote), /22 Jan 2027/);
for (const text of [a, b])
  assert.deepEqual(extractRows(text), { ref: 'INV-042', items: 'CT-S 120\nCT-M 80', partial: false }, text);
const long = await reopen(packing, { ...example, rows: Array(55).fill(example.rows[0]) });
assert.equal(extractRows(long).items.split('\n').length, 55);
console.log('PASS export validation, totals, discrepancies and four real PDF round trips including 55 rows');
