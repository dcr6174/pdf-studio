'use client';
import { ExportBatch } from './export-batch';
import { useState } from 'react';
import { BusinessDocSheet } from './business-doc-sheet';
import { docStrings, type BusinessDoc } from '@/lib/business-doc';
import { downloadLocal } from '@/lib/download-local';
import type { ExportSlug } from '@/lib/export-tools';
import {
  blank,
  example,
  line,
  shipmentDoc,
  extractRows,
  compareRows,
  type Shipment,
  type Kind,
} from '@/lib/export-shipment';
const ink = '#164b66';
const message = (error: unknown) =>
  error instanceof Error ? error.message : 'Could not finish. Check the selected files.';
export function ExportWorkspace({ slug }: { slug: ExportSlug }) {
  if (slug === 'batch-shipments') return <ExportBatch renderPDF={renderPDF} />;
  if (slug === 'document-checker') return <Checker />;
  if (slug === 'document-bundle') return <Bundle />;
  return <Generator kind={slug} />;
}
async function renderPDF(doc: BusinessDoc) {
  const { businessDocPDF, docFonts } = await import('@/lib/business-doc-pdf');
  const { loadEditingFont, resolveEditingFonts } = await import('@/lib/text-fonts');
  const [regular, bold, italic] = await Promise.all(
    ['sans', 'sans-bold', 'sans-italic'].map(loadEditingFont),
  );
  const fonts = await resolveEditingFonts(docStrings(doc), regular);
  const extra = fonts.filter((f) => !['sans', 'sans-bold', 'sans-italic'].includes(f.id)).map((f) => f.bytes);
  const bytes = await businessDocPDF(doc, { ink }, docFonts(regular.bytes, bold.bytes, italic.bytes, extra));
  return new Uint8Array(bytes);
}
async function savePack(invoice: BusinessDoc, list: BusinessDoc) {
  const { default: Zip } = await import('jszip');
  const zip = new Zip();
  for (const doc of [invoice, list]) zip.file(doc.filename, await renderPDF(doc));
  return downloadLocal(
    await zip.generateAsync({ type: 'blob' }),
    invoice.filename.replace('commercial-invoice', 'shipment-pack').replace(/\.pdf$/, '.zip'),
  );
}
function Generator({ kind }: { kind: Kind | 'shipment-pack' }) {
  const [showList, setShowList] = useState(false);
  const paired = kind === 'shipment-pack';
  const [draft, set] = useState(blank),
    [sample, mark] = useState(false),
    [busy, wait] = useState(false),
    [notice, tell] = useState('');
  const packing = kind === 'packing-list',
    quote = kind === 'proforma-invoice';
  function edit(changes: Partial<Shipment>) {
    set({ ...draft, ...changes });
    tell('');
  }
  function field(k: Exclude<keyof Shipment, 'rows'>, label: string, max = 90, type = 'text') {
    return (
      <label>
        {label}
        <input type={type} maxLength={max} value={draft[k]} onChange={(e) => edit({ [k]: e.target.value })} />
      </label>
    );
  }
  let invoice: BusinessDoc | undefined,
    list: BusinessDoc | undefined,
    problem = '';
  try {
    if (paired) {
      invoice = shipmentDoc(draft, 'commercial-invoice', sample);
      list = shipmentDoc(draft, 'packing-list', sample);
    } else {
      invoice = shipmentDoc(draft, kind, sample);
    }
  } catch (e) {
    problem = message(e);
  }
  const doc = paired && showList ? list : invoice;
  async function download(both = false) {
    if (busy || !doc || (both && (!invoice || !list))) return;
    wait(true);
    tell(both ? 'Building shipment pack…' : 'Preparing PDF…');
    try {
      if (both && invoice && list) {
        tell(await savePack(invoice, list));
      } else {
        const bytes = await renderPDF(doc);
        tell(await downloadLocal(new Blob([bytes], { type: 'application/pdf' }), doc.filename));
      }
    } catch (e) {
      tell(message(e));
    } finally {
      wait(false);
    }
  }
  function reset(useExample: boolean) {
    if (JSON.stringify(draft) !== JSON.stringify(blank()) && !window.confirm('Replace the current entries?'))
      return;
    set(useExample ? example : blank());
    setShowList(false);
    mark(useExample);
    tell('');
  }
  return (
    <div className="ex-layout">
      <fieldset disabled={busy}>
        <div className="ex-actions">
          <button onClick={() => reset(true)}>Try example</button>
          <button onClick={() => reset(false)}>Clear</button>
        </div>
        {sample && <p>Example mode · Downloads are marked as samples. Clear to start your own document.</p>}
        <h2>Shipment details</h2>
        <div className="ex-fields">
          {field('reference', quote ? 'Quote ref' : 'Invoice ref', 16)}
          {field('date', 'Issue date', 10, 'date')}
          {quote && field('expiry', 'Valid through', 10, 'date')}
          {!packing && (
            <label>
              Currency
              <select value={draft.currency} onChange={(e) => edit({ currency: e.target.value })}>
                {['EUR', 'INR', 'USD', 'GBP', 'AUD', 'CAD', 'CHF', 'AED', 'SGD'].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          )}
          {field('origin', 'Country of origin')}
          {field('seller', 'Exporter')}
          {field('from', 'Exporter address', 180)}
          {field('buyer', 'Buyer')}
          {field('to', 'Buyer address', 180)}
          {field('delivery', 'Delivery term and place')}
          {!packing && field('terms', 'Payment terms (optional)', 180)}
        </div>
        <h2>Line items</h2>
        <p>
          {paired
            ? 'Use a unit price per piece and total weights per row. Count each package once. Goods totals exclude separate taxes, freight and insurance.'
            : packing
              ? 'Enter the total packages and weights per row. Count each package once.'
              : 'Prices cover goods only. No separate freight, tax or insurance is added.'}
        </p>
        {draft.rows.map((row, i) => {
          function cell(k: keyof typeof row, label: string, max = 12) {
            return (
              <label>
                {label}
                <input
                  value={row[k]}
                  maxLength={max}
                  inputMode={
                    ['goods', 'sku'].includes(k)
                      ? 'text'
                      : ['qty', 'boxes', 'code'].includes(k)
                        ? 'numeric'
                        : 'decimal'
                  }
                  onChange={(e) =>
                    edit({ rows: draft.rows.map((r, j) => (j === i ? { ...r, [k]: e.target.value } : r)) })
                  }
                />
              </label>
            );
          }
          return (
            <section key={i}>
              <div className="ex-actions">
                <b>Item {i + 1}</b>
                {draft.rows.length > 1 && (
                  <button onClick={() => edit({ rows: draft.rows.filter((_, j) => j !== i) })}>
                    Remove item {i + 1}
                  </button>
                )}
              </div>
              <div className="ex-fields">
                {cell('sku', 'SKU')}
                {cell('goods', 'Description', 100)}
                {cell('code', 'HS code (optional)', 10)}
                {cell('qty', 'Pieces')}
                {!packing && cell('price', 'Unit price')}
                {(packing || paired) && (
                  <>
                    {cell('boxes', 'Packages')}
                    {cell('net', 'Net kg')}
                    {cell('gross', 'Gross kg')}
                  </>
                )}
              </div>
            </section>
          );
        })}
        <button disabled={draft.rows.length >= 100} onClick={() => edit({ rows: [...draft.rows, line()] })}>
          + Add item
        </button>
      </fieldset>
      <aside>
        <h2>Document preview</h2>
        {paired && (
          <div className="ex-switch" role="group" aria-label="Choose PDF preview">
            {['Invoice', 'Packing list'].map((label, index) => (
              <button
                key={label}
                disabled={busy}
                aria-pressed={showList === (index === 1)}
                onClick={() => {
                  setShowList(index === 1);
                  tell('');
                }}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        {doc && <BusinessDocSheet doc={doc} ink={ink} />}
        {problem && <p role="status">{problem}</p>}
        {paired && (
          <>
            <button
              className="ex-primary"
              disabled={!invoice || !list || busy}
              onClick={() => download(true)}
            >
              Download both PDFs (ZIP)
            </button>
            <p>
              The ZIP includes pricing and has no password. For packing details alone, download the packing
              list separately.
            </p>
          </>
        )}
        <button
          className={paired ? 'ex-single' : 'ex-primary'}
          disabled={!doc || busy}
          onClick={() => download()}
        >
          {paired ? (showList ? 'Download packing list PDF' : 'Download invoice PDF') : 'Download PDF'}
        </button>
        <p role="status">{notice}</p>
      </aside>
    </div>
  );
}
async function checkFile(f: File) {
  if (f.size > 20 * 1024 * 1024 || !f.size) throw Error('Choose a non-empty PDF up to 20 MB.');
  if (!(await f.slice(0, 1024).text()).includes('%PDF-')) throw Error('Choose a PDF file.');
}
async function readRows(f: File) {
  await checkFile(f);
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
  const task = pdfjs.getDocument({
    data: new Uint8Array(await f.arrayBuffer()),
    isEvalSupported: false,
    standardFontDataUrl: '/standard_fonts/',
    cMapUrl: '/cmaps/',
    cMapPacked: true,
  });
  try {
    const pdf = await task.promise;
    if (pdf.numPages > 50) throw Error('Use a PDF of 50 pages or fewer.');
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const { items } = await page.getTextContent();
      const text = items
        .map((x) => ('str' in x ? x.str : ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (!text) throw Error('No readable text on page ' + i + '. Run OCR or enter the data manually.');
      pages.push(text);
    }
    return extractRows(pages.join(' '));
  } finally {
    await task.destroy();
  }
}
const emptySide = () => ({ ref: '', items: '', info: '' });
function Checker() {
  const [sides, set] = useState([emptySide(), emptySide()]),
    [busy, wait] = useState(false),
    [confirmed, confirm] = useState(false);
  function update(i: number, changes: Partial<ReturnType<typeof emptySide>>) {
    confirm(false);
    set((prev) => prev.map((s, j) => (i === j ? { ...s, ...changes } : s)));
  }
  async function load(i: number, f: File) {
    wait(true);
    update(i, emptySide());
    try {
      const r = await readRows(f);
      update(i, {
        ...r,
        info:
          !r.items || r.partial
            ? 'Incomplete extraction. Verify every row and enter missing items manually.'
            : 'Verify all extracted quantities against the original.',
      });
    } catch (e) {
      update(i, { info: message(e) });
    } finally {
      wait(false);
    }
  }
  const [a, b] = sides;
  let rows, failure;
  try {
    rows = compareRows(a.items, b.items);
  } catch (e) {
    failure = message(e);
  }
  let result;
  if (rows) {
    const errors = rows.filter((r) => r.invoice !== r.packed).length;
    const refs = a.ref.trim() && b.ref.trim();
    const same = a.ref.trim() === b.ref.trim();
    result = (
      <section role="status">
        <h2>
          {!refs
            ? 'Missing invoice reference'
            : !same
              ? 'Invoice references differ'
              : 'Invoice references match'}
        </h2>
        <p>
          {errors} {errors === 1 ? 'quantity discrepancy' : 'quantity discrepancies'} across {rows.length}{' '}
          SKUs. Only listed rows are compared.
        </p>
        <table>
          <thead>
            <tr>
              <th>SKU</th>
              <th>Invoiced</th>
              <th>Packed</th>
              <th>Check</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.sku}>
                <td>{r.sku}</td>
                <td>{r.invoice ?? 'Missing'}</td>
                <td>{r.packed ?? 'Missing'}</td>
                <td>{r.invoice === r.packed ? 'Match' : 'Review'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    );
  } else {
    result = <p role="alert">{failure}</p>;
  }
  return (
    <fieldset disabled={busy}>
      <p>
        Use PDFs with labelled rows like “SKU CT-S Qty 120”, or type the rows below. Repeated SKUs are added
        together. Case matters. Up to 20 MB and 50 pages per file.
      </p>
      <div className="ex-fields">
        {sides.map((s, i) => (
          <section key={i}>
            <label>
              {i ? 'Packing list PDF' : 'Commercial invoice PDF'}
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void load(i, f);
                }}
              />
            </label>
            <p role="status">{s.info}</p>
            <label>
              Invoice ref
              <input maxLength={80} value={s.ref} onChange={(e) => update(i, { ref: e.target.value })} />
            </label>
            <label>
              SKU and pieces per line
              <textarea
                rows={6}
                maxLength={40000}
                placeholder={'CT-S 120\nCT-M 80'}
                value={s.items}
                onChange={(e) => update(i, { items: e.target.value })}
              />
            </label>
          </section>
        ))}
      </div>
      <label className="ex-confirm">
        <input type="checkbox" checked={confirmed} onChange={(e) => confirm(e.target.checked)} /> I checked
        both lists against the originals.
      </label>
      {busy ? <p>Reading PDF…</p> : confirmed && result}
    </fieldset>
  );
}
function Bundle() {
  const [files, set] = useState<File[]>([]),
    [busy, wait] = useState(false),
    [notice, tell] = useState('');
  function update(next: File[]) {
    set(next);
    tell('');
  }
  async function add(batch: File[]) {
    if (!batch.length) return;
    wait(true);
    try {
      const next = files.concat(batch);
      if (next.length > 20 || next.reduce((s, f) => s + f.size, 0) > 60 * 1024 * 1024)
        throw Error('Choose up to 20 PDFs totalling 60 MB or less.');
      for (const f of batch) await checkFile(f);
      update(next);
    } catch (e) {
      tell(message(e));
    } finally {
      wait(false);
    }
  }
  async function saveZip() {
    wait(true);
    tell('Building ZIP…');
    try {
      const { default: Zip } = await import('jszip');
      const zip = new Zip();
      const names = files.map(
        (f, i) =>
          String(i + 1).padStart(2, '0') +
          '-' +
          f.name
            .replace(/\.pdf$/i, '')
            .replace(/[^a-zA-Z0-9._ -]/g, '_')
            .slice(0, 100) +
          '.pdf',
      );
      files.forEach((f, i) => zip.file(names[i], f));
      zip.file('contents.txt', names.join('\n'));
      tell(await downloadLocal(await zip.generateAsync({ type: 'blob' }), 'pdf-studio-export-bundle.zip'));
    } catch (e) {
      tell(message(e));
    } finally {
      wait(false);
    }
  }
  return (
    <fieldset disabled={busy}>
      <label>
        Add shipment PDFs
        <input
          type="file"
          accept="application/pdf,.pdf"
          multiple
          onChange={(e) => {
            void add(Array.from(e.target.files || []));
            e.target.value = '';
          }}
        />
      </label>
      <p>
        Up to 20 files, 20 MB each and 60 MB combined. Names are numbered and simplified. The ZIP is
        unencrypted. PDF contents are not validated.
      </p>
      {files.map((f, i) => (
        <section key={i}>
          <b>
            {i + 1}. {f.name}
          </b>
          <div className="ex-actions">
            {[-1, 1].map((step) => (
              <button
                key={step}
                disabled={!files[i + step]}
                onClick={() => {
                  const next = files.slice();
                  next.splice(i, 1);
                  next.splice(i + step, 0, f);
                  update(next);
                }}
              >
                {step < 0 ? 'Move up' : 'Move down'}
              </button>
            ))}
            <button onClick={() => update(files.filter((_, j) => i !== j))}>Remove</button>
          </div>
        </section>
      ))}
      <button className="ex-primary" disabled={!files.length} onClick={saveZip}>
        Download ZIP ({files.length})
      </button>
      <p role="status">{notice}</p>
    </fieldset>
  );
}
