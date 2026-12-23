import { example, shipmentDoc, type Shipment } from './export-shipment.ts';

const common = [
  'reference',
  'date',
  'seller',
  'from',
  'buyer',
  'to',
  'origin',
  'delivery',
  'currency',
  'terms',
] as const;
const item = ['sku', 'goods', 'code', 'qty', 'price', 'boxes', 'net', 'gross'] as const;
const columns = [...common, ...item, 'packedQty', 'agreedPrice'] as const;
type Key = (typeof columns)[number];
const optional = new Set<Key>(['terms', 'code', 'packedQty', 'agreedPrice']);
export const required = columns.filter((key) => !optional.has(key));
export const template = [
  [...columns],
  ...example.rows.map((row) => [
    ...common.map((key) => example[key]),
    ...item.map((key) => row[key]),
    row.qty,
    row.price,
  ]),
  [
    'INV-043',
    example.date,
    example.seller,
    example.from,
    'Elm Retail',
    'Paris, France',
    'India',
    example.delivery,
    'EUR',
    example.terms,
    'L-01',
    'Linen shirts',
    '',
    '60',
    '8.75',
    '3',
    '15',
    '17.5',
    '60',
    '8.75',
  ],
];
export function csv(rows: string[][]) {
  return (
    '\uFEFF' +
    rows
      .map((row) =>
        row
          .map((value) => {
            const safe = /^[\s]*[=+@-]/.test(value) ? "'" + value : value;
            return '"' + safe.replaceAll('"', '""') + '"';
          })
          .join(','),
      )
      .join('\r\n')
  );
}
function parseCSV(text: string) {
  const rows: string[][] = [];
  let row: string[] = [],
    field = '',
    quoted = false,
    closed = false;
  const source = text.replace(/\r\n?/g, '\n');
  for (let i = 0; i <= source.length; i++) {
    const c = source[i] ?? '\n';
    if (quoted) {
      if (c !== '"') field += c;
      else if (source[i + 1] === '"') {
        field += '"';
        i++;
      } else {
        quoted = false;
        closed = true;
      }
    } else if (c === ',' || c === '\n') {
      row.push(field);
      field = '';
      closed = false;
      if (row.length > 50) throw Error('Use up to 50 columns.');
      if (c === '\n') {
        rows.push(row);
        row = [];
        if (rows.length > 1002) throw Error('Use up to 1,000 data rows.');
      }
    } else if (c === '"' && !field && !closed) quoted = true;
    else if (closed || c === '"')
      throw Error('Check CSV quotation marks near record ' + (rows.length + 1) + '.');
    else field += c;
  }
  if (quoted) throw Error('Unclosed CSV quotation mark.');
  return rows;
}
export async function excelTemplate() {
  const x = await import('xlsx');
  const book = x.utils.book_new();
  x.utils.book_append_sheet(book, x.utils.aoa_to_sheet(template), 'Shipments');
  return new Blob([x.write(book, { type: 'array', bookType: 'xlsx' })], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}
export async function readSheet(file: File) {
  if (!file.size || file.size > 2 * 1024 * 1024) throw Error('Choose a non-empty CSV or XLSX up to 2 MB.');
  const bytes = await file.arrayBuffer();
  if (/\.csv$/i.test(file.name)) return parseCSV(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  if (!/\.xlsx$/i.test(file.name) || new Uint8Array(bytes)[0] !== 80)
    throw Error('Choose a UTF-8 CSV or a standard Excel .xlsx file.');
  const { default: Zip } = await import('jszip');
  const archive = await Zip.loadAsync(bytes);
  let expanded = 0;
  for (const entry of Object.values(archive.files)) {
    if (entry.dir) continue;
    const size = (entry as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize;
    if (size === undefined || (expanded += size) > 24 * 1024 * 1024)
      throw Error('Workbook expands beyond 24 MB. Save the shipment sheet as CSV.');
  }
  if (!archive.file('xl/workbook.xml')) throw Error('Invalid Excel workbook.');
  const x = await import('xlsx');
  const book = x.read(bytes, {
    type: 'array',
    cellDates: false,
    cellNF: true,
    cellFormula: true,
    cellHTML: false,
  });
  if (book.SheetNames.length !== 1)
    throw Error('Use a workbook with one worksheet. Export the desired sheet separately.');
  const sheet = book.Sheets[book.SheetNames[0]];
  const range = x.utils.decode_range(sheet['!ref'] || 'A1');
  if (range.e.r > 1000 || range.e.c >= 50) throw Error('Use up to 1,000 data rows and 50 columns.');
  if (sheet['!merges']?.length) throw Error('Unmerge cells and repeat shipment details for each product.');
  return Array.from({ length: range.e.r + 1 }, (_, r) =>
    Array.from({ length: range.e.c + 1 }, (_, c) => {
      const address = x.utils.encode_cell({ r, c });
      const cell = sheet[address];
      if (!cell) return '';
      if (cell.f || cell.F || cell.t === 'e')
        throw Error('Replace formulas and errors with values before importing. Check cell ' + address + '.');
      if (cell.t === 'n' && cell.z && x.SSF.is_date(cell.z)) {
        const d = x.SSF.parse_date_code(cell.v, { date1904: !!book.Workbook?.WBProps?.date1904 });
        if (!d) throw Error('Invalid date in ' + address + '.');
        return [d.y, String(d.m).padStart(2, '0'), String(d.d).padStart(2, '0')].join('-');
      }
      if (cell.t === 'n' && /^0+$/.test(cell.z || '')) return cell.w || String(cell.v);
      return String(cell.v ?? '');
    }),
  );
}
type Issue = { row: number; ref: string; sku: string; detail: string };
export function review(rows: string[][]) {
  const [header, ...data] = rows;
  if (!header || !data.length) throw Error('Include column names and at least one shipment row.');
  const keys = header.map((h) => h.trim().toLowerCase().replace(/[ _-]/g, ''));
  const indexes = new Map<Key, number>();
  for (const key of columns) {
    const i = keys.indexOf(key.toLowerCase());
    if (i !== -1 && keys.lastIndexOf(key.toLowerCase()) !== i) throw Error('Duplicate column: ' + key);
    if (i !== -1) indexes.set(key, i);
  }
  const missing = required.filter((key) => !indexes.has(key));
  if (missing.length) throw Error('Missing columns: ' + missing.join(', '));
  const groups = new Map<string, Shipment>();
  const issues: Issue[] = [];
  let count = 0,
    quantityChecks = 0,
    priceChecks = 0;
  for (const [i, row] of data.entries()) {
    if (!row.some((s) => s.trim())) continue;
    if (++count > 1000) throw Error('Use up to 1,000 data rows.');
    const values = Object.fromEntries(
      columns.map((key) => [key, (row[indexes.get(key) ?? -1] ?? '').trim()]),
    ) as Record<Key, string>;
    const { reference: ref, sku, date, qty, price, packedQty, agreedPrice } = values;
    const flag = (detail: string) => issues.push({ row: i + 2, ref, sku, detail });
    if (row.slice(header.length).some((s) => s.trim()))
      flag('Extra values beyond the header. Quote fields containing commas.');
    values.currency = values.currency.toUpperCase();
    if (
      !/^\d{4}-\d\d-\d\d$/.test(date) ||
      isNaN(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date
    )
      flag('Use a real date in YYYY-MM-DD format.');
    if (!['EUR', 'INR', 'USD', 'GBP', 'AUD', 'CAD', 'CHF', 'AED', 'SGD'].includes(values.currency))
      flag('Unsupported currency.');
    for (const key of ['seller', 'buyer', 'from', 'to', 'origin', 'delivery', 'terms', 'goods'] as const) {
      if (values[key].length > (['from', 'to', 'terms'].includes(key) ? 180 : key === 'goods' ? 100 : 90))
        flag('Shorten ' + key + ' to fit the document.');
    }
    if (packedQty) {
      quantityChecks++;
      if (!/^\d{1,7}$/.test(packedQty) || Number(packedQty) !== Number(qty))
        flag('Quantity discrepancy: packed ' + packedQty + ', invoiced ' + qty + '.');
    }
    if (agreedPrice) {
      priceChecks++;
      if (!/^\d{1,7}(?:\.\d{1,2})?$/.test(agreedPrice) || Number(agreedPrice) !== Number(price))
        flag('Price discrepancy: agreed ' + agreedPrice + ', invoiced ' + price + '.');
    }
    const product = Object.fromEntries(item.map((key) => [key, values[key]])) as Shipment['rows'][number];
    const shipment = {
      ...Object.fromEntries(common.map((key) => [key, values[key]])),
      expiry: '',
      rows: [product],
    } as Shipment;
    try {
      shipmentDoc(shipment, 'commercial-invoice');
      shipmentDoc(shipment, 'packing-list');
    } catch (e) {
      flag(e instanceof Error ? e.message.replace(/^Item 1 /, '') : 'Invalid item.');
    }
    const group = groups.get(ref);
    if (!group) {
      groups.set(ref, shipment);
      continue;
    }
    const conflict = common.filter((key) => group[key] !== shipment[key]);
    if (conflict.length) flag('Conflicting shipment details: ' + conflict.join(', '));
    if (group.rows.some((p) => p.sku === sku))
      flag('Duplicate SKU. Combine quantities, packages and weights for each SKU.');
    if (group.rows.length === 100) flag('Use at most 100 items per invoice.');
    group.rows.push(product);
  }
  if (!count) throw Error('Add at least one product.');
  if (groups.size > 100) throw Error('Split the file into batches of up to 100 invoice references.');
  const shipments = Array.from(groups.values());
  if (!issues.length)
    for (const shipment of shipments) {
      try {
        shipmentDoc(shipment, 'commercial-invoice');
      } catch {
        issues.push({
          row: 0,
          ref: shipment.reference,
          sku: '',
          detail: 'Combined invoice total exceeds the supported range.',
        });
      }
    }
  return { shipments, issues, count, quantityChecks, priceChecks };
}
export function report(batch: ReturnType<typeof review>) {
  return csv([
    ['Record', 'Reference', 'SKU', 'Finding'],
    ...batch.issues.map((x) => [String(x.row || ''), x.ref, x.sku, x.detail]),
    ['', '', '', 'Packed quantity checked on ' + batch.quantityChecks + ' of ' + batch.count + ' rows'],
    ['', '', '', 'Agreed price checked on ' + batch.priceChecks + ' of ' + batch.count + ' rows'],
  ]);
}
