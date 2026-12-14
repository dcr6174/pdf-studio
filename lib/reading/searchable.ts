import { PDFDocument, degrees, type PDFFont } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import type { Book } from './model';
import { raster, type Line } from './ocr';
import { download } from './workspace';

const scripts: [RegExp, string][] = [
  [/\p{Script=Telugu}/u, 'Telugu'],
  [/\p{Script=Devanagari}/u, 'Devanagari'],
  [/\p{Script=Tamil}/u, 'Tamil'],
  [/\p{Script=Kannada}/u, 'Kannada'],
  [/\p{Script=Malayalam}/u, 'Malayalam'],
];
export async function searchable(
  book: Book,
  text: Record<number, string>,
  boxes: Record<number, Line[]>,
  signal: AbortSignal,
  report: (msg: string) => void,
) {
  const out = book.pdf
    ? await PDFDocument.load(await book.file.arrayBuffer(), { updateMetadata: false })
    : await PDFDocument.create();
  out.registerFontkit(fontkit);
  const fonts = new Map<string, PDFFont>();
  async function font(script: string) {
    let type = fonts.get(script);
    if (!type) {
      const req = await fetch('/fonts/' + (script ? 'editing/' : '') + 'NotoSans' + script + '-Regular.ttf', {
        signal,
      });
      if (!req.ok) throw Error('Could not load the search font.');
      type = await out.embedFont(await req.arrayBuffer(), { subset: true });
      fonts.set(script, type);
    }
    return type;
  }
  for (let i = 0; i < book.pages.length; i++) {
    signal.throwIfAborted();
    const source = book.pdf;
    if (source && !text[i]?.trim()) continue;
    report('Preparing searchable page ' + (i + 1) + ' of ' + book.pages.length);
    if (!source) {
      const canvas = await raster(book, i, signal);
      const jpeg = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(Error())), 'image/jpeg', 0.95),
      );
      canvas.width = 0;
      const image = await out.embedJpg(await jpeg.arrayBuffer()),
        size = image.scale(Math.min(1, 1100 / Math.max(image.width, image.height)));
      out.addPage([size.width, size.height]).drawImage(image, { ...size, x: 0, y: 0 });
    }
    const page = out.getPage(i),
      viewport = source ? (await source.getPage(i + 1)).getViewport({ scale: 1 }) : null;
    const width = viewport?.width ?? page.getWidth(),
      height = viewport?.height ?? page.getHeight();
    const lines = text[i]?.split(/\r?\n/) ?? [],
      area = boxes[i] ?? [];
    for (const [n, value] of lines.entries()) {
      const line = value.trim().replace(/[\u0000-\u001f]/g, ' ');
      if (!line) continue;
      const box = area[n] ?? { x: 0.05, y: 0.04 + (0.92 * n) / lines.length, w: 0.9, h: 0.8 / lines.length };
      const runs: { s: string; script: string }[] = [];
      for (const character of line) {
        const script = scripts.find(([p]) => p.test(character))?.[1] ?? '';
        if (runs.length && runs[runs.length - 1].script === script) runs[runs.length - 1].s += character;
        else runs.push({ s: character, script });
      }
      const parts = await Promise.all(runs.map(async (r) => ({ ...r, font: await font(r.script) })));
      const unit = parts.reduce((sum, r) => sum + r.font.widthOfTextAtSize(r.s, 1), 0);
      const angle = box.angle ?? 0;
      const thickness = angle ? box.w * width : box.h * height;
      const extent = angle ? box.h * height : box.w * width;
      const size = Math.min(Math.max(1, thickness * 1.15), extent / Math.max(0.1, unit));
      let left = box.x * width;
      let base = (box.y + 0.9 * box.h) * height;
      if (angle) {
        left += (angle === 90 ? 0.9 : 0.1) * thickness;
        base = (box.y + (angle === 90 ? box.h : 0)) * height;
      }
      for (const part of parts) {
        const [x, y] = viewport ? viewport.convertToPdfPoint(left, base) : [left, height - base];
        page.drawText(part.s, {
          x,
          y,
          font: part.font,
          size,
          opacity: 0,
          rotate: degrees((viewport?.rotation ?? 0) + angle),
        });
        const advance = part.font.widthOfTextAtSize(part.s, size);
        if (angle) base += angle === 90 ? -advance : advance;
        else left += advance;
      }
    }
  }
  signal.throwIfAborted();
  const bytes = await out.save();
  signal.throwIfAborted();
  download(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), 'searchable.pdf');
}
