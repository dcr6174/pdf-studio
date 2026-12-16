'use client';

import {useRef,useState} from 'react';
import Link from '@/components/browser-link';
import {UtilityExample} from '@/components/utility-example';
import {StudioGlyph} from '@/components/studio-glyph';
import {LockKeyhole, ScanSearch, UploadCloud} from 'lucide-react';
import {qrChecker,qrCheckerGuides} from '@/lib/qr-checker-info';
import {inspectQrPayload,inspectSummary,type QrInspection} from '@/lib/qr-inspect';
import workerURL from '@/lib/qr-scan-worker.ts?worker&url';
import './audio-studio.css';
import './qr-checker.css';

type Reply = {text?: string; failed?: true};
const allowedTypes = ['image/png','image/jpeg','image/webp','image/bmp','image/avif'];
const maxBytes = 15 * 1024 * 1024;
function readFrame(worker: Worker, canvas: HTMLCanvasElement, source: CanvasImageSource, width: number, height: number, limit: number) {
  const scale = Math.min(1, limit / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext('2d', {willReadFrequently:true});
  if (!context) throw new Error('Could not open the image for reading.');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  const {data} = context.getImageData(0, 0, canvas.width, canvas.height);
  worker.postMessage({rgba:data,width:canvas.width,height:canvas.height}, [data.buffer]);
}
function decodeImage(file: File) {
  return new Promise<string>((resolve, reject) => {
    void (async () => {
      const canvas = document.createElement('canvas');
      if (!file.size || file.size > maxBytes) return reject(new Error('Choose an image smaller than 15 MB.'));
      if (file.type ? !allowedTypes.includes(file.type) : !/\.(png|jpe?g|webp|bmp|avif)$/i.test(file.name)) return reject(new Error('Choose a PNG, JPEG, WebP, BMP or AVIF image.'));
      let bitmap: ImageBitmap;
      try { bitmap = await createImageBitmap(file); } catch { return reject(new Error('This browser could not open that image. Try a PNG or JPEG.')); }
      const worker = new Worker(new URL(workerURL, window.location.origin), {type:'module'});
      const done = (text: string | null, message?: string) => { worker.terminate(); if (text === null) reject(new Error(message ?? 'No QR code was found in that image.')); else resolve(text); };
      worker.onerror = () => done(null, 'The reader could not start. Reload the page and try again.');
      worker.onmessage = ({data}: MessageEvent<Reply>) => {
        if (data.text !== undefined) done(data.text);
        else if (data.failed) done(null, 'The image could not be read. Try the original, uncropped picture.');
        else done(null, 'No QR code found. Crop around the code with its full white border, then try again.');
      };
      try { readFrame(worker, canvas, bitmap, bitmap.width, bitmap.height, 1800); } catch (error) { done(null, error instanceof Error ? error.message : 'The image could not be read.'); }
      finally { bitmap.close(); }
    })();
  });
}

export function QrCheckerWorkspace() {
  const fileInput = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const [inspection, setInspection] = useState<QrInspection | null>(null);
  const [source, setSource] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  function read(value: string, from: string) {
    setText(value); setSource(from); setError('');
    setInspection(inspectQrPayload(value));
  }
  async function pick(file: File | undefined) {
    if (!file) return;
    setBusy(true); setError('');
    try { const value = await decodeImage(file); read(value, file.name); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'That image could not be read.'); }
    finally { setBusy(false); }
  }
  const problems = inspection?.findings.filter(finding => finding.level === 'problem') ?? [];
  const notes = inspection?.findings.filter(finding => finding.level === 'note') ?? [];
  return <main className="qrchk-page">
    <Link className="audio-back" href="/utilities">Back to utilities</Link>
    <header className="audio-heading"><div><p className="audio-eyebrow">PDF STUDIO / UTILITIES</p><StudioGlyph id={qrChecker.slug} category="utilities" size={46}/><h1>{qrChecker.title}</h1><p>{qrChecker.description}</p></div><span className="audio-local"><LockKeyhole size={16} aria-hidden="true"/> On your device</span></header>
    <div className="audio-grid">
      <section className="audio-panel" aria-labelledby="qrchk-input"><h2 id="qrchk-input">1. Give the checker the payload</h2>
        <div className="audio-fields"><label>Text or address the code shows<textarea value={text} maxLength={4000} spellCheck={false} onChange={event => read(event.target.value, '')} placeholder="https://example.com/page"/></label></div>
        <div className="audio-actions">
          <button type="button" onClick={() => fileInput.current?.click()} disabled={busy}><UploadCloud size={16} aria-hidden="true"/> {busy ? 'Reading the image…' : 'Read a QR image instead'}</button>
          {text && <button type="button" onClick={() => { setText(''); setInspection(null); setSource(''); setError(''); }}>Clear</button>}
        </div>
        <input ref={fileInput} hidden type="file" accept={allowedTypes.join(',')} onChange={event => { void pick(event.target.files?.[0]); event.target.value = ''; }}/>
        <p>{source ? 'Read from ' + source + '. The image stayed on this device.' : 'Paste what the code shows, or read it from a photo. Nothing is uploaded.'}</p>
        {error && <p className="audio-error" role="alert">{error}</p>}
      </section>
      <section className="audio-panel" aria-labelledby="qrchk-result"><h2 id="qrchk-result">2. Read the verdict</h2>
        {!inspection ? <p>The verdict appears here as you type or after an image is read.</p> : <>
          <p className="qrchk-verdict" data-level={problems.length ? 'problem' : 'ok'}><ScanSearch size={18} aria-hidden="true"/> {inspectSummary(inspection)}</p>
          <p className="qrchk-kind">Kind: {inspection.kind} · {inspection.bytes} bytes</p>
          {problems.length > 0 && <ul className="qrchk-findings">{problems.map(finding => <li key={finding.label} data-level="problem"><strong>{finding.label}.</strong> {finding.detail}</li>)}</ul>}
          {notes.length > 0 && <ul className="qrchk-findings">{notes.map(finding => <li key={finding.label} data-level="note"><strong>{finding.label}.</strong> {finding.detail}</li>)}</ul>}
          {!inspection.findings.length && <p>Nothing in the payload looks wrong. That says nothing about the site behind it: check the address itself before you open it.</p>}
        </>}
        <p>This reads the payload only. It never opens the link, and it cannot tell you whether a destination is honest.</p>
      </section>
    </div>
    <section aria-label="QR checker guides"><h2>Worked guides</h2>{qrCheckerGuides.map(guide => <UtilityExample key={guide.slug} guide={guide}/>)}<p><Link className="audio-back" href="/utilities/qr-generator">Make a QR code</Link></p><p><Link className="audio-back" href="/utilities/qr-scanner">Read a QR code from a photo or camera</Link></p></section>
  </main>;
}
