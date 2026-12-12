import {nativeSaveToDownloads} from './app-bridge';

/** A browser can confirm dispatch only. Android can also confirm the write. */
export async function downloadLocal(blob: Blob, name: string) {
  if (await nativeSaveToDownloads(blob, name)) return 'Saved to Downloads.';
  const url = URL.createObjectURL(blob);
  try {
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    try { a.click(); } finally { a.remove(); }
    return 'Download started.';
  } finally { window.setTimeout(()=>URL.revokeObjectURL(url), 30000); }
}
