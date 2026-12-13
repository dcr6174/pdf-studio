import type { Hit, Leaf } from './model';

export function searchPages(pages: Leaf[], query: string, sensitive = false, whole = false) {
  const hits: Hit[] = [];
  const term = query.trim().slice(0, 256);
  if (!term) return hits;
  const word = /[\p{L}\p{M}\p{N}_]/u;
  const re = new RegExp(
    term.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'),
    sensitive ? 'gu' : 'giu',
  );
  for (let page = 0; page < pages.length; page++) {
    const leaf = pages[page],
      text = leaf.clean ?? leaf.text;
    for (const match of text.matchAll(re)) {
      const start = match.index,
        end = start + match[0].length;
      if (whole && (word.test(text[start - 1] ?? '') || word.test(text[end] ?? ''))) continue;
      hits.push({ page, ...sourceSpan(leaf, start, end) });
      if (hits.length === 2000) return hits;
    }
  }
  return hits;
}

export function sentences(text: string) {
  const pieces: { start: number; end: number; text: string }[] = [];
  for (const part of text.matchAll(/[^\s][^.!?।\n]{0,210}[.!?।]?/gu)) {
    pieces.push({ start: part.index, end: part.index + part[0].length, text: part[0] });
  }
  return pieces;
}

// Keep source character offsets stable across the PDF text layer and reading view.
export function cleanLines(raw: string, paragraphs = new Set<number>()) {
  const joins: number[] = [];
  let n = 0;
  const clean = raw.replace(/[\u00ad-]\n|\n/g, (token: string, at: number) => {
    if (
      token.length === 2 &&
      /\p{L}/u.test(raw[at - 1] ?? '') &&
      /\p{Ll}/u.test(raw[at + 2] ?? '') &&
      !paragraphs.has(at + 1)
    ) {
      joins.push(at - n);
      n += 2;
      return '';
    }
    const index = at + token.length - 1;
    const next = raw.slice(index + 1, index + 10);
    const split =
      paragraphs.has(index) ||
      /^\s*(?:[•●▪]|[-–] |\d{1,2}[.)] )/u.test(next) ||
      (/[.!?।。:]\s*$/u.test(raw.slice(Math.max(0, index - 4), index)) && /^[A-Z0-9]/.test(next));
    return token.slice(0, -1) + (split ? '\n' : ' ');
  });
  return { clean, joins };
}
export function sourceSpan(leaf: Leaf, start: number, end: number) {
  const joins = leaf.joins ?? [];
  return {
    start: start + 2 * joins.filter((n) => n <= start).length,
    end: end + 2 * joins.filter((n) => n < end).length,
  };
}
export function readingSpan(leaf: Leaf, start: number, end: number) {
  const map = (p: number) => p - 2 * (leaf.joins ?? []).filter((n, i) => n + 2 * i < p).length;
  return { start: map(start), end: map(end) };
}
export function snippet(leaf: Leaf, hit: Hit) {
  const text = leaf.clean ?? leaf.text;
  const { start, end } = readingSpan(leaf, hit.start, hit.end);
  let from = Math.max(0, start - 36),
    to = Math.min(text.length, end + 44);
  const part = /[\p{L}\p{N}\p{M}’'\-]/u;
  while (from > 0 && part.test(text[from]) && part.test(text[from - 1]) && start - from < 120) from--;
  while (to < text.length && part.test(text[to - 1]) && part.test(text[to]) && to - end < 120) to++;
  return {
    before: (from ? '…' : '') + text.slice(from, start),
    match: text.slice(start, end),
    after: text.slice(end, to) + (to < text.length ? '…' : ''),
  };
}
