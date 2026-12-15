/** A browser can confirm dispatch only. */
export async function downloadLocal(blob: Blob, name: string) {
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
