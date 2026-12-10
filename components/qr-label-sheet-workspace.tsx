'use client';

import {useState, useSyncExternalStore} from 'react';
import {nativeSaveToDownloads} from '@/lib/app-bridge';
import {QR_MARGIN, qrPath} from '@/lib/qr-generate';
import {
  exportQrLabelSheet, makeQrLabelSheet, qrLabelCaption, qrLabelLayouts,
  qrLabelPapers, QR_SAMPLE, type QrLabelOptions, type QrSheet,
} from '@/lib/qr-label-sheet';

const subscribe = () => () => {};

export function QrLabelSheetWorkspace() {
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const [input, setInput] = useState('');
  const [paper, setPaper] = useState<QrLabelOptions['paper']>('a4');
  const [layout, setLayout] = useState<QrLabelOptions['layout']>('labels');
  const [copies, setCopies] = useState('1');
  const [sheet, setSheet] = useState<QrSheet | null>(null);
  const [page, setPage] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function invalidate() {
    setSheet(null);
    setError('');
    setPage(0);
  }
  async function download() {
    if (!sheet || busy) return;
    setBusy(true);
    setError('');
    try {
      const data = await exportQrLabelSheet(sheet);
      const blob = new Blob([new Uint8Array(data)], {type: 'application/pdf'});
      const filename = 'pdf-studio-qr-labels.pdf';
      if (await nativeSaveToDownloads(blob, filename)) return;
      const url = URL.createObjectURL(blob);
      const link = Object.assign(document.createElement('a'), {href: url, download: filename});
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      setError('Could not create the PDF. Please try again with fewer labels.');
    } finally {
      setBusy(false);
    }
  }
  const geometry = sheet?.geometry;

  return <>
    <div className="qr-sheet-layout" aria-busy={busy}>
      <form className="qr-sheet-panel" onSubmit={event => {
        event.preventDefault();
        try {
          setSheet(makeQrLabelSheet(input, {paper, layout, copies: Number(copies)}));
          setPage(0);
          setError('');
        } catch (failure) {
          setSheet(null);
          setError(failure instanceof Error ? failure.message : 'Could not make a label sheet.');
        }
      }}>
        <h2>1. Add your codes</h2>
        <label htmlFor="qr-sheet-values">Links or text</label>
        <p id="qr-sheet-help">One value per line. To add captions, paste two columns from a spreadsheet: caption first, then the value. Printed captions support Latin text; QR contents can use other scripts.</p>
        <textarea id="qr-sheet-values" value={input} onChange={event => {setInput(event.target.value); invalidate();}}
          maxLength={65_536} rows={7} aria-describedby="qr-sheet-help" spellCheck={false} autoCapitalize="none" autoComplete="off"/>
        <button type="button" className="qr-sheet-secondary" disabled={!ready} onClick={() => {
          setInput(QR_SAMPLE); invalidate();
        }}>Load sample labels</button>
        <h2>2. Choose your print layout</h2>
        <div className="qr-sheet-options">
          <label>Paper
            <select value={paper} onChange={event => {setPaper(event.target.value as typeof paper); invalidate();}}>
              {Object.entries(qrLabelPapers).map(([key, option]) => <option key={key} value={key}>{option.label}</option>)}
            </select>
          </label>
          <label>Label size
            <select value={layout} onChange={event => {setLayout(event.target.value as typeof layout); invalidate();}}>
              {Object.entries(qrLabelLayouts).map(([key, option]) => <option key={key} value={key}>{option.label}</option>)}
            </select>
          </label>
          <label>Copies per code
            <input type="number" min={1} max={60} required value={copies}
              onChange={event => {setCopies(event.target.value); invalidate();}}/>
          </label>
        </div>
        <button className="qr-sheet-primary" type="submit" disabled={!ready || busy}>Build label sheet</button>
        {error && <p className="qr-sheet-error" role="alert">{error}</p>}
      </form>
      <section className="qr-sheet-panel qr-sheet-preview" aria-labelledby="qr-sheet-preview-title">
        <h2 id="qr-sheet-preview-title">3. Preview and download</h2>
        <p aria-live="polite">{sheet ? `${sheet.count} labels · ${sheet.pages.length} ${sheet.pages.length === 1 ? 'page' : 'pages'} · ${qrLabelPapers[paper].label}`
          : 'Build a label sheet to see how it will print.'}</p>
        {sheet && geometry && <>
          <div className="qr-sheet-actions">
            <button type="button" className="qr-sheet-primary" disabled={busy} onClick={download}>{busy ? 'Making PDF…' : 'Download PDF'}</button>
            {sheet.pages.length > 1 && <div className="qr-sheet-pages">
              <button type="button" disabled={page === 0} onClick={() => setPage(p => p - 1)}>Previous</button>
              <span aria-live="polite">{page + 1} / {sheet.pages.length}</span>
              <button type="button" disabled={page === sheet.pages.length - 1} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>}
          </div>
          <svg className="qr-sheet-paper" role="img" aria-label={'Label sheet, page ' + (page + 1)}
            viewBox={`0 0 ${geometry.width} ${geometry.height}`}>
            <rect width={geometry.width} height={geometry.height} fill="white"/>
            {sheet.pages[page].map(({grid, caption}, index) => {
              const {x, y} = geometry.position(index);
              const scale = geometry.codeSize / (grid.length + 2 * QR_MARGIN);
              return <g key={index} transform={`translate(${x},${y})`}>
                <rect width={geometry.labelWidth} height={geometry.labelHeight} fill="#fff" stroke="#8a8a8a" strokeWidth={.45}/>
                <path d={qrPath(grid)} transform={`translate(${(geometry.labelWidth - geometry.codeSize) / 2},${(geometry.labelHeight - geometry.codeSize - 12) / 2}) scale(${scale})`}/>
                <svg x="6" width={geometry.labelWidth - 12} height={geometry.labelHeight} overflow="hidden">
                  <text x={(geometry.labelWidth - 12) / 2} y={geometry.labelHeight - 7} textAnchor="middle" fontSize="8"
                    fontFamily="Helvetica, Arial">{qrLabelCaption(caption)}</text>
                </svg>
              </g>;
            })}
          </svg>
          <p>Print at <strong>Actual size</strong> or <strong>100%</strong>. Use a full sheet of paper and cut on the outlines. These layouts are not for pre-cut sticker sheets.</p>
        </>}
      </section>
    </div>
  </>;
}
