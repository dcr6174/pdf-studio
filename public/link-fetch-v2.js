// A dedicated, single-use browser worker for the "Paste link" import.
// It reads the file straight from the host when that host allows browser access,
// and falls back to pdf-studio.in's own /api/fetch pipe when CORS blocks it.
// Nothing is stored: the pipe streams the file back once and forgets it.
const limit = 50 * 1024 * 1024;
const tooLarge = 'That file is larger than 50 MB. Download it first, then choose it from your device.';
const blocked = 'That link could not be read. Use a direct file link, or download the file and choose it from your device.';

const byExtension = {
  pdf:'application/pdf',
  jpg:'image/jpeg', jpeg:'image/jpeg', png:'image/png', webp:'image/webp', gif:'image/gif',
  bmp:'image/bmp', tif:'image/tiff', tiff:'image/tiff', svg:'image/svg+xml', heic:'image/heic', heif:'image/heif', avif:'image/avif',
  docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  doc:'application/msword',
  xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  xls:'application/vnd.ms-excel',
  pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  ppt:'application/vnd.ms-powerpoint',
  txt:'text/plain', md:'text/markdown', csv:'text/csv', json:'application/json',
  mp3:'audio/mpeg', wav:'audio/wav', m4a:'audio/mp4', ogg:'audio/ogg',
  mp4:'video/mp4', mov:'video/quicktime', webm:'video/webm', m4v:'video/mp4',
};

const ascii = (bytes, from, to) => String.fromCharCode(...bytes.slice(from, to));

function sniff(bytes) {
  const head = bytes.slice(0, 512);
  if (ascii(head,0,5) === '%PDF-') return 'application/pdf';
  if (head[0] === 0x89 && ascii(head,1,4) === 'PNG') return 'image/png';
  if (head[0] === 0xff && head[1] === 0xd8) return 'image/jpeg';
  if (ascii(head,0,4) === 'GIF8') return 'image/gif';
  if (ascii(head,0,4) === 'RIFF' && ascii(head,8,12) === 'WEBP') return 'image/webp';
  if (head[0] === 0x42 && head[1] === 0x4d) return 'image/bmp';
  if ((head[0] === 0x49 && head[1] === 0x49) || (head[0] === 0x4d && head[1] === 0x4d)) return 'image/tiff';
  if (ascii(head,4,12).includes('ftyphei') || ascii(head,4,12).includes('ftypmif')) return 'image/heic';
  if (ascii(head,4,8) === 'ftyp') {
    const brand = ascii(head,8,12);
    if (brand.startsWith('M4A')) return 'audio/mp4';
    if (brand.startsWith('qt')) return 'video/quicktime';
    if (brand.startsWith('avif')) return 'image/avif';
    return 'video/mp4';
  }
  if (head[0] === 0x50 && head[1] === 0x4b) return 'application/zip';
  const text = ascii(head,0,Math.min(head.length,256)).trimStart().toLowerCase();
  if (text.startsWith('<?xml') || text.startsWith('<svg')) return 'image/svg+xml';
  if (head[0] === 0x49 && head[1] === 0x44 && head[2] === 0x33) return 'audio/mpeg';
  return '';
}

function extensionOf(mime, name) {
  const fromName = (name.match(/\.([a-z0-9]{1,5})$/i) || [])[1];
  if (fromName) return '.' + fromName.toLowerCase();
  const entry = Object.entries(byExtension).find(([, value]) => value === mime);
  return entry ? '.' + entry[0] : '';
}

function fileName(url, mime) {
  let name = url.pathname.split('/').pop() || '';
  try { name = decodeURIComponent(name); } catch { name = ''; }
  name = name.replace(/[\\/:*?"<>|\p{C}]/gu, '_').trim().slice(0, 160);
  const extension = extensionOf(mime, name);
  if (!name || !/\.[a-z0-9]{1,5}$/i.test(name)) name = 'linked-file' + (extension || '');
  return name;
}

async function read(response) {
  if (!response.ok || !response.body) throw new Error(blocked);
  const declared = Number(response.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > limit) throw new Error(tooLarge);
  const reader = response.body.getReader();
  const parts = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) { void reader.cancel(); throw new Error(tooLarge); }
    parts.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) { bytes.set(part, offset); offset += part.length; }
  return bytes;
}

self.onmessage = async ({ data }) => {
  let url;
  try { url = new URL(typeof data === 'string' ? data : data.url); } catch { url = null; }
  if (!url || (url.protocol !== 'https:' && url.protocol !== 'http:') || url.username || url.password ||
      !url.hostname.includes('.') || /(^\[|\.$|\.\d+$|\.(?:local|internal|localhost|lan|home|arpa)$)/i.test(url.hostname)) {
    self.postMessage({ error: 'Use a public http or https link without a username or password.' });
    return;
  }

  let response;
  let viaWorker = false;
  try {
    response = await fetch(url.toString(), {
      mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', redirect: 'follow',
      headers: { Accept: '*/*' },
    });
  } catch {
    try {
      response = await fetch('/api/fetch?url=' + encodeURIComponent(url.toString()), { cache: 'no-store' });
      viaWorker = response.headers.get('X-Link-Passthrough') === '1';
      if (!viaWorker) throw new Error(blocked);
    } catch {
      self.postMessage({ error: blocked });
      return;
    }
  }

  let bytes;
  try { bytes = await read(response); } catch (error) {
    self.postMessage({ error: error && error.message ? error.message : blocked });
    return;
  }

  const declared = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  const guessed = sniff(bytes);
  const fromName = byExtension[(extensionOf('', fileName(url, '')) || '').replace('.', '')];
  const mime = declared && declared !== 'application/octet-stream' && declared !== 'binary/octet-stream'
    ? declared
    : (guessed || fromName || 'application/octet-stream');

  const file = new File([bytes], fileName(url, mime), { type: mime });
  self.postMessage({ file, viaWorker, mime });
};
