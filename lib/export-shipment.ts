import { docDate, moneyText, type BusinessDoc, type DocBlock } from './business-doc.ts';
export type Kind = 'commercial-invoice' | 'proforma-invoice' | 'packing-list';
export const line = () => ({
  sku: '',
  goods: '',
  code: '',
  qty: '',
  price: '',
  boxes: '',
  net: '',
  gross: '',
});
export const blank = () => ({
  seller: '',
  from: '',
  buyer: '',
  to: '',
  reference: '',
  date: '',
  expiry: '',
  origin: '',
  delivery: '',
  terms: '',
  currency: 'EUR',
  rows: [line()],
});
export type Shipment = ReturnType<typeof blank>;
export const example: Shipment = {
  seller: 'Willow Textiles',
  from: 'Tiruppur, India',
  buyer: 'Linden Trading',
  to: 'Hamburg, Germany',
  reference: 'INV-042',
  date: '2026-12-22',
  expiry: '2027-01-22',
  origin: 'India',
  delivery: 'FCA Chennai, India',
  terms: 'Payment within 30 days',
  currency: 'EUR',
  rows: [
    {
      sku: 'CT-S',
      goods: 'Cotton shirts, small',
      code: '610910',
      qty: '120',
      price: '4.25',
      boxes: '3',
      net: '24',
      gross: '26.5',
    },
    {
      sku: 'CT-M',
      goods: 'Cotton shirts, medium',
      code: '610910',
      qty: '80',
      price: '4.50',
      boxes: '2',
      net: '16',
      gross: '18',
    },
  ],
};
function numberOf(value: string, places: number, label: string) {
  if (
    !new RegExp(places ? '^\\d{1,7}(?:\\.\\d{1,' + places + '})?$' : '^\\d{1,7}$').test(value) ||
    Number(value) <= 0
  )
    throw Error(
      label +
        ' must be positive. Use up to seven whole digits' +
        (places ? ' and up to ' + places + ' decimal places.' : '.'),
    );
  const [whole, fraction = ''] = value.split('.');
  return Number(whole + fraction.padEnd(places, '0'));
}
export function shipmentDoc(d: Shipment, kind: Kind, sample = false): BusinessDoc {
  const packing = kind === 'packing-list',
    quote = kind === 'proforma-invoice';
  if (![d.seller, d.buyer, d.from, d.to, d.origin, d.delivery, d.date].every((v) => v.trim()))
    throw Error('Complete the parties, addresses, origin, delivery terms and date.');
  if (!/^[A-Za-z0-9._/-]{1,16}$/.test(d.reference))
    throw Error('Use 1–16 letters, digits, dots, slashes, underscores or dashes for the reference.');
  if (quote && (!d.expiry || d.expiry < d.date))
    throw Error('Set a validity date on or after the issue date.');
  if (!d.rows.length || d.rows.length > 100) throw Error('Add between 1 and 100 items.');
  let total = 0,
    qty = 0,
    boxes = 0,
    net = 0,
    gross = 0;
  const money = (n: number) => moneyText(n, d.currency);
  const rows = d.rows.map((r, i) => {
    const label = 'Item ' + (i + 1);
    if (!/^[A-Za-z0-9._/-]{1,12}$/.test(r.sku) || !r.goods.trim())
      throw Error(label + ' needs a description and a short SKU (1–12 characters, no spaces).');
    if (r.code && !/^\d{4,10}$/.test(r.code))
      throw Error(label + ' needs 4–10 digits for the optional HS code.');
    const q = numberOf(r.qty, 0, label + ' quantity');
    qty += q;
    const cells = ['SKU ' + r.sku, 'Qty ' + q, r.goods + (r.code ? ' · HS ' + r.code : '')];
    if (packing) {
      const b = numberOf(r.boxes, 0, label + ' packages'),
        n = numberOf(r.net, 3, label + ' net weight'),
        g = numberOf(r.gross, 3, label + ' gross weight');
      if (g < n) throw Error(label + ' gross weight cannot be less than net weight.');
      boxes += b;
      net += n;
      gross += g;
      cells.push(String(b), String(n / 1000), String(g / 1000));
    } else {
      const price = numberOf(r.price, 2, label + ' unit price');
      total += price * q;
      if (!Number.isSafeInteger(total) || total > 99999999999999)
        throw Error('Goods total exceeds the supported range.');
      cells.push(money(price), money(price * q));
    }
    return { cells };
  });
  const blocks: DocBlock[] = [
    {
      type: 'parties',
      parties: [
        { label: 'Exporter', name: d.seller, lines: [d.from] },
        { label: 'Buyer', name: d.buyer, lines: [d.to] },
      ],
    },
    { type: 'note', text: 'Origin: ' + d.origin + '   ·   Delivery: ' + d.delivery },
    {
      type: 'table',
      columns: [
        { label: 'Product', width: 22 },
        { label: 'Pieces', width: 16 },
        { label: 'Description', width: 24 },
        ...(packing ? ['Packages', 'Net kg', 'Gross kg'] : ['Unit price', 'Amount']).map((label) => ({
          label,
          width: packing ? 13 : 20,
          align: 'right' as const,
        })),
      ],
      rows,
    },
    {
      type: 'totals',
      rows: [
        { label: 'Total pieces', value: String(qty) },
        ...(packing
          ? [
              { label: 'Packages', value: String(boxes) },
              { label: 'Net weight', value: net / 1000 + ' kg' },
            ]
          : []),
      ],
      grand: packing
        ? { label: 'Gross weight', value: gross / 1000 + ' kg' }
        : { label: 'Goods total', value: money(total) },
    },
  ];
  if (quote)
    blocks.push({ type: 'note', text: 'Preliminary offer only. Valid through ' + docDate(d.expiry) + '.' });
  if (d.terms.trim() && !packing) blocks.push({ type: 'note', text: d.terms });
  return {
    title: packing ? 'Packing list' : quote ? 'Proforma invoice' : 'Commercial invoice',
    issuer: { name: d.seller, lines: [] },
    meta: [
      { label: quote ? 'Quote ref' : 'Invoice ref', value: d.reference },
      { label: 'Issued', value: docDate(d.date) },
    ],
    blocks,
    sample,
    filename: 'pdf-studio-' + kind + '-' + d.reference.replace(/\//g, '-') + '.pdf',
  };
}
export function extractRows(text: string) {
  // The shared PDF renderer draws right-aligned values before their labels.
  const ref =
    /(?:Commercial invoice|Packing list)\s+([A-Za-z0-9._/-]+)\s+Invoice ref\b/i.exec(text)?.[1] ||
    /Invoice ref\s+([A-Za-z0-9._/-]+)/i.exec(text)?.[1] ||
    '';
  const lines = Array.from(
    text.matchAll(/\bSKU\s*[:#]?\s+([A-Za-z0-9._/-]+)\s+Qty\s*:?\s+(\d+)(?=\s|$)/gi),
    (m) => m[1] + ' ' + m[2],
  );
  return { ref, items: lines.join('\n'), partial: lines.length !== (text.match(/\bSKU\b/gi) || []).length };
}
export function compareRows(left: string, right: string) {
  function parse(value: string) {
    const map = new Map<string, number>();
    const rows = value.trim().split(/\n/);
    if (rows.length > 1000) throw Error('Check up to 1,000 rows at a time.');
    for (const row of rows) {
      const match = /^([\w./-]+)\s+(\d{1,7})$/.exec(row.trim());
      if (!match || !Number(match[2]))
        throw Error('Enter one SKU and a positive whole quantity per line on each side.');
      map.set(match[1], (map.get(match[1]) || 0) + Number(match[2]));
    }
    return map;
  }
  const a = parse(left),
    b = parse(right);
  return [...new Set([...a.keys(), ...b.keys()])].map((sku) => ({
    sku,
    invoice: a.get(sku),
    packed: b.get(sku),
  }));
}
