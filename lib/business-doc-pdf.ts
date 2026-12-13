import {PDFDocument, rgb, type PDFFont, type PDFPage, type RGB} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import {toneColors, type BusinessDoc, type DocBlock, type DocColumn, type DocRow, type DocTone} from './business-doc.ts';

/** A4 in points, drawn downwards from the top edge. */
const W = 595;
const H = 842;
const M = 40;
const CW = W - M * 2;
const BOTTOM = 780;

type Weight = 'regular' | 'bold' | 'italic';

export type DocFontBytes = {regular: Uint8Array; bold: Uint8Array; italic: Uint8Array; extra?: Uint8Array[]};

const hex = (value: string) => rgb(parseInt(value.slice(1, 3), 16) / 255, parseInt(value.slice(3, 5), 16) / 255, parseInt(value.slice(5, 7), 16) / 255);
const ink = rgb(0.09, 0.11, 0.16);
const muted = rgb(0.35, 0.38, 0.45);
const hairline = rgb(0.87, 0.88, 0.92);
const white = rgb(1, 1, 1);

/** Mix a colour towards white; used for the tinted panels and table heads. */
function wash(color: RGB, amount: number) {
  return rgb(color.red + (1 - color.red) * amount, color.green + (1 - color.green) * amount, color.blue + (1 - color.blue) * amount);
}

export async function businessDocPDF(doc: BusinessDoc, design: {ink: string; logo?: string; initials?: boolean}, bytes: DocFontBytes) {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle(doc.title + ' ' + (doc.meta[0]?.value ?? ''));
  pdf.setCreator('PDF Studio');
  const accent = hex(design.ink);

  const segmenter = new Intl.Segmenter('und', {granularity: 'grapheme'});
  const clusters = (value: string) => Array.from(segmenter.segment(value), part => part.segment);
  const ignored = (value: string) => /[\n\r\t\u200c\u200d\ufe0e\ufe0f]/u.test(value);

  const embedded: {font: PDFFont; coverage: Set<number>}[] = [];
  const base: Record<Weight, number> = {regular: -1, bold: -1, italic: -1};
  for (const [index, weight] of (['regular', 'bold', 'italic'] as const).entries()) {
    const font = await pdf.embedFont(bytes[weight], {subset: true});
    base[weight] = embedded.length;
    embedded.push({font, coverage: new Set(font.getCharacterSet())});
    void index;
  }
  for (const extra of bytes.extra ?? []) {
    const font = await pdf.embedFont(extra, {subset: true});
    embedded.push({font, coverage: new Set(font.getCharacterSet())});
  }
  const covers = (index: number, cluster: string) => [...cluster].every(char => ignored(char) || embedded[index].coverage.has(char.codePointAt(0)!));

  function runs(value: string, weight: Weight): {font: PDFFont; text: string}[] {
    const primary = base[weight];
    if (covers(primary, value)) return [{font: embedded[primary].font, text: value}];
    const parts: {font: PDFFont; text: string}[] = [];
    for (const cluster of clusters(value)) {
      const index = covers(primary, cluster) ? primary : embedded.findIndex((_, i) => covers(i, cluster));
      if (index < 0) throw Error('A character in this document cannot be printed. Check the text and try again.');
      const font = embedded[index].font;
      const last = parts.at(-1);
      if (last?.font === font) last.text += cluster;
      else parts.push({font, text: cluster});
    }
    return parts;
  }
  function measure(value: string, size: number, weight: Weight = 'regular') {
    return runs(value, weight).reduce((sum, run) => sum + run.font.widthOfTextAtSize(run.text, size), 0);
  }
  function wrap(value: string, limit: number, size: number, weight: Weight = 'regular') {
    const lines: string[] = [];
    for (const paragraph of value.replace(/\r\n?/g, '\n').replace(/\t/g, '    ').split('\n')) {
      let line = '';
      for (const token of paragraph.split(/(\s+)/)) {
        if (!token) continue;
        if (measure(line + token, size, weight) <= limit) {
          line += token;
          continue;
        }
        if (line.trim()) lines.push(line.trimEnd());
        line = '';
        if (measure(token, size, weight) <= limit) {
          line = token.trimStart();
          continue;
        }
        for (const cluster of clusters(token)) {
          if (measure(line + cluster, size, weight) > limit) {
            lines.push(line);
            line = '';
          }
          line += cluster;
        }
      }
      lines.push(line.trimEnd());
    }
    return lines;
  }
  function truncate(value: string, limit: number, size: number, weight: Weight = 'regular') {
    if (measure(value, size, weight) <= limit) return value;
    let out = '';
    for (const cluster of clusters(value)) {
      if (measure(out + cluster + '…', size, weight) > limit) break;
      out += cluster;
    }
    return out + '…';
  }

  let page: PDFPage = pdf.addPage([W, H]);
  let y = 0;

  function roundRect(x: number, top: number, w: number, h: number, r: number, color: RGB) {
    const radius = Math.min(r, w / 2, h / 2);
    const path = [
      'M ' + (x + radius) + ' ' + top,
      'L ' + (x + w - radius) + ' ' + top,
      'Q ' + (x + w) + ' ' + top + ' ' + (x + w) + ' ' + (top + radius),
      'L ' + (x + w) + ' ' + (top + h - radius),
      'Q ' + (x + w) + ' ' + (top + h) + ' ' + (x + w - radius) + ' ' + (top + h),
      'L ' + (x + radius) + ' ' + (top + h),
      'Q ' + x + ' ' + (top + h) + ' ' + x + ' ' + (top + h - radius),
      'L ' + x + ' ' + (top + radius),
      'Q ' + x + ' ' + top + ' ' + (x + radius) + ' ' + top,
      'Z',
    ].join(' ');
    page.drawSvgPath(path, {x: 0, y: H, color});
  }
  function outline(x: number, top: number, w: number, h: number, color: RGB, dash: number[]) {
    page.drawRectangle({x, y: H - top - h, width: w, height: h, borderColor: color, borderWidth: 0.8, borderDashArray: dash});
  }
  function text(value: string, x: number, top: number, options: {size?: number; color?: RGB; weight?: Weight; align?: 'left' | 'right' | 'center'} = {}) {
    const size = options.size ?? 9.5;
    const weight = options.weight ?? 'regular';
    const parts = runs(value, weight);
    const width = parts.reduce((sum, run) => sum + run.font.widthOfTextAtSize(run.text, size), 0);
    let cursor = options.align === 'right' ? x - width : options.align === 'center' ? x - width / 2 : x;
    for (const run of parts) {
      page.drawText(run.text, {x: cursor, y: H - top - size * 0.8, size, font: run.font, color: options.color ?? ink});
      cursor += run.font.widthOfTextAtSize(run.text, size);
    }
    return width;
  }
  function rule(x: number, top: number, w: number, color = hairline, thickness = 0.7) {
    page.drawRectangle({x, y: H - top, width: w, height: thickness, color});
  }
  function newPage() {
    page = pdf.addPage([W, H]);
    y = M + 10;
    roundRect(0, 0, W, 5, 0, accent);
  }

  // ---- letterhead -------------------------------------------------------
  const band = 80;
  roundRect(M, M, CW, band, 11, accent);
  if (design.logo) {
    try {
      const image = await pdf.embedPng(design.logo);
      const fit = image.scaleToFit(44, 44);
      page.drawImage(image, {x: M + 14 + (44 - fit.width) / 2, y: H - M - 16 - (44 - fit.height) / 2 - fit.height, width: fit.width, height: fit.height});
    } catch {
      /* a logo that cannot be embedded falls back to the initials tile */
    }
  }
  const showTile = Boolean(design.logo) || design.initials !== false;
  if (!design.logo && showTile) {
    roundRect(M + 14, M + 16, 44, 44, 10, white);
    const initials = (doc.issuer.name || '·').split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0]).join('').toUpperCase() || '·';
    text(initials, M + 36, M + 28, {size: 15, weight: 'bold', color: accent, align: 'center'});
  }
  const issuerLeft = showTile ? M + 70 : M + 16;
  const issuerWidth = CW - (issuerLeft - M) - 190;
  const nameLines = wrap(doc.issuer.name, issuerWidth, 14, 'bold').slice(0, 2);
  nameLines.forEach((line, index) => text(line, issuerLeft, M + 14 + index * 17, {size: 14, weight: 'bold', color: white}));
  const subTop = M + 16 + nameLines.length * 17;
  doc.issuer.lines.slice(0, 3).forEach((line, index) => {
    text(truncate(line, issuerWidth, 8.8), issuerLeft, subTop + index * 12, {size: 8.8, color: rgb(0.93, 0.94, 1)});
  });
  text(doc.title, M + CW - 16, M + 15, {size: 15, weight: 'bold', color: white, align: 'right'});
  let metaTop = M + 34;
  for (const item of doc.meta.slice(0, 4)) {
    const value = truncate(item.value, 150, 8.8, 'bold');
    const valueWidth = text(value, M + CW - 16, metaTop, {size: 8.8, weight: 'bold', color: white, align: 'right'});
    text(item.label, M + CW - 20 - valueWidth, metaTop, {size: 8.2, color: rgb(0.88, 0.89, 1), align: 'right'});
    metaTop += 13;
  }
  y = M + band + 16;

  // ---- blocks -----------------------------------------------------------
  const gap = 12;
  function panelHeight(party: {name: string; lines: string[]}, width: number) {
    const nameLines = wrap(party.name, width - 24, 9.8, 'bold').length;
    const lineLines = party.lines.reduce((sum, line) => sum + wrap(line, width - 24, 8.6).length, 0);
    return 14 + 9 + 6 + nameLines * 12.5 + lineLines * 11.5 + 10;
  }

  function drawBlock(block: DocBlock) {
    if (block.type === 'spacer') {
      y += block.size;
      return;
    }
    if (block.type === 'parties') {
      const count = block.parties.length;
      const gapX = 9;
      const width = (CW - gapX * (count - 1)) / count;
      const height = Math.max(...block.parties.map(party => panelHeight(party, width)));
      if (y + height > BOTTOM) newPage();
      block.parties.forEach((party, index) => {
        const x = M + index * (width + gapX);
        roundRect(x, y, width, height, 9, wash(accent, 0.92));
        if (party.accent) page.drawRectangle({x, y: H - y - height, width: 2.6, height, color: accent});
        text(party.label.toUpperCase(), x + 12, y + 11, {size: 7, weight: 'bold', color: accent});
        let cursor = y + 24;
        for (const line of wrap(party.name, width - 24, 9.8, 'bold')) {
          text(line, x + 12, cursor, {size: 9.8, weight: 'bold'});
          cursor += 12.5;
        }
        for (const line of party.lines) {
          for (const piece of wrap(line, width - 24, 8.6)) {
            text(piece, x + 12, cursor, {size: 8.6, color: muted});
            cursor += 11.5;
          }
        }
      });
      y += height + gap;
      return;
    }
    if (block.type === 'statement') {
      const lines = wrap(block.text, CW, 9.6);
      const height = lines.length * 14;
      if (y + height > BOTTOM) newPage();
      lines.forEach((line, index) => text(line, M, y + index * 14, {size: 9.6}));
      y += height + gap;
      return;
    }
    if (block.type === 'hero') {
      const height = 56;
      if (y + height > BOTTOM) newPage();
      roundRect(M, y, CW, height, 10, wash(accent, 0.92));
      text(block.amount, M + 16, y + 15, {size: 20, weight: 'bold', color: accent});
      const amountWidth = measure(block.amount, 20, 'bold');
      const left = M + 16 + amountWidth + 18;
      text(truncate(block.words, CW - (left - M) - 16, 9.4, 'bold'), left, y + 17, {size: 9.4, weight: 'bold'});
      if (block.caption) text(truncate(block.caption, CW - (left - M) - 16, 9), left, y + 32, {size: 9, color: muted});
      y += height + gap;
      return;
    }
    if (block.type === 'table') {
      drawTable(block.columns, block.rows);
      return;
    }
    if (block.type === 'split') {
      const gapX = 14;
      const width = (CW - gapX) / 2;
      const panelHeightFor = (panel: typeof block.left) => 22 + Math.max(panel.rows.length, 1) * 16 + 26;
      const height = Math.max(panelHeightFor(block.left), panelHeightFor(block.right));
      if (y + height > BOTTOM) newPage();
      drawPanel(block.left, M, width, height);
      drawPanel(block.right, M + width + gapX, width, height);
      y += height + gap;
      return;
    }
    if (block.type === 'totals') {
      const column = 300;
      const x = M + CW - column;
      const rowHeight = 16;
      const height = block.rows.length * rowHeight + 40 + (block.words ? 18 : 0);
      if (y + height > BOTTOM) newPage();
      let cursor = y + 6;
      for (const row of block.rows) {
        text(row.label, x + 10, cursor + 2, {size: 9.2, color: muted});
        text(row.value, M + CW - 10, cursor + 2, {size: 9.2, align: 'right'});
        cursor += rowHeight;
      }
      roundRect(x, cursor + 3, column, 26, 7, accent);
      text(block.grand.label, x + 10, cursor + 10, {size: 10, weight: 'bold', color: white});
      text(block.grand.value, M + CW - 10, cursor + 9, {size: 12, weight: 'bold', color: white, align: 'right'});
      cursor += 33;
      if (block.words) {
        text(block.words, M + CW - 10, cursor, {size: 8.4, weight: 'italic', color: muted, align: 'right'});
        cursor += 16;
      }
      y = cursor + 4;
      return;
    }
    if (block.type === 'stats') {
      const count = block.items.length;
      const gapX = 8;
      const width = (CW - gapX * (count - 1)) / count;
      const height = 44;
      if (y + height > BOTTOM) newPage();
      block.items.forEach((item, index) => {
        const x = M + index * (width + gapX);
        roundRect(x, y, width, height, 8, hex(toneColors[item.tone].ink));
        text(item.label.toUpperCase(), x + 10, y + 9, {size: 6.8, weight: 'bold', color: rgb(0.94, 0.95, 1)});
        text(truncate(item.value, width - 20, 12, 'bold'), x + 10, y + 20, {size: 12, weight: 'bold', color: white});
      });
      y += height + gap;
      return;
    }
    if (block.type === 'note') {
      const lines = wrap(block.text, CW - 24, 8.6);
      const height = lines.length * 12 + 16;
      if (y + height > BOTTOM) newPage();
      roundRect(M, y, CW, height, 8, wash(accent, 0.955));
      outline(M, y, CW, height, wash(accent, 0.62), [3, 2.5]);
      lines.forEach((line, index) => text(line, M + 12, y + 9 + index * 12, {size: 8.6, color: rgb(0.33, 0.35, 0.42)}));
      y += height + gap;
      return;
    }
    if (block.type === 'signatures') {
      const height = 44;
      if (y + height > BOTTOM) newPage();
      const width = 190;
      block.items.forEach((item, index) => {
        const x = block.items.length === 1 ? M + CW - width : index === 0 ? M : M + CW - width;
        rule(x, y + 18, width, rgb(0.55, 0.57, 0.65), 0.8);
        text(item.title, x, y + 23, {size: 9.2, weight: 'bold', color: accent});
        if (item.sub) text(item.sub, x, y + 34, {size: 8.4, color: muted});
        if (item.stamp) {
          outline(x, y - 6, 74, 26, wash(accent, 0.5), [3, 2]);
          text('Revenue', x + 37, y + 0, {size: 7.4, color: muted, align: 'center'});
          text('stamp', x + 37, y + 9, {size: 7.4, color: muted, align: 'center'});
        }
      });
      y += height;
      return;
    }
  }

  function drawPanel(panel: {title: string; rows: {label: string; value: string}[]; total: {label: string; value: string}}, x: number, width: number, height: number) {
    const rowHeight = 16;
    const head = 22;
    const body = height - head - 26;
    roundRect(x, y, width, height, 9, wash(accent, 0.965));
    text(panel.title.toUpperCase(), x + 10, y + 7, {size: 7, weight: 'bold', color: accent});
    text('AMOUNT', x + width - 10, y + 7, {size: 7, weight: 'bold', color: accent, align: 'right'});
    let cursor = y + head;
    for (const row of panel.rows) {
      text(truncate(row.label, width - 90, 8.8), x + 10, cursor + 2, {size: 8.8});
      text(row.value, x + width - 10, cursor + 2, {size: 8.8, align: 'right'});
      cursor += rowHeight;
    }
    cursor = y + head + body + 2;
    rule(x + 6, cursor, width - 12, wash(accent, 0.8), 0.8);
    text(panel.total.label, x + 10, cursor + 5, {size: 9, weight: 'bold'});
    text(panel.total.value, x + width - 10, cursor + 5, {size: 9, weight: 'bold', align: 'right'});
  }

  function drawTable(columns: DocColumn[], rows: DocRow[]) {
    const total = columns.reduce((sum, column) => sum + column.width, 0);
    const widths = columns.map(column => (column.width / total) * CW);
    const offsets = widths.map((_, index) => M + widths.slice(0, index).reduce((sum, width) => sum + width, 0));
    const head = 22;
    const padX = 7;

    function headRow() {
      roundRect(M, y, CW, head, 5, wash(accent, 0.9));
      columns.forEach((column, index) => {
        const right = column.align === 'right';
        text(column.label.toUpperCase(), right ? offsets[index] + widths[index] - padX : offsets[index] + padX, y + 7, {
          size: 7,
          weight: 'bold',
          color: accent,
          align: right ? 'right' : 'left',
        });
      });
      y += head;
    }

    if (y + head + 20 > BOTTOM) newPage();
    headRow();
    rows.forEach((row, rowIndex) => {
      const cells = row.cells.map((cell, index) => {
        const limit = Math.max(12, widths[index] - padX * 2);
        return wrap(cell, limit, 9.2, row.emphasis ? 'bold' : 'regular');
      });
      const height = Math.max(...cells.map(lines => lines.length)) * 12.5 + 13;
      if (y + height > BOTTOM) {
        newPage();
        headRow();
      }
      cells.forEach((lines, index) => {
        const column = columns[index];
        if (row.tag && index === columns.length - 1) return;
        const right = column.align === 'right';
        lines.forEach((line, lineIndex) => {
          text(line, right ? offsets[index] + widths[index] - padX : offsets[index] + padX, y + 7 + lineIndex * 12.5, {
            size: 9.2,
            weight: row.emphasis ? 'bold' : 'regular',
            align: right ? 'right' : 'left',
          });
        });
      });
      if (row.tag) {
        const tag = row.tag.toUpperCase();
        const tagWidth = measure(tag, 6.6, 'bold') + 12;
        const tone = toneColors[row.tagTone ?? 'amber'];
        const columnIndex = columns.length - 1;
        const rightEdge = offsets[columnIndex] + widths[columnIndex] - padX;
        roundRect(rightEdge - tagWidth, y + height / 2 - 7, tagWidth, 14, 7, hex(tone.wash));
        text(tag, rightEdge - tagWidth / 2, y + height / 2 - 4.2, {size: 6.6, weight: 'bold', color: hex(tone.ink), align: 'center'});
      }
      y += height;
      if (rowIndex < rows.length - 1) rule(M, y, CW, hairline, 0.6);
    });
    y += gap;
  }

  for (const block of doc.blocks) {
    if (y > BOTTOM - 20) newPage();
    drawBlock(block);
  }

  // ---- footer -----------------------------------------------------------
  const pages = pdf.getPages();
  const footer = doc.sample ? 'Sample document · every name and number here is made up' : 'Created with PDF Studio · pdf-studio.in';
  pages.forEach((sheet, index) => {
    page = sheet;
    rule(M, H - 52, CW, hairline, 0.6);
    text(footer, M, H - 45, {size: 7.4, color: muted});
    text('Page ' + (index + 1) + ' of ' + pages.length, M + CW, H - 45, {size: 7.4, color: muted, align: 'right'});
  });

  return pdf.save();
}

/** Everything a caller must preload: the three weights plus fallbacks for other scripts. */
export function docFonts(regular: Uint8Array, bold: Uint8Array, italic: Uint8Array, extra: Uint8Array[] = []): DocFontBytes {
  return {regular, bold, italic, extra};
}

export type {DocTone};
