'use client';

import {useMemo,useState} from 'react';
import {ArrowLeft,Download,Printer,ShieldCheck} from 'lucide-react';
import {PAPERS,paperShapes,type PaperId} from '@/lib/paper-patterns';
import {SHEETS,type SheetId} from '@/lib/poster-tiling';
import {exportFilename} from '@/lib/export-filename';
import {downloadLocal} from '@/lib/download-local';
import Link from './browser-link';
import './paper-studio.css';

const toMm = (points: number) => Math.round((points / 72) * 25.4);
const sizeText = (sheet: SheetId) => toMm(SHEETS[sheet].width) + ' × ' + toMm(SHEETS[sheet].height) + ' mm';

export function PaperStudio() {
  const [paper, setPaper] = useState<PaperId>('grid');
  const [sheet, setSheet] = useState<SheetId>('a4');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const width = SHEETS[sheet].width;
  const height = SHEETS[sheet].height;
  const shapes = useMemo(() => paperShapes(paper, sheet), [paper, sheet]);
  const chosen = PAPERS.find((entry) => entry.id === paper);

  async function save() {
    setBusy(true); setError(''); setStatus('Drawing the page…');
    try {
      const {paperPdf} = await import('@/lib/paper-patterns');
      const result = await paperPdf(paper, sheet);
      const blob = new Blob([result.bytes as BlobPart], {type: 'application/pdf'});
      await downloadLocal(blob, exportFilename('Printable paper', chosen?.label ?? 'Paper', SHEETS[sheet].label));
      setStatus('Download started.');
    } catch (e) {
      setStatus('');
      setError(e instanceof Error ? e.message : 'Could not draw that page. Try another type.');
    } finally {
      setBusy(false);
    }
  }

  return <main className="pp-main">
    <nav><Link href="/tools"><ArrowLeft size={16} /> PDF tools</Link></nav>
    <div className="pp-workspace">
      <section className="pp-stage" aria-label="Preview">
        <svg viewBox={'0 0 ' + width + ' ' + height} className="pp-preview" role="img"
          aria-label={(chosen?.label ?? 'Paper') + ' on ' + SHEETS[sheet].label}>
          {shapes.map((shape, index) => {
            if (shape.kind === 'line') return <line key={index} x1={shape.x1} y1={height - shape.y1} x2={shape.x2} y2={height - shape.y2} strokeWidth={shape.weight} />;
            if (shape.kind === 'dot') return <circle key={index} cx={shape.x} cy={height - shape.y} r={shape.r} />;
            if (shape.kind === 'poly') return <polygon key={index} points={shape.points.map(([x, y]) => x + ',' + (height - y)).join(' ')} strokeWidth={shape.weight} />;
            return <text key={index} x={shape.x} y={height - shape.y} fontSize={shape.size}>{shape.text}</text>;
          })}
        </svg>
        <p>{SHEETS[sheet].label} · {sizeText(sheet)} · printed at 100%</p>
      </section>
      <aside className="pp-panel">
        <fieldset disabled={busy}>
          <legend>Paper</legend>
          <div className="pp-types">
            {PAPERS.map((entry) => <button key={entry.id} type="button" aria-pressed={paper === entry.id}
              onClick={() => { setPaper(entry.id); setStatus(''); setError(''); }}>
              <b>{entry.label}</b><small>{entry.note}</small>
            </button>)}
          </div>
        </fieldset>
        <fieldset disabled={busy}>
          <legend>Sheet</legend>
          <div className="pp-sheets">
            {(Object.keys(SHEETS) as SheetId[]).map((id) => <button key={id} type="button"
              aria-pressed={sheet === id} onClick={() => setSheet(id)}>
              {SHEETS[id].label}<small>{sizeText(id)}</small>
            </button>)}
          </div>
        </fieldset>
        <button className="pp-cta" disabled={busy} onClick={save}><Download size={18} />Download PDF</button>
        <p className="pp-note"><Printer size={16} /> Print at 100% or Actual size. Turn off Fit to page, or the squares stop being 5 mm.</p>
      </aside>
    </div>
    <div className="pp-status" role="status">{status}</div>
    {error && <p className="pp-error" role="alert">{error}</p>}
    <footer><p><ShieldCheck size={19} /> Drawn in this browser as vector lines. Nothing is uploaded and there is no account.</p>
      <p>Every pattern is measured in millimetres, so a printed square, hexagon or staff is the size it says. The preview is the same geometry the PDF draws.</p></footer>
  </main>;
}
