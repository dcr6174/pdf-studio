'use client';
import {useEffect, useRef, useState, useSyncExternalStore} from 'react';
import {Camera, Download, ImagePlus, Plus, ShieldCheck, Trash2} from 'lucide-react';
import {emptyRentalRow, rentalExamples, RENTAL_MAX_ROWS, reportRows, validateRentalReport, type ReportRow, type Stage} from '@/lib/rental-condition-report';
import {downloadLocal} from '@/lib/download-local';
import './rental-condition-workspace.css';

function PhotoSlot({stage, row, onFile, onRemove}: {stage: Stage; row: ReportRow; onFile: (file: File) => void; onRemove: () => void}) {
  const label = stage === 'before' ? 'Move-in photo' : 'Move-out photo';
  const inputId = 'rental-photo-' + row.id + '-' + stage;
  const imageRef = useRef<HTMLImageElement>(null);
  const blob = row[stage];
  useEffect(() => {
    if (!blob || !imageRef.current) return;
    const next = URL.createObjectURL(blob);
    imageRef.current.src = next;
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return <div className="rental-photo">
    <strong>{label}</strong>
    {/* Never send a private photo to an image optimizer. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {blob ? <img ref={imageRef} alt={label + (row.location.trim() ? ' of ' + row.location.trim() : '')}/> : <div className="rental-photo-empty"><Camera size={23} aria-hidden="true"/><span>No photo added</span></div>}
    <div className="rental-photo-actions">
      <label className="rental-upload" htmlFor={inputId}><ImagePlus size={17} aria-hidden="true"/>{blob ? 'Replace photo' : 'Choose photo'}
        <input id={inputId} type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" aria-label={label} onChange={e => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) onFile(file);
        }}/>
      </label>
      {blob && <button type="button" className="rental-photo-remove" aria-label={'Remove ' + label.toLowerCase()} onClick={onRemove}><Trash2 size={17} aria-hidden="true"/></button>}
    </div>
  </div>;
}
const subscribe = () => () => {};
const sampleButtons = {compare: 'Try move-out comparison', baseline: 'Try move-in record'} as const;

export function RentalConditionWorkspace({title, description}: {title: string; description: string}) {
  const [reportTitle, setReportTitle] = useState('');
  const [rows, setRows] = useState<ReportRow[]>([emptyRentalRow(1)]);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [replace, setReplace] = useState<keyof typeof rentalExamples | 'reset' | null>(null);
  const job = useRef<AbortController | null>(null);
  const sequence = useRef(2);
  const nextLocation = useRef<number | null>(null);
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  useEffect(() => () => job.current?.abort(), []);
  useEffect(() => {
    if (nextLocation.current !== null) {
      document.getElementById('rental-location-' + nextLocation.current)?.focus();
      nextLocation.current = null;
    }
  }, [rows]);
  const active = reportRows(rows);
  const ready = active.length > 0 && active.every(row => row.location.trim());
  const paired = active.filter(row => row.before && row.after).length;
  const incomplete = active.length - paired;
  const edited = Boolean(reportTitle.trim()) || active.length > 0;
  function change(id: number, patch: Partial<ReportRow>) {
    setStatus('');setError('');
    setRows(current => current.map(row => row.id === id ? {...row, ...patch} : row));
  }
  async function run(message: string, operation: (signal: AbortSignal) => Promise<void>) {
    if (job.current) return;
    const controller = new AbortController();
    job.current = controller;
    setBusy(message);setError('');setStatus('');
    try { await operation(controller.signal); }
    catch (e) { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'The action could not be completed. Try again.'); }
    finally { if (job.current === controller) {job.current = null;setBusy('');} }
  }
  function loadExample(key: keyof typeof rentalExamples) {
    void run('Preparing example…', async signal => {
      const {rentalSamplePhoto} = await import('@/lib/rental-condition-photo');
      const example = rentalExamples[key];
      const sample: ReportRow[] = [];
      for (const row of example.rows) sample.push({
        ...row, id: sequence.current++,
        before: row.before ? await rentalSamplePhoto(row.before) : null,
        after: row.after ? await rentalSamplePhoto(row.after) : null,
      });
      signal.throwIfAborted();
      setReportTitle(example.title); setRows(sample); setStatus('Example ready. Review the locations and download the report.');
    });
  }
  function reset() {
    setRows([emptyRentalRow(sequence.current++)]);setReportTitle('');
    setStatus('Report cleared.');setError('');
  }
  function selectAction(key: keyof typeof rentalExamples | 'reset') {
    if (edited) {setReplace(key);return;}
    if (key !== 'reset') loadExample(key);
  }
  function confirm() {
    if (!replace) return;
    const key = replace;setReplace(null);
    if (key === 'reset') reset(); else loadExample(key);
  }
  function selectPhoto(id: number, stage: Stage, file: File) {
    void run('Preparing photo…', async signal => {
      const {prepareRentalPhoto} = await import('@/lib/rental-condition-photo');
      const photo = await prepareRentalPhoto(file, signal);
      change(id, {[stage]: photo});
      setStatus(stage === 'before' ? 'Move-in photo added.' : 'Move-out photo added.');
    });
  }
  function add() {
    if (rows.length >= RENTAL_MAX_ROWS) return;
    const id = sequence.current++;nextLocation.current = id;
    setRows(current => [...current, emptyRentalRow(id)]);
  }
  function exportReport() {
    void run('Preparing PDF…', async signal => {
      validateRentalReport(reportTitle, rows);
      const [engine, response] = await Promise.all([
        import('@/lib/rental-condition-export'),
        fetch('/fonts/NotoSans-Regular.ttf', {signal}),
      ]);
      if (!response.ok) throw Error('The PDF font could not be loaded. Check your connection and try again.');
      const bytes = await engine.makeRentalPdf(reportTitle, rows, await response.arrayBuffer());
      signal.throwIfAborted();
      setStatus(await downloadLocal(new Blob([new Uint8Array(bytes)], {type: 'application/pdf'}), 'rental-condition-report-pdf-studio.pdf'));
    });
  }
  return <section className="rental-studio">
    <header className="rental-hero">
      <div className="rental-brand-mark"><Camera aria-hidden="true" size={23}/></div>
      <div><h1>{title}</h1><p>{description}</p></div>
    </header>
    <div className="rental-layout">
      <div className="rental-editor">
        <fieldset disabled={!hydrated || Boolean(busy) || !!replace} className="rental-fields">
          <div className="rental-examples">
            <strong>See how it works</strong>
            <div>{Object.entries(sampleButtons).map(([key, label]) => <button type="button" key={key} onClick={() => selectAction(key as keyof typeof rentalExamples)}>{label}</button>)}</div>
          </div>
          <label className="rental-text">Report title <span>(optional)</span><input value={reportTitle} maxLength={72} placeholder="e.g. Apartment handover" onChange={e => {setReportTitle(e.target.value);setError('');setStatus('');}}/></label>
          {rows.map((row, i) => <section className="rental-location" key={row.id} aria-label={'Location ' + (i + 1)}>
            <div className="rental-location-head"><h2>Location {i + 1}</h2>{rows.length > 1 && <button className="rental-remove-location" type="button" aria-label={'Remove location ' + (i + 1)} onClick={() => {
              const neighbors = rows.filter(current => current.id !== row.id);
              nextLocation.current = neighbors[Math.min(i, neighbors.length - 1)].id;
              setRows(neighbors);setStatus('Location removed.');setError('');
            }}><Trash2 size={17} aria-hidden="true"/></button>}</div>
            <label className="rental-text">Room or spot<input id={'rental-location-' + row.id} placeholder="e.g. Kitchen counter" value={row.location} maxLength={64} onChange={e => change(row.id, {location: e.target.value})}/></label>
            <div className="rental-photo-pair">{(['before', 'after'] as const).map(stage => <PhotoSlot key={stage} stage={stage} row={row} onFile={file => selectPhoto(row.id, stage, file)} onRemove={() => change(row.id, {[stage]: null})}/>)}</div>
            <label className="rental-text">Condition note <span>(optional)</span><textarea rows={2} maxLength={300} placeholder="What should someone notice?" value={row.note} onChange={e => change(row.id, {note: e.target.value})}/></label>
          </section>)}
          <div className="rental-edit-actions">
            <button type="button" disabled={rows.length >= RENTAL_MAX_ROWS} onClick={add}><Plus size={17} aria-hidden="true"/>Add location</button>
            <button type="button" disabled={!edited} onClick={() => selectAction('reset')}>Clear report</button>
            {edited && <a className="rental-review-link" href="#rental-review-title">Review report ↓</a>}
          </div>
        </fieldset>
        {replace && <div role="group" aria-label="Confirm replacing report" className="rental-confirm">
          <p>{replace === 'reset' ? 'Clear these photos and notes?' : 'Replace your photos and notes with this example?'}</p>
          <button type="button" onClick={confirm}>{replace === 'reset' ? 'Clear photos and notes' : 'Replace with example'}</button>
          <button type="button" onClick={() => setReplace(null)}>Keep editing</button>
        </div>}
      </div>
      <aside className="rental-review" aria-labelledby="rental-review-title">
        <h2 id="rental-review-title" tabIndex={-1}>Review &amp; download</h2>
        <p>{active.length ? active.length + (active.length === 1 ? ' location' : ' locations') + ' · ' + paired + ' paired · ' + incomplete + ' without a full pair' : 'Add a location or start with an example.'}</p>
        {!!active.length && <ul>{active.map((row,i) => <li key={row.id}><strong>{row.location.trim() || 'Unnamed location ' + (i+1)}</strong><span>{row.before && row.after ? 'Both photos added' : row.before ? 'No move-out photo' : row.after ? 'No move-in photo' : 'No photos yet'}</span></li>)}</ul>}
        {!!active.length && !ready && <p>Name each location before downloading.</p>}
        <button type="button" className="rental-primary" disabled={!ready || !hydrated || !!busy || !!replace} onClick={exportReport}><Download size={17} aria-hidden="true"/>Download PDF report</button>
        {busy && <button type="button" onClick={() => {job.current?.abort();setStatus('Cancelled. Your report is unchanged.');}}>Cancel current action</button>}
        <p role="status">{busy || status}</p>
        {error && <p role="alert">{error}</p>}
        <p className="rental-privacy"><ShieldCheck size={17} aria-hidden="true"/>Photos and notes stay in this tab.</p>
        <p>JPEG or PNG, up to 8 MB and 24 megapixels per photo. Up to eight locations. Missing photos are labeled in the PDF; this report does not verify dates or condition.</p>
      </aside>
    </div>
  </section>;
}
