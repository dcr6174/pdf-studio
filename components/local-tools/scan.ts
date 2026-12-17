import { PDFDocument, degrees, StandardFonts } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { recognizePages } from '@/lib/ocr-document';
import { exportFilename } from '@/lib/export-filename';
import { localizedOcrOutcome } from '@/lib/ocr-outcome';
import type { Loaded } from '@/lib/pdf-client';
import type { Labels, Product } from './operations';

// Keep the original pages intact and add an invisible search layer. The text
// download also preserves OCR characters that are absent from the PDF fonts.
export async function scan(
  file: Loaded,
  indices: number[],
  language: string,
  t: Labels,
  progress: (p: number) => void,
  signal: AbortSignal,
): Promise<Product> {
  const pdf = await PDFDocument.load(file.bytes, { updateMetadata: false });
  const latin = await pdf.embedFont(StandardFonts.Helvetica);
  let indic = latin;
  if (language !== 'eng') {
    const font = language === 'hin' ? 'Devanagari' : 'Telugu';
    const res = await fetch('/fonts/editing/NotoSans' + font + '-Regular.ttf', { signal });
    if (!res.ok) throw Error(t.scanError);
    // Only the invisible OCR layer needs logical code-point order. Shaping these
    // glyphs as a visible line reorders Hindi vowels and merges consonants, so
    // copied text can differ from the transcript. Keep the page image untouched.
    pdf.registerFontkit({
      create(bytes) {
        const face = fontkit.create(bytes);
        const empty = face.layout('');
        face.layout = (text) => ({
          ...empty,
          glyphs: Array.from(text, (char) => face.glyphForCodePoint(char.codePointAt(0)!)),
        });
        return face;
      },
    });
    indic = await pdf.embedFont(await res.arrayBuffer(), { subset: true });
  }
  const transcript: string[] = [];
  const existing: number[] = [];
  // Release raster data between pages instead of keeping an entire scan in memory.
  for (const [i, index] of indices.entries()) {
    signal.throwIfAborted();
    const page = pdf.getPage(index);
    const [model] = await recognizePages(file.bytes, [index], {
      language,
      scale: 2,
      skipText: true,
      signal,
      onSkip: (index) => existing.push(index),
    }).catch(() => {
      throw Error(t.scanError);
    });
    if (model) {
      const { x, y, width, height } = page.getCropBox();
      const rotation = (page.getRotation().angle + 360) % 360;
      for (const row of model.rows) {
        transcript.push(row.text);
        const font = /[\u0900-\u097F\u0C00-\u0C7F]/u.test(row.text) ? indic : latin;
        const text = Array.from(row.text)
          .filter((c) => {
            try {
              font.encodeText(c);
              return true;
            } catch {
              return false;
            }
          })
          .join('');
        if (!text.trim()) continue;
        const size = Math.min(row.size, row.width / Math.max(0.01, font.widthOfTextAtSize(text, 1)));
        const top = row.y + size * 0.85,
          left = row.x;
        const [dx, dy] =
          rotation === 90
            ? [top, left]
            : rotation === 180
              ? [width - left, top]
              : rotation === 270
                ? [width - top, height - left]
                : [left, height - top];
        page.drawText(text, { font, size, x: x + dx, y: y + dy, rotate: degrees(rotation), opacity: 0 });
      }
    }
    progress(Math.round((95 * (i + 1)) / indices.length));
  }
  const outcome = localizedOcrOutcome({
    added: transcript.length ? 1 : 0,
    existing: existing.length,
    empty: indices.length - existing.length,
  });
  if (outcome === 'empty') throw Error(t.missing);
  if (outcome === 'existing')
    // Nothing to recognise: the pages already carry selectable text. The English
    // studio hands back the original in this case, so do the same instead of
    // failing with "no readable text" on a document that plainly has some.
    return {
      name: file.name,
      blob: new Blob([file.bytes.slice().buffer as ArrayBuffer], { type: 'application/pdf' }),
      note: t.already,
    };
  const bytes = await pdf.save();
  return {
    name: exportFilename('ocr', file.name),
    blob: new Blob([bytes.slice().buffer], { type: 'application/pdf' }),
    transcript: transcript.join('\n'),
  };
}
