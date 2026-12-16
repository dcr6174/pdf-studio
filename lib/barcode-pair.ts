// A barcode and the line you want printed under it, as one printable artwork.
// The symbology comes from lib/linear-barcode.ts, which already validates the
// check digit; this only lays the caption into the same drawing.
import {formats,HEIGHT,MODULES,linearBarcodeSvg,makeBarcode,type BarcodeFormat} from './linear-barcode.ts';

export const CAPTION_BAND = 18;
export const escapeXml = (value: string) => value.replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[character] as string));

export function barcodePairSvg(format: BarcodeFormat, value: string, caption: string, widthMm = 60) {
  const barcode = makeBarcode(format, value);
  const line = caption.trim().slice(0, 60);
  const inner = linearBarcodeSvg(barcode).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  const height = HEIGHT + (line ? CAPTION_BAND : 0);
  const width = Math.min(200, Math.max(30, widthMm));
  const heightMm = (width * height) / MODULES;
  const captionText = line
    ? '<text x="' + (MODULES / 2) + '" y="' + (HEIGHT + 11) + '" text-anchor="middle" font-family="system-ui,Segoe UI,Arial,sans-serif" font-size="11" fill="#111827">' + escapeXml(line) + '</text>'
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
    const loaded = new Promise<void>((done, fail) => { image.onload = () => done(); image.onerror = () => fail(new Error('The artwork could not be drawn.')); });
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    void loaded.then(() => {
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      const context = canvas.getContext('2d');
      if (!context) return reject(new Error('Canvas is unavailable. Download the SVG instead.'));
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(blob => { if (blob) resolve(blob); else reject(new Error('The PNG could not be created.')); }, 'image/png');
    }, reject);
  });
}
