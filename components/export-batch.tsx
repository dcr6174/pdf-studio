'use client';
import { useRef, useState } from 'react';
import { BusinessDocSheet } from './business-doc-sheet';
import { downloadLocal } from '@/lib/download-local';
import { shipmentDoc } from '@/lib/export-shipment';
import type { BusinessDoc } from '@/lib/business-doc';
import { csv, excelTemplate, template, readSheet, review, report, required } from '@/lib/export-batch';

const csvFile = (text: string) => new Blob([text], { type: 'text/csv;charset=utf-8' });
type Batch = ReturnType<typeof review>;
export function ExportBatch({ renderPDF }: { renderPDF: (doc: BusinessDoc) => Promise<Uint8Array> }) {
  const [batch, setBatch] = useState<Batch>();
  const [index, select] = useState(0);
  const [packing, showPacking] = useState(false);
  const [status, tell] = useState('');
  const [busy, wait] = useState(false);
  const cancel = useRef(false);
  const shipment = batch && !batch.issues.length ? batch.shipments[index] : undefined;
  async function run(work: () => Promise<string>) {
    wait(true);
    cancel.current = false;
    tell('');
    try {
      tell(await work());
    } catch (e) {
      tell(e instanceof Error ? e.message : 'Check the file and try again.');
    } finally {
      wait(false);
    }
  }
  function clear() {
    setBatch(undefined);
    select(0);
    showPacking(false);
    tell('');
  }
  function load(file: File) {
    clear();
    void run(async () => {
      tell('Checking shipment rows…');
      const result = review(await readSheet(file));
      setBatch(result);
      return result.issues.length
        ? 'Correct the listed records in your spreadsheet and import it again.'
        : 'Review the shipments before downloading.';
    });
  }
  async function generate(data: Batch) {
    const { default: Zip } = await import('jszip');
    const zip = new Zip();
    const summary = [['Folder', 'Reference', 'Items', 'Pieces', 'Packages', 'Currency', 'Goods total']];
    let size = 0;
    for (const [i, draft] of data.shipments.entries()) {
      const folder = String(i + 1).padStart(3, '0') + '-' + draft.reference.replace(/\//g, '-');
      tell('Preparing shipment ' + (i + 1) + ' of ' + data.shipments.length + '…');
      for (const kind of ['commercial-invoice', 'packing-list'] as const) {
        await new Promise((resolve) => setTimeout(resolve, 0));
        if (cancel.current) return 'Cancelled. No ZIP was downloaded.';
        const doc = shipmentDoc(draft, kind);
        const bytes = await renderPDF(doc);
        size += bytes.length;
        if (size > 64 * 1024 * 1024) throw Error('PDFs exceed 64 MB. Split this batch before downloading.');
        zip.file(folder + '/' + doc.filename, bytes);
      }
      const sum = (key: 'qty' | 'boxes') => String(draft.rows.reduce((n, r) => n + Number(r[key]), 0));
      const cents = draft.rows.reduce((n, r) => n + Math.round(Number(r.price) * 100) * Number(r.qty), 0);
      summary.push([
        folder,
        draft.reference,
        String(draft.rows.length),
        sum('qty'),
        sum('boxes'),
        draft.currency,
        (cents / 100).toFixed(2),
      ]);
    }
    zip.file('shipments.csv', csv(summary));
    zip.file('checks.csv', report(data));
    const blob = await zip.generateAsync({ type: 'blob' });
    if (cancel.current) return 'Cancelled. No ZIP was downloaded.';
    return downloadLocal(blob, 'pdf-studio-shipments.zip');
  }
  return (
    <div className="ex-layout">
      <div>
        <fieldset disabled={busy}>
          <h2>1. Prepare your sheet</h2>
          <p>
            Replace the example rows. Use one row per SKU and repeat shipment details for each invoice
            reference.
          </p>
          <div className="ex-actions">
            <button
              onClick={() =>
                run(async () => downloadLocal(await excelTemplate(), 'pdf-studio-shipments.xlsx'))
              }
            >
              Excel template
            </button>
            <button
              onClick={() => run(() => downloadLocal(csvFile(csv(template)), 'pdf-studio-shipments.csv'))}
            >
              CSV template
            </button>
          </div>
          <details>
            <summary>Columns and limits</summary>
            <p>
              Required columns in any order: {required.join(', ')}. Use from and to for addresses, qty for
              pieces, price per piece, boxes for package count and net and gross for total kilograms per row.
            </p>
            <p>
              Use YYYY-MM-DD dates and decimal points. Supported currencies include EUR, INR, USD, GBP, AUD,
              CAD, CHF, AED and SGD. Keep references, SKU and optional HS code (code) as text to preserve
              zeros.
            </p>
            <p>
              Optional terms appear on invoices. Fill packedQty and agreedPrice for independent checks.
              Additional columns are ignored. Include only intended rows, including any hidden rows.
            </p>
            <p>
              One worksheet with values only, or comma-separated UTF-8 CSV. Up to 2 MB, 50 columns, 1,000
              rows, 100 shipments and 100 items per shipment.
            </p>
          </details>
          <h2>2. Check your file</h2>
          <label>
            Choose XLSX or CSV
            <input
              type="file"
              accept=".xlsx,.csv"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (f) load(f);
              }}
            />
          </label>
          {batch && (
            <>
              <h2>
                {batch.shipments.length} shipments · {batch.count} rows
              </h2>
              <p>
                Quantities checked on {batch.quantityChecks} of {batch.count} rows. Prices checked on{' '}
                {batch.priceChecks} of {batch.count} rows. Blank comparison cells are unchecked.
              </p>
              <div className="ex-actions">
                <button
                  onClick={() =>
                    run(() => downloadLocal(csvFile(report(batch)), 'pdf-studio-shipment-checks.csv'))
                  }
                >
                  Download check report
                </button>
                <button onClick={clear}>Clear batch</button>
              </div>
              {batch.issues.length > 0 ? (
                <div role="alert">
                  <h2>{batch.issues.length} issues</h2>
                  {batch.issues.slice(0, 10).map((issue, i) => (
                    <p key={i}>
                      <b>
                        {issue.row ? 'Record ' + issue.row : 'Invoice'} · {issue.ref}
                      </b>{' '}
                      {issue.detail}
                    </p>
                  ))}
                  {batch.issues.length > 10 && <p>Download the report for all issues.</p>}
                </div>
              ) : (
                <>
                  <h2>3. Download shipment folders</h2>
                  <p>
                    Each folder includes a priced invoice and a packing list. The unencrypted ZIP contains all
                    buyers and a summary. Share only the intended files.
                  </p>
                  <button className="ex-primary" onClick={() => run(() => generate(batch))}>
                    Download {batch.shipments.length * 2} PDFs (ZIP)
                  </button>
                </>
              )}
            </>
          )}
        </fieldset>
        {busy && shipment && (
          <button
            onClick={() => {
              cancel.current = true;
            }}
          >
            Cancel export
          </button>
        )}
        <p role="status">{status}</p>
      </div>
      <aside>
        <h2>Shipment preview</h2>
        {shipment && batch ? (
          <>
            <label>
              Invoice reference
              <select disabled={busy} value={index} onChange={(e) => select(Number(e.target.value))}>
                {batch.shipments.map((s, i) => (
                  <option value={i} key={s.reference}>
                    {s.reference} · {s.buyer}
                  </option>
                ))}
              </select>
            </label>
            <div className="ex-switch">
              <button aria-pressed={!packing} onClick={() => showPacking(false)}>
                Invoice
              </button>
              <button aria-pressed={packing} onClick={() => showPacking(true)}>
                Packing list
              </button>
            </div>
            <BusinessDocSheet
              doc={shipmentDoc(shipment, packing ? 'packing-list' : 'commercial-invoice')}
              ink="#164b66"
            />
          </>
        ) : (
          <p>
            {batch
              ? 'Resolve all issues to unlock previews and PDF downloads.'
              : 'Import your sheet to review the invoice and packing list for each buyer.'}
          </p>
        )}
      </aside>
    </div>
  );
}
