const unreadableDocxMessage = 'Could not read document. Choose a readable DOCX.';
const eocdSignature = 0x06054b50;
const eocdLength = 22;
const maxCommentLength = 0xffff;

/** Check the small ZIP boundary records needed to rule out truncated DOCX files. */
export async function validateDocx(bytes: Uint8Array): Promise<void> {
  const fail = () => { throw new Error(unreadableDocxMessage); };
  if (bytes.length < eocdLength || bytes[0] !== 0x50 || bytes[1] !== 0x4b || bytes[2] !== 0x03 || bytes[3] !== 0x04) fail();

  const tailLength = Math.min(bytes.length, eocdLength + maxCommentLength);
  const tail = bytes.subarray(bytes.length - tailLength);
  const view = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);
  let eocd = -1;
  for (let i = tail.length - eocdLength; i >= 0; i--) {
    if (view.getUint32(i, true) !== eocdSignature) continue;
    if (i + eocdLength + view.getUint16(i + 20, true) === tail.length) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) fail();

  const count = view.getUint16(eocd + 10, true);
  const directoryLength = view.getUint32(eocd + 12, true);
  const directoryOffset = view.getUint32(eocd + 16, true);
  if (count === 0xffff || directoryLength === 0xffffffff || directoryOffset === 0xffffffff) fail();
  const start = directoryOffset;
  const end = start + directoryLength;
  const eocdOffset = bytes.length - tailLength + eocd;
  if (!Number.isSafeInteger(end) || start < 4 || end !== eocdOffset || end - start < count * 46) fail();
  const directory = new DataView(bytes.buffer, bytes.byteOffset + start, directoryLength);
  const decoder = new TextDecoder('utf-8');
  let position = 0;
  let hasDocumentXml = false;
  for (let index = 0; index < count; index++) {
    if (position + 46 > directoryLength || directory.getUint32(position, true) !== 0x02014b50) fail();
    const nameLength = directory.getUint16(position + 28, true);
    const extraLength = directory.getUint16(position + 30, true);
    const commentLength = directory.getUint16(position + 32, true);
    const next = position + 46 + nameLength + extraLength + commentLength;
    if (!nameLength || next > directoryLength) fail();
    if (decoder.decode(bytes.subarray(start + position + 46, start + position + 46 + nameLength)) === 'word/document.xml') hasDocumentXml = true;
    position = next;
  }
  if (position !== directoryLength || !hasDocumentXml) fail();
}
