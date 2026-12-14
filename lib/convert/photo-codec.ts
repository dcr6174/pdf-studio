import {
  AlphaAction,
  Gravity,
  ColorType,
  ConfigurationFiles,
  ImageMagick,
  MagickColor,
  MagickReadSettings,
  ResourceLimits,
  initializeImageMagick,
  type MagickFormat,
} from '@imagemagick/magick-wasm';
import { codecName, photos, writers, keepsAlpha, type Photo } from './photo-formats.ts';
import type { Settings } from './formats';

const coder = (f: Photo) => codecName(f) as MagickFormat;

export async function setupImageCodec(bytes: Uint8Array) {
  const config = ConfigurationFiles.default;
  const allow = [
    ...new Set([
      ...photos.map(coder),
      'PNM',
      'SUN',
      'HEIC',
      'TIFF',
      'JP2',
      'PSD',
      'ICON',
      'BMP',
      'JPEG',
      'PCX',
      'EXR',
      'GROUP4',
    ]),
  ].join(',');
  config.policy.data = config.policy.data.replace(
    '</policymap>',
    [
      '<policy domain="delegate" rights="none" pattern="*"/>',
      '<policy domain="filter" rights="none" pattern="*"/>',
      '<policy domain="coder" rights="none" pattern="*"/>',
      '<policy domain="coder" rights="read|write" pattern="{' + allow + '}"/>',
      '</policymap>',
    ].join('\n'),
  );
  await initializeImageMagick(bytes, config);
  ResourceLimits.disk = BigInt(0);
  ResourceLimits.memory = BigInt(192 * 1024 * 1024);
  ResourceLimits.maxMemoryRequest = BigInt(96 * 1024 * 1024);
  ResourceLimits.maxProfileSize = BigInt(4 * 1024 * 1024);
  ResourceLimits.width = ResourceLimits.height = BigInt(16384);
  ResourceLimits.listLength = BigInt(16);
}

const settings = (id: Photo) => new MagickReadSettings({ format: coder(id), frameIndex: 0, frameCount: 1 });

export function transcodeImage(
  input: Uint8Array,
  from: Photo,
  to: Photo,
  options: Pick<Settings, 'matte' | 'quality' | 'maxEdge' | 'iconEdge' | 'cursorPoint'>,
) {
  if (!writers.includes(to) || from === to) throw Error('Choose an available image output.');
  const encoded = ImageMagick.read(input, settings(from), (image) => {
    if (image.width * image.height > 12000000)
      throw Error('Use a picture up to 12 megapixels for this format.');
    image.autoOrient();
    const limit =
      to === 'ico' || to === 'cur'
        ? Math.min(256, options.iconEdge || 256)
        : to === 'hrz'
          ? 0
          : options.maxEdge;
    if (to === 'hrz') {
      image.backgroundColor = new MagickColor(options.matte);
      image.resize(256, 240);
      image.extent(256, 240, Gravity.Center);
    }
    if (limit && Math.max(image.width, image.height) > limit) image.thumbnail(limit, limit);
    if (!keepsAlpha(to) && image.hasAlpha) {
      image.backgroundColor = new MagickColor(options.matte);
      image.alpha(AlphaAction.Remove);
      image.hasAlpha = false;
    }
    const alpha = keepsAlpha(to) && image.hasAlpha && !image.isOpaque;
    // A grayscale palette can produce an invalid Windows mask. Always write 32-bit icons.
    if (to === 'cur' || to === 'ico') image.colorType = ColorType.TrueColorAlpha;
    image.strip();
    image.depth = 8;
    image.quality = options.quality;
    const { width, height } = image;
    const output = image.write(coder(to), (data) => {
      if (!data.length || data.length > 64 * 1024 * 1024) throw Error('Choose a smaller output size.');
      return new Uint8Array(data);
    });
    return { width, height, output, alpha };
  });
  const { width, height, output, alpha } = encoded;
  const preview = ImageMagick.read(output, settings(to), (image) => {
    if (image.width !== width || image.height !== height)
      throw Error('The output size could not be verified.');
    if (alpha && (!image.hasAlpha || image.isOpaque))
      throw Error('This export lost transparency. Choose PNG instead.');
    if (Math.max(width, height) > 480) image.thumbnail(480, 480);
    return image.write('PNG', (data) => new Uint8Array(data));
  });
  if (to === 'cur') {
    const d = new DataView(output.buffer, output.byteOffset, output.byteLength);
    if (d.getUint16(2, true) !== 1 || d.getUint16(4, true) !== 1)
      throw Error('The output cursor could not be verified.');
    d.setUint16(2, 2, true);
    d.setUint16(10, options.cursorPoint === 'center' ? Math.floor(width / 2) : 0, true);
    d.setUint16(
      12,
      options.cursorPoint === 'center'
        ? Math.floor(height / 2)
        : options.cursorPoint === 'bottom'
          ? height - 1
          : 0,
      true,
    );
  }
  return { output, width, height, preview };
}
