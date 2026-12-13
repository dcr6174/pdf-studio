import type { Hit, Leaf } from './model';

export function searchPages(pages: Leaf[], query: string, sensitive = false, whole = false) {
  const hits: Hit[] = [];
  const term = query.trim().slice(0, 256);
  if (!term) return hits;
  const word = /[\p{L}\p{M}\p{N}_]/u;
  const re = new RegExp(term.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'), sensitive ? 'gu' : 'giu');
  for (let page = 0; page < pages.length; page++) {
    const text = pages[page].text;
    for (const match of text.matchAll(re)) {
      const start = match.index,
        end = start + match[0].length;
      if (whole && (word.test(text[start - 1] ?? '') || word.test(text[end] ?? ''))) continue;
      hits.push({ page, start, end });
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
