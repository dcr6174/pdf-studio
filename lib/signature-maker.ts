/** Signature generator geometry: find the ink, then size the exported image in
 * real millimetres at a print resolution. The drawing itself happens on a
 * canvas; everything here is arithmetic so it can be checked without a browser. */

export type Bounds = {x: number; y: number; width: number; height: number};

/** The tightest box around every pixel that carries ink. Returns undefined for a
 * blank canvas, which is the case that must not export an empty file. */
export function inkBounds(alpha: Uint8ClampedArray | Uint8Array, width: number, height: number, threshold = 16): Bounds | undefined {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) throw new Error('The canvas has no size.');
  if (alpha.length < width * height) throw new Error('The canvas pixels do not match its size.');
  let left = width;
  let right = -1;
  let top = height;
  let bottom = -1;
  for (let y = 0; y < height; y += 1) {
    const row = y * width;
    for (let x = 0; x < width; x += 1) {
      if (alpha[row + x] <= threshold) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  if (right < 0 || bottom < 0) return undefined;
  return {x: left, y: top, width: right - left + 1, height: bottom - top + 1};
}

/** Pixels needed for a signature that is `widthMm` wide when printed at `dpi`,
 * keeping the shape of the ink and padding it so the stroke is not clipped. */
export function exportSize(bounds: Bounds, widthMm: number, dpi = 300, padding = 0.06): {width: number; height: number; mm: {width: number; height: number}} {
  if (!(widthMm > 0)) throw new Error('Choose a signature width in millimetres.');
  if (!(dpi > 0)) throw new Error('Choose a resolution.');
  if (!(bounds.width > 0) || !(bounds.height > 0)) throw new Error('There is no signature to size.');
  const pad = padding > 0 ? Math.max(1, Math.round(Math.min(bounds.width, bounds.height) * padding)) : 0;
  const width = Math.max(1, Math.round((widthMm / 25.4) * dpi));
  const aspect = (bounds.height + pad * 2) / (bounds.width + pad * 2);
  const height = Math.max(1, Math.round(width * aspect));
  return {width, height, mm: {width: widthMm, height: Math.round(((height / dpi) * 25.4) * 10) / 10}};
}

/** The source rectangle to copy, with the padding already added and clamped to
 * the canvas so a signature drawn at the very edge still exports whole. */
export function sourceBox(bounds: Bounds, canvasWidth: number, canvasHeight: number, padding = 0.06): Bounds {
  const pad = padding > 0 ? Math.max(1, Math.round(Math.min(bounds.width, bounds.height) * padding)) : 0;
  const x = Math.max(0, bounds.x - pad);
  const y = Math.max(0, bounds.y - pad);
  const width = Math.min(canvasWidth - x, bounds.width + pad * 2);
  const height = Math.min(canvasHeight - y, bounds.height + pad * 2);
  return {x, y, width, height};
}
