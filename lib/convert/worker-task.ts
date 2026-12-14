import type { Task } from './engine';
import type { Work } from './raster';

// Each task has a dedicated worker. A cancellation can terminate even a synchronous codec.
export function execute<T>(url: string, task: Task): Promise<T> {
  const { file, from, to, options, signal, jobId, generation } = task;
  const request: Work = { file, from, to, options, jobId, generation, version: 1 };
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL(url, window.location.origin), { type: 'module' });
    const dispose = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', cancel);
      worker.terminate();
    };
    const fail = (message: string) => {
      dispose();
      reject(Error(message));
    };
    const cancel = () => fail('Cancelled');
    const timer = window.setTimeout(() => fail('Conversion timed out. Try a smaller file.'), 90000);
    signal.addEventListener('abort', cancel, { once: true });
    worker.onerror = worker.onmessageerror = () => fail('Could not load the converter. Reload and retry.');
    worker.onmessage = ({ data }) => {
      if (data?.jobId !== jobId || data.generation !== generation || data.version !== request.version)
        return fail('The converter version changed. Reload and retry.');
      if (typeof data.progress === 'number') {
        task.progress(data.progress);
        return;
      }
      if (data.error) return fail(data.error);
      dispose();
      resolve(data);
    };
    try {
      worker.postMessage(request);
    } catch {
      fail('Unable to read this file. Choose it again.');
    }
  });
}
