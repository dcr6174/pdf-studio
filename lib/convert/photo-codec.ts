import {
  AlphaAction,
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
  options: Pick<Settings, 'matte' | 'quality' | 'maxEdge'>,
) {
  if (!writers.includes(to) || from === to) throw Error('Choose an available image output.');
  const encoded = ImageMagick.read(input, settings(from), (image) => {
    if (image.width * image.height > 12000000)
      throw Error('Use a picture up to 12 megapixels for this format.');
    image.autoOrient();
    const limit = to === 'ico' ? 256 : options.maxEdge;
    if (limit && Math.max(image.width, image.height) > limit) image.thumbnail(limit, limit);
    if (!keepsAlpha(to) && image.hasAlpha) {
      image.backgroundColor = new MagickColor(options.matte);
      image.alpha(AlphaAction.Remove);
      image.hasAlpha = false;
    }
    const alpha = keepsAlpha(to) && image.hasAlpha && !image.isOpaque;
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
  return { output, width, height, preview };
}
