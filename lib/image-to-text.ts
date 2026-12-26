/** Image to text: the words an OCR pass found in a photo or a screenshot, put
 * back into lines a person can read and copy. The recognition itself is the
 * repo's existing Tesseract worker; this only assembles what it returns. */

export type RecognisedLine = {text: string};

/** Trim every line, collapse runs of spaces inside it, drop the empty ones, and
 * keep the order the page had. */
export function assembleText(lines: RecognisedLine[]): string {
  const kept: string[] = [];
  for (const line of lines) {
    const text = line.text.replace(/[ \t\u00a0]+/g, ' ').trim();
    if (text) kept.push(text);
  }
  return kept.join('\n');
}

export type TextSummary = {characters: number; words: number; lines: number};

export function summarise(text: string): TextSummary {
  const lines = text ? text.split('\n') : [];
  const words = text.split(/\s+/).filter(Boolean);
  return {characters: text.replace(/\s/g, '').length, words: words.length, lines: lines.length};
}

/** A file name for the copied text that keeps the picture's name and never
 * carries a path or an extension into the download. */
export function textFileName(sourceName: string): string {
  const last = sourceName.split(/[\\/]/).pop() ?? '';
  const stem = last.replace(/\.[^.]+$/, '').replace(/[<>:"|?*\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').replace(/^[. ]+|[. ]+$/g, '').trim();
  return (stem || 'image') + ' - pdf-studio.in - Text.txt';
}

/** The drawing size for a picture on its way to OCR: never larger than the
 * limit, never larger than the picture itself, and never a zero side. */
export function planCanvasSize(width: number, height: number, limit = 2400): {width: number; height: number} {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error('This picture has no readable size.');
  }
  const ratio = Math.min(1, limit / Math.max(width, height));
  return {width: Math.max(1, Math.round(width * ratio)), height: Math.max(1, Math.round(height * ratio))};
}
