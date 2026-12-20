/** Printable paper: the geometry of a page of ruled, dotted or stave paper as
 * plain shapes in PDF points, drawn once for the PDF and once for the preview.
 * Every pattern is vector and every measurement is in millimetres, so a printed
 * sheet measures what it says it measures. */
import {PDFDocument, StandardFonts, rgb} from 'pdf-lib';
import {SHEETS, mm, type SheetId} from './poster-tiling';

export type PaperId = 'grid' | 'dots' | 'hex' | 'isometric' | 'cornell' | 'music';

export type Shape =
  | {kind: 'line'; x1: number; y1: number; x2: number; y2: number; weight: number}
  | {kind: 'dot'; x: number; y: number; r: number}
  | {kind: 'poly'; points: [number, number][]; weight: number}
  | {kind: 'label'; x: number; y: number; size: number; text: string};

export const PAPERS: {id: PaperId; label: string; note: string}[] = [
  {id: 'grid', label: 'Graph', note: '5 mm squares, heavier every 25 mm.'},
  {id: 'dots', label: 'Dot grid', note: '5 mm dots, no lines to fight your writing.'},
  {id: 'hex', label: 'Hex', note: '6 mm hexagons for maps, molecules and game boards.'},
  {id: 'isometric', label: 'Isometric', note: 'Triangles at 60° for 3D sketches.'},
  {id: 'cornell', label: 'Cornell notes', note: 'Cue column, notes column and a summary band.'},
  {id: 'music', label: 'Music staves', note: 'Twelve staves of five lines, 1.8 mm apart.'}
];

/** A printed page needs an unprintable edge left alone. */
export const MARGIN = mm(12);
const THIN = 0.4;
const THICK = 0.9;
const STEP = mm(5);

const range = (from: number, to: number, step: number) => {
  const values: number[] = [];
  for (let value = from; value <= to + 0.001; value += step) values.push(value);
  return values;
};

/** Clip a line to a box, so a diagonal family stops at the margin instead of
 * running off the sheet. */
function clip(x1: number, y1: number, x2: number, y2: number, box: {left: number; right: number; bottom: number; top: number}) {
  let t0 = 0;
  let t1 = 1;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const edges: [number, number][] = [
    [-dx, x1 - box.left],
    [dx, box.right - x1],
    [-dy, y1 - box.bottom],
    [dy, box.top - y1]
  ];
  for (const [p, q] of edges) {
    if (p === 0) {
      if (q < 0) return undefined;
      continue;
    }
    const r = q / p;
    if (p < 0) {
      if (r > t1) return undefined;
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return undefined;
      if (r < t1) t1 = r;
    }
  }
  return {x1: x1 + t0 * dx, y1: y1 + t0 * dy, x2: x1 + t1 * dx, y2: y1 + t1 * dy};
}

export function paperShapes(paper: PaperId, sheet: SheetId): Shape[] {
  const {width, height} = SHEETS[sheet];
  const left = MARGIN;
  const right = width - MARGIN;
  const bottom = MARGIN;
  const top = height - MARGIN;
  const box = {left, right, bottom, top};
  const shapes: Shape[] = [];
  const line = (x1: number, y1: number, x2: number, y2: number, weight = THIN) => shapes.push({kind: 'line', x1, y1, x2, y2, weight});

  if (paper === 'grid') {
    for (const [index, x] of range(left, right, STEP).entries()) line(x, bottom, x, top, index % 5 === 0 ? THICK : THIN);
    for (const [index, y] of range(bottom, top, STEP).entries()) line(left, y, right, y, index % 5 === 0 ? THICK : THIN);
    return shapes;
  }

  if (paper === 'dots') {
    for (const y of range(bottom, top, STEP)) for (const x of range(left, right, STEP)) shapes.push({kind: 'dot', x, y, r: 0.45});
    return shapes;
  }

  if (paper === 'hex') {
    const side = mm(6);
    const stepX = side * Math.sqrt(3);
    const stepY = side * 1.5;
    for (const [row, y] of range(bottom + side, top - side, stepY).entries()) {
      for (const x of range(left + side, right - side, stepX)) {
        const cx = row % 2 ? x + stepX / 2 : x;
        if (cx + side > right) continue;
        const points: [number, number][] = [];
        for (let corner = 0; corner < 6; corner += 1) {
          const angle = Math.PI / 2 + (corner * Math.PI) / 3;
          points.push([cx + side * Math.cos(angle), y + side * Math.sin(angle)]);
        }
        shapes.push({kind: 'poly', points, weight: THIN});
      }
    }
    return shapes;
  }

  if (paper === 'isometric') {
    for (const y of range(bottom, top, STEP)) line(left, y, right, y);
    const slope = Math.tan(Math.PI / 3);
    const offset = STEP / Math.tan(Math.PI / 3);
    for (const x of range(left, right + (top - bottom) / slope, offset)) {
      for (const direction of [1, -1]) {
        const fromY = direction === 1 ? bottom : top;
        const clipped = clip(x, fromY, x + (top - bottom) / slope, fromY + direction * (top - bottom), box);
        if (clipped) line(clipped.x1, clipped.y1, clipped.x2, clipped.y2);
      }
    }
    return shapes;
  }

  if (paper === 'cornell') {
    const cue = left + mm(60);
    const header = top - mm(40);
    const summary = bottom + mm(55);
    line(left, header, right, header, THICK);
    line(cue, summary, cue, top, THICK);
    line(left, summary, right, summary, THICK);
    for (const y of range(summary + mm(7), header - mm(7), mm(7))) {
      line(left, y, right, y);
    }
    shapes.push({kind: 'label', x: left + mm(3), y: header - mm(7), size: 8, text: 'Cue'});
    shapes.push({kind: 'label', x: cue + mm(4), y: header - mm(7), size: 8, text: 'Notes'});
    shapes.push({kind: 'label', x: left + mm(3), y: summary - mm(7), size: 8, text: 'Summary'});
    return shapes;
  }

  if (paper === 'music') {
    const gap = mm(1.8);
    const staff = gap * 4;
    const between = mm(15);
    let y = top - staff;
    let count = 0;
    while (y >= bottom) {
      for (let index = 0; index < 5; index += 1) line(left, y + index * gap, right, y + index * gap);
      count += 1;
      y -= staff + between;
    }
    if (count < 6) throw new Error('This sheet is too short for staves.');
    return shapes;
  }

  throw new Error('Unknown paper type: ' + paper);
}

export type PaperResult = {bytes: Uint8Array; shapes: number};

/** Draw the same shapes into a one-page PDF at the sheet's real size. */
export async function paperPdf(paper: PaperId, sheet: SheetId): Promise<PaperResult> {
  const shapes = paperShapes(paper, sheet);
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([SHEETS[sheet].width, SHEETS[sheet].height]);
  const ink = rgb(0.42, 0.47, 0.56);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  for (const shape of shapes) {
    if (shape.kind === 'line') {
      page.drawLine({start: {x: shape.x1, y: shape.y1}, end: {x: shape.x2, y: shape.y2}, thickness: shape.weight, color: ink});
    } else if (shape.kind === 'dot') {
      page.drawCircle({x: shape.x, y: shape.y, size: shape.r, color: ink});
    } else if (shape.kind === 'poly') {
      const [first, ...rest] = shape.points;
      rest.forEach((point, index) => {
        const previous = index === 0 ? first : rest[index - 1];
        page.drawLine({start: {x: previous[0], y: previous[1]}, end: {x: point[0], y: point[1]}, thickness: shape.weight, color: ink});
      });
      page.drawLine({start: {x: rest[rest.length - 1][0], y: rest[rest.length - 1][1]}, end: {x: first[0], y: first[1]}, thickness: shape.weight, color: ink});
    } else {
      page.drawText(shape.text, {x: shape.x, y: shape.y, size: shape.size, font, color: ink});
    }
  }
  return {bytes: await pdf.save(), shapes: shapes.length};
}
