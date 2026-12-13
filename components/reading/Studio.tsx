import { useState } from 'react';
import {
  BookOpen,
  PenTool,
  TextCursorInput,
  Layers,
  Signature,
  ArrowLeftRight,
  Shield,
  ScanText,
  Search,
  ArrowUpRight,
  ChevronDown,
} from 'lucide-react';
import { activateHandoff, putHandoff } from '@/lib/file-handoff';
import { relatedPassages } from '@/lib/reading/workspace';
import type { Book, Leaf, Mark } from '@/lib/reading/model';

const groups = [
  [
    'Edit',
    TextCursorInput,
    [
      ['Edit text', 'edit-pdf-text'],
      ['Add images & links', 'add-text-and-images'],
      ['Metadata', 'edit-metadata'],
    ],
  ],
  [
    'Pages',
    Layers,
    [
      ['Organize', 'organize-pdf'],
      ['Merge', 'merge-pdf'],
      ['Split', 'split-pdf'],
      ['Rotate', 'rotate-pdf'],
      ['Compress', 'compress-pdf'],
    ],
  ],
  [
    'Sign & fill',
    Signature,
    [
      ['Sign or initial', 'sign-pdf'],
      ['Fill forms', 'fill-pdf-forms'],
    ],
  ],
  [
    'Convert',
    ArrowLeftRight,
    [
      ['Word', 'pdf-to-word'],
      ['Excel', 'pdf-to-spreadsheet'],
      ['PowerPoint', 'pdf-to-powerpoint'],
      ['JPG', 'pdf-to-jpg'],
      ['PNG', 'pdf-to-png'],
    ],
  ],
  [
    'Protect',
    Shield,
    [
      ['Password', 'protect-pdf'],
      ['Redact', 'redact-pdf'],
      ['Privacy scan', 'privacy-scanner'],
      ['Clear metadata', 'remove-pdf-metadata'],
    ],
  ],
] as const;
type Targets = Awaited<ReturnType<typeof import('@/lib/reading/objects').pageObjects>>;
function Objects({ page, file }: { page: number; file: File }) {
  const [data, set] = useState<Targets>(),
    [urls, edit] = useState<string[]>([]),
    [pictures, change] = useState<Record<number, File>>({}),
    [status, say] = useState(''),
    [busy, wait] = useState(false);
  async function inspect() {
    wait(true);
    say('Inspecting page…');
    try {
      const model = await (await import('@/lib/reading/objects')).pageObjects(file, page);
      set(model);
      edit(model.links.map((l) => l.url));
      say(
        !model.images.length && !model.links.length
          ? 'No directly editable images or web links on this page.'
          : '',
      );
    } catch {
      say('This page could not be edited. Try an unlocked PDF.');
    } finally {
      wait(false);
    }
  }
  return (
    <div className="rr-objects">
      {!data ? (
        <button disabled={busy} className="rr-soft" onClick={() => void inspect()}>
          Replace images or links on page {page + 1}
        </button>
      ) : (
        <>
          {data.links.map((link, i) => (
            <label key={link.index}>
              Web address {i + 1}
              <input
                value={urls[i]}
                type="url"
                onChange={(e) => edit(urls.map((v, n) => (n === i ? e.target.value : v)))}
              />
            </label>
          ))}
          {data.images.map((image, i) => (
            <label key={image.id}>
              Image {image.id} · {image.size}
              <input
                type="file"
                accept="image/png,image/jpeg"
                onChange={(e) => {
                  const next = { ...pictures },
                    f = e.target.files?.[0];
                  if (f) next[i] = f;
                  else delete next[i];
                  change(next);
                }}
              />
            </label>
          ))}
          {(data.links.length > 0 || data.images.length > 0) && (
            <>
              <p className="rr-hint">
                Replaces direct image references on this page in their original frames. Hidden source data may
                remain. Use Redact for sensitive information.
              </p>
              <button
                className="rr-primary"
                disabled={
                  busy || (!Object.keys(pictures).length && urls.every((url, i) => url === data.links[i].url))
                }
                onClick={async () => {
                  wait(true);
                  try {
                    const fresh = await (await import('@/lib/reading/objects')).pageObjects(file, page);
                    await fresh.save(urls, pictures);
                    say('Edited copy downloaded.');
                  } catch {
                    say('Check the web addresses and use PNG or JPG images.');
                  } finally {
                    wait(false);
                  }
                }}
              >
                Save edited PDF copy
              </button>
            </>
          )}
        </>
      )}
      {status && <p role="status">{status}</p>}
    </div>
  );
}
export function Studio({
  book,
  page,
  pages,
  marks,
  go,
  read,
  study,
  annotate,
  ocr,
  save,
}: {
  book: Book;
  page: number;
  pages: Leaf[];
  marks: Mark[];
  go: (i: number) => void;
  study: () => void;
  read: () => void;
  annotate: () => void;
  ocr: () => void;
  save: () => void;
}) {
  const [busy, wait] = useState(false),
    [message, say] = useState(''),
    [copy, include] = useState(false),
    [query, type] = useState(''),
    [found, show] = useState<ReturnType<typeof relatedPassages>>();
  async function launch(slug: string) {
    if (busy) return;
    const path = '/tools/' + slug;
    const next = window.open('about:blank', '_blank');
    if (!next) {
      say('Allow a new tab to keep your Reader open alongside the tool.');
      return;
    }
    next.opener = null;
    next.document.title = 'Opening PDF Studio';
    next.document.body.textContent = 'Preparing your local document…';
    wait(true);
    save();
    say('Preparing document…');
    try {
      const file = copy
        ? new File(
            [(await (await import('@/lib/reading/annotated')).annotatedPDF(book, marks)).blob],
            'pdf-studio-annotated.pdf',
            { type: 'application/pdf' },
          )
        : book.file;
      const ticket = await putHandoff(file, path);
      if (next.closed) throw Error();
      activateHandoff(ticket, next.sessionStorage);
      next.location.replace(path);
      say('Opened in a separate tab. Your reading position is here.');
    } catch {
      next.close();
      say('The local transfer failed. Check free browser storage or try the original file.');
    } finally {
      wait(false);
    }
  }
  return (
    <section className="rr-studio">
      <div className="rr-work-quick">
        <button onClick={read}>
          <BookOpen />
          Read
        </button>
        <button onClick={annotate}>
          <PenTool />
          Annotate
        </button>
        {(book.pdf || pages[0].image) && (
          <button onClick={ocr}>
            <ScanText />
            OCR
          </button>
        )}
      </div>
      <button className="rr-soft" onClick={study}>
        Private study · Summaries & practice
      </button>
      {book.pdf && (
        <>
          <p className="rr-hint">Open the PDF in another Studio tab. Each tool saves its own copy.</p>
          {!!marks.length && (
            <label className="rr-toggle">
              <input type="checkbox" checked={copy} onChange={(e) => include(e.target.checked)} />
              Include annotations when opening tools
            </label>
          )}
          {groups.map(([label, Icon, tools]) => (
            <details key={label}>
              <summary>
                <Icon />
                {label}
                <ChevronDown />
              </summary>
              <div className="rr-work-list">
                {tools.map(([name, slug]) => (
                  <button key={slug} disabled={busy} onClick={() => void launch(slug)}>
                    {name}
                    <ArrowUpRight />
                  </button>
                ))}
              </div>
              {label === 'Edit' && <Objects key={page} page={page} file={book.file} />}
            </details>
          ))}
          {message && <p role="status">{message}</p>}
        </>
      )}
      <details open={!book.pdf}>
        <summary>
          <Search />
          Ask this document
          <ChevronDown />
        </summary>
        <p className="rr-hint">
          Find exact passages and notes by keywords. Results use the text indexed so far on this device.
        </p>
        <form
          className="rr-ask"
          onSubmit={(e) => {
            e.preventDefault();
            show(relatedPassages(pages, marks, query));
          }}
        >
          <input
            aria-label="Ask this document"
            value={query}
            maxLength={240}
            placeholder="What does it say about…"
            onChange={(e) => type(e.target.value)}
          />
          <button className="rr-primary" disabled={!query.trim()}>
            Find
          </button>
        </form>
        {found?.length === 0 && <p>No passage found. Try fewer words or recognize a scan first.</p>}
        {found?.map((r, i) => (
          <button key={i} className="rr-answer" onClick={() => go(r.page)}>
            <b>
              {r.note ? 'Note · ' : ''}Page {r.page + 1}
            </b>
            {r.passage}
          </button>
        ))}
      </details>
    </section>
  );
}
