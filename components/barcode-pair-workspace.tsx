'use client';

import {useMemo,useState} from 'react';
import Link from '@/components/browser-link';
import {UtilityExample} from '@/components/utility-example';
import {StudioGlyph} from '@/components/studio-glyph';
import {Download, LockKeyhole} from 'lucide-react';
import {CAPTION_BAND,captionFit,code128PairSvg,barcodePairPng,barcodePairSvg,type PairFormat} from '@/lib/barcode-pair';
import {barcodePair,barcodePairGuides} from '@/lib/barcode-pair-info';
import {code128Encode,code128Modules} from '@/lib/code128';
import {formats,HEIGHT,MODULES,makeBarcode} from '@/lib/linear-barcode';
import './audio-studio.css';
import './barcode-pair.css';

const formatNames: Record<PairFormat, string> = {ean13: 'EAN-13', upca: 'UPC-A', code128: 'Code 128 (any text)'};
const samples: Record<PairFormat, string> = {ean13: formats.ean13.sample, upca: formats.upca.sample, code128: 'PDF-STUDIO-001'};

type Bar = {x: number; y: number; height: number};
type Digit = {x: number; y: number; digit: string};
type Preview = {bars: Bar[]; digits: Digit[]; width: number; height: number; artwork: string};

function download(blob: Blob, extension: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'pdf-studio-barcode.' + extension;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function BarcodePairWorkspace() {
  const [format, setFormat] = useState<PairFormat>('ean13');
  const [value, setValue] = useState<string>(samples.ean13);
  const [caption, setCaption] = useState('Shelf label');
  const [width, setWidth] = useState(60);
  const fitted = captionFit(caption.trim().slice(0, 60));
  const line = fitted.text;
  const attempt = useMemo(() => {
    try {
      if (format === 'code128') {
        const modules = code128Modules(value);
        const encoded = code128Encode(value);
        const bars: Bar[] = [...modules].flatMap((bit, index) => bit === '1' ? [{x: index, y: 1, height: 70}] : []);
        return {preview: {bars, digits: [], width: modules.length, height: HEIGHT + (line ? CAPTION_BAND : 0), artwork: code128PairSvg(value, caption, width)}, error: '', check: 'Checksum ' + encoded.check + ', set ' + encoded.mode};
      }
      const barcode = makeBarcode(format, value);
      return {preview: {bars: barcode.bars, digits: barcode.text, width: MODULES, height: HEIGHT + (line ? CAPTION_BAND : 0), artwork: barcodePairSvg(format, value, caption, width)}, error: '', check: 'Check digit ' + barcode.digits.slice(-1) + (barcode.autoCompleted ? ' calculated' : ' verified')};
    } catch (failure) {
      return {preview: null, error: failure instanceof Error ? failure.message : 'That barcode could not be drawn.', check: ''};
    }
  }, [format, value, caption, width, line]);
  const preview = attempt.preview as Preview | null;
  const error = attempt.error;
  return <main className="bcpair-page">
    <Link className="audio-back" href="/utilities">Back to utilities</Link>
    <header className="audio-heading"><div><p className="audio-eyebrow">PDF STUDIO / UTILITIES</p><StudioGlyph id={barcodePair.slug} category="utilities" size={46}/><h1>{barcodePair.title}</h1><p>{barcodePair.description}</p></div><span className="audio-local"><LockKeyhole size={16} aria-hidden="true"/> On your device</span></header>
    <div className="audio-grid">
      <section className="audio-panel" aria-labelledby="bcpair-input"><h2 id="bcpair-input">1. Set the barcode and the line under it</h2>
        <div className="audio-fields">
          <label>Format<select value={format} onChange={event => { const next = event.target.value as PairFormat; setFormat(next); setValue(samples[next]); }}>{Object.entries(formatNames).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>
          <label>{format === 'code128' ? 'Text to encode' : 'Digits'}<input value={value} inputMode={format === 'code128' ? 'text' : 'numeric'} autoComplete="off" spellCheck={false} maxLength={format === 'code128' ? 40 : 13} onChange={event => setValue(event.target.value)}/></label>
          <label>Caption under the barcode<input value={caption} maxLength={60} onChange={event => setCaption(event.target.value)} placeholder="Product name or shelf code"/></label>
          <label>Printed width in mm<input type="number" min={30} max={200} step={5} value={width} onChange={event => setWidth(Number(event.target.value))}/></label>
        </div>
        <p>{format === 'code128' ? 'Code 128 takes printable ASCII: letters, digits and punctuation, up to 40 characters here. A run of four or more digits is packed two per symbol.' : 'The check digit is added when you leave it off, and checked when you include it.'}</p>
        {error && <p className="audio-error" role="alert">{error}</p>}
      </section>
      <section className="audio-panel" aria-labelledby="bcpair-output"><h2 id="bcpair-output">2. Preview and download</h2>
        {preview ? <>
          <svg className="bcpair-paper" viewBox={'0 0 ' + preview.width + ' ' + preview.height} role="img" aria-label={formatNames[format] + ' ' + value + (line ? ', ' + line : '')}>
            <rect width={preview.width} height={preview.height} fill="#fff"/>
            <g fill="#000" shapeRendering="crispEdges">{preview.bars.map(bar => <rect key={bar.x + ':' + bar.y} x={bar.x} y={bar.y} width={1} height={bar.height}/>)}</g>
            <g fill="#000" textAnchor="middle" fontFamily="monospace" fontSize={7}>{preview.digits.map(part => <text key={part.x} x={part.x} y={part.y}>{part.digit}</text>)}</g>
            {line && <text x={preview.width / 2} y={HEIGHT + 11} textAnchor="middle" fontFamily="system-ui,Segoe UI,Arial,sans-serif" fontSize={fitted.fontSize} fill="#111827">{line}</text>}
          </svg>
          <p className="bcpair-check">{attempt.check}</p>
          <div className="audio-actions">
            <button type="button" onClick={() => download(new Blob([preview.artwork], {type:'image/svg+xml'}), 'svg')}><Download size={16} aria-hidden="true"/> Download SVG</button>
            <button type="button" onClick={() => { void barcodePairPng(preview.artwork).then(blob => download(blob, 'png')).catch(() => undefined); }}><Download size={16} aria-hidden="true"/> Download PNG</button>
          </div>
        </> : <p>The artwork appears here when the value is valid.</p>}
        <p>Keep the white margin on both sides. Scan one printed proof before the run.</p>
      </section>
    </div>
    <section aria-label="Barcode with text guides"><h2>Worked guides</h2>{barcodePairGuides.map(guide => <UtilityExample key={guide.slug} guide={guide}/>)}<p><Link className="audio-back" href="/utilities/barcode-generator">Make a bare EAN or UPC barcode</Link></p><p><Link className="audio-back" href="/utilities/retail-barcode-label-sheet">Lay out a whole sheet of retail labels</Link></p></section>
  </main>;
}
