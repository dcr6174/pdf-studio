import {imageSize} from 'image-size';
import {PDFDocument} from 'pdf-lib';
import {APPLICATION_MAX_READ_BYTES, type FileObservation} from './application-upload-check.ts';

function formatPrefix(bytes: Uint8Array) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'JPEG' as const;
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) return 'PNG' as const;
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46 && bytes[4] === 0x2d) return 'PDF' as const;
  return undefined;
}

export async function inspectApplicationBytes(data: ArrayBuffer): Promise<FileObservation> {
  const bytes = data.byteLength;
  if (bytes > APPLICATION_MAX_READ_BYTES) return {bytes, issue: 'This local check can read files up to 16 MiB.'};
  if (bytes < 8) return {bytes, issue: 'File is empty or too small to identify.'};
  const buffer = new Uint8Array(data);
  const format = formatPrefix(buffer);
  if (format === 'PDF') {
    try {
      const doc = await PDFDocument.load(buffer, {updateMetadata: false, throwOnInvalidObject: true});
      const pages = doc.getPageCount();
      if (!Number.isSafeInteger(pages) || pages < 1) return {bytes, format, issue: 'No readable pages were found in this PDF.'};
      return {bytes, format, pages};
    } catch {
      return {bytes, format, issue: 'Could not read PDF pages. Try an unencrypted, readable PDF.'};
    }
  }
  if (format) {
    try {
      const observed = imageSize(buffer);
      if (observed.type !== (format === 'JPEG' ? 'jpg' : 'png') || !Number.isSafeInteger(observed.width) || !Number.isSafeInteger(observed.height) || observed.width < 1 || observed.height < 1) {
        return {bytes, format, issue: 'No valid stored image dimensions were found.'};
      }
      return {bytes, format, width: observed.width, height: observed.height};
    } catch {
      return {bytes, format, issue: 'Image dimensions could not be read.'};
    }
  }
  return {bytes, issue: 'File content is not recognized as JPEG, PNG or PDF.'};
}
