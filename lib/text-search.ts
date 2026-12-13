import type { TextObject } from './online-text-engine';
import { horizontalRow } from './text-row';

export type TextMatch = { page: number; object: TextObject; label: string; parts: TextObject[] };

// Keep normal matches as individual text objects. Build a visual row only
// for a phrase that crosses a font or PDF drawing-operation boundary.
export function searchText(objects: TextObject[], query: string, page: number): TextMatch[] {
  const hits: TextMatch[] = [];
  const needle = query.toLocaleLowerCase();
  const visited = new Set<number>();
  for (const object of objects) {
    if (object.text.toLocaleLowerCase().includes(needle))
      hits.push({ page, object, label: object.text, parts: [object] });
    if (!needle || !object.layout || visited.has(object.index)) continue;
    const row = horizontalRow(objects, object.index);
    row.forEach((o) => visited.add(o.index));
    if (row.length < 2) continue;
    let label = '';
    const spans = row.map((o, i) => {
      const gap = i ? o.layout!.left - row[i - 1].layout!.right : 0;
      if (i && gap > o.layout!.height * 0.1 && !/^\s/.test(o.text) && !/\s$/.test(label)) label += ' ';
      const start = label.length;
      label += o.text;
      return { o, start, end: label.length };
    });
    const lower = label.toLocaleLowerCase();
    let start = lower.indexOf(needle);
    while (start >= 0) {
      const parts = spans.filter((s) => s.start < start + needle.length && s.end > start).map((s) => s.o);
      if (parts.length > 1) {
        hits.push({
          page,
          object: parts[0],
          label: label.slice(
            spans.find((s) => s.o === parts[0])!.start,
            spans.find((s) => s.o === parts.at(-1))!.end,
          ),
          parts,
        });
        break;
      }
      start = lower.indexOf(needle, start + needle.length);
    }
  }
  return hits;
}

export function replacementParts(match: TextMatch, query: string, value: string) {
  const at = match.label.toLocaleLowerCase().indexOf(query.toLocaleLowerCase());
  if (at < 0) throw new Error('Run Find again before replacing.');
  if (match.parts.length === 1) {
    const escaped = Array.from(query, (c) => ('\\^$.*+?()[]{}|'.includes(c) ? '\\' + c : c)).join('');
    return [{ object: match.object, value: match.label.replace(new RegExp(escaped, 'giu'), () => value) }];
  }
  // Preserve the positions and styles of unrelated prefixes and suffixes.
  // Divide replacement words over the original runs, from right to left.
  const words = value.trim().split(/\s+/u);
  let offset = 0;
  return match.parts
    .map((object, i) => {
      const start = match.label.indexOf(object.text, offset);
      offset = start + object.text.length;
      const before = object.text.slice(0, Math.max(0, at - start));
      const after = object.text.slice(Math.max(0, at + query.length - start));
      const take = i === match.parts.length - 1 ? words.length : object.text.trim().split(/\s+/u).length;
      return { object, value: before + words.splice(0, take).join(' ') + after };
    })
    .reverse();
}
