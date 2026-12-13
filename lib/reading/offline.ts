import { comics } from './samples';
// Store only application resources. Files and reading state have a separate
// opt-in IndexedDB lifecycle. The shared worker reads caches by request URL.
const cacheName = 'psw-3-reader';

export async function prepareOffline() {
  if (!navigator.serviceWorker?.controller || !('caches' in window))
    throw Error('Offline storage is unavailable.');
  await Promise.all([
    import('./open'),
    import('./archives'),
    import('pdfjs-dist'),
    import('marked'),
    import('./annotated'),
  ]);
  await document.fonts.ready;
  const urls = new Set(['/read', '/manifest.webmanifest', '/pdf.worker.min.mjs']);
  for (const comic of comics) {
    urls.add('/reader/' + comic.slug + '.webp');
    urls.add('/reader/' + comic.slug + '-cover.webp');
  }
  for (const resource of performance.getEntriesByType('resource')) {
    const url = new URL(resource.name);
    if (
      url.origin === location.origin &&
      !url.search &&
      /^\/(?:_next\/static|fonts)\/[-a-zA-Z0-9_./]+\.(?:js|css|woff2?|ttf)$/.test(url.pathname)
    )
      urls.add(url.pathname);
  }
  const cache = await caches.open(cacheName);
  await cache.addAll([...urls]);
}

export async function clearOffline() {
  if ('caches' in window) await caches.delete(cacheName);
}
