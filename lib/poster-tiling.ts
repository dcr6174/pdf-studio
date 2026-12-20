/** Poster tiling: one oversized page becomes a grid of printer sheets at true
 * size. Every sheet carries the same printable area, crop marks in the margin
 * and a small overlap so neighbouring sheets can be trimmed and joined. */
import {PDFDocument, PDFPage, rgb} from 'pdf-lib';

export type SheetId = 'a4' | 'letter';
export type SheetSize = {width: number; height: number; label: string};

/** PDF points. 1 mm = 72 / 25.4 pt. */
export const SHEETS: Record<SheetId, SheetSize> = {
  a4: {width: 595.276, height: 841.89, label: 'A4'},
  letter: {width: 612, height: 792, label: 'US Letter'},
};

export const mm = (value: number) => (value * 72) / 25.4;

/** Fixed, not configurable: the tool does one job and these are the values a
 * print shop expects. Content fills the sheet so the scale stays exactly 1:1;
 * the overlap is the trim allowance where the sheets join. */
export const MARGIN = 0;
export const OVERLAP = mm(5);
export const CROP_LENGTH = mm(4);
export const CROP_INSET = mm(3);

export type Tile = {
  column: number;
  row: number;
  /** Source window in PDF points, bottom-left origin. */
  x: number;
  y: number;
  width: number;
  height: number;
};

export type TilingPlan = {columns: number; rows: number; tiles: Tile[]; printableWidth: number; printableHeight: number};

/** Work out the sheet grid for a page. Row 0 is the top row, so tiles come out
 * in reading order. */
export function planTiles(pageWidth: number, pageHeight: number, sheet: SheetId): TilingPlan {
  const {width: sheetWidth, height: sheetHeight} = SHEETS[sheet];
  const printableWidth = sheetWidth - MARGIN * 2;
  const printableHeight = sheetHeight - MARGIN * 2;
  if (!(pageWidth > 0) || !(pageHeight > 0)) throw new Error('The page has no size.');
  const columns = Math.max(1, Math.ceil(pageWidth / printableWidth));
  const rows = Math.max(1, Math.ceil(pageHeight / printableHeight));
  const tiles: Tile[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      // Window measured from the page's top-left corner, then converted to PDF
      // points with a bottom-left origin.
      const left = column * printableWidth;
      const top = row * printableHeight;
      const right = Math.min(pageWidth, left + printableWidth);
      const bottom = Math.min(pageHeight, top + printableHeight);
      const x0 = Math.max(0, left - OVERLAP / 2);
      const x1 = Math.min(pageWidth, right + OVERLAP / 2);
      const top0 = Math.max(0, top - OVERLAP / 2);
      const bottom1 = Math.min(pageHeight, bottom + OVERLAP / 2);
      tiles.push({column, row, x: x0, y: pageHeight - bottom1, width: x1 - x0, height: bottom1 - top0});
    }
  }
  return {columns, rows, tiles, printableWidth, printableHeight};
}

/** Corner crop marks, drawn just inside the sheet edge where the overlap sits,
 * so a trim guide is visible without moving the content. */
function cropMarks(page: PDFPage, sheetWidth: number, sheetHeight: number) {
  const top = sheetHeight - CROP_INSET;
  const right = sheetWidth - CROP_INSET;
  const bottom = CROP_INSET;
  const left = CROP_INSET;
  const ink = rgb(0.45, 0.45, 0.45);
  const line = (x1: number, y1: number, x2: number, y2: number) =>
    page.drawLine({start: {x: x1, y: y1}, end: {x: x2, y: y2}, thickness: 0.4, color: ink});
  for (const [x, y, dx, dy] of [
    [left, top, 1, -1],
    [right, top, -1, -1],
    [left, bottom, 1, 1],
    [right, bottom, -1, 1],
  ] as const) {
    line(x, y, x + dx * CROP_LENGTH, y);
    line(x, y, x, y + dy * CROP_LENGTH);
  }
}

export type TiledResult = {bytes: Uint8Array; sheets: number; pages: number; columns: number; rows: number; pageWidth: number; pageHeight: number};

/** Tile every page of the PDF. A one-page poster is the normal case; a
 * multi-page file gets the same treatment page by page, in order. */
export async function tilePdf(bytes: Uint8Array, sheet: SheetId): Promise<TiledResult> {
  const source = await PDFDocument.load(bytes, {updateMetadata: false});
  const output = await PDFDocument.create();
  let sheets = 0;
  let columns = 1;
  let rows = 1;
  let pageWidth = 0;
  let pageHeight = 0;
  for (const page of source.getPages()) {
    const {width, height} = page.getSize();
    if (!pageWidth) {
      pageWidth = width;
      pageHeight = height;
    }
    const plan = planTiles(width, height, sheet);
    columns = plan.columns;
    rows = plan.rows;
    for (const tile of plan.tiles) {
      const embedded = await output.embedPage(page, {
        left: tile.x,
        bottom: tile.y,
        right: tile.x + tile.width,
        top: tile.y + tile.height,
      });
      const target = output.addPage([SHEETS[sheet].width, SHEETS[sheet].height]);
      const y = SHEETS[sheet].height - tile.height;
      target.drawPage(embedded, {x: 0, y, width: tile.width, height: tile.height});
      cropMarks(target, SHEETS[sheet].width, SHEETS[sheet].height);
      sheets += 1;
    }
  }
  return {bytes: await output.save(), sheets, pages: source.getPageCount(), columns, rows, pageWidth, pageHeight};
}
