import { imagePayload } from './design';
import { setupImageCodec, transcodeImage } from './photo-codec';
import { isPhoto, isStack } from './photo-formats';
import { formats, matches } from './formats';
import type { Work } from './raster';

self.onmessage = async ({ data }: MessageEvent<Work>) => {
  const { jobId, generation, version, file, from, to, options } = data;
  const id = { jobId, generation, version };
  try {
    if (!isPhoto(from) || !isPhoto(to) || !matches(from, to))
      throw Error('Choose an available image conversion.');
    if (isStack(from) && !options.singleFrame)
      throw Error('Confirm that you want only the first image or composite.');
    try {
      // A dedicated worker keeps cancellation immediate. Reuse the versioned binary between jobs.
      const response = await fetch('/vendor/convert/magick-0.0.47/magick.wasm', { cache: 'force-cache' });
      if (!response.ok) throw Error();
      await setupImageCodec(new Uint8Array(await response.arrayBuffer()));
    } catch {
      throw Error('The image engine could not load. Reconnect and try again.');
    }
    self.postMessage({ ...id, progress: 28 });
    const result = transcodeImage(
      await imagePayload(new Uint8Array(await file.arrayBuffer()), from),
      from,
      to,
      options,
    );
    const blob = new Blob([result.output], { type: formats[to][2] });
    const preview = new Blob([result.preview], { type: 'image/png' });
    self.postMessage({ ...id, blob, preview, note: result.width + ' × ' + result.height + ' px' });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    self.postMessage({
      ...id,
      error: /^(Choose |This export |The image engine |The output |Use a picture |Confirm )/.test(message)
        ? message
        : 'Could not verify this image. Use a smaller still image or choose another output.',
    });
  }
};
