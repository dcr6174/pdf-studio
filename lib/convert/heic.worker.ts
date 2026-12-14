// The large HEIF decoder is confined to this worker and only loaded for HEIC files.
import { heicTo } from 'heic-to/csp';
import { rasterize, type Work } from './raster';

self.onmessage = async ({ data }: MessageEvent<Work>) => {
  const { jobId, generation, version } = data;
  let image: ImageBitmap | undefined;
  try {
    image = await heicTo({ blob: data.file, type: 'bitmap' });
    const result = await rasterize(data, image, true);
    self.postMessage({ jobId, generation, version, ...result });
  } catch {
    self.postMessage({
      jobId,
      generation,
      version,
      error:
        'Could not decode the first HEIF photo. Try an SDR still image or export a JPEG from the camera.',
    });
  } finally {
    image?.close();
  }
};
