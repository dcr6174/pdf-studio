/**
 * Festive snow layer, drawn on one canvas.
 *
 * Two behaviours:
 *  - Flakes fall, land on whatever has already settled, and build an uneven bank of
 *    drifts along the bottom edge. The bank saturates at a per-column cap, so a tab
 *    left open for an hour looks the same as one open for a minute.
 *  - A tap or click that lands on a flake sets off a short burst and a greeting.
 *
 * The layer never takes a pointer event: the canvas stays pointer-events:none, so a
 * tap always reaches the page. A click listener hit-tests the flakes afterwards and
 * only fires when nothing interactive was under the point.
 *
 * Nothing here loads a dependency, makes a request, or touches the DOM outside the
 * canvas element it is handed.
 */

export type SnowGreeting = 'christmas' | 'newyear';

export const SNOW_GREETING: Record<SnowGreeting, string> = {
  christmas: 'Merry Christmas',
  newyear: 'Happy New Year 2027',
};

export type SnowHandle = {destroy: () => void};

/** Columns across the viewport: the drift keeps the same look at every width. */
const CELLS = 52;
/** Peak of the bank, in px, from the viewport width: 36 at 390, 48 at 1280. */
const CAP_RATIO = 0.0375;
const CAP_MIN = 36;
const CAP_MAX = 48;
/** Height, in px, that one landing adds to its column (and a little to its neighbours). */
const DEPOSIT = 30;
const FLAKE_AREA = 14000;
const FLAKE_MIN = 36;
const FLAKE_MAX = 76;
const MIN_FRAME_MS = 1000 / 30;
const SLUMP_MS = 420;
const HIT_COARSE = 26;
const HIT_FINE = 16;
const BURST_MS = 1900;
const BURST_GAP_MS = 200;
const PIECES = 34;
/** Festive colours taken from the site's own palette, not a rainbow. */
const CONFETTI = ['#c62839', '#e05a66', '#8b7cff', '#6541e8', '#ffdf85', '#fdfdfd'];

type Flake = {x: number; y: number; r: number; vy: number; sway: number; phase: number; alpha: number};
type Piece = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  w: number;
  h: number;
  shape: number;
  colour: string;
};
type Burst = {x: number; y: number; born: number; pieces: Piece[]};

const INTERACTIVE =
  'a,button,input,select,textarea,label,summary,[role="button"],[role="link"],[role="checkbox"],[role="tab"],[contenteditable="true"]';

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function startSnow(canvas: HTMLCanvasElement, greeting: SnowGreeting): SnowHandle {
  const ctx = canvas.getContext('2d');
  if (!ctx) return {destroy() {}};

  const label = SNOW_GREETING[greeting];

  let width = 0;
  let height = 0;
  let cell = 8;
  let cols = 0;
  let capBase = 40;
  let drift = new Float32Array(0);
  let caps = new Float32Array(0);
  const flakes: Flake[] = [];
  let burst: Burst | null = null;
  let raf = 0;
  let lastDraw = 0;
  let lastTime = 0;
  let lastSlump = 0;
  let lastBurstAt = 0;
  let scrolledAt = 0;
  let dead = false;
  let started = false;

  const isDark = () => {
    const root = document.documentElement;
    return root.dataset.theme === 'dark' || root.classList.contains('dark');
  };
  const flakeFill = (dark: boolean, alpha: number) =>
    dark ? `rgba(255,255,255,${alpha})` : `rgba(112,124,158,${alpha * 0.75})`;

  const make = (startOnScreen: boolean): Flake => {
    const r = Math.random() * 1.8 + 0.8;
    return {
      x: Math.random() * width,
      y: startOnScreen ? Math.random() * height : -r * 2,
      r,
      vy: 14 + r * 16 + Math.random() * 10,
      sway: 6 + Math.random() * 14,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.55 + Math.random() * 0.4,
    };
  };

  /** An uneven ceiling per column: a low bank with two or three soft peaks. */
  const buildCaps = () => {
    const p = [Math.random() * 6.283, Math.random() * 6.283, Math.random() * 6.283];
    const next = new Float32Array(cols);
    for (let i = 0; i < cols; i++) {
      const t = cols > 1 ? i / (cols - 1) : 0;
      const v =
        0.58 * Math.sin(t * 6.283 * 1.6 + p[0]) +
        0.28 * Math.sin(t * 6.283 * 3.7 + p[1]) +
        0.14 * Math.sin(t * 6.283 * 7.9 + p[2]);
      const n = Math.min(1, Math.max(0, (v + 1) / 2));
      next[i] = capBase * (0.62 + 0.38 * n);
    }
    caps = next;
  };

  const indexAt = (x: number) => Math.min(cols - 1, Math.max(0, Math.round(x / cell)));
  const topAt = (x: number) => drift[indexAt(x)] || 0;

  /** A flake has landed: raise its column and its neighbours, unless they are full. */
  const deposit = (x: number) => {
    const i = indexAt(x);
    const weights = [0.12, 0.18, 0.4, 0.18, 0.12];
    let placed = false;
    for (let k = -2; k <= 2; k++) {
      const j = i + k;
      if (j < 0 || j >= cols) continue;
      const room = caps[j] - drift[j];
      if (room <= 0) continue;
      drift[j] += Math.min(room, DEPOSIT * weights[k + 2]);
      placed = true;
    }
    if (placed) return;
    // Every column here is full: the snow settles into the nearest drift with room,
    // so the bank stops growing instead of piling up past its cap.
    for (let d = 1; d <= 8 && !placed; d++) {
      for (const j of [i - d, i + d]) {
        if (j < 0 || j >= cols) continue;
        if (drift[j] >= caps[j] - 1) continue;
        drift[j] = Math.min(caps[j], drift[j] + DEPOSIT * 0.5);
        placed = true;
        break;
      }
    }
  };

  /** Let the bank slump a little so it reads as drifts rather than spikes. */
  const slump = () => {
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < cols - 1; i++) {
        const d = drift[i] - drift[i + 1];
        if (Math.abs(d) > 1.2) {
          const move = d * 0.16;
          drift[i] -= move;
          drift[i + 1] += move;
        }
      }
    }
    for (let i = 0; i < cols; i++) if (drift[i] > caps[i]) drift[i] = caps[i];
  };

  const contour = (offset: number) => {
    ctx.beginPath();
    ctx.moveTo(-cell, height + 4);
    const y0 = height - drift[0] + offset;
    ctx.lineTo(-cell, y0);
    for (let i = 0; i < cols - 1; i++) {
      const x0 = i * cell;
      const x1 = (i + 1) * cell;
      ctx.quadraticCurveTo(x0, height - drift[i] + offset, (x0 + x1) / 2, (height - (drift[i] + drift[i + 1]) / 2) + offset);
    }
    ctx.lineTo(width + cell, height - drift[cols - 1] + offset);
    ctx.lineTo(width + cell, height + 4);
    ctx.closePath();
  };

  /** The settled snow: a dense core, a soft lip above it, and a cool base in light mode. */
  const drawDrift = () => {
    const dark = isDark();
    const grad = ctx.createLinearGradient(0, height - capBase, 0, height);
    if (dark) {
      grad.addColorStop(0, 'rgba(255,255,255,0.96)');
      grad.addColorStop(0.55, 'rgba(244,246,255,0.94)');
      grad.addColorStop(1, 'rgba(206,214,240,0.92)');
    } else {
      grad.addColorStop(0, 'rgba(250,252,255,1)');
      grad.addColorStop(0.5, 'rgba(238,243,253,1)');
      grad.addColorStop(1, 'rgba(222,230,246,1)');
    }
    // A soft shadow just above the snow line, so the bank reads as a shape on the
    // page instead of a wash of the same colour. No stroke, no hard edge.
    contour(-5);
    ctx.fillStyle = dark ? 'rgba(0,0,0,0.24)' : 'rgba(104,117,156,0.22)';
    ctx.fill();
    contour(4);
    ctx.fillStyle = grad;
    ctx.fill();
    contour(1.5);
    ctx.globalAlpha = 0.55;
    ctx.fill();
    contour(0);
    ctx.globalAlpha = 0.3;
    ctx.fill();
    ctx.globalAlpha = 1;
    // A 1px white highlight on the snow line itself: the edge that makes it read as
    // snow rather than a wash.
    contour(0.75);
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  };

  const tree = (x: number, y: number, size: number) => {
    ctx.fillStyle = '#2f6b4f';
    for (let i = 0; i < 3; i++) {
      const w = size * (1 - i * 0.2);
      const top = y - size * 0.62 + i * size * 0.34;
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x - w * 0.5, top + size * 0.46);
      ctx.lineTo(x + w * 0.5, top + size * 0.46);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#8a6a42';
    ctx.fillRect(x - size * 0.07, y + size * 0.4, size * 0.14, size * 0.18);
  };

  const spark = (x: number, y: number, size: number, colour: string) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.quadraticCurveTo(x + size * 0.18, y - size * 0.18, x + size, y);
    ctx.quadraticCurveTo(x + size * 0.18, y + size * 0.18, x, y + size);
    ctx.quadraticCurveTo(x - size * 0.18, y + size * 0.18, x - size, y);
    ctx.quadraticCurveTo(x - size * 0.18, y - size * 0.18, x, y - size);
    ctx.fill();
  };

  const drawBurst = (now: number) => {
    if (!burst) return;
    const t = now - burst.born;
    if (t > BURST_MS) {
      burst = null;
      return;
    }
    const dark = isDark();
    const pieceAlpha = Math.max(0, 1 - Math.max(0, t - 1300) / 500);
    if (pieceAlpha > 0) {
      ctx.globalAlpha = pieceAlpha;
      for (const p of burst.pieces) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.colour;
        if (p.shape === 1) {
          ctx.beginPath();
          ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 2) {
          ctx.beginPath();
          ctx.moveTo(0, -p.h / 2);
          ctx.lineTo(p.w / 2, p.h / 2);
          ctx.lineTo(-p.w / 2, p.h / 2);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
    const fadeIn = Math.min(1, t / 150);
    const fadeOut = t > 1400 ? Math.max(0, (BURST_MS - t) / 500) : 1;
    const alpha = Math.min(fadeIn, fadeOut);
    if (alpha <= 0.01) return;
    const size = width < 600 ? 16 : 17;
    const icon = size * 1.05;
    ctx.font = `700 ${size}px ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const textW = ctx.measureText(label).width;
    const gap = size * 0.5;
    const padX = size * 0.9;
    const padY = size * 0.62;
    const w = padX * 2 + icon + gap + textW;
    const h = size + padY * 2 + 2;
    const rise = 12 * (1 - Math.min(1, t / 300));
    const margin = 12;
    const cx = w + margin * 2 > width ? width / 2 : Math.min(Math.max(burst.x, w / 2 + margin), width - w / 2 - margin);
    const above = burst.y - h / 2 - 30;
    const cy = above > h / 2 + 10 ? above : burst.y + h / 2 + 30;
    ctx.globalAlpha = alpha;
    roundRect(ctx, cx - w / 2, cy - h / 2 - rise, w, h, h / 2);
    ctx.fillStyle = dark ? 'rgba(22,19,38,0.95)' : 'rgba(255,255,255,0.98)';
    ctx.fill();
    const ix = cx - w / 2 + padX + icon / 2;
    if (greeting === 'christmas') tree(ix, cy - rise, icon);
    else spark(ix, cy - rise, icon * 0.52, '#e0a92c');
    ctx.fillStyle = dark ? '#f6f3ff' : '#241d3d';
    ctx.fillText(label, ix + icon / 2 + gap, cy - rise);
    ctx.globalAlpha = 1;
  };

  const draw = (now: number) => {
    ctx.clearRect(0, 0, width, height);
    if (cols) drawDrift();
    const dark = isDark();
    for (const f of flakes) {
      if (f.y < -f.r * 2) continue;
      ctx.beginPath();
      ctx.arc(f.x + Math.sin(f.phase) * f.sway, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = flakeFill(dark, f.alpha);
      ctx.fill();
    }
    drawBurst(now);
  };

  const step = (dt: number) => {
    for (const f of flakes) {
      f.y += (f.vy * dt) / 1000;
      f.phase += (dt / 1000) * 0.6;
      if (f.y - f.r > height) {
        Object.assign(f, make(false));
        continue;
      }
      if (f.y + f.r >= height - topAt(f.x)) {
        deposit(f.x);
        Object.assign(f, make(false));
      }
    }
    if (burst) {
      const sdt = dt / 1000;
      for (const p of burst.pieces) {
        p.x += p.vx * sdt;
        p.y += p.vy * sdt;
        p.vy += 640 * sdt;
        p.vx *= 0.988;
        p.rot += p.vrot * sdt;
      }
    }
  };

  const tick = (now: number) => {
    raf = window.requestAnimationFrame(tick);
    if (now - lastDraw < MIN_FRAME_MS) return;
    const dt = Math.min(now - (lastTime || now), 64);
    lastDraw = now;
    lastTime = now;
    step(dt);
    if (now - lastSlump > SLUMP_MS) {
      lastSlump = now;
      slump();
    }
    draw(now);
  };

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const oldDrift = drift;
    const oldCaps = caps;
    const oldCols = cols;
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cell = Math.max(6, Math.min(26, width / CELLS));
    cols = Math.max(1, Math.round(width / cell));
    capBase = Math.min(CAP_MAX, Math.max(CAP_MIN, width * CAP_RATIO));
    buildCaps();
    const next = new Float32Array(cols);
    // The page opens with a light covering already down, so the first visitor sees
    // snow rather than an empty strip; it keeps building from there to the cap.
    for (let i = 0; i < cols && !oldCols; i++) next[i] = caps[i] * 0.62;
    for (let i = 0; i < cols; i++) {
      if (!oldCols) continue;
      const j = Math.min(oldCols - 1, Math.round((i * (oldCols - 1)) / Math.max(1, cols - 1)));
      const share = oldCaps[j] > 0 ? oldDrift[j] / oldCaps[j] : 0;
      next[i] = share * caps[i];
    }
    drift = next;
    const target = Math.max(FLAKE_MIN, Math.min(FLAKE_MAX, Math.round((width * height) / FLAKE_AREA)));
    while (flakes.length < target) flakes.push(make(true));
    if (flakes.length > target) flakes.length = target;
    for (const f of flakes) {
      f.x = Math.min(f.x, width);
      f.y = Math.min(f.y, height);
    }
    if (started) draw(performance.now());
  };

  const start = () => {
    if (raf || dead) return;
    lastTime = 0;
    lastDraw = 0;
    raf = window.requestAnimationFrame(tick);
  };
  const stop = () => {
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
  };
  const onVisibility = () => {
    if (document.hidden) stop();
    else if (started) start();
  };

  const burstAt = (x: number, y: number, now: number) => {
    const pieces: Piece[] = [];
    for (let i = 0; i < PIECES; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.9;
      const speed = 110 + Math.random() * 240;
      const shape = i % 3;
      pieces.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 9,
        w: shape === 1 ? 2.4 + Math.random() * 1.8 : 4 + Math.random() * 3.4,
        h: shape === 1 ? 2.4 + Math.random() * 1.8 : 2.4 + Math.random() * 2.6,
        shape,
        colour: CONFETTI[i % CONFETTI.length],
      });
    }
    burst = {x, y, born: now, pieces};
  };

  const hitFlake = (px: number, py: number, radius: number) => {
    let best: Flake | null = null;
    let bestD = radius;
    for (const f of flakes) {
      if (f.y < 0 || f.y > height) continue;
      const fx = f.x + Math.sin(f.phase) * f.sway;
      const d = Math.hypot(fx - px, f.y - py);
      if (d < bestD) {
        bestD = d;
        best = f;
      }
    }
    return best;
  };

  const onClick = (ev: MouseEvent) => {
    if (ev.button !== 0) return;
    if (performance.now() - scrolledAt < 400) return;
    const target = ev.target instanceof Element ? ev.target : null;
    // A real control keeps its click: the snow never takes a tap from the page.
    if (target && target.closest(INTERACTIVE)) return;
    const coarse = window.matchMedia('(pointer:coarse)').matches;
    const flake = hitFlake(ev.clientX, ev.clientY, coarse ? HIT_COARSE : HIT_FINE);
    if (!flake) return;
    const now = performance.now();
    if (now - lastBurstAt < BURST_GAP_MS) return;
    lastBurstAt = now;
    const fx = flake.x + Math.sin(flake.phase) * flake.sway;
    burstAt(fx, flake.y, now);
    Object.assign(flake, make(false));
    if (!raf) draw(now);
  };

  // Any hint of a scroll or swipe cancels the next tap: a moving finger is not a tap.
  const onScroll = () => {
    scrolledAt = performance.now();
  };

  // Nothing is drawn until the page has finished loading: the first paint of the
  // layer must not compete with the page's largest contentful paint.
  const begin = () => {
    if (started || dead) return;
    started = true;
    draw(performance.now());
    if (!document.hidden) start();
  };
  resize();
  if (document.readyState === 'complete') window.setTimeout(begin, 400);
  else window.addEventListener('load', () => window.setTimeout(begin, 400), {once: true});
  window.addEventListener('resize', resize);
  window.addEventListener('scroll', onScroll, {passive: true});
  window.addEventListener('wheel', onScroll, {passive: true});
  window.addEventListener('touchmove', onScroll, {passive: true});
  window.addEventListener('click', onClick);
  document.addEventListener('visibilitychange', onVisibility);

  return {
    destroy() {
      dead = true;
      stop();
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('wheel', onScroll);
      window.removeEventListener('touchmove', onScroll);
      window.removeEventListener('click', onClick);
      document.removeEventListener('visibilitychange', onVisibility);
    },
  };
}
