import {PDFDocument, rgb, type PDFFont} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import {fittedRentalImage, validateRentalReport, type ReportRow} from './rental-condition-report.ts';

function lines(input: string, font: PDFFont, size: number, width: number) {
  const accepted = new Set(font.getCharacterSet());
  const value = input.replace(/\r\n?/g, '\n').replace(/[\t\p{Zs}]/gu, ' ');
  for (const c of value) {
    if (c !== '\n' && !accepted.has(c.codePointAt(0)!)) throw Error('Some characters are not supported by the PDF font. Edit them and try again.');
  }
  const output: string[] = [];
  for (const raw of value.split('\n')) {
    let line = '';
    for (const word of raw.trim().split(/ +/u)) {
      const candidate = line ? line + ' ' + word : word;
      if (font.widthOfTextAtSize(candidate, size) <= width) { line = candidate; continue; }
      if (line) output.push(line);
      line = '';
      for (const c of word) {
        if (line && font.widthOfTextAtSize(line + c, size) > width) { output.push(line); line = ''; }
        line += c;
      }
    }
    output.push(line);
  }
  return output;
}

export async function makeRentalPdf(title: string, records: readonly ReportRow[], fontBytes: ArrayBuffer | Uint8Array) {
  const rows = validateRentalReport(title, records);
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const font = await doc.embedFont(fontBytes, {subset: true});
  const ink = rgb(.12, .16, .22), muted = rgb(.32, .39, .46), panel = rgb(.93, .95, .98), accent = rgb(.28, .22, .55);
  doc.setTitle('Rental condition report');
  doc.setCreator('PDF Studio');
  for (const [i, row] of rows.entries()) {
    const page = doc.addPage([595, 842]);
    const drawLines = (value: string, size: number, x: number, y: number, w: number, paint = ink) => {
      const wrapped = lines(value, font, size, w);
      for (const [index, line] of wrapped.entries()) if (line) page.drawText(line, {font, size, x, y: y - index * (size + 4), color: paint});
      return y - wrapped.length * (size + 4);
    };
    drawLines('RENTAL CONDITION REPORT', 10, 40, 790, 515, accent);
    const nameY = drawLines(title.trim() || 'Property condition', 23, 40, 757, 515);
    const locY = drawLines(row.location.trim(), 17, 40, nameY - 8, 515);
    const top = locY - 20;
    for (const [column, stage] of (['before', 'after'] as const).entries()) {
      const x = 40 + column * 263, w = 252, h = 284;
      const label = stage === 'before' ? 'MOVE-IN' : 'MOVE-OUT';
      drawLines(label, 11, x, top, w, accent);
      const y = top - h - 18;
      page.drawRectangle({x, y, width: w, height: h, color: panel});
      const photo = row[stage];
      if (photo) {
        const pic = await doc.embedJpg(await photo.arrayBuffer());
        const fit = fittedRentalImage(pic.width, pic.height, w - 12, h - 12);
        page.drawImage(pic, {x: x + (w - fit.width) / 2, y: y + (h - fit.height) / 2, ...fit});
      } else {
        drawLines('No photo added', 12, x + 14, y + h / 2, w - 28, muted);
      }
    }
    const bottom = top - 343;
    drawLines('CONDITION NOTES', 10, 40, bottom, 515, accent);
    const noteEnd = drawLines(row.note.trim() || 'No note added.', 12, 40, bottom - 23, 515);
    if (noteEnd < 88) throw Error('Use fewer line breaks in the condition note.');
    drawLines('Photos and notes as supplied; the report does not verify dates or condition.', 9, 40, 70, 515, muted);
    drawLines('Location ' + (i + 1) + ' of ' + rows.length, 10, 40, 45, 515, muted);
  }
  return doc.save();
}
