import type { TextObject } from './online-text-engine';

export type FrameOptions = {
  dx?: number;
  dy?: number;
  width?: number;
  align?: 'left' | 'center' | 'right';
  underline?: boolean;
};
type PagePixels = {
  width: number;
  height: number;
  rgba: Uint8ClampedArray;
  objects: TextObject[];
  rotation: number;
  pageWidth: number;
  pageHeight: number;
};

// Work in PDF points, independent of zoom. Scan the rendered page as well as
// text bounds so that rules, pictures and outlined letters stop expansion.
export function planTextFrame(view: PagePixels, rows: TextObject[], options: FrameOptions, wrap: boolean, expandLine = false) {
  if (view.rotation || !rows.every((o) => o.layout && !o.clipped)) return;
  const { pageWidth: pw, pageHeight: ph, width: w, height: h, rgba } = view;
  const sx = w / pw,
    sy = h / ph;
  const x0 = Math.min(...rows.map((o) => o.layout!.left));
  const x1 = Math.max(...rows.map((o) => o.layout!.right));
  const y0 = ph - Math.max(...rows.map((o) => o.layout!.top));
  const y1 = ph - Math.min(...rows.map((o) => o.layout!.bottom));
  // Don't convert coordinates of pages with offset crop boxes or transforms.
  if (
    Math.abs(x0 - Math.min(...rows.map((o) => o.left)) * pw) > 4 ||
    Math.abs(y0 - Math.min(...rows.map((o) => o.top)) * ph) > 2
  )
    return;
  const dx = options.dx ?? 0,
    dy = options.dy ?? 0;
  const x = x0 + dx,
    y = y0 + dy,
    bottom = y1 + dy;
  const initial = x1 - x0;
  if (
    ![x, y, options.width ?? initial].every(Number.isFinite) ||
    x < 0 ||
    y < 0 ||
    bottom > ph ||
    (options.width ?? initial) <= 0
  )
    throw new Error('Keep the text box inside the page.');
  const ids = new Set(rows.map((o) => o.index));
  const others = view.objects.filter((o) => !ids.has(o.index));
  const ink = (i: number, j: number) => {
    const p = (j * w + i) * 4;
    return rgba[p] < 248 || rgba[p + 1] < 248 || rgba[p + 2] < 248;
  };
  const original = (i: number, j: number) =>
    i >= Math.floor(x0 * sx) - 1 &&
    i <= Math.ceil(x1 * sx) + 1 &&
    j >= Math.floor(y0 * sy) - 1 &&
    j <= Math.ceil(y1 * sy) + 1;
  const narrow = Math.max(0.5, initial);
  // Preserve the original column width for paragraphs. A line may use blank
  // space to its right, but never take space occupied by a neighbouring cell.
  let limit = pw - 6;
  for (const o of others) {
    if ((o.top + o.height) * ph <= y - 1 || o.top * ph >= bottom + 1) continue;
    if (o.left * pw >= x + 0.5) {
      // Leave a gutter wider than horizontalRow's word-joining threshold.
      // Otherwise the next click can combine two independent cells.
      const gutter = !dx && !dy && options.width === undefined && o.layout && (!options.align || options.align === 'left')
        ? 2 + 1.8 * Math.max(o.layout.height, ...rows.map(r => r.layout!.height))
        : 2;
      limit = Math.min(limit, o.left * pw - gutter);
    }
    else if ((dx || dy) && (o.left + o.width) * pw > x + 0.5)
      throw new Error('This position overlaps other text. Move the box to clear space.');
  }
  const moved = !!(dx || dy);
  const start = moved ? x : x1 + 1.5;
  horizontal: for (let i = Math.max(0, Math.floor(start * sx)); i < limit * sx; i++) {
    for (
      let j = Math.max(0, Math.floor((y - 0.7) * sy));
      j < Math.min(h, Math.ceil((bottom + 1) * sy));
      j++
    ) {
      if (!original(i, j) && ink(i, j)) {
        limit = Math.min(limit, i / sx - 2);
        break horizontal;
      }
    }
  }
  const capacity = Math.max(moved ? 0 : narrow, limit - x);
  const auto = (wrap && !expandLine) || (options.align && options.align !== 'left') ? narrow : capacity;
  const width = options.width ?? auto;
  if (width > capacity + 0.35 || width < 0.5 || x + width > pw + 0.5)
    throw new Error('This box overlaps nearby content or the page edge. Move it or reduce its width.');
  let floor = Math.max(bottom, ph - 5);
  if (wrap) {
    for (const o of others) {
      if (o.top * ph >= bottom - 0.2 && o.left * pw < x + width && (o.left + o.width) * pw > x)
        floor = Math.min(floor, o.top * ph - 1);
    }
    vertical: for (let j = Math.ceil((bottom + 1) * sy); j < floor * sy; j++) {
      for (let i = Math.max(0, Math.floor(x * sx)); i < Math.min(w, Math.ceil((x + width) * sx)); i++) {
        if (!original(i, j) && ink(i, j)) {
          floor = j / sy - 1;
          break vertical;
        }
      }
    }
  } else floor = bottom;
  const height = Math.max(y1 - y0, floor - y);
  return {
    x,
    y,
    width,
    height,
    originalWidth: initial,
    baseline: ph - y - Math.max(...rows.map((o) => o.layout!.baseline!)) + dy,
    region: { ...rows[0], left: x / pw, top: y / ph, width: width / pw, height: height / ph },
  };
}

export function offsetForAlignment(align: FrameOptions['align'], space: number) {
  return Math.max(0, space) * (align === 'right' ? 1 : align === 'center' ? 0.5 : 0);
}
