'use client';

import {useMemo,useState} from 'react';
import Link from '@/components/browser-link';
import {UtilityExample} from '@/components/utility-example';
import {StudioGlyph} from '@/components/studio-glyph';
import {Download, LockKeyhole, QrCode} from 'lucide-react';
import {BULK_LIMIT,bulkSvg,bulkZip,parseBulkLines,type BulkEntry} from '@/lib/bulk-qr';
import {makeQr,qrPath,QR_MARGIN} from '@/lib/qr-generate';
import {bulkQr,bulkQrGuides} from '@/lib/bulk-qr-info';
import './audio-studio.css';
import './bulk-qr.css';

type Mode = 'text' | 'link';
const sample = 'https://pdf-studio.in/utilities/qr-generator\nhttps://pdf-studio.in/utilities/qr-scanner\nhttps://pdf-studio.in/utilities/qr-code-checker';

function Thumb({entry}:{entry:BulkEntry}) {
  const grid = makeQr(entry.payload), size = grid.length + QR_MARGIN * 2;
  return <svg className="bulkqr-thumb" viewBox={'0 0 ' + size + ' ' + size} width={120} height={120} shapeRendering="crispEdges" role="img" aria-label={'QR code for ' + entry.line}><rect width={size} height={size} fill="#fff"/><path fill="#111827" d={qrPath(grid)}/></svg>;
}

async function pngBytes(entry: BulkEntry) {
  const svg = bulkSvg(entry);
  const image = new Image();
  const loaded = new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error('The code for line ' + entry.index + ' could not be drawn.')); });
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await loaded;
  const scale = 12;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = image.width * scale;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('PNG export is not available in this browser. Use SVG codes from the generator instead.');
  context.imageSmoothingEnabled = false;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('PNG export failed for line ' + entry.index + '.');
  return new Uint8Array(await blob.arrayBuffer());
}

export function BulkQrWorkspace() {
  const [text, setText] = useState(sample);
  const [mode, setMode] = useState<Mode>('link');
  const [entries, setEntries] = useState<BulkEntry[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const lines = useMemo(() => text.split(/\r\n?|\n/).filter(line => line.trim()).length, [text]);
  function make() {
    setError('');
    try { setEntries(parseBulkLines(text, mode)); }
    catch (failure) { setEntries(null); setError(failure instanceof Error ? failure.message : 'That list could not be read.'); }
  }
  async function download() {
    if (!entries) return;
    setBusy(true); setError('');
    try {
      const pngs = new Map<number, Uint8Array>();
      for (const entry of entries) pngs.set(entry.index, await pngBytes(entry));
      const bytes = bulkZip(entries, entry => pngs.get(entry.index)!);
      const url = URL.createObjectURL(new Blob([bytes as BlobPart], {type:'application/zip'}));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'pdf-studio-qr-codes.zip';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'The ZIP could not be built.'); }
    finally { setBusy(false); }
  }
  return <main className="bulkqr-page">
    <Link className="audio-back" href="/utilities">Back to utilities</Link>
    <header className="audio-heading"><div><p className="audio-eyebrow">PDF STUDIO / UTILITIES</p><StudioGlyph id={bulkQr.slug} category="utilities" size={46}/><h1>{bulkQr.title}</h1><p>{bulkQr.description}</p></div><span className="audio-local"><LockKeyhole size={16} aria-hidden="true"/> On your device</span></header>
    <div className="audio-grid">
      <section className="audio-panel" aria-labelledby="bulkqr-input"><h2 id="bulkqr-input">1. Paste the list</h2>
        <div className="audio-fields">
          <label>One value per line<textarea value={text} maxLength={60000} spellCheck={false} onChange={event => { setText(event.target.value); setEntries(null); }} placeholder="https://example.com/room-1"/></label>
          <label>What the lines are<select value={mode} onChange={event => { setMode(event.target.value as Mode); setEntries(null); setError(''); }}><option value="link">Web links, checked for a complete address</option><option value="text">Plain text, encoded as written</option></select></label>
        </div>
        <div className="audio-actions"><button className="audio-primary" type="button" onClick={make}><QrCode size={18} aria-hidden="true"/> Make {lines || 0} code{lines === 1 ? '' : 's'}</button></div>
        <p>{lines} line{lines === 1 ? '' : 's'}, up to {BULK_LIMIT} per batch. Each value must fit in 420 bytes. Nothing is uploaded.</p>
        {error && <p className="audio-error" role="alert">{error}</p>}
      </section>
      <section className="audio-panel" aria-labelledby="bulkqr-output"><h2 id="bulkqr-output">2. Download the batch</h2>
        {!entries ? <p>Your codes appear here after you make them.</p> : <>
          <p>{entries.length} code{entries.length === 1 ? '' : 's'} ready. The ZIP holds one PNG per line plus index.csv with the exact value of each file.</p>
          <div className="bulkqr-grid">{entries.slice(0, 8).map(entry => <figure key={entry.file}><Thumb entry={entry}/><figcaption>{entry.file}</figcaption></figure>)}</div>
          {entries.length > 8 && <p>Showing the first 8 of {entries.length}. All of them are in the ZIP.</p>}
          <div className="audio-actions"><button className="audio-primary" type="button" onClick={() => void download()} disabled={busy}><Download size={16} aria-hidden="true"/> {busy ? 'Building the ZIP…' : 'Download ZIP'}</button></div>
        </>}
        <p>Keep the white border on every code. Scan two from the batch before printing.</p>
      </section>
    </div>
    <section aria-label="Bulk QR guides"><h2>Worked guides</h2>{bulkQrGuides.map(guide => <UtilityExample key={guide.slug} guide={guide}/>)}<p><Link className="audio-back" href="/utilities/qr-generator">Make a single QR code</Link></p><p><Link className="audio-back" href="/utilities/qr-code-checker">Check a payload before you trust it</Link></p></section>
  </main>;
}
