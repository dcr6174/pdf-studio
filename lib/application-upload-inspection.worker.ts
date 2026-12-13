import {inspectApplicationBytes} from './application-upload-inspection.ts';
import {APPLICATION_MAX_READ_BYTES} from './application-upload-check.ts';

self.onmessage=async (event: MessageEvent<File>) => {
  const file=event.data;
  try {
    if (!(file instanceof File)) throw Error('Choose a local file first.');
    if (file.size > APPLICATION_MAX_READ_BYTES) {
      self.postMessage({result: {bytes:file.size,issue:'This local check can read files up to 16 MiB.'}});
      return;
    }
    self.postMessage({result:await inspectApplicationBytes(await file.arrayBuffer())});
  } catch {
    self.postMessage({error:'The file could not be inspected. Select it again and retry.'});
  }
};
