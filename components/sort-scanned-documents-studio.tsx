'use client';

import {useEffect, useRef, useState} from 'react';
import {ArrowLeft, ArrowRight, Download, FileUp, ScanLine, ShieldCheck} from 'lucide-react';
import {
  documentFilename, documentTitle, groupPages, kindLabels, movePage, unresolvedPages,
  type ScanDocument, type ScanPage
} from '@/lib/sort-scanned-documents';
import {exportFilename} from '@/lib/export-filename';
import {downloadLocal} from '@/lib/download-local';
import Link from './browser-link';
import Image from './browser-image';
import './sort-scanned-documents-studio.css';

type Pile = {file: File; bytes: Uint8Array; pages: ScanPage[]; documents: ScanDocument[]};

const moves = [
  {value: 'stay', label: 'Keep in this document'},
  {value: 'previous', label: 'Move to the document above'},
  {value: 'next', label: 'Move to the document below'},
  {value: 'own', label: 'Give it its own document'}
] as const;

export function SortScannedDocumentsStudio() {
  const [pile, setPile] = useState<Pile>();
  const [previews, setPreviews] = useState<Record<number, string>>({});
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const job = useRef<AbortController | null>(null);
  useEffect(() => () => job.current?.abort(), []);

  const pending = pile ? unresolvedPages(pile.pages) : [];
  const names = (() => {
    const taken = new Set<string>();
    return (pile?.documents ?? []).map(document => {
      const first = pile ? pile.pages[document.pages[0]] : undefined;
      const date = pile ? document.pages.map(index => pile.pages[index]?.date).find(Boolean) ?? '' : '';
      return documentFilename(document.kind, first?.party ?? '', date, first?.key ?? '', taken);
    });
  })();

  async function run(action: (signal: AbortSignal) => Promise<string>) {
    if (job.current) return;
    const controller = new AbortController();
    job.current = controller;
    setBusy(true);
    setError('');
    try {
      const notice = await action(controller.signal);
      if (!controller.signal.aborted) setStatus(notice);
    } catch (problem) {
      setStatus('');
      if (!controller.signal.aborted) {
        setError(problem instanceof Error ? problem.message : 'This pile could not be read. Try a fresh scan.');
      }
    } finally {
      if (job.current === controller) { setBusy(false); job.current = null; }
    }
  }

  function open(file?: File) {
    if (!file) return;
    setPreviews({});
    void run(async signal => {
      const {readScan} = await import('@/lib/sort-scanned-documents-pdf');
      const bytes = new Uint8Array(await file.arrayBuffer());
      signal.throwIfAborted();
      const pages = await readScan(bytes, file, signal, message => setStatus(message));
      signal.throwIfAborted();
      const documents = groupPages(pages);
      setPile({file, bytes, pages, documents});
      void preview(bytes, pages.map(page => page.index), signal);
      const unsure = unresolvedPages(pages).length;
      return unsure
        ? pages.length + ' pages read. ' + unsure + (unsure === 1 ? ' page needs' : ' pages need') + ' a look before saving.'
        : pages.length + ' pages read into ' + documents.length + (documents.length === 1 ? ' document.' : ' documents.');
    });
  }

  async function preview(bytes: Uint8Array, indices: number[], signal: AbortSignal) {
    try {
      const {pagePreviews} = await import('@/lib/sort-scanned-documents-pdf');
      await pagePreviews(bytes, indices, signal, (index, url) => {
        setPreviews(current => ({...current, [index]: url}));
      });
    } catch {
      // Previews are a convenience; the sort does not depend on them.
    }
  }

  function decide(index: number, to: 'stay' | 'previous' | 'next' | 'own') {
    if (!pile) return;
    const pages = pile.pages.map(page => page.index === index ? {...page, uncertain: false, note: ''} : page);
    const documents = to === 'stay' ? pile.documents : movePage(pile.documents, index, to);
    setPile({...pile, pages, documents});
    setStatus('');
  }

  function save() {
    if (!pile) return;
    void run(async signal => {
      const {exportDocuments} = await import('@/lib/sort-scanned-documents-pdf');
      const documents = pile.documents.map((document, index) => ({pages: document.pages, name: names[index]}));
      const {blob, single} = await exportDocuments(pile.bytes, documents, signal);
      signal.throwIfAborted();
      const name = single ? names[0] : exportFilename('zip', pile.file.name);
      await downloadLocal(blob, name);
      return single ? 'Saved ' + name : 'Saved ' + documents.length + ' PDFs in ' + name;
    });
  }

  return <main className="ss-main">
    <nav><Link href="/tools"><ArrowLeft size={16}/> PDF tools</Link>
      <Link href="/tools/split-pdf">Split a PDF <ArrowRight size={16}/></Link></nav>
    <header><h1>Sort Scanned Documents</h1>
      <p>One mixed scan in, one PDF per document out. Each page is typed and named from what is on it, on your device.</p>
    </header>
    <input hidden type="file" aria-label="Choose the scanned PDF" ref={picker} accept=".pdf,application/pdf" disabled={busy}
      onChange={event => {open(event.target.files?.[0]); event.target.value = '';}}/>
    {!pile ? <section className="ss-upload" data-drag={drag}
      onDragOver={event => {event.preventDefault(); setDrag(true);}}
      onDragLeave={() => setDrag(false)}
      onDrop={event => {event.preventDefault(); setDrag(false); open(event.dataTransfer.files[0]);}}>
      <div className="ss-demo" aria-hidden="true"><span/><span/><span/></div>
      <h2>Drop the PDF your scanner made</h2>
      <p>Invoices, receipts, statements, letters and forms in one pile. Every page is read, then grouped into documents you check before saving.</p>
      <button className="ss-cta" disabled={busy} onClick={() => picker.current?.click()}><FileUp size={20}/>Choose PDF</button>
      <small>Up to 60 pages. Scanned pages are read with on-device OCR.</small>
    </section> : <div className="ss-work">
      <div className="ss-summary">
        <div><strong>{pile.documents.length} {pile.documents.length === 1 ? 'document' : 'documents'}</strong>
          <span>{pile.pages.length} pages from {pile.file.name}</span></div>
        <div className="ss-actions">
          <button disabled={busy} onClick={() => {setPile(undefined); setPreviews({}); setStatus(''); setError('');}}>Change PDF</button>
          <button className="ss-cta" disabled={busy || pending.length > 0} onClick={save}>
            <Download size={18}/>{pending.length
              ? 'Check ' + pending.length + (pending.length === 1 ? ' page' : ' pages') + ' first'
              : pile.documents.length === 1 ? 'Save PDF' : 'Save ' + pile.documents.length + ' PDFs (ZIP)'}
          </button>
        </div>
      </div>
      <ol className="ss-documents">
        {pile.documents.map((document, position) => {
          const first = pile.pages[document.pages[0]];
          const unsure = document.pages.some(index => pile.pages[index].uncertain);
          return <li className="ss-document" key={document.id} data-unsure={unsure}>
            <div className="ss-doc-head">
              <div>
                <h2>{documentTitle(document, pile.pages)}</h2>
                <p>{document.pages.length} {document.pages.length === 1 ? 'page' : 'pages'} · {names[position]}</p>
              </div>
              <span className="ss-kind" data-kind={document.kind}>{kindLabels[document.kind]}</span>
            </div>
            <ul className="ss-pages">
              {document.pages.map(index => {
                const page = pile.pages[index];
                return <li className="ss-page" key={index} data-unsure={page.uncertain}>
                  <div className="ss-thumb">
                    {previews[index]
                      ? <Image src={previews[index]} alt={'Page ' + (index + 1) + ' of the scan'}/>
                      : <ScanLine size={20} aria-hidden="true"/>}
                  </div>
                  <div className="ss-page-text">
                    <strong>Page {index + 1}</strong>
                    <span>{kindLabels[page.kind]}{page.ocr ? ' · read by OCR' : ''}</span>
                  </div>
                  {page.uncertain ? <div className="ss-unsure">
                    <p>{page.note}</p>
                    <button onClick={() => decide(index, 'stay')}>It belongs here</button>
                  </div> : null}
                  <select aria-label={'Where page ' + (index + 1) + ' belongs'} defaultValue="stay"
                    onChange={event => {const to = event.target.value as typeof moves[number]['value']; event.target.value = 'stay'; if (to !== 'stay') decide(index, to);}}>
                    {moves.map(move => <option key={move.value} value={move.value}
                      disabled={(move.value === 'previous' && position === 0) || (move.value === 'next' && position === pile.documents.length - 1)}>
                      {move.label}
                    </option>)}
                  </select>
                </li>;
              })}
            </ul>
            {first?.key ? <p className="ss-key">Document number {first.key}</p> : null}
          </li>;
        })}
      </ol>
    </div>}
    <div className="ss-status" role="status">{status}
      {busy && <button onClick={() => {job.current?.abort(); setStatus('Stopped. Your scan is unchanged.');}}>Cancel</button>}
    </div>
    {error && <p className="ss-error" role="alert">{error}</p>}
    <footer>
      <p><ShieldCheck size={19}/>Read in your browser. Your scan is never uploaded.</p>
      <p>Pages with no text are read by on-device OCR. A page the reading is unsure about is marked, and saving waits until you say where it belongs.</p>
      <p>Blank pages stay with the document before them. Names come from the words on the page, so check them before filing.</p>
    </footer>
    <details className="ss-guide">
      <summary>How to sort a mixed scan into separate documents</summary>
      <div id="sort-scanned-documents-guide">
        <ol>
          <li>Scan the whole pile in one pass and save it as one PDF. Choose that PDF here.</li>
          <li>Wait while each page is read. Pages without a text layer are read by OCR, which takes a few seconds a page.</li>
          <li>Check the documents. Each card holds the pages that look like one document, with its type and the name it will be saved under.</li>
          <li>A page marked <strong>Needs a look</strong> is one the reading could not settle. Choose <strong>It belongs here</strong>, or use the menu under the page to move it. Saving waits until every marked page is decided.</li>
          <li>Choose <strong>Save</strong>. You get one PDF per document, zipped, or the single PDF when the pile held one.</li>
        </ol>
        <p>Names come from the page: the type, the company, the date and the document number where they can be read. Check them before filing, and rename anything the scan did not state clearly.</p>
        <p>Pages are grouped in the order they were scanned. If a document was scanned out of order, move its pages with the menu, or <Link href="/tools/organize-pdf">reorder the pages</Link> first. To keep one document and cut the rest away, use <Link href="/tools/split-pdf">split PDF</Link>.</p>
      </div>
    </details>
  </main>;
}
