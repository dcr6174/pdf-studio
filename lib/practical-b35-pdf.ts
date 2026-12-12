import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

import { phraseBoard } from "./practical-b35.ts";

export async function phraseBoardPdf(phrases: string[], columns: number, landscape: boolean) {
  phrases = phraseBoard(phrases.join("\n"));
  if (![2, 3].includes(columns)) throw new Error("Choose two or three columns.");
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.HelveticaBold);
  const page = pdf.addPage(landscape ? [792, 612] : [595.28, 841.89]);
  const {width, height} = page.getSize();
  const margin = landscape ? 36 : 42, gap = 12;
  const tileWidth = (width - 2 * margin - (columns - 1) * gap) / columns;
  const rows = Math.ceil(phrases.length / columns);
  const tileHeight = Math.min(100, (height - 2 * margin - (rows - 1) * gap) / rows);
  phrases.forEach((value, i) => {
    let measure: number;
    try { measure = font.widthOfTextAtSize(value, 1); }
    catch { throw new Error("Some characters aren’t supported in this PDF font. You can still use the on-screen board."); }
    const size = Math.min(28, (tileWidth - 20) / measure);
    if (size < 9) throw new Error("Shorten a phrase or use two columns for a readable printout.");
    const x = margin + i % columns * (tileWidth + gap);
    const y = height - margin - (Math.floor(i / columns) + 1) * tileHeight - Math.floor(i / columns) * gap;
    page.drawRectangle({x, y, width: tileWidth, height: tileHeight, borderWidth: 1.5, borderColor: rgb(.15,.2,.3)});
    page.drawText(value, {x: x + (tileWidth - measure * size) / 2, y: y + (tileHeight - size) / 2 + size * .12, size, font, color: rgb(.09,.12,.2)});
  });
  return pdf.save();
}
