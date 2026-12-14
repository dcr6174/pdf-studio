import { convertTable } from './table-data';
import type { Work } from './raster';

self.onmessage = async (e: MessageEvent<Work>) => {
  try {
    const { jobId, generation, version } = e.data;
    self.postMessage({ jobId, generation, version, ...(await convertTable(e.data)) });
  } catch (error) {
    const { jobId, generation, version } = e.data;
    self.postMessage({
      jobId,
      generation,
      version,
      error: error instanceof Error ? error.message : 'Could not read the table.',
    });
  }
};
