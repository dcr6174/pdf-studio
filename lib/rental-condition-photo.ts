import {imageSize} from 'image-size';
import {assertRentalImageBounds, RENTAL_MAX_EDGE, RENTAL_MAX_INPUT_BYTES} from './rental-condition-report';

function jpeg(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(Error('This browser could not prepare the photo.')), 'image/jpeg', .86));
}

export async function prepareRentalPhoto(file: File, signal: AbortSignal) {
  if (file.size > RENTAL_MAX_INPUT_BYTES || file.size < 8) throw Error('Choose a JPEG or PNG up to 8 MB.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  signal.throwIfAborted();
  let info: ReturnType<typeof imageSize>;
  try { info = imageSize(bytes); } catch { throw Error('This photo could not be read. Try a JPEG or PNG.'); }
  if (info.type !== 'jpg' && info.type !== 'png') throw Error('Choose a JPEG or PNG photo.');
  assertRentalImageBounds(bytes.length, info.width, info.height);
  const blob = new Blob([file], {type: info.type === 'jpg' ? 'image/jpeg' : 'image/png'});
  const bitmap = await createImageBitmap(blob, {imageOrientation: 'from-image'});
  const canvas = document.createElement('canvas');
  try {
    signal.throwIfAborted();
    const scale = Math.min(1, RENTAL_MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw Error('Photo processing is not available in this browser.');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const clean = await jpeg(canvas);
    signal.throwIfAborted();
    return clean;
  } finally {
    bitmap.close();
    canvas.width = 0;
    canvas.height = 0;
  }
}

// Draw sample scenes locally instead of fetching photos of someone’s property.
export async function rentalSamplePhoto(variant: 'clean' | 'mark') {
  const canvas = document.createElement('canvas');
  canvas.width = 420; canvas.height = 260;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw Error('Sample photos could not be drawn in this browser.');
  ctx.fillStyle = '#dde7ed'; ctx.fillRect(0, 0, 420, 260);
  ctx.fillStyle = '#c6ad8a'; ctx.fillRect(0, 151, 420, 109);
  ctx.fillStyle = '#f5f8fa'; ctx.fillRect(46, 40, 328, 111);
  ctx.strokeStyle = '#a1b3ba'; ctx.lineWidth = 2;
  ctx.strokeRect(46, 40, 328, 111);
  ctx.strokeRect(186, 190, 72, 47);
  if (variant === 'mark') {
    ctx.strokeStyle = '#8a452e'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(127, 198); ctx.lineTo(149, 208); ctx.lineTo(151, 214); ctx.stroke();
  }
  try { return await jpeg(canvas); } finally { canvas.width = 0; canvas.height = 0; }
}
