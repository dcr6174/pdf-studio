import type { Leaf, Mark } from './model';

// Short extracts only. Rank quoted passages and notes by distinct matching words.
export function relatedPassages(pages: Leaf[], marks: Mark[], question: string) {
  const ignored = new Set(
    'i me my tell what where when at why how who which does did can do on are were was is the of in for a an from to this and document pdf page please find'.split(
      ' ',
    ),
  );
  const words = (s: string) => s.toLocaleLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  const terms = [...new Set(words(question).filter((w) => !ignored.has(w)))].slice(0, 12);
  if (!terms.length) return [];
  const top: { page: number; passage: string; score: number; note: boolean }[] = [];
  function rank(text: string, page: number, note = false) {
    if (!text) return;
    const lowered = text.toLocaleLowerCase();
    if (!terms.some((t) => lowered.includes(t))) return;
    for (const match of text.matchAll(/[^.!?।\n]{1,320}[.!?।]?/gu)) {
      const passage = match[0].trim();
      const tokens = new Set(words(passage));
      const score = terms.reduce((n, t) => n + (tokens.has(t) ? 1 : 0), 0);
      if (!score || score < Math.ceil(terms.length * 0.4) || (top.length === 8 && score <= top[7].score))
        continue;
      if (top.some((r) => r.passage === passage)) continue;
      top.push({ passage, score, page, note });
      top.sort((a, b) => b.score - a.score);
      if (top.length > 8) top.pop();
    }
  }
  marks.forEach((m) => rank([m.note, m.quote].filter(Boolean).join(' · '), m.page, true));
  pages.forEach((p, i) => rank(p.clean ?? p.text, i));
  return top;
}

export function download(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'pdf-studio-' + name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
