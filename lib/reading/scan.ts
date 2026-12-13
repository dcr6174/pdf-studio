import { warpScan, type Point } from '../scan-perspective';
function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}
const light = (a: Uint8ClampedArray, i: number) => (a[i] * 3 + a[i + 1] * 6 + a[i + 2]) / 10;
function thumbnail(source: HTMLCanvasElement, edge: number) {
  const scale = Math.min(1, edge / Math.max(source.width, source.height));
  const c = canvas(source.width * scale, source.height * scale);
  const ctx = c.getContext('2d')!;
  ctx.drawImage(source, 0, 0, c.width, c.height);
  return ctx.getImageData(0, 0, c.width, c.height);
}
// Estimate a bright sheet against a darker surface. Reject small, full-frame
// or non-convex guesses instead of silently cutting off text.
export function paperCorners({ data, width: w, height: h }: ImageData): Point[] | undefined {
  const border: number[] = [];
  let brightest = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const value = light(data, 4 * (y * w + x));
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) border.push(value);
      brightest = Math.max(brightest, value);
    }
  const background = border.sort((a, b) => a - b)[Math.floor(border.length / 2)];
  if (brightest - background < 48) return;
  const threshold = background + (brightest - background) * 0.53;
  const best = [Infinity, Infinity, Infinity, Infinity],
    corners: Point[] = [];
  let area = 0;
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = (y * w + x) * 4;
      if (
        light(data, i) < threshold ||
        light(data, i - 4) < threshold ||
        light(data, i + 4) < threshold ||
        light(data, i + w * 4) < threshold ||
        light(data, i - w * 4) < threshold
      )
        continue;
      area++;
      const a = x / w,
        b = y / h;
      [a + b, b - a, -a - b, a - b].forEach((v, k) => {
        if (v < best[k]) {
          best[k] = v;
          corners[k] = { x: a, y: b };
        }
      });
    }
  if (area < 0.2 * w * h || area > 0.96 * w * h || corners.length !== 4) return;
  for (let i = 0; i < 4; i++) {
    const a = corners[i],
      b = corners[(i + 1) % 4],
      c = corners[(i + 2) % 4];
    if ((b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x) < 0.15) return;
  }
  return corners.map((p) => ({
    x: Math.max(0, Math.min(1, (p.x - 0.5) * 1.025 + 0.5)),
    y: Math.max(0, Math.min(1, (p.y - 0.5) * 1.025 + 0.5)),
  }));
}
// Score text-line projections at small angles to avoid rotating pages on weak evidence.
function skew(source: HTMLCanvasElement) {
  const { data, width, height } = thumbnail(source, 580);
  const points: number[] = [];
  for (let y = 5; y < height - 5; y++)
    for (let x = 5; x < width - 5; x++) {
      const i = (y * width + x) * 4;
      if (light(data, i) < 124 && light(data, i - 4 * width) > 160) points.push(x, y);
    }
  if (points.length < 250 || points.length > 55000) return 0;
  let best = 0,
    angle = 0,
    straight = 0;
  for (let k = -32; k <= 32; k++) {
    const slope = Math.tan((k * Math.PI) / 720),
      bins = new Uint32Array(height + 180);
    for (let i = 0; i < points.length; i += 2) bins[Math.round(points[i + 1] - points[i] * slope) + 90]++;
    const score = bins.reduce((n, v) => n + v * v, 0);
    if (!k) straight = score;
    if (score > best) {
      best = score;
      angle = (k * Math.PI) / 720;
    }
  }
  return best > straight * 1.15 ? -angle : 0;
}
export function cleanLight(c: HTMLCanvasElement) {
  const { width: w, height: h } = c,
    ctx = c.getContext('2d')!;
  const tiny = thumbnail(c, 40),
    illumination = canvas(w, h);
  const proxy = canvas(tiny.width, tiny.height);
  proxy.getContext('2d')!.putImageData(tiny, 0, 0);
  const blur = illumination.getContext('2d')!;
  blur.drawImage(proxy, 0, 0, w, h);
  const bg = blur.getImageData(0, 0, w, h).data,
    pixels = ctx.getImageData(0, 0, w, h),
    a = pixels.data;
  for (let i = 0; i < a.length; i += 4) {
    const v = Math.min(255, Math.max(0, (light(a, i) / Math.max(75, light(bg, i)) - 0.12) * 310));
    a[i] = a[i + 1] = a[i + 2] = v;
  }
  ctx.putImageData(pixels, 0, 0);
  illumination.width = 0;
}
export type Photo = { blob: Blob; width: number; height: number; cropped: boolean; angle: number };
export async function processPhoto(
  file: File,
  edges: boolean,
  straighten: boolean,
  clean: boolean,
  turn: number,
  signal: AbortSignal,
): Promise<Photo> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 30 * 1024 * 1024)
    throw Error('Choose a JPG, PNG or WebP up to 30 MB.');
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 2304 / Math.max(img.width, img.height));
  let c = canvas((turn % 2 ? img.height : img.width) * scale, (turn % 2 ? img.width : img.height) * scale);
  let ctx = c.getContext('2d')!;
  ctx.translate(c.width / 2, c.height / 2);
  ctx.rotate((turn * Math.PI) / 2);
  ctx.fillStyle = '#fff';
  ctx.fillRect((-img.width * scale) / 2, (-img.height * scale) / 2, img.width * scale, img.height * scale);
  ctx.drawImage(
    img,
    (-img.width * scale) / 2,
    (-img.height * scale) / 2,
    img.width * scale,
    img.height * scale,
  );
  img.close();
  const corners = edges && paperCorners(thumbnail(c, 420));
  if (corners) {
    const src = corners.map(({ x, y }) => ({ x: x * (c.width - 1), y: y * (c.height - 1) }));
    const dist = (i: number, j: number) => Math.hypot(src[i].x - src[j].x, src[i].y - src[j].y);
    const out = canvas(Math.max(dist(0, 1), dist(3, 2)), Math.max(dist(0, 3), dist(1, 2)));
    out
      .getContext('2d')!
      .putImageData(
        await warpScan(ctx.getImageData(0, 0, c.width, c.height), src, out.width, out.height, signal),
        0,
        0,
      );
    c.width = 0;
    c = out;
  }
  signal.throwIfAborted();
  const angle = straighten ? skew(c) : 0;
  if (angle) {
    const cs = Math.abs(Math.cos(angle)),
      sn = Math.abs(Math.sin(angle));
    const out = canvas(c.width * cs + c.height * sn, c.height * cs + c.width * sn);
    ctx = out.getContext('2d')!;
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.translate(out.width / 2, out.height / 2);
    ctx.rotate(angle);
    ctx.drawImage(c, -c.width / 2, -c.height / 2);
    c.width = 0;
    c = out;
  }
  if (clean) cleanLight(c);
  const blob = await new Promise<Blob>((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(Error('Could not prepare image.'))), 'image/jpeg', 0.93),
  );
  const result = {
    blob,
    width: c.width,
    height: c.height,
    cropped: !!corners,
    angle: Math.round((angle * 1800) / Math.PI) / 10,
  };
  c.width = 0;
  return result;
}
export async function scanFile(photos: Photo[]) {
  const { PDFDocument } = await import('pdf-lib'),
    out = await PDFDocument.create();
  for (const photo of photos) {
    const image = await out.embedJpg(await photo.blob.arrayBuffer()),
      scale = Math.min(1, 1000 / Math.max(image.width, image.height));
    const size = image.scale(scale);
    out.addPage([size.width, size.height]).drawImage(image, { ...size, x: 0, y: 0 });
  }
  return new File([new Uint8Array(await out.save())], 'pdf-studio-scan.pdf', { type: 'application/pdf' });
}
