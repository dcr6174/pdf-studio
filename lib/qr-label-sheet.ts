import {makeQr, QR_MARGIN, qrPath} from './qr-generate.js';

export const mm = (value: number) => value * 72 / 25.4;
export const qrLabelPapers = {
  a4: {label: 'A4', width: mm(210), height: mm(297)},
  letter: {label: 'US Letter', width: 612, height: 792},
} as const;
export const qrLabelLayouts = {
  'cards': {label: 'Large cards · 2 × 3', cols: 2, rows: 3},
  'labels': {label: 'Standard labels · 3 × 5', cols: 3, rows: 5},
  'mini': {label: 'Small labels · 4 × 6', cols: 4, rows: 6},
} as const;

export const QR_LABEL_MAX = 240;
export const QR_SAMPLE = 'Front desk\thttps://example.com/visitor\nEquipment CAM-02\tCAM-02\nWorkshop bench\tBENCH-03';
export type QrLabelOptions = {
  paper: keyof typeof qrLabelPapers;
  layout: keyof typeof qrLabelLayouts;
  copies: number;
};
export type QrLabel = {caption: string; grid: boolean[][]};

const cut = (value: string, limit: number) => [...value].slice(0, limit).join('');

export function qrLabelGeometry(options: QrLabelOptions) {
  const {width, height} = qrLabelPapers[options.paper];
  const {cols, rows} = qrLabelLayouts[options.layout];
  const margin = mm(12), gap = mm(3);
  const labelWidth = (width - 2 * margin - (cols - 1) * gap) / cols;
  const labelHeight = (height - 2 * margin - (rows - 1) * gap) / rows;
  const codeSize = Math.min(labelWidth - 12, labelHeight - 26);
  const perPage = cols * rows;
  return {
    width, height, labelWidth, labelHeight, codeSize, perPage,
    position(index: number) {
      return {
        x: margin + (index % cols) * (labelWidth + gap),
        y: margin + Math.floor(index / cols) * (labelHeight + gap),
      };
    },
  };
}

export function makeQrLabelSheet(input: string, options: QrLabelOptions) {
  if (input.length > 65_536) throw Error('Use up to 65,536 characters per sheet.');
  if (!Number.isInteger(options.copies) || options.copies < 1 || options.copies > 60) {
    throw Error('Enter 1 to 60 copies per code.');
  }
  const lines = input.split(/\r\n|\r|\n/).map((line, index) => ({line, number: index + 1}))
    .filter(({line}) => line.trim());
  if (!lines.length) throw Error('Enter at least one link or text value.');
  if (lines.length * options.copies > QR_LABEL_MAX) throw Error('Use 240 labels or fewer per PDF, including copies.');
  const geometry = qrLabelGeometry(options);
  const codes = lines.map(({line, number}) => {
    const separator = line.indexOf('\t');
    const payload = (separator < 0 ? line : line.slice(separator + 1)).trim();
    const caption = separator < 0 ? 'Code ' + (number) : cut(line.slice(0, separator).trim(), 80) || 'Code ' + number;
    if (/[\u0000-\u001F\u007F]/.test(payload)) throw Error('Line ' + number + ': remove extra tabs or control characters.');
    let grid: boolean[][];
    try {grid = makeQr(payload);} catch {
      throw Error('Line ' + number + ': enter a nonempty value up to 420 UTF-8 bytes.');
    }
    if (geometry.codeSize / (grid.length + 2 * QR_MARGIN) < mm(0.40)) {
      throw Error('Line ' + number + ': choose a larger label layout or shorten the value to keep the code readable.');
    }
    return {caption: caption.replace(/[\u0000-\u001F\u007F]/g, ''), grid};
  });
  const labels = codes.flatMap(code => Array.from<QrLabel>({length: options.copies}).fill(code));
  const pages = [];
  for (let i = 0; i < labels.length; i += geometry.perPage) pages.push(labels.slice(i, i + geometry.perPage));
  return {geometry, pages, count: labels.length};
}
export type QrSheet = ReturnType<typeof makeQrLabelSheet>;

export function qrLabelCaption(value: string) {
  return value.replace(/[^\u0020-\u007E\u00A0-\u00FF]/gu, '?');
}

export async function exportQrLabelSheet(sheet: QrSheet) {
  const {PDFDocument, StandardFonts, rgb} = await import('pdf-lib');
  const document = await PDFDocument.create();
  document.setTitle('QR Label Sheet');
  const font = await document.embedFont(StandardFonts.Helvetica);
  const {geometry} = sheet;
  const ink = rgb(0, 0, 0);
  for (const labels of sheet.pages) {
    const page = document.addPage([geometry.width, geometry.height]);
    labels.forEach(({caption, grid}, index) => {
      const {x, y} = geometry.position(index);
      page.drawRectangle({x, y: geometry.height - y - geometry.labelHeight, width: geometry.labelWidth,
        height: geometry.labelHeight, borderColor: rgb(.54, .54, .54), borderWidth: .45});
      page.drawSvgPath(qrPath(grid), {
        x: x + (geometry.labelWidth - geometry.codeSize) / 2,
        y: geometry.height - y - (geometry.labelHeight - geometry.codeSize - 12) / 2,
        scale: geometry.codeSize / (grid.length + 2 * QR_MARGIN), color: ink,
      });
      const size = 8;
      const fitted = qrLabelCaption(caption);
      let label = fitted;
      while (label.length > 1 && font.widthOfTextAtSize(label, size) > geometry.labelWidth - 12) {
        const shorter = label.endsWith('…') ? label.slice(0, -2) : label.slice(0, -1);
        label = shorter + '…';
      }
      page.drawText(label, {x: x + (geometry.labelWidth - font.widthOfTextAtSize(label, size)) / 2,
        y: geometry.height - y - geometry.labelHeight + 7, size, font, color: ink});
    });
  }
  return document.save();
}
