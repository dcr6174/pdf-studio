/**
 * One document model for every business tool, and the shared primitives that
 * format it. The PDF renderer (lib/business-doc-pdf.ts) and the on-screen sheet
 * (components/business-doc-sheet.tsx) both walk this model, so all eight tools
 * stay in the same family and a change to the layout happens once.
 */

export type DocAlign = 'left' | 'right';

export type DocColumn = {label: string; width: number; align?: DocAlign};

export type DocRow = {cells: string[]; tag?: string; tagTone?: DocTone; emphasis?: boolean};

export type DocParty = {label: string; name: string; lines: string[]; accent?: boolean};

export type DocTone = 'accent' | 'green' | 'blue' | 'amber' | 'slate';

export type DocBlock =
  | {type: 'parties'; parties: DocParty[]}
  | {type: 'statement'; text: string}
  | {type: 'hero'; amount: string; words: string; caption?: string}
  | {type: 'table'; columns: DocColumn[]; rows: DocRow[]}
  | {type: 'split'; left: DocPanel; right: DocPanel}
  | {type: 'totals'; rows: {label: string; value: string}[]; grand: {label: string; value: string}; words?: string}
  | {type: 'stats'; items: {label: string; value: string; tone: DocTone}[]}
  | {type: 'note'; text: string}
  | {type: 'signatures'; items: {title: string; sub?: string; stamp?: boolean}[]}
  | {type: 'spacer'; size: number};

export type DocPanel = {title: string; rows: {label: string; value: string}[]; total: {label: string; value: string}};

export type BusinessDoc = {
  title: string;
  issuer: {name: string; lines: string[]};
  meta: {label: string; value: string}[];
  blocks: DocBlock[];
  sample: boolean;
  filename: string;
};

const indian = new Intl.NumberFormat('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2});
const western = new Intl.NumberFormat('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
export const rupee = '₹';

/** Plain grouped amount, no currency mark: 45,000.00 / 1,06,200.00. */
export function amountText(minor: number, currency = 'INR') {
  return (currency === 'INR' ? indian : western).format(minor / 100);
}

/** Amount with its currency mark: ₹45,000.00, or USD 45,000.00 outside India. */
export function moneyText(minor: number, currency = 'INR') {
  return currency === 'INR' ? rupee + amountText(minor, currency) : currency + ' ' + amountText(minor, currency);
}

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** 2026-12-13 becomes 13 Dec 2026. Anything unexpected is returned untouched. */
export function docDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return value;
  return Number(match[3]) + ' ' + months[Number(match[2]) - 1] + ' ' + match[1];
}

/** 2026-12 becomes December 2026. */
export function docMonth(value: string) {
  const match = /^(\d{4})-(\d{2})$/.exec(value.trim());
  if (!match) return value;
  return months[Number(match[2]) - 1] + ' ' + match[1];
}

const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function belowThousand(value: number): string {
  if (value < 20) return ones[value];
  if (value < 100) return tens[Math.floor(value / 10)] + (value % 10 ? '-' + ones[value % 10] : '');
  return ones[Math.floor(value / 100)] + ' Hundred' + (value % 100 ? ' ' + belowThousand(value % 100) : '');
}

function indianWords(value: number): string {
  if (value === 0) return 'Zero';
  const parts: string[] = [];
  const crore = Math.floor(value / 10000000);
  const lakh = Math.floor((value % 10000000) / 100000);
  const thousand = Math.floor((value % 100000) / 1000);
  const rest = value % 1000;
  if (crore) parts.push(indianWords(crore) + ' Crore');
  if (lakh) parts.push(belowThousand(lakh) + ' Lakh');
  if (thousand) parts.push(belowThousand(thousand) + ' Thousand');
  if (rest) parts.push(belowThousand(rest));
  return parts.join(' ');
}

function westernWords(value: number): string {
  if (value === 0) return 'Zero';
  const scales = ['', ' Thousand', ' Million', ' Billion', ' Trillion'];
  const parts: string[] = [];
  let scale = 0;
  while (value > 0 && scale < scales.length) {
    const chunk = value % 1000;
    if (chunk) parts.unshift(belowThousand(chunk) + scales[scale]);
    value = Math.floor(value / 1000);
    scale++;
  }
  return parts.join(' ');
}

const currencyNames: Record<string, [string, string]> = {
  INR: ['Rupees', 'Paise'],
  USD: ['Dollars', 'Cents'],
  EUR: ['Euros', 'Cents'],
  GBP: ['Pounds', 'Pence'],
  CAD: ['Canadian Dollars', 'Cents'],
  AUD: ['Australian Dollars', 'Cents'],
};

/** Rupees One Lakh Six Thousand Two Hundred only, from minor units. */
export function amountInWords(minor: number, currency = 'INR') {
  const [major, fraction] = currencyNames[currency] ?? [currency, 'Cents'];
  const whole = Math.floor(minor / 100);
  const cents = minor % 100;
  const words = currency === 'INR' ? indianWords(whole) : westernWords(whole);
  const tail = cents ? ' and ' + (currency === 'INR' ? indianWords(cents) : westernWords(cents)) + ' ' + fraction : '';
  return major + ' ' + words + tail + ' only';
}

/**
 * Two initials for the letterhead tile, but only from a real name: at least two
 * words that each start with a letter or digit. Anything else returns '' so the
 * document shows no tile rather than an invented mark.
 */
export function issuerInitials(name: string) {
  const letters = name.trim().split(/\s+/).map(word => {
    const match = /[\p{L}\p{N}]/u.exec(word);
    return match ? match[0] : '';
  }).filter(Boolean);
  if (letters.length < 2) return '';
  return (letters[0] + letters[1]).toUpperCase();
}

const taxLine = /^(gstin|gst\s*(no|in)?|pan|cin|tax\s*id|vat|tin|abn|uen)\b/i;

/**
 * The issuer textarea holds a name, an address and maybe a tax id on their own
 * lines. Split it so the letterhead can bold the name and keep the tax id.
 */
export function splitIssuer(text: string) {
  const lines = text.trim().replace(/\r\n?/g, '\n').split('\n').map(line => line.trim()).filter(Boolean);
  const name = lines.shift() ?? '';
  const tax = lines.filter(line => taxLine.test(line));
  const rest = lines.filter(line => !taxLine.test(line));
  return {name, lines: [...rest, ...tax]};
}

/** 'GSTIN 29AALFL4821K1Z3' becomes '29AALFL4821K1Z3'. */
export function taxIdValue(line?: string) {
  if (!line) return '';
  return line.replace(/^(gstin|gst\s*(no|in)?|pan|cin|tax\s*id|vat|tin|abn|uen)[\s:.-]*/i, '').trim();
}

export const toneColors: Record<DocTone, {ink: string; wash: string}> = {
  accent: {ink: '#4b32c3', wash: '#eeeaff'},
  green: {ink: '#0f7a43', wash: '#e4f7ec'},
  blue: {ink: '#0a5fc4', wash: '#e6f0ff'},
  amber: {ink: '#9a5b06', wash: '#fdf1dc'},
  slate: {ink: '#334155', wash: '#eef1f6'},
};

/** Every string in a document, for font coverage checks. */
export function docStrings(doc: BusinessDoc) {
  const parts: string[] = [doc.title, doc.issuer.name, ...doc.issuer.lines, ...doc.meta.map(item => item.label + ' ' + item.value)];
  for (const block of doc.blocks) {
    if (block.type === 'parties') for (const party of block.parties) parts.push(party.label, party.name, ...party.lines);
    if (block.type === 'statement' || block.type === 'note') parts.push(block.text);
    if (block.type === 'hero') parts.push(block.amount, block.words, block.caption ?? '');
    if (block.type === 'table') parts.push(...block.columns.map(column => column.label), ...block.rows.flatMap(row => [...row.cells, row.tag ?? '']));
    if (block.type === 'split') for (const panel of [block.left, block.right]) parts.push(panel.title, ...panel.rows.flatMap(row => [row.label, row.value]), panel.total.label, panel.total.value);
    if (block.type === 'totals') parts.push(...block.rows.flatMap(row => [row.label, row.value]), block.grand.label, block.grand.value, block.words ?? '');
    if (block.type === 'stats') parts.push(...block.items.flatMap(item => [item.label, item.value]));
    if (block.type === 'signatures') parts.push(...block.items.flatMap(item => [item.title, item.sub ?? '']));
  }
  return parts.join('\n');
}
