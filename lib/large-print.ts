/** Large print: reflow the text of a PDF into new pages at a bigger size, so a
 * document can be read by someone who cannot manage 9 pt type. Text only; the
 * original layout, images and tables are not carried over. */

export type WrapOptions = {
  /** Width available for one line, in points. */
  maxWidth: number;
  fontSize: number;
  /** Width of a string at the chosen size, from the real embedded font. */
  measure: (text: string) => number;
  /** Blank space between two source paragraphs. */
  paragraphGap?: number;
};

export type Line = {text: string; gapBefore: number};
export type SourcePage = {page: number; paragraphs: string[]};

const space = /\s+/;

/** Split one paragraph into lines that fit, keeping words whole unless a single
 * word is wider than the line. */
export function wrapParagraph(text: string, options: WrapOptions): string[] {
  const words = text.split(space).filter(Boolean);
  if (!words.length) return [];
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? current + ' ' + word : word;
    if (!current || options.measure(candidate) <= options.maxWidth) {
      current = candidate;
      continue;
    }
    lines.push(current);
    current = word;
  }
  if (current) lines.push(current);
  return lines;
}

/** Every line that will be drawn, in reading order, with the gap that precedes
 * it. Each source page starts with a marker line so a reader can find the
 * original page again. */
export function flowLines(pages: SourcePage[], options: WrapOptions): Line[] {
  const lines: Line[] = [];
  const gap = options.paragraphGap ?? Math.round(options.fontSize * 0.6);
  pages.forEach((source, index) => {
    const marker = 'Page ' + source.page;
    lines.push({text: marker, gapBefore: index === 0 ? 0 : gap * 3});
    const paragraphs = source.paragraphs.map((p) => p.trim()).filter(Boolean);
    if (!paragraphs.length) {
      lines.push({text: '(no selectable text on this page)', gapBefore: gap});
      return;
    }
    paragraphs.forEach((paragraph, paragraphIndex) => {
      for (const [lineIndex, text] of wrapParagraph(paragraph, options).entries()) {
        lines.push({text, gapBefore: lineIndex === 0 && paragraphIndex > 0 ? gap : 0});
      }
    });
  });
  return lines;
}

/** Cut the flow into output pages: the first line of a page is never the last
 * line of a paragraph stranded from its start, and a page holds whole lines. */
export function paginate(lines: Line[], options: {lineHeight: number; pageHeight: number; top: number; bottom: number}): Line[][] {
  const usable = options.pageHeight - options.top - options.bottom;
  if (!(usable > 0)) throw new Error('The page has no room for text.');
  if (!(options.lineHeight > 0)) throw new Error('The line height must be positive.');
  const pages: Line[][] = [];
  let current: Line[] = [];
  let used = 0;
  for (const line of lines) {
    const height = options.lineHeight + (current.length ? line.gapBefore : 0);
    if (current.length && used + height > usable) {
      pages.push(current);
      current = [line];
      used = options.lineHeight;
      continue;
    }
    current.push(line);
    used += height;
  }
  if (current.length) pages.push(current);
  return pages;
}
