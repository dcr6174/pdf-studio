import { transform } from './workshop';
import type { WorkshopRequest } from './workshop-catalog';

self.onmessage = ({ data }: MessageEvent<WorkshopRequest>) => {
  try {
    const result = transform(data);
    if (!result.output.trim()) throw Error('The selection produced no text. Try a more complete example.');
    if (result.output.length > 2000000)
      throw Error('Use a smaller input. Output exceeds two million characters.');
    self.postMessage(result);
  } catch (error) {
    self.postMessage({
      error: error instanceof Error ? error.message.slice(0, 350) : 'Check the input format.',
    });
  }
};
