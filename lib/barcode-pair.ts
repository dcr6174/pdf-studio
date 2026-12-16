// A barcode and the line you want printed under it, as one printable artwork.
// The symbology comes from lib/linear-barcode.ts, which already validates the
// check digit; this only lays the caption into the same drawing.
import {formats,HEIGHT,MODULES,linearBarcodeSvg,makeBarcode,type BarcodeFormat} from './linear-barcode.ts';
import {code128Modules} from './code128.ts';

export const CAPTION_BAND = 18;
const entities: Record<string, string> = {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'};
export const escapeXml = (value: string) => value.replace(/[&<>"']/g, character => entities[character]);

// The caption has to fit the printed width. Estimate the width, shrink the type
// once, then shorten the line with an ellipsis rather than let it run off the artwork.
export function captionFit(line: string, maxWidth = MODULES - 6, base = 11, minimum = 6) {
  const text = line.trim();
  if (!text) return {text: '', fontSize: 0};
  const widthOf = (value: string, size: number) => value.length * size * 0.55;
  let size = base;
  if (widthOf(text, size) > maxWidth) size = maxWidth / (text.length * 0.55);
  if (size >= minimum) return {text, fontSize: Number(size.toFixed(2))};
  size = minimum;
  const room = Math.max(1, Math.floor(maxWidth / (size * 0.55)) - 1);
  return {text: room < text.length ? text.slice(0, room).trimEnd() + '\u2026' : text, fontSize: size};
}

export function barcodePairSvg(format: BarcodeFormat, value: string, caption: string, widthMm = 60) {
  const barcode = makeBarcode(format, value);
  const line = caption.trim().slice(0, 60);
  const inner = linearBarcodeSvg(barcode).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  const height = HEIGHT + (line ? CAPTION_BAND : 0);
  const width = Math.min(200, Math.max(30, widthMm));
  const heightMm = (width * height) / MODULES;
  const fitted = captionFit(line);
  const captionText = fitted.text
    ? '<text x="' + (MODULES / 2) + '" y="' + (HEIGHT + 11) + '" text-anchor="middle" font-family="system-ui,Segoe UI,Arial,sans-serif" font-size="' + fitted.fontSize + '" fill="#111827">' + escapeXml(fitted.text) + '</text>'
    : '';
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + width.toFixed(2) + 'mm" height="' + heightMm.toFixed(2) + 'mm" viewBox="0 0 ' + MODULES + ' ' + height + '" role="img" aria-label="' + escapeXml(formats[format].name + ' ' + barcode.digits + (line ? ', ' + line : '')) + '">' +
    '<title>' + escapeXml(formats[format].name + ' ' + barcode.digits) + '</title>' +
    '<rect width="' + MODULES + '" height="' + height + '" fill="#fff"/>' + inner + captionText + '</svg>';
}

export function barcodePairPng(svg: string, widthPx = 900) {
  return new Promise<Blob>((resolve, reject) => {
    const viewBox = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg);
    if (!viewBox) return reject(new Error('The artwork could not be measured.'));
    const width = Number(viewBox[1]), height = Number(viewBox[2]);
    const scale = widthPx / width;
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      const context = canvas.getContext('2d');
      if (!context) return reject(new Error('Canvas is unavailable. Download the SVG instead.'));
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(blob => { if (blob) resolve(blob); else reject(new Error('The PNG could not be created.')); }, 'image/png');
    };
    image.onerror = () => reject(new Error('The artwork could not be drawn.'));
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}

export const CODE128_QUIET = 10;
export type PairFormat = BarcodeFormat | 'code128';

/** Code 128 bars for the artwork, with the caption fitted under them. */
export function code128PairSvg(text: string, caption: string, widthMm = 60) {
  const modules = code128Modules(text);
  const total = modules.length;
  const line = caption.trim().slice(0, 60);
  const fitted = captionFit(line);
  const height = HEIGHT + (fitted.text ? CAPTION_BAND : 0);
  const width = Math.min(200, Math.max(30, widthMm));
  const heightMm = (width * height) / total;
  const bars = [...modules].flatMap((bit, index) => bit === '1' ? ['<rect x="' + index + '" y="1" width="1" height="70"/>'] : []).join('');
  const captionText = fitted.text
    ? '<text x="' + (total / 2) + '" y="' + (HEIGHT + 11) + '" text-anchor="middle" font-family="system-ui,Segoe UI,Arial,sans-serif" font-size="' + fitted.fontSize + '" fill="#111827">' + escapeXml(fitted.text) + '</text>'
    : '';
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + width.toFixed(2) + 'mm" height="' + heightMm.toFixed(2) + 'mm" viewBox="0 0 ' + total + ' ' + height + '" role="img" aria-label="' + escapeXml('Code 128 ' + text + (fitted.text ? ', ' + fitted.text : '')) + '">' +
    '<title>' + escapeXml('Code 128 ' + text) + '</title>' +
    '<rect width="' + total + '" height="' + height + '" fill="#fff"/><g fill="#000" shape-rendering="crispEdges">' + bars + '</g>' + captionText + '</svg>';
}
