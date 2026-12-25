/**
 * Reading a mixed pile of scans: type each page from its own words, keep the
 * pages of one document together, and name each document from what is inside.
 *
 * Everything here is pure text work, so the build check can exercise it in
 * Node without a browser, OCR or a PDF.
 */

export type DocKind =
  | 'invoice' | 'receipt' | 'statement' | 'purchase-order' | 'payslip'
  | 'id' | 'contract' | 'letter' | 'form' | 'report' | 'blank' | 'other';

export const kindLabels: Record<DocKind, string> = {
  invoice: 'Invoice',
  receipt: 'Receipt',
  statement: 'Bank statement',
  'purchase-order': 'Purchase order',
  payslip: 'Payslip',
  id: 'ID document',
  contract: 'Contract',
  letter: 'Letter',
  form: 'Form',
  report: 'Report',
  blank: 'Blank page',
  other: 'Unrecognised'
};

export type ScanPage = {
  index: number;
  text: string;
  ocr: boolean;
  kind: DocKind;
  confidence: number;
  uncertain: boolean;
  note: string;
  party: string;
  date: string;
  key: string;
};

export type ScanDocument = {id: string; kind: DocKind; pages: number[]};

type Rule = {kind: DocKind; weight: number; pattern: RegExp};

const rules: Rule[] = [
  {kind: 'invoice', weight: 3, pattern: /\binvoice\b/i},
  {kind: 'invoice', weight: 2, pattern: /\btax invoice\b/i},
  {kind: 'invoice', weight: 2, pattern: /\binvoice\s*(?:no|number|#)/i},
  {kind: 'invoice', weight: 2, pattern: /\bbill(?:ed)?\s+to\b/i},
  {kind: 'invoice', weight: 2, pattern: /\bamount due\b/i},
  {kind: 'invoice', weight: 1, pattern: /\bsub\s*total\b/i},
  {kind: 'invoice', weight: 1, pattern: /\b(?:gstin|vat\s*(?:no|reg)|tax\s+id)\b/i},
  {kind: 'invoice', weight: 1, pattern: /\bdue date\b/i},
  {kind: 'invoice', weight: 1, pattern: /\bpayment terms\b/i},
  {kind: 'receipt', weight: 3, pattern: /\breceipt\b/i},
  {kind: 'receipt', weight: 2, pattern: /\bthank you for (?:your )?(?:purchase|shopping|visit)\b/i},
  {kind: 'receipt', weight: 2, pattern: /\bchange due\b/i},
  {kind: 'receipt', weight: 2, pattern: /\b(?:cash|card)\s+tendered\b/i},
  {kind: 'receipt', weight: 1, pattern: /\bterminal\s*(?:id|no)?\b/i},
  {kind: 'receipt', weight: 1, pattern: /\b(?:order|bill)\s*(?:no|#|number)\b/i},
  {kind: 'statement', weight: 3, pattern: /\b(?:bank|account)\s+statement\b/i},
  {kind: 'statement', weight: 2, pattern: /\bopening balance\b/i},
  {kind: 'statement', weight: 2, pattern: /\bclosing balance\b/i},
  {kind: 'statement', weight: 2, pattern: /\b(?:withdrawals?|deposits?)\b/i},
  {kind: 'statement', weight: 1, pattern: /\b(?:iban|ifsc|sort code|account number)\b/i},
  {kind: 'statement', weight: 1, pattern: /\bstatement\s+(?:period|date)\b/i},
  {kind: 'purchase-order', weight: 4, pattern: /\bpurchase\s+order\b/i},
  {kind: 'purchase-order', weight: 2, pattern: /\bp\.?\s?o\.?\s*(?:no|number|#)\b/i},
  {kind: 'purchase-order', weight: 1, pattern: /\b(?:ship to|delivery date|ordered by)\b/i},
  {kind: 'id', weight: 3, pattern: /\bdate of (?:birth|expiry|issue)\b/i},
  {kind: 'id', weight: 3, pattern: /\b(?:passport|driving licen[cs]e|driver'?s? licen[cs]e|aadhaar|national id)\b/i},
  {kind: 'id', weight: 2, pattern: /\b(?:surname|given names|place of birth|nationality)\b/i},
  {kind: 'contract', weight: 3, pattern: /\b(?:agreement|contract)\b/i},
  {kind: 'contract', weight: 2, pattern: /\bterms and conditions\b/i},
  {kind: 'contract', weight: 1, pattern: /\b(?:hereby|party of the (?:first|second) part|in witness whereof)\b/i},
  {kind: 'letter', weight: 3, pattern: /^\s*dear\s+(?:sir|madam|mr|ms|mrs|dr|[A-Z])/im},
  {kind: 'letter', weight: 2, pattern: /\b(?:yours (?:sincerely|faithfully)|kind regards|best regards)\b/i},
  {kind: 'payslip', weight: 3, pattern: /\bpay\s*slip\b/i},
  {kind: 'payslip', weight: 2, pattern: /\b(?:basic pay|net pay|gross pay|total deductions)\b/i},
  {kind: 'form', weight: 2, pattern: /\bplease (?:print|complete|tick|fill)\b/i},
  {kind: 'form', weight: 2, pattern: /\b(?:application form|form\s*(?:no|ref))\b/i},
  {kind: 'report', weight: 1, pattern: /\b(?:report|statement of account|summary)\b/i}
];

const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

const letters = (text: string) => {
  let count = 0;
  for (const _ of text.matchAll(/[\p{L}\p{N}]/gu)) { void _; count++; }
  return count;
};

const pad = (value: number) => String(value).padStart(2, '0');

/** The date a page states, as YYYY-MM-DD, or an empty string. */
export function findDate(text: string): string {
  const iso = /\b(20\d{2})-(\d{2})-(\d{2})\b/.exec(text);
  if (iso) return iso[1] + '-' + iso[2] + '-' + iso[3];
  const named = /\b(\d{1,2})[\s-]+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s,-]+(20\d{2})\b/i.exec(text)
    ?? /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s-]+(\d{1,2}),?[\s-]+(20\d{2})\b/i.exec(text);
  if (named) {
    const first = named[1].toLowerCase();
    const month = months.indexOf(/^\d/.test(first) ? named[2].toLowerCase().slice(0, 3) : first.slice(0, 3));
    const day = Number(/^\d/.test(first) ? first : named[2]);
    if (month >= 0) return named[3] + '-' + pad(month + 1) + '-' + pad(day);
  }
  const numeric = /\b(\d{1,2})[/.](\d{1,2})[/.](20\d{2})\b/.exec(text);
  if (numeric) {
    const day = Number(numeric[1]);
    const month = Number(numeric[2]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) return numeric[3] + '-' + pad(month) + '-' + pad(day);
  }
  return '';
}

/** The number that tells two documents of one type apart. */
export function findKey(text: string, kind: DocKind): string {
  const patterns: Partial<Record<DocKind, RegExp>> = {
    invoice: /\binvoice\s*(?:no\.?|number|#)?\s*[:#]?\s*(?=[A-Z0-9/-]*\d)([A-Z0-9][A-Z0-9/-]{2,24})/i,
    'purchase-order': /\b(?:purchase order|p\.?\s?o\.?)\s*(?:no\.?|number|#)?\s*[:#]?\s*(?=[A-Z0-9/-]*\d)([A-Z0-9][A-Z0-9/-]{2,24})/i,
    receipt: /\b(?:receipt|order)\s*(?:no\.?|number|#)?\s*[:#]?\s*(?=[A-Z0-9/-]*\d)([A-Z0-9][A-Z0-9/-]{3,24})/i,
    statement: /\b(?:statement|account)\s*(?:period|no\.?|number)\s*[:#]?\s*(?=[A-Z0-9/ -]*\d)([A-Z0-9][A-Z0-9/ -]{2,24})/i,
    payslip: /\b(?:pay\s*slip|employee)\s*(?:no\.?|number|id)?\s*[:#]?\s*(?=[A-Z0-9/-]*\d)([A-Z0-9][A-Z0-9/-]{2,24})/i
  };
  const pattern = patterns[kind];
  const hit = pattern ? pattern.exec(text) : null;
  const value = hit ? hit[1].trim().replace(/\s+/g, ' ') : '';
  // A document number carries a digit; "Invoice Date" is not one.
  return value && /\d/.test(value) ? value.toUpperCase() : '';
}

const stopWords = /^(?:invoice|receipt|statement|tax|page|date|bill|order|purchase|total|amount|no|number|from|to|tel|phone|email|gstin|vat|sub|due|thank)/i;

/** The company or person the page is about, for the file name. */
export function findParty(text: string): string {
  const labelled = /^\s*(?:from|seller|vendor|supplier|merchant|billed by|issued by)\s*[:\-]\s*(.{2,60})$/im.exec(text);
  if (labelled) return tidyParty(labelled[1]);
  for (const line of text.split('\n').slice(0, 8)) {
    const clean = line.trim();
    if (clean.length < 3 || clean.length > 48) continue;
    if (/\d{4}/.test(clean) || /[@:]/.test(clean) || stopWords.test(clean)) continue;
    const words = clean.split(/\s+/).filter(word => /[\p{L}]{2,}/u.test(word));
    if (words.length < 1 || words.length > 5) continue;
    if (clean === clean.toUpperCase() && clean.length < 4) continue;
    return tidyParty(clean);
  }
  return '';
}

function tidyParty(value: string): string {
  const words = value
    .replace(/[^\p{L}\p{N}&.'\- ]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(word => word.length > 1 || /[&.]/.test(word))
    .slice(0, 4);
  const joined = words.join(' ').replace(/[. ]+$/, '');
  return joined.length > 2 ? joined : '';
}

/** Type one page from the words on it, and say how sure that reading is. */
export function classifyPage(text: string, ocr = false): Omit<ScanPage, 'index'> {
  const characters = letters(text);
  if (characters === 0) {
    return {
      text, ocr, kind: 'blank', confidence: 0.9, uncertain: false,
      note: 'No readable text on this page. It stays with the document before it.',
      party: '', date: '', key: ''
    };
  }
  if (characters < 20) {
    return {
      text, ocr, kind: 'other', confidence: 0, uncertain: true,
      note: 'Almost no text on this page (' + characters + ' letters or digits). Say where it belongs.',
      party: '', date: '', key: ''
    };
  }
  const scores = new Map<DocKind, number>();
  const hits = new Map<DocKind, number>();
  for (const rule of rules) {
    if (!rule.pattern.test(text)) continue;
    scores.set(rule.kind, (scores.get(rule.kind) ?? 0) + rule.weight);
    hits.set(rule.kind, (hits.get(rule.kind) ?? 0) + 1);
  }
  const ranked = [...scores.entries()].sort((a, b) => b[1] - a[1]);
  const [topKind, topScore] = ranked[0] ?? ['other', 0];
  const secondScore = ranked[1]?.[1] ?? 0;
  const strength = Math.min(1, topScore / 6);
  const margin = topScore ? (topScore - secondScore) / topScore : 0;
  const confidence = Math.round(strength * (0.6 + 0.4 * margin) * 100) / 100;
  const party = findParty(text);
  const date = findDate(text);
  const key = findKey(text, topKind);
  const second = ranked[1]?.[0];

  if (!topScore || topKind === 'other') {
    return {
      text, ocr, kind: 'other', confidence: 0, uncertain: true,
      note: 'No document type matched this page. Say where it belongs before saving.',
      party, date, key: ''
    };
  }
  if (topScore < 3) {
    return {
      text, ocr, kind: topKind, confidence, uncertain: true,
      note: 'Only a weak ' + kindLabels[topKind].toLowerCase() + ' match (' + (hits.get(topKind) ?? 0) + ' sign' + (hits.get(topKind) === 1 ? '' : 's') + '). Check where it belongs.',
      party, date, key
    };
  }
  if (margin < 0.2 && second) {
    return {
      text, ocr, kind: topKind, confidence, uncertain: true,
      note: kindLabels[topKind] + ' and ' + kindLabels[second].toLowerCase() + ' both fit this page. Check where it belongs.',
      party, date, key
    };
  }
  if (characters < 45) {
    return {
      text, ocr, kind: topKind, confidence, uncertain: true,
      note: 'Very little text on this page (' + characters + ' letters or digits). Check where it belongs.',
      party, date, key
    };
  }
  return {text, ocr, kind: topKind, confidence, uncertain: false, note: '', party, date, key};
}

/** Keep one document's pages together, and start a new one at a new document. */
export function groupPages(pages: ScanPage[]): ScanDocument[] {
  const documents: ScanDocument[] = [];
  let current: ScanDocument | undefined;
  const start = (page: ScanPage): ScanDocument => {
    const document = {id: 'doc-' + page.index + '-' + documents.length, kind: page.kind, pages: [page.index]};
    documents.push(document);
    return document;
  };
  for (const page of pages) {
    if (page.kind === 'blank') {
      if (current) current.pages.push(page.index);
      else current = start(page);
      continue;
    }
    if (!current) { current = start(page); continue; }
    const sameKind = current.kind === page.kind;
    const currentKey = keyOf(current, pages);
    const keyMoved = Boolean(currentKey && page.key && page.key !== currentKey);
    if (!sameKind || keyMoved) current = start(page);
    else current.pages.push(page.index);
  }
  return documents;
}

function keyOf(document: ScanDocument, pages: ScanPage[]): string {
  for (const index of document.pages) {
    const page = pages[index];
    if (page?.key) return page.key;
  }
  return '';
}

/** A file name that says what the document is, inside the site's naming. */
export function documentFilename(kind: DocKind, party: string, date: string, key: string, taken: Set<string>): string {
  const parts = [kindLabels[kind]];
  if (party) parts.push(party);
  if (date) parts.push(date);
  else if (key) parts.push(key);
  const base = parts.join(' - ').replace(/[<>:"/\\|?*\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 96);
  let name = (base || kindLabels[kind]) + ' - pdf-studio.in.pdf';
  let copy = 2;
  while (taken.has(name)) name = (base || kindLabels[kind]) + ' (' + copy++ + ') - pdf-studio.in.pdf';
  taken.add(name);
  return name;
}

/** Every page is confirmed, or the pile is not ready to save. */
export function unresolvedPages(pages: ScanPage[]): number[] {
  return pages.filter(page => page.uncertain && page.kind !== 'blank').map(page => page.index);
}

export function documentTitle(document: ScanDocument, pages: ScanPage[]): string {
  const first = pages[document.pages[0]];
  if (!first) return kindLabels[document.kind];
  const parts = [kindLabels[document.kind]];
  if (first.party) parts.push(first.party);
  const date = document.pages.map(index => pages[index]?.date).find(Boolean);
  if (date) parts.push(date);
  return parts.join(' · ');
}

/** Move one page between documents, or give it a document of its own. */
export function movePage(documents: ScanDocument[], pageIndex: number, to: 'previous' | 'next' | 'own'): ScanDocument[] {
  const from = documents.findIndex(document => document.pages.includes(pageIndex));
  if (from < 0) return documents;
  const next = documents.map(document => ({...document, pages: [...document.pages]}));
  const page = documents[from].pages.indexOf(pageIndex);
  const source = next[from];
  if (to === 'own') {
    source.pages.splice(page, 1);
    next.splice(from + 1, 0, {id: source.id + '-own-' + pageIndex, kind: source.kind, pages: [pageIndex]});
  } else {
    const target = to === 'previous' ? from - 1 : from + 1;
    if (target < 0 || target >= next.length) return documents;
    source.pages.splice(page, 1);
    const destination = next[target];
    const at = to === 'previous' ? destination.pages.length : 0;
    destination.pages.splice(at, 0, pageIndex);
  }
  return next.filter(document => document.pages.length > 0);
}
