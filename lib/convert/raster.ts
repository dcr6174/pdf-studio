import * as encoders from './bitmap';
import { checkSize } from './probe';
import { formats, type Settings, type Format, type Source } from './formats';

export type Work = {
  file: File;
  from: Source;
  to: Format;
  options: Settings;
  jobId: number;
  generation: number;
  version: number;
};
export type Raster = { blob: Blob; width: number; height: number };

export async function rasterize(
  { from, to, options }: Pick<Work, 'from' | 'to' | 'options'>,
  image: ImageBitmap | HTMLImageElement,
  offscreen: boolean,
): Promise<Raster> {
  const w = 'naturalWidth' in image ? image.naturalWidth : image.width;
  const h = 'naturalHeight' in image ? image.naturalHeight : image.height;
  checkSize(w, h);
  const scale = options.maxEdge ? Math.min(1, options.maxEdge / Math.max(w, h)) : 1;
  const width = Math.max(1, Math.round(w * scale)),
    height = Math.max(1, Math.round(h * scale));
  const canvas = offscreen ? new OffscreenCanvas(width, height) : document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  try {
    const context = canvas.getContext('2d');
    if (!context) throw Error('Could not allocate a canvas. Try reducing the output size.');
    context.imageSmoothingQuality = 'high';
    if (to === 'jpg' || to === 'bmp') {
      context.fillStyle = options.matte;
      context.fillRect(0, 0, width, height);
    }
    context.drawImage(image, 0, 0, width, height);
    if ('close' in image) image.close();
    if (to === 'bmp' || to === 'tiff' || to === 'gif') {
      if (width * height > 12000000)
        throw Error('Choose a smaller longest edge for GIF, TIFF and BMP. The limit is 12 megapixels.');
      const blob = encoders[to](context.getImageData(0, 0, width, height));
      return { blob, width, height };
    }
    const mime = to === 'pdf' ? (from === 'jpg' ? 'image/jpeg' : 'image/png') : formats[to][2];
    const quality = to === 'pdf' ? 0.97 : options.quality / 100;
    const blob =
      'convertToBlob' in canvas
        ? await canvas.convertToBlob({ type: mime, quality })
        : await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, quality));
    if (!blob?.size || blob.type !== mime)
      throw Error('This browser cannot encode this image format. Choose another output.');
    const header = new Uint8Array(await blob.slice(0, 16).arrayBuffer());
    const ascii = String.fromCharCode(...header);
    if (
      (mime === 'image/webp' && (!ascii.startsWith('RIFF') || ascii.slice(8, 12) !== 'WEBP')) ||
      (mime === 'image/png' && !ascii.startsWith('\x89PNG\r\n\x1a\n')) ||
      (mime === 'image/jpeg' && !(header[0] === 255 && header[1] === 216 && header[2] === 255))
    )
      throw Error('The encoded image has an unexpected file signature.');
    return { blob, width, height };
  } finally {
    canvas.width = canvas.height = 0;
  }
}
