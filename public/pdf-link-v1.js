// A dedicated, single-use browser worker. The URL is never sent to the app server.
const limit = 50 * 1024 * 1024;
const tooLarge = 'This PDF exceeds 50 MB. Download it first, then choose it from your device.';
const blocked = 'Could not open this link. Use a direct public PDF link or download the file and choose it from your device.';

self.onmessage = async ({data}) => {
  let url;
  try { url = new URL(data); } catch { /* handled below */ }
  if (!url || url.protocol !== 'https:' || url.username || url.password || url.port ||
      !url.hostname.includes('.') || /(^\[|\.$|\.\d+$|\.(?:local|internal|localhost|lan|home|arpa)$)/i.test(url.hostname)) {
    self.postMessage({error:'Use a public HTTPS link without a username, password or custom port.'});
    return;
  }
  try {
    const response = await fetch(url, {
      mode:'cors', credentials:'omit', referrerPolicy:'no-referrer', cache:'no-store', redirect:'error',
      headers:{Accept:'application/pdf'}
    });
    if (!response.ok || !response.body || response.status === 206) {
      self.postMessage({error:blocked}); return;
    }
    const reader = response.body.getReader();
    const parts = [];
    let size = 0;
    if (Number(response.headers.get('content-length')) > limit) {
      self.postMessage({error:tooLarge}); void reader.cancel(); return;
    }
    while (true) {
      const {value,done} = await reader.read();
      if (done) break;
      size += value.length;
      if (size > limit) { self.postMessage({error:tooLarge}); void reader.cancel(); return; }
      parts.push(value);
    }
    let name = url.pathname.split('/').pop();
    try { name = decodeURIComponent(name); } catch { name = ''; }
    name = name.replace(/[\\/:*?"<>|\p{C}]/gu,'_').trim();
    const file = new File(parts, /^.{1,160}\.pdf$/i.test(name) ? name : 'linked-document.pdf', {type:'application/pdf'});
    const start = await file.slice(0,1024).text();
    const end = await file.slice(-4096).text();
    if (!/^\s*%PDF-\d\.\d/.test(start) || !end.includes('%%EOF')) {
      self.postMessage({error:'This link did not return a PDF. Use a direct file link instead of a preview or sign-in page.'});
      return;
    }
    self.postMessage({file});
  } catch { self.postMessage({error:blocked}); }
};
