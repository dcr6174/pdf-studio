// Use a small ink projection to find sideways print and wide column gutters.
// No document pixels leave the browser and the source bitmap is never changed.
export function inspectPrint(source: HTMLCanvasElement) {
  const probe = document.createElement('canvas');
  const factor = Math.min(1, 900 / Math.max(source.width, source.height));
  const w = (probe.width = Math.max(1, Math.round(source.width * factor)));
  const h = (probe.height = Math.max(1, Math.round(source.height * factor)));
  const context = probe.getContext('2d')!;
  context.drawImage(source, 0, 0, w, h);
  const pixels = context.getImageData(0, 0, w, h).data;
  const rows = new Uint32Array(h),
    cols = new Uint32Array(w);
  let left = w,
    right = 0,
    top = h,
    bottom = 0;
  for (let i = 0; i < w * h; i++) {
    const k = 4 * i;
    if (pixels[k] + 2 * pixels[k + 1] + pixels[k + 2] > 680 || pixels[k + 3] < 128) continue;
    const x = i % w,
      y = Math.floor(i / w);
    rows[y]++;
    cols[x]++;
    left = Math.min(x, left);
    right = Math.max(x, right);
    top = Math.min(y, top);
    bottom = Math.max(y, bottom);
  }
  probe.width = probe.height = 0;
  const width = right - left + 1,
    height = bottom - top + 1;
  if (width < 5 || height < 5) return { sideways: false, gutter: 0 };
  const density = (v: Uint32Array) => v.reduce((sum, n) => sum + n * n, 0);
  const sideways = height > width * 3 || (height > width && density(cols) > density(rows) * 1.6);
  let gap = 0,
    gutter = 0;
  if (height > 80 && width > 140) {
    for (let x = left + 1; x < right; x++) {
      if (cols[x]) continue;
      const start = x;
      while (x < right && !cols[x]) x++;
      const mid = (x + start) / 2;
      if (mid > left + width * 0.27 && mid < left + width * 0.73 && x - start > Math.max(gap, width * 0.08)) {
        gap = x - start;
        gutter = mid / w;
      }
    }
  }
  return { sideways, gutter };
}

export function turn(source: HTMLCanvasElement, clockwise: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = source.height;
  canvas.height = source.width;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(clockwise ? canvas.width : 0, clockwise ? 0 : canvas.height);
  ctx.rotate(clockwise ? Math.PI / 2 : -Math.PI / 2);
  ctx.drawImage(source, 0, 0);
  return canvas;
}
