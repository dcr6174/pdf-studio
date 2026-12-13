import type { Leaf, Mark } from './model';

export type Extract = { page: number; passage: string; note?: boolean };
export const leafText = (p: Leaf) => p.clean ?? p.text;
const stop = new Set(
  'this that these those then than with when where while what from have being which into about through above over they does some also such should will would their there were been could other each more your only very after before within them every just much most between under because here first used both same during again once make made still'.split(
    ' ',
  ),
);
function terms(text: string) {
  return (text.match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).filter(
    (t) => t.length >= 4 && t.length <= 45 && !stop.has(t.toLowerCase()),
  );
}
function* lines(pages: Leaf[], start: number, end: number) {
  for (let page = start; page <= end; page++) {
    const text = leafText(pages[page]);
    for (const part of text.matchAll(/[^.!?।。！？\n]{1,500}(?:[.!?।。！？]+|$)?/gu)) {
      const passage = part[0].trim();
      if (passage) yield { page, passage };
    }
  }
}
// Rank sentences by recurring content terms. Sample across the entire range to keep
// the number of scored candidates bounded on very long books.
export function highlights(pages: Leaf[], start: number, end: number, limit = 6) {
  let total = 0;
  for (let p = start; p <= end; p++) total += leafText(pages[p]).length;
  const stride = Math.max(1, Math.ceil(total / 360000));
  const frequency = new Map<string, number>();
  const candidates = [];
  let i = 0;
  for (const row of lines(pages, start, end)) {
    if (row.passage.length < 8 || i++ % stride) continue;
    const tokens = new Set(terms(row.passage.toLowerCase()));
    for (const token of tokens) frequency.set(token, (frequency.get(token) ?? 0) + 1);
    candidates.push({ row, tokens, i, score: 0 });
    if (candidates.length >= 9000) break;
  }
  for (const c of candidates) {
    let weight = 0;
    for (const token of c.tokens) weight += Math.log1p(frequency.get(token)!);
    c.score =
      weight / Math.sqrt(Math.max(6, c.tokens.size)) +
      (c.i === 1 ? 1 : 0) +
      (c.row.passage.length > 350 ? -1 : 0);
  }
  const selected: typeof candidates = [];
  for (const c of candidates.sort((a, b) => b.score - a.score)) {
    if (
      selected.some(
        (s) =>
          s.row.passage === c.row.passage ||
          (c.tokens.size > 2 && [...c.tokens].filter((t) => s.tokens.has(t)).length >= c.tokens.size * 0.8),
      )
    )
      continue;
    selected.push(c);
    if (selected.length === limit) break;
  }
  return selected.sort((a, b) => a.i - b.i).map((c) => c.row);
}
export function cards(rows: Extract[]) {
  const seen = new Set<string>();
  const items = [];
  for (const { page, passage } of rows) {
    const key = terms(passage)
      .filter((t) => !seen.has(t.toLowerCase()))
      .sort((a, b) => b.length - a.length)[0];
    if (!key) continue;
    seen.add(key.toLowerCase());
    const escaped = key.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
    const question = passage.replace(
      new RegExp('(?<![\\p{L}\\p{M}\\p{N}])' + escaped + '(?![\\p{L}\\p{M}\\p{N}])', 'giu'),
      '____',
    );
    if (!question.includes('____') || question.replace(/____|\s|[.!?]/g, '').length < 5) continue;
    items.push({ page, question, answer: key });
  }
  return items;
}
export function revision(title: string, rows: Extract[], marks: Mark[]) {
  const questions = cards(rows);
  return [
    '# ' + title,
    '## Key passages',
    ...rows.map((r) => '- p. ' + (r.page + 1) + ' — ' + r.passage),
    '## My annotations',
    ...marks
      .filter((m) => m.quote || m.note)
      .map((m) => '- p. ' + (m.page + 1) + ' — ' + [m.quote, m.note].filter(Boolean).join(' · ')),
    '## Recall',
    ...questions.map((q) => '- ' + q.question + ' (p. ' + (q.page + 1) + ')'),
    '## Answers',
    questions.map((q) => q.answer).join(' · '),
  ].join('\n\n');
}
export function context(p: Leaf, selection: string) {
  const text = leafText(p),
    at = text.indexOf(selection);
  const before =
    at > 0
      ? text
          .slice(Math.max(0, at - 350), at)
          .trim()
          .split(/(?<=[.!?。।])\s+/u)
          .at(-1)
      : '';
  const after =
    at >= 0
      ? text
          .slice(at + selection.length, at + selection.length + 350)
          .trim()
          .split(/(?<=[.!?。।])\s+/u)[0]
      : '';
  return {
    before,
    after,
    keys: [...new Set(terms(selection))].sort((a, b) => b.length - a.length).slice(0, 6),
  };
}

// A page end contributes a word boundary, not a sentence boundary. Keep the
// first non-empty fragment's page even if the terminator is several pages later.
function* comparisonSentences(pages: Leaf[]): Generator<Extract> {
  const parts: string[] = [];
  let firstPage = 0;
  for (const [page, leaf] of pages.entries()) {
    const text = leafText(leaf);
    let from = 0;
    for (const end of text.matchAll(/[.!?।。！？]+|$/gu)) {
      const fragment = text.slice(from, end.index).trim();
      if (!parts.length) firstPage = page;
      if (fragment) parts.push(fragment.replace(/\s+/gu, ' '));
      if (!end[0]) break; // Carry the unfinished sentence into the next page.
      yield { page: firstPage, passage: parts.join(' ') + end[0] };
      parts.length = 0;
      from = end.index + end[0].length;
    }
  }
  if (parts.length) yield { page: firstPage, passage: parts.join(' ') };
}

// Match repeated sentences one-for-one. Keep counts even if the preview is truncated.
export function compareText(previous: Leaf[], current: Leaf[]) {
  const counts = new Map<string, number>();
  let size = 0;
  for (const p of [...previous, ...current]) size += leafText(p).length;
  if (size > 4000000) throw Error('Compare shorter sections up to 4 million characters together.');
  for (const { passage } of comparisonSentences(previous)) {
    counts.set(passage, (counts.get(passage) ?? 0) + 1);
    if (counts.size > 90000) throw Error('Too many distinct lines. Compare shorter documents.');
  }
  const added: Extract[] = [],
    removed: Extract[] = [];
  let plus = 0,
    minus = 0;
  for (const r of comparisonSentences(current)) {
    const n = counts.get(r.passage) ?? 0;
    if (n) counts.set(r.passage, n - 1);
    else {
      plus++;
      if (added.length < 75) added.push(r);
    }
  }
  for (const r of comparisonSentences(previous)) {
    const n = counts.get(r.passage) ?? 0;
    if (n) {
      counts.set(r.passage, n - 1);
      minus++;
      if (removed.length < 75) removed.push(r);
    }
  }
  return { added, removed, plus, minus };
}
function parseCSV(text: string, delimiter: string) {
  const rows: string[][] = [];
  let cell = '',
    quoted = false,
    row: string[] = [];
  for (let i = 0; i <= text.length; i++) {
    const char = text[i] ?? '\n';
    if (char === '"' && (quoted || !cell)) {
      if (quoted && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && (char === delimiter || char === '\n')) {
      row.push(cell);
      cell = '';
      if (char === '\n') {
        if (row.length > 1) rows.push(row);
        row = [];
      }
    } else if (char !== '\r') cell += char;
  }
  return rows;
}
export function tables(p: Leaf, format: string) {
  const text = (p.grid ?? p.text).slice(0, 300000);
  if (format === 'CSV' || format === 'TSV') return parseCSV(text, format === 'TSV' ? '\t' : ',');
  const rows = text
    .split('\n')
    .map((row) => {
      if (format === 'XLSX') return row.split(/ {5,}/).map((s) => s.replace(/^[A-Z]+\d+  /, ''));
      if (row.includes('|'))
        return row
          .trim()
          .replace(/^\||\|$/g, '')
          .split('|')
          .map((s) => s.trim());
      if (row.includes('\t')) return row.split('\t').map((s) => s.trim());
      return row.trim().split(/ {2,}/);
    })
    .filter((cols) => cols.length >= 2);
  if (!rows.length && text.includes(',')) return parseCSV(text, ',');
  return rows;
}
export function csv(rows: string[][]) {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          const safe =
            /^[\s\uFEFF]*[=+\-@]/u.test(cell) && !/^[-+]?\d+(\.\d+)?$/.test(cell) ? "'" + cell : cell;
          return '"' + safe.replaceAll('"', '""') + '"';
        })
        .join(','),
    )
    .join('\r\n');
}
