import { rasterize, type Work } from './raster';

self.onmessage = async ({ data }: MessageEvent<Work>) => {
  const { jobId, generation, version } = data;
  let image: ImageBitmap | undefined;
  try {
    if (typeof createImageBitmap !== 'function' || typeof OffscreenCanvas === 'undefined') {
      self.postMessage({ jobId, generation, version, fallback: true });
      return;
    }
    image = await createImageBitmap(data.file, { imageOrientation: 'from-image' });
    const result = await rasterize(data, image, true);
    self.postMessage({ jobId, generation, version, ...result });
  } catch (error) {
    self.postMessage({
      jobId,
      generation,
      version,
      error: error instanceof Error ? error.message : 'Unable to export this image.',
    });
  } finally {
    image?.close();
  }
};
