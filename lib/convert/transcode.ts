import { formats } from './formats';
import type { Task, Result } from './engine';

export function transcode(task: Task): Promise<Omit<Result, 'name'>> {
  const { file, from, to, signal, progress, options } = task;
  signal.throwIfAborted();
  if (
    typeof DecompressionStream === 'undefined' ||
    typeof WebAssembly === 'undefined' ||
    typeof Worker === 'undefined'
  ) {
    throw Error(
      'This export requires a browser with WebAssembly, workers and gzip support. Update your browser and retry.',
    );
  }
  return new Promise((resolve, reject) => {
    const worker = new Worker('/media-transcode-v1.js');
    const timer = setTimeout(
      () => fail(Error('Encoding timed out. Try a shorter clip or lower resolution.')),
      600000,
    );
    function close() {
      clearTimeout(timer);
      signal.removeEventListener('abort', cancel);
      worker.terminate();
    }
    function fail(error: unknown) {
      close();
      reject(error);
    }
    function cancel() {
      fail(signal.reason);
    }
    signal.addEventListener('abort', cancel, { once: true });
    worker.onerror = () => fail(Error('The local encoder could not start. Reload or try a smaller file.'));
    worker.onmessage = ({ data }) => {
      if (data.error) return fail(Error(data.error));
      if (data.progress !== undefined) return progress(data.progress);
      close();
      resolve({ blob: new Blob([data.bytes], { type: formats[to][2] }), note: data.note });
    };
    try {
      worker.postMessage({ file, from, to, options });
    } catch (error) {
      fail(error);
    }
  });
}
