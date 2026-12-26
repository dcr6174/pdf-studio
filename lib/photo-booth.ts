/** Photo booth: the geometry for a strip of shots, worked out here so the
 * canvas code in the component stays thin and the maths can be checked. */

export type StripPlan = {
  width: number;
  height: number;
  cells: {x: number; y: number; width: number; height: number}[];
  margin: number;
  gap: number;
  footer: number;
};

export type StripOptions = {gap: number; margin: number; footer: number};

/** A vertical strip: one cell per shot, a gap between them, a margin all round
 * and room at the bottom for a caption. Cell size follows the picture's own
 * aspect ratio. */
export function planStrip(count: number, shotWidth: number, shotHeight: number, options: StripOptions): StripPlan {
  const shots = Math.max(1, Math.round(count));
  if (!Number.isFinite(shotWidth) || !Number.isFinite(shotHeight) || shotWidth <= 0 || shotHeight <= 0) {
    throw new Error('This camera gave no picture size.');
  }
  const gap = Math.max(0, Math.round(options.gap));
  const margin = Math.max(0, Math.round(options.margin));
  const footer = Math.max(0, Math.round(options.footer));
  const cells: StripPlan['cells'] = [];
  for (let index = 0; index < shots; index += 1) {
    cells.push({
      x: margin,
      y: margin + index * (shotHeight + gap),
      width: shotWidth,
      height: shotHeight
    });
  }
  return {
    width: shotWidth + margin * 2,
    height: shots * shotHeight + (shots - 1) * gap + margin * 2 + footer,
    cells, margin, gap, footer
  };
}

/** A countdown that reads well: three, two, one, then the shot. */
export function countdown(seconds: number): string[] {
  const steps: string[] = [];
  for (let left = Math.max(0, Math.round(seconds)); left > 0; left -= 1) steps.push(String(left));
  steps.push('Smile');
  return steps;
}

/** The download name: the strip, how many shots, and the site. */
export function stripFileName(when: Date, count: number): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  const stamp = when.getFullYear() + '-' + pad(when.getMonth() + 1) + '-' + pad(when.getDate()) + ' ' + pad(when.getHours()) + '.' + pad(when.getMinutes());
  return 'Photo booth ' + count + ' shot' + (count === 1 ? '' : 's') + ' ' + stamp + ' - pdf-studio.in.png';
}
