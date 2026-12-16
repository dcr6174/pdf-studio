'use client';

import {useMemo,useState} from 'react';
import Link from '@/components/browser-link';
import {UtilityExample} from '@/components/utility-example';
import {StudioGlyph} from '@/components/studio-glyph';
import {Download, LockKeyhole} from 'lucide-react';
import {barcodePairPng,barcodePairSvg} from '@/lib/barcode-pair';
import {barcodePair,barcodePairGuides} from '@/lib/barcode-pair-info';
import {formats,HEIGHT,MODULES,makeBarcode,type BarcodeFormat} from '@/lib/linear-barcode';
import {CAPTION_BAND,captionFit} from '@/lib/barcode-pair';
import './audio-studio.css';
import './barcode-pair.css';

function download(blob: Blob, extension: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'pdf-studio-barcode.' + extension;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function BarcodePairWorkspace() {
  const [format, setFormat] = useState<BarcodeFormat>('ean13');
  const [value, setValue] = useState<string>(formats.ean13.sample);
  const [caption, setCaption] = useState('Shelf label');
  const [width, setWidth] = useState(60);
  const attempt = useMemo(() => {
    try { return {barcode: makeBarcode(format, value), artwork: barcodePairSvg(format, value, caption, width), error: ''}; }
    catch (failure) { return {barcode: null, artwork: '', error: failure instanceof Error ? failure.message : 'That barcode could not be drawn.'}; }
  }, [format, value, caption, width]);
  const built = attempt.barcode ? attempt : null;
  const error = attempt.error;
  const fitted = captionFit(caption.trim().slice(0, 60));
  const line = fitted.text;
  const viewHeight = HEIGHT + (line ? CAPTION_BAND : 0);
  return <main className="bcpair-page">
    <Link className="audio-back" href="/utilities">Back to utilities</Link>
    <header className="audio-heading"><div><p className="audio-eyebrow">PDF STUDIO / UTILITIES</p><StudioGlyph id={barcodePair.slug} category="utilities" size={46}/><h1>{barcodePair.title}</h1><p>{barcodePair.description}</p></div><span className="audio-local"><LockKeyhole size={16} aria-hidden="true"/> On your device</span></header>
    <div className="audio-grid">
      <section className="audio-panel" aria-labelledby="bcpair-input"><h2 id="bcpair-input">1. Set the barcode and the line under it</h2>
        <div className="audio-fields">
          <label>Format<select value={format} onChange={event => { const next = event.target.value as BarcodeFormat; setFormat(next); setValue(formats[next].sample); }}>{Object.entries(formats).map(([key, profile]) => <option key={key} value={key}>{profile.name}</option>)}</select></label>
          <label>Digits<input value={value} inputMode="numeric" autoComplete="off" spellCheck={false} maxLength={13} onChange={event => setValue(event.target.value)}/></label>
          <label>Caption under the barcode<input value={caption} maxLength={60} onChange={event => setCaption(event.target.value)} placeholder="Product name or shelf code"/></label>
          <label>Printed width in mm<input type="number" min={30} max={200} step={5} value={width} onChange={event => setWidth(Number(event.target.value))}/></label>
        </div>
        <p>The check digit is added when you leave it off, and checked when you include it.</p>
        {error && <p className="audio-error" role="alert">{error}</p>}
      </section>
      <section className="audio-panel" aria-labelledby="bcpair-output"><h2 id="bcpair-output">2. Preview and download</h2>
        {built ? <>
          <svg className="bcpair-paper" viewBox={'0 0 ' + MODULES + ' ' + viewHeight} role="img" aria-label={formats[format].name + ' ' + built.barcode.digits + (line ? ', ' + line : '')}>
            <rect width={MODULES} height={viewHeight} fill="#fff"/>
            <g fill="#000" shapeRendering="crispEdges">{built.barcode.bars.map(bar => <rect key={bar.x + ':' + bar.y} x={bar.x} y={bar.y} width={1} height={bar.height}/>)}</g>
            <g fill="#000" textAnchor="middle" fontFamily="monospace" fontSize={7}>{built.barcode.text.map(part => <text key={part.x} x={part.x} y={part.y}>{part.digit}</text>)}</g>
            {line && <text x={MODULES / 2} y={HEIGHT + 11} textAnchor="middle" fontFamily="system-ui,Segoe UI,Arial,sans-serif" fontSize={fitted.fontSize} fill="#111827">{line}</text>}
          </svg>
          <div className="audio-actions">
            <button type="button" onClick={() => download(new Blob([built.artwork], {type:'image/svg+xml'}), 'svg')}><Download size={16} aria-hidden="true"/> Download SVG</button>
            <button type="button" onClick={() => { void barcodePairPng(built.artwork).then(blob => download(blob, 'png')).catch(() => undefined); }}><Download size={16} aria-hidden="true"/> Download PNG</button>
          </div>
        </> : <p>The artwork appears here when the digits are valid.</p>}
        <p>Keep the white margin on both sides. Scan one printed proof before the run.</p>
      </section>
    </div>
    <section aria-label="Barcode with text guides"><h2>Worked guides</h2>{barcodePairGuides.map(guide => <UtilityExample key={guide.slug} guide={guide}/>)}<p><Link className="audio-back" href="/utilities/barcode-generator">Make a bare EAN or UPC barcode</Link></p><p><Link className="audio-back" href="/utilities/retail-barcode-label-sheet">Lay out a whole sheet of retail labels</Link></p></section>
  </main>;
}
