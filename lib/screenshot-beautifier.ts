/** Screenshot beautifier: the geometry that turns a raw capture into a framed
 * picture, worked out here so the canvas code in the component stays thin. */

export type FrameOptions = {padding: number; radius: number; shadow: number};

export type Frame = {
  width: number;
  height: number;
  image: {x: number; y: number; width: number; height: number; radius: number};
  padding: number;
  shadow: number;
};

const LIMIT = 4000;

/** The framed canvas for a picture of this size. Padding and shadow are counted
 * on every side, the radius is clamped to the picture, and the whole thing is
 * kept inside a sane pixel limit so a huge capture cannot exhaust the tab. */
export function planFrame(width: number, height: number, options: FrameOptions): Frame {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error('This picture has no readable size.');
  }
  const padding = Math.max(0, Math.round(options.padding));
  const shadow = Math.max(0, Math.round(options.shadow));
  const radius = Math.min(Math.max(0, Math.round(options.radius)), Math.round(Math.min(width, height) / 2));
  const margin = padding + shadow;
  const total = {width: width + margin * 2, height: height + margin * 2};
  const ratio = Math.min(1, LIMIT / Math.max(total.width, total.height));
  const scale = (value: number) => Math.max(1, Math.round(value * ratio));
  return {
    width: scale(total.width),
    height: scale(total.height),
    image: {x: scale(margin), y: scale(margin), width: scale(width), height: scale(height), radius: scale(radius)},
    padding: scale(padding),
    shadow: scale(shadow)
  };
}

/** A downloaded capture keeps the picture's name, gains the size it was framed
 * at, and never carries a path out of the browser. */
export function framedFileName(sourceName: string, width: number, height: number): string {
  const last = sourceName.split(/[\\/]/).pop() ?? '';
  const stem = last.replace(/\.[^.]+$/, '').replace(/[<>:"|?*\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').replace(/^[. ]+|[. ]+$/g, '').trim();
  return (stem || 'screenshot') + ' - pdf-studio.in - ' + width + 'x' + height + '.png';
}
