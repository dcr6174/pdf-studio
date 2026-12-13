import type { Mark, Point } from './model';

// Coordinates are fractions of the original page. One width unit is 1/1000 of the page width.
export function paintStroke(ctx: CanvasRenderingContext2D, mark: Mark) {
  const ink = mark.drawing;
  if (!ink || !ink.points.length) return;
  const { tool, points } = ink;
  const { width: w, height: h } = ctx.canvas;
  const x = (p: Point) => p.x * w,
    y = (p: Point) => p.y * h;
  const start = points[0],
    end = points.at(-1)!;
  const a = x(start),
    b = y(start),
    c = x(end),
    d = y(end);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.fillStyle = ctx.strokeStyle = mark.color;
  const width = Math.max(0.5, (ink.width * w) / 1000);
  ctx.lineWidth = width;
  if (tool === 'Highlighter' || tool === 'Marker') {
    ctx.lineWidth = width * (tool === 'Highlighter' ? 6 : 3);
    ctx.globalAlpha = tool === 'Highlighter' ? 0.33 : 0.72;
    ctx.beginPath();
    ctx.moveTo(a, b);
    for (const p of points) ctx.lineTo(x(p), y(p));
    ctx.stroke();
  } else if (tool === 'Pen' || tool === 'Pencil') {
    if (tool === 'Pencil') ctx.globalAlpha = 0.64;
    for (let i = 0; i < points.length; i++) {
      const prev = points[Math.max(0, i - 1)],
        p = points[i];
      ctx.lineWidth = Math.max(
        0.4,
        width * (0.24 + 0.76 * (p.pressure + prev.pressure)) * (tool === 'Pencil' ? 0.55 : 1),
      );
      ctx.beginPath();
      ctx.moveTo(x(prev), y(prev));
      ctx.lineTo(x(p) + 0.001, y(p));
      ctx.stroke();
    }
  } else if (tool === 'Ellipse') {
    ctx.beginPath();
    ctx.ellipse((a + c) / 2, (b + d) / 2, Math.abs(a - c) / 2, Math.abs(b - d) / 2, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (tool === 'Rectangle') ctx.strokeRect(a, b, c - a, d - b);
  else if (tool === 'Sticky note') {
    const side = w * 0.045;
    ctx.fillStyle = '#ffe777';
    ctx.fillRect(a, b, side, side);
    ctx.lineWidth = side * 0.065;
    ctx.strokeRect(a, b, side, side);
    ctx.fillStyle = '#403012';
    for (let j = 1; j < 4; j++)
      ctx.fillRect(a + side * 0.2, b + side * 0.21 * j, side * (j === 3 ? 0.34 : 0.6), side * 0.07);
  } else {
    ctx.beginPath();
    ctx.moveTo(a, b);
    ctx.lineTo(c, d);
    ctx.stroke();
    if (tool === 'Arrow' || tool === 'Callout') {
      const t = Math.atan2(d - b, c - a),
        size = Math.max(width * 3.2, w * 0.019);
      ctx.beginPath();
      ctx.moveTo(c, d);
      for (const sign of [-1, 1])
        ctx.lineTo(c - size * Math.cos(t + sign * 0.53), d - size * Math.sin(t + sign * 0.53));
      ctx.closePath();
      ctx.fill();
    }
    if (tool === 'Callout' && mark.note) {
      const size = w * 0.024;
      ctx.font = 'bold ' + size + 'px sans-serif';
      const tw = Math.min(ctx.measureText(mark.note).width + w * 0.023, w * 0.62);
      const left = Math.max(0, Math.min(a - tw / 2, w - tw)),
        top = Math.max(0, b - size * 1.55);
      ctx.fillStyle = '#fff7d5';
      ctx.fillRect(left, top, tw, size * 1.55);
      ctx.strokeRect(left, top, tw, size * 1.55);
      ctx.fillStyle = '#231e18';
      ctx.fillText(mark.note, left + w * 0.011, top + size * 1.1, tw - w * 0.022);
    }
  }
  ctx.restore();
}

export function eraseHit(ctx: CanvasRenderingContext2D, mark: Mark, p: Point) {
  const { width: w, height: h } = ctx.canvas;
  ctx.clearRect(0, 0, w, h);
  paintStroke(ctx, mark);
  const r = Math.max(4, Math.round(w * 0.014));
  return ctx
    .getImageData(Math.round(p.x * w) - r, Math.round(p.y * h) - r, r * 2, r * 2)
    .data.some((v, i) => i % 4 === 3 && v > 0);
}
