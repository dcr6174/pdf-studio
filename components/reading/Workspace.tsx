import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  ChevronsDown,
  Expand,
  FolderOpen,
  Glasses,
  Headphones,
  Highlighter,
  LibraryBig,
  List,
  Maximize,
  Minimize,
  Minus,
  MoreHorizontal,
  NotebookPen,
  Pause,
  Pencil,
  Play,
  Plus,
  Redo2,
  ScanText,
  Search,
  SkipBack,
  SkipForward,
  Square,
  Trash2,
  Underline,
  Undo2,
  X,
} from 'lucide-react';
import {
  fonts,
  type Book,
  type Mark,
  type Settings,
  type RecordData,
  type SettingChange,
  type Hit,
  type Layout,
} from '@/lib/reading/model';
import { clamp } from '@/lib/reading/formats';
import { exportMarks } from '@/lib/reading/storage';
import { searchPages } from '@/lib/reading/search';
import { loadReaderOutline, type ReaderOutline } from '@/lib/reader-navigation';
import { Appearance, Comfort, Icon, Options, Panel, Range, Toggle } from './Controls';
import { Surface, selectionHit } from './Surface';
import { useNarration, useScroll } from './usePlayback';
import { usePosition, useSave } from './usePosition';

type Props = {
  book: Book;
  start: RecordData;
  s: Settings;
  change: SettingChange;
  tell: (m: string) => void;
  saved: boolean;
  save: () => void;
  pick: () => void;
  leave: () => void;
};
type Drawer =
  | 'Contents'
  | 'Search'
  | 'Appearance'
  | 'Eye comfort'
  | 'Auto-scroll'
  | 'Read aloud'
  | 'Notes & bookmarks'
  | 'Recognize text'
  | 'More'
  | 'Edit note';
const colors = ['#f5c936', '#59c59c', '#ef80ac', '#7eafff'];
const filters: Record<string, string> = {
  Gray: 'grayscale(1)',
  Sepia: 'sepia(.62)',
  Night: 'invert(.9) hue-rotate(180deg)',
  Original: 'none',
};
const emptyHits: Hit[] = [];
function headings(rows: ReaderOutline[]): ReaderOutline[] {
  return rows.flatMap((row) => [row, ...headings(row.children)]);
}
export function Workspace({ book, start, s, change, tell, saved, save, pick, leave }: Props) {
  const shell = useRef<HTMLDivElement>(null);
  const [indexedPages, setPages] = useState(book.pages),
    [indexed, setIndexed] = useState(book.pdf ? 0 : book.pages.length);
  const [outline, setOutline] = useState<ReaderOutline[]>([]);
  const [drawer, setDrawer] = useState<Drawer>(),
    [focus, setFocus] = useState(false),
    [full, setFull] = useState(false);
  const [layout, setLayout] = useState<Layout>(start.layout),
    [zoom, setZoom] = useState(start.zoom),
    [reflow, setReflow] = useState(start.reflow);
  const [fit, setFit] = useState('Width');
  const [marks, setMarks] = useState(start.marks),
    [past, history] = useState<Mark[][]>([]),
    [future, redo] = useState<Mark[][]>([]);
  const [draft, edit] = useState<Mark>(),
    [color, selectColor] = useState(colors[0]);
  const [selection, select] = useState<ReturnType<typeof selectionHit>>();
  const [query, setQuery] = useState(''),
    [exact, setExact] = useState(false),
    [whole, setWhole] = useState(false),
    [match, setMatch] = useState(0);
  const [target, setTarget] = useState<Hit>();
  const [status, setStatus] = useState(''),
    [scans, setScans] = useState<Record<number, number>>({});
  const [recognized, setRecognized] = useState<Record<number, string>>({});
  const pages = useMemo(
    () => indexedPages.map((leaf, i) => (recognized[i] !== undefined ? { ...leaf, text: recognized[i] } : leaf)),
    [indexedPages, recognized],
  );
  const scan = useRef<AbortController | null>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const length = pages.length,
    fixed = !!book.pdf || !!pages[0].image;
  const flow = !fixed || reflow;
  const formatting = [zoom, reflow, fit, s.size, s.font, s.line, s.margin, s.spacing, s.width, s.align, indexed].join(
    '-',
  );
  const { view, page, percent, anchor, go, measure, spread } = usePosition(length, layout, start, formatting);
  const scroll = useScroll(view, s);
  const speech = useNarration(pages, s, go, tell);
  const { pause: pauseScroll } = scroll,
    { stop: stopSpeech } = speech;
  const record = useMemo(
    () => ({ ...start, page, percent, marks, layout, zoom, reflow }),
    [page, percent, marks, layout, zoom, reflow, start],
  );
  const persist = useSave(book.id, record, s.remember, anchor, tell);
  const bookmarked = marks.find((m) => m.page === page && m.kind === 'bookmark');
  const text = useDeferredValue(query);
  const hits = useMemo(
    () => (text.trim() ? searchPages(pages, text, exact, whole) : emptyHits),
    [text, pages, exact, whole],
  );
  const active = speech.speaking ?? (drawer === 'Search' ? hits[match] : target);
  const left = drawer === 'Contents' || drawer === 'Search' || drawer === 'Notes & bookmarks';
  const pageLabel = length === 1 ? '1 of 1' : page + 1 + ' of ' + length;
  const visibleStart = spread ? page - (page % 2) : page;
  const visible = layout === 'Scroll' ? pages : pages.slice(visibleStart, visibleStart + (spread ? 2 : 1));

  useEffect(() => {
    const controller = new AbortController();
    if (book.pdf) {
      const signal = controller.signal;
      void import('@/lib/reading/open')
        .then(({ indexPDF }) =>
          indexPDF(book, signal, (batch, count) => {
            setPages((prior) => prior.map((p, i) => batch.get(i) ?? p));
            setIndexed(count);
          }),
        )
        .catch(() => {
          if (!signal.aborted) tell('Some pages could not be indexed.');
        });
      void loadReaderOutline(book.pdf)
        .then((items) => {
          if (!signal.aborted) setOutline(headings(items).filter((item) => item.page));
        })
        .catch(() => {});
    }
    return () => {
      controller.abort();
      scan.current?.abort();
    };
  }, [book, tell]);

  useEffect(() => {
    const onFull = () => {
      setFull(!!document.fullscreenElement);
      if (!document.fullscreenElement) setFocus(false);
    };
    document.addEventListener('fullscreenchange', onFull);
    return () => document.removeEventListener('fullscreenchange', onFull);
  }, []);
  useEffect(() => {
    if (!s.wake) return;
    let live = true,
      lock: WakeLockSentinel | undefined;
    const request = async () => {
      if (document.hidden) return;
      try {
        lock = await navigator.wakeLock.request('screen');
        if (!live) await lock.release();
      } catch {
        if (live) tell('Screen wake lock is unavailable on this device.');
      }
    };
    void request();
    document.addEventListener('visibilitychange', request);
    return () => {
      live = false;
      void lock?.release();
      document.removeEventListener('visibilitychange', request);
    };
  }, [s.wake, tell]);
  const panel = useCallback(
    (name?: Drawer) => {
      pauseScroll();
      select(undefined);
      setDrawer(name);
      if (name) setFocus(false);
      if (name === 'Search') setMatch(0);
      if (name !== 'Edit note') edit(undefined);
    },
    [pauseScroll],
  );
  const focusMode = useCallback(() => {
    setDrawer(undefined);
    select(undefined);
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
      setFocus(false);
    } else setFocus((v) => !v);
  }, []);
  async function fullscreen() {
    if (full) {
      focusMode();
      return;
    }
    panel();
    setFocus(true);
    try {
      await shell.current?.requestFullscreen();
    } catch {
      tell('Using focus mode. Fullscreen is unavailable here.');
    }
  }
  const close = () => {
    persist();
    pauseScroll();
    stopSpeech();
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    leave();
  };
  const jump = useCallback(
    (n: number, fraction = 0, hit?: Hit) => {
      pauseScroll();
      stopSpeech();
      setTarget(hit);
      go(n, fraction);
    },
    [go, pauseScroll, stopSpeech],
  );
  const step = useCallback(
    (direction: number) => {
      jump(visibleStart + direction * (spread ? 2 : 1));
    },
    [jump, visibleStart, spread],
  );
  const magnify = useCallback((by: number) => {
    setZoom((v) => clamp(v + by, 50, 300));
  }, []);
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (e.key === 'Escape') {
        if (drawer) panel();
        else if (focus) focusMode();
        else pauseScroll();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        panel('Search');
        return;
      }
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        (e.target instanceof HTMLElement && e.target.closest('textarea,input,select,dialog,[contenteditable=true]'))
      )
        return;
      const el = view.current!;
      if (e.key === ' ' && e.target instanceof HTMLButtonElement) return;
      switch (e.key) {
        case 'f':
        case 'F':
          focusMode();
          break;
        case '+':
        case '=':
          magnify(10);
          break;
        case '-':
          magnify(-10);
          break;
        case 'Home':
          jump(0);
          break;
        case 'End':
          jump(length - 1, 1);
          break;
        case 'ArrowLeft':
        case 'ArrowRight':
          step((e.key === 'ArrowLeft' ? -1 : 1) * (layout === 'Manga' ? -1 : 1));
          break;
        case 'ArrowUp':
        case 'ArrowDown':
          pauseScroll();
          el.scrollBy(0, e.key === 'ArrowUp' ? -52 : 52);
          break;
        case ' ':
        case 'PageUp':
        case 'PageDown': {
          pauseScroll();
          const dir = e.shiftKey || e.key === 'PageUp' ? -1 : 1;
          if (
            layout !== 'Scroll' &&
            (dir < 0 ? el.scrollTop <= 0 : el.scrollHeight - el.clientHeight - el.scrollTop < 2)
          )
            step(dir);
          else el.scrollBy(0, dir * el.clientHeight * 0.85);
          break;
        }
        default:
          return;
      }
      e.preventDefault();
    };
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, [drawer, focus, panel, focusMode, jump, step, length, layout, magnify, pauseScroll, view]);

  function commit(next: Mark[]) {
    history([...past.slice(-29), marks]);
    redo([]);
    setMarks(next);
    select(undefined);
    window.getSelection()?.removeAllRanges();
  }
  function add(kind: Mark['kind'], shade = color) {
    const location = selection ?? { page, start: 0, end: 0, quote: '' };
    const item = {
      ...location,
      id: crypto.randomUUID(),
      kind,
      color: shade,
      note: '',
      time: Date.now(),
      fraction: anchor.current.fraction,
    };
    if (kind === 'note') {
      edit(item);
      panel('Edit note');
    } else {
      commit([...marks, item]);
    }
  }
  function bookmark() {
    select(undefined);
    if (bookmarked) commit(marks.filter((m) => m.id !== bookmarked.id));
    else
      commit([
        ...marks,
        {
          id: crypto.randomUUID(),
          kind: 'bookmark',
          page,
          fraction: anchor.current.fraction,
          color,
          note: '',
          quote: '',
          start: 0,
          end: 0,
          time: Date.now(),
        },
      ]);
  }
  function find(n: number) {
    if (!hits.length) return;
    const i = (n + hits.length) % hits.length;
    if (scans[hits[i].page] !== undefined) setReflow(true);
    setMatch(i);
    jump(hits[i].page, 0, hits[i]);
  }
  function playScroll() {
    if (scroll.running) {
      pauseScroll();
      return;
    }
    panel();
    stopSpeech();
    setLayout('Scroll');
    scroll.start();
    view.current?.focus({ preventScroll: true });
  }
  function cancelScan() {
    scan.current?.abort();
    setStatus('');
  }
  async function recognize() {
    cancelScan();
    const controller = new AbortController();
    scan.current = controller;
    const { signal } = controller;
    setStatus('Loading local recognition…');
    try {
      const engine = await import('@/lib/reading/ocr');
      const result = await engine.recognize(book, page, s.language, signal, setStatus);
      if (signal.aborted) return;
      if (!result.text) {
        tell('No text found. Try a different language or a clearer scan.');
        return;
      }
      setRecognized((old) => ({ ...old, [page]: result.text }));
      setScans((old) => ({ ...old, [page]: result.confidence }));
      setReflow(true);
      go(page);
      panel();
      tell('Page ' + (page + 1) + ' recognized · ' + result.confidence + '% confidence. Check against the original.');
    } catch {
      if (!signal.aborted) tell('Recognition failed. Check the language download and try again online.');
    } finally {
      if (!signal.aborted) setStatus('');
    }
  }

  function tool(name: Drawer, child: React.ReactNode, cls = '') {
    return (
      <Icon
        key={name}
        label={name}
        action={() => panel(drawer === name ? undefined : name)}
        on={drawer === name}
        className={cls}
      >
        {child}
      </Icon>
    );
  }
  const zoomControls = (
    <div className="rr-row rr-zoom">
      <Icon label="Zoom out" action={() => magnify(-10)} disabled={zoom <= 50}>
        <Minus />
      </Icon>
      <button onClick={() => setZoom(100)} title="Reset zoom">
        {zoom}%
      </button>
      <Icon label="Zoom in" action={() => magnify(10)} disabled={zoom >= 300}>
        <Plus />
      </Icon>
    </div>
  );
  const layoutControls = (
    <>
      <h3>Page layout</h3>
      <Options
        label="Page layout"
        choices={['Scroll', 'Page', 'Spread', 'Manga']}
        value={layout}
        set={(v) => {
          pauseScroll();
          setLayout(v as Layout);
        }}
      />
      {layout === 'Manga' && <p className="rr-hint">Two pages, right to left. Swipe right to move forward.</p>}
      {fixed && (
        <>
          <Options
            label="Fit to"
            choices={['Width', 'Page fit']}
            value={fit}
            set={(v) => {
              setFit(v);
              setZoom(100);
            }}
          />
          <Toggle label="Reflow extracted text" value={reflow} set={setReflow} />
          <p className="rr-hint">Reflow changes the layout. Scans need OCR first. Switch off to see original pages.</p>
        </>
      )}
      <Range label="Zoom" value={zoom} unit="%" min={50} max={300} step={5} set={setZoom} />
    </>
  );
  const readControls = (
    <div className="rr-row">
      <Icon label="Previous sentence" disabled={speech.state === 'idle'} action={() => speech.skip(-1)}>
        <SkipBack />
      </Icon>
      <button
        className="rr-primary"
        disabled={!speech.voices.length}
        onClick={() => {
          pauseScroll();
          speech.toggle(page);
        }}
      >
        {speech.state === 'reading' ? <Pause /> : <Play />}
        {speech.state === 'reading' ? 'Pause' : speech.state === 'idle' ? 'Listen' : 'Resume'}
      </button>
      <Icon label="Next sentence" disabled={speech.state === 'idle'} action={() => speech.skip(1)}>
        <SkipForward />
      </Icon>
      <Icon label="Stop reading" disabled={speech.state === 'idle'} action={stopSpeech}>
        <Square />
      </Icon>
    </div>
  );
  const items: Record<Drawer, React.ReactNode> = {
    Appearance: (
      <>
        {layoutControls}
        <Appearance s={s} change={change} fixed={fixed} flow={flow} />
      </>
    ),
    'Eye comfort': <Comfort s={s} change={change} />,
    'Auto-scroll': (
      <>
        <Range label="Scroll speed" value={s.speed} set={(speed) => change({ speed })} min={5} max={200} unit=" px/s" />
        <Options
          label="Speed presets"
          choices={['Slow', 'Relaxed', 'Normal', 'Fast']}
          value={({ 10: 'Slow', 24: 'Relaxed', 50: 'Normal', 100: 'Fast' } as Record<number, string>)[s.speed] ?? ''}
          set={(v) =>
            change({ speed: ({ Slow: 10, Relaxed: 24, Normal: 50, Fast: 100 } as Record<string, number>)[v] })
          }
        />
        <Range
          label="Pause between pages"
          value={s.boundary}
          set={(boundary) => change({ boundary })}
          min={0}
          max={10}
          unit=" sec"
        />
        <Toggle label="3-second countdown" value={s.countdown} set={(countdown) => change({ countdown })} />
        <button className="rr-primary" onClick={playScroll}>
          <Play />
          Start auto-scroll
        </button>
        <p className="rr-hint">Uses continuous scroll. Touch, scroll manually, or switch tabs to pause.</p>
      </>
    ),
    'Read aloud': (
      <>
        {speech.voices.length ? (
          <label>
            Device voice
            <select value={s.voice || speech.voices[0].voiceURI} onChange={(e) => change({ voice: e.target.value })}>
              {speech.voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} · {v.lang}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <p role="status">
            No local voices found. Install a device voice or try another browser. Online voices are excluded for
            privacy.
          </p>
        )}
        <Range
          label="Speaking rate"
          value={s.rate}
          set={(rate) => change({ rate })}
          min={0.5}
          max={2.5}
          step={0.1}
          unit="×"
        />
        <Range label="Pitch" value={s.pitch} set={(pitch) => change({ pitch })} min={0.5} max={2} step={0.1} />
        <label>
          Sleep timer
          <select value={speech.sleep} onChange={(e) => speech.setSleep(+e.target.value)}>
            {[0, 1, 5, 10, 15, 30, 45, 60, 90].map((n) => (
              <option key={n} value={n}>
                {n ? n + ' minutes' : 'Off'}
              </option>
            ))}
          </select>
        </label>
        {readControls}
        <p className="rr-hint">
          Starts on this page. Resume repeats the current sentence. Changes apply from the next sentence.
        </p>
      </>
    ),
    Contents: drawer === 'Contents' && (
      <>
        <form
          className="rr-jump"
          onSubmit={(e) => {
            e.preventDefault();
            jump(Number(new FormData(e.currentTarget).get('page')) - 1);
            panel();
          }}
        >
          <input
            aria-label="Page number"
            name="page"
            type="number"
            key={page}
            min="1"
            max={length}
            defaultValue={page + 1}
            required
          />
          <span>of {length}</span>
          <button className="rr-soft">Go</button>
        </form>
        {!!outline.length && (
          <>
            <h3>Chapters</h3>
            {outline.map((row) => (
              <button
                className="rr-result"
                key={row.id}
                onClick={() => {
                  jump(row.page! - 1);
                  panel();
                }}
              >
                {row.title} · {row.page}
              </button>
            ))}
          </>
        )}
        <h3>Pages & sections</h3>
        {pages.map((item, i) => (
          <button
            key={i}
            className="rr-result"
            aria-pressed={page === i}
            onClick={() => {
              jump(i);
              panel();
            }}
          >
            {item.label}
          </button>
        ))}
      </>
    ),
    Search: drawer === 'Search' && (
      <>
        <input
          type="search"
          data-first
          aria-label="Search document"
          placeholder="Find text in this book"
          value={query}
          maxLength={256}
          onChange={(e) => {
            setQuery(e.target.value);
            setMatch(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') find(match + (e.shiftKey ? -1 : 1));
          }}
        />
        <Toggle
          label="Match case"
          value={exact}
          set={(v) => {
            setExact(v);
            setMatch(0);
          }}
        />
        <Toggle
          label="Whole words"
          value={whole}
          set={(v) => {
            setWhole(v);
            setMatch(0);
          }}
        />
        <div className="rr-row" role="status">
          <span>
            {hits.length ? match + 1 + ' of ' : ''}
            {hits.length}
            {hits.length === 2000 ? '+' : ''} matches
          </span>
          <Icon label="Previous match" disabled={!hits.length} action={() => find(match - 1)}>
            <ChevronLeft />
          </Icon>
          <Icon label="Next match" disabled={!hits.length} action={() => find(match + 1)}>
            <ChevronRight />
          </Icon>
        </div>
        {indexed < length && (
          <small>
            Indexed {indexed} of {length} pages
          </small>
        )}
        {fixed && !pages[page].text.trim() && (
          <button className="rr-soft" onClick={() => panel('Recognize text')}>
            Scan this page with OCR
          </button>
        )}
        {hits.slice(Math.max(0, match - 12), match + 60).map((hit, i) => {
          const n = Math.max(0, match - 12) + i;
          return (
            <button
              className="rr-result"
              key={n}
              aria-pressed={n === match}
              onClick={() => {
                find(n);
                if (innerWidth < 741) panel();
              }}
            >
              <b>Page {hit.page + 1}</b>
              {pages[hit.page].text.slice(Math.max(0, hit.start - 36), hit.end + 44)}
            </button>
          );
        })}
      </>
    ),
    'Recognize text': (
      <>
        <p>
          Read page {page + 1} with on-device OCR. The selected language downloads on first use. Recognized text lasts
          for this session.
        </p>
        <label>
          Language
          <select value={s.language} onChange={(e) => change({ language: e.target.value })}>
            <option value="eng">English</option>
            <option value="tel">Telugu</option>
            <option value="hin">Hindi</option>
          </select>
        </label>
        {status ? (
          <>
            <p role="status">{status}</p>
            <button className="rr-soft" onClick={cancelScan}>
              Cancel recognition
            </button>
          </>
        ) : (
          <button className="rr-primary" onClick={() => void recognize()}>
            <ScanText />
            Recognize page {page + 1}
          </button>
        )}
        {scans[page] !== undefined && (
          <>
            <p>Confidence {scans[page]}%. Check names and numbers.</p>
            <Toggle label="Show recognized text" value={reflow} set={setReflow} />
          </>
        )}
      </>
    ),
    'Notes & bookmarks': drawer === 'Notes & bookmarks' && (
      <>
        <div className="rr-row">
          <button className="rr-soft" onClick={() => add('note')}>
            <Plus />
            Page note
          </button>
          <Icon
            label="Undo"
            disabled={!past.length}
            action={() => {
              redo([marks, ...future]);
              setMarks(past.at(-1)!);
              history(past.slice(0, -1));
            }}
          >
            <Undo2 />
          </Icon>
          <Icon
            label="Redo"
            disabled={!future.length}
            action={() => {
              history([...past, marks]);
              setMarks(future[0]);
              redo(future.slice(1));
            }}
          >
            <Redo2 />
          </Icon>
        </div>
        <p className="rr-hint">
          Select text on a page to highlight, underline or comment.{' '}
          {s.remember ? 'Saved in this browser.' : 'Session only. Export before closing.'}
        </p>
        {[...marks]
          .sort((a, b) => a.page - b.page || a.start - b.start)
          .map((m) => {
            const orphan = m.quote && pages[m.page]?.text.slice(m.start, m.end) !== m.quote;
            return (
              <div key={m.id} className="rr-mark" style={{ borderLeftColor: m.color }}>
                <button
                  className="rr-result"
                  onClick={() => {
                    jump(m.page, m.fraction, orphan ? undefined : m);
                    panel();
                  }}
                >
                  <b>
                    {m.kind} · Page {m.page + 1}
                  </b>
                  {m.quote && <q>{m.quote.slice(0, 180)}</q>}
                  {m.note}
                  {orphan && <small>Passage unavailable. For scans, run OCR again.</small>}
                </button>
                <div className="rr-row">
                  <Icon
                    label="Edit note"
                    action={() => {
                      edit(m);
                      panel('Edit note');
                    }}
                  >
                    <Pencil />
                  </Icon>
                  <Icon label="Delete annotation" action={() => commit(marks.filter((item) => item.id !== m.id))}>
                    <Trash2 />
                  </Icon>
                </div>
              </div>
            );
          })}
        {!!marks.length && (
          <>
            <h3>Export notes & bookmarks</h3>
            <div className="rr-row">
              {['Markdown', 'JSON'].map((type) => (
                <button
                  key={type}
                  className="rr-soft"
                  onClick={() => exportMarks(book, { ...record, ...anchor.current }, type === 'JSON')}
                >
                  {type}
                </button>
              ))}
            </div>
          </>
        )}
      </>
    ),
    'Edit note': draft && (
      <>
        {draft.quote && <q>{draft.quote.slice(0, 240)}</q>}
        <textarea
          data-first
          aria-label="Note"
          maxLength={10000}
          placeholder={draft.kind === 'bookmark' ? 'Bookmark name' : 'Write a note…'}
          value={draft.note}
          onChange={(e) => edit({ ...draft, note: e.target.value })}
        />
        <button
          className="rr-primary"
          onClick={() => {
            commit([...marks.filter((m) => m.id !== draft.id), draft]);
            panel('Notes & bookmarks');
          }}
        >
          Save note
        </button>
      </>
    ),
    More: (
      <>
        <button className="rr-primary" onClick={save} disabled={saved}>
          <LibraryBig />
          {saved ? 'Saved on this device' : 'Save to bookshelf'}
        </button>
        <p className="rr-hint">
          {saved
            ? 'Manage saved files from My bookshelf.'
            : 'The original file stays in memory unless you save a local copy.'}
        </p>
        <Toggle label="Remember progress and notes" value={s.remember} set={(remember) => change({ remember })} />
        <div className="rr-more">
          <button onClick={pick}>
            <FolderOpen />
            Open another file
          </button>
          <button onClick={() => panel('Search')}>
            <Search />
            Search
          </button>
          <button onClick={() => panel('Eye comfort')}>
            <Glasses />
            Eye comfort
          </button>
          <button onClick={() => panel('Notes & bookmarks')}>
            <NotebookPen />
            Notes & bookmarks
          </button>
          <button onClick={() => panel('Read aloud')}>
            <Headphones />
            Read aloud
          </button>
          <button onClick={() => panel('Auto-scroll')}>
            <ChevronsDown />
            Auto-scroll
          </button>
          {fixed && (
            <button onClick={() => panel('Recognize text')}>
              <ScanText />
              Recognize text (OCR)
            </button>
          )}
          <button onClick={focusMode}>
            <Expand />
            Focus mode
          </button>
          <button onClick={() => void fullscreen()}>
            <Maximize />
            Fullscreen
          </button>
        </div>
        <p className="rr-hint">
          Use F for focus, Esc to exit, +/− for zoom, arrow keys to move and Ctrl or ⌘ F to search.
        </p>
      </>
    ),
  };

  return (
    <div className="rr-work" ref={shell} data-focus={focus} data-panel={drawer ? (left ? 'left' : 'right') : 'none'}>
      {!focus && (
        <header className="rr-toolbar">
          <Icon label="Back to Reader" action={close}>
            <ArrowLeft />
          </Icon>
          {tool('Contents', <List />)}
          <div className="rr-title">
            <b>{book.title}</b>
            <small>
              {book.sample !== undefined ? 'Sample' : book.format} ·{' '}
              {saved ? 'On bookshelf' : s.remember ? 'Progress saved locally' : 'Session only'}
            </small>
          </div>
          <div className="rr-tools">
            {tool('Search', <Search />, 'rr-wide')}
            <Icon label={bookmarked ? 'Remove bookmark' : 'Bookmark this page'} on={!!bookmarked} action={bookmark}>
              {bookmarked ? <BookmarkCheck /> : <Bookmark />}
            </Icon>
            {tool('Notes & bookmarks', <NotebookPen />, 'rr-wide')}
            <i className="rr-wide" />
            {tool('Appearance', <span className="rr-aa">Aa</span>)}
            {tool('Eye comfort', <Glasses />, 'rr-wide')}
            {tool('Read aloud', <Headphones />, 'rr-wide')}
            <Icon className="rr-wide" label="Fullscreen" action={() => void fullscreen()}>
              <Maximize />
            </Icon>
            {tool('More', <MoreHorizontal />)}
          </div>
        </header>
      )}
      <div
        className="rr-stage"
        style={
          {
            '--tone': filters[s.pdfColors],
            '--reading-width': s.width + 'px',
            '--letter': s.spacing + 'px',
            '--size': s.size + 'px',
            '--type': fonts[s.font],
            '--leading': s.line,
            '--edge': s.margin + '%',
            '--align': s.align.toLowerCase(),
            '--zoom': zoom / 100,
            '--page-ratio': pages[page].ratio ?? 1,
            '--comfort': 'brightness(' + s.brightness + '%) sepia(' + s.warmth + '%) contrast(' + s.contrast + '%)',
          } as CSSProperties
        }
      >
        <div
          ref={view}
          className="rr-scroll"
          tabIndex={0}
          aria-label="Reading area"
          onScroll={measure}
          onPointerUp={() =>
            setTimeout(() => {
              if (view.current) select(selectionHit(view.current));
            }, 30)
          }
          onKeyUp={() => {
            if (view.current) select(selectionHit(view.current));
          }}
          onTouchStart={(e) => {
            touch.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
          }}
          onTouchEnd={(e) => {
            if (!touch.current || layout === 'Scroll' || zoom > 100 || window.getSelection()?.toString()) return;
            const dx = e.changedTouches[0].clientX - touch.current.x,
              dy = e.changedTouches[0].clientY - touch.current.y;
            if (Math.abs(dx) > 66 && Math.abs(dx) > 2 * Math.abs(dy))
              step((dx < 0 ? 1 : -1) * (layout === 'Manga' ? -1 : 1));
          }}
          onClick={(e) => {
            if ((e.target as HTMLElement).closest('a,button') || window.getSelection()?.toString()) return;
            if (drawer) {
              panel();
              return;
            }
            setTarget(undefined);
            if (e.clientX > innerWidth * 0.28 && e.clientX < innerWidth * 0.72 && (innerWidth <= 740 || focus))
              focusMode();
          }}
        >
          <div
            className="rr-pages"
            data-layout={layout}
            data-fit={fixed && !reflow ? fit : 'Width'}
            data-type={fixed && !reflow ? 'fixed' : 'text'}
            data-sample={book.sample !== undefined}
          >
            {visible.map((leaf, i) => {
              const n = layout === 'Scroll' ? i : i + visibleStart;
              return (
                <Surface
                  key={n}
                  book={book}
                  page={n}
                  leaf={leaf}
                  reflow={reflow}
                  marks={marks}
                  go={go}
                  hits={drawer === 'Search' ? hits : emptyHits}
                  active={active}
                  current={page === n}
                />
              );
            })}
          </div>
        </div>
        {s.ruler !== 'Off' && (
          <div className="rr-guide" data-mode={s.ruler} style={{ top: s.rulerY + '%', height: s.rulerHeight }} />
        )}
      </div>
      {focus ? (
        <Icon className="rr-unfocus" label="Exit focus mode" action={focusMode}>
          <Minimize />
        </Icon>
      ) : (
        <div className="rr-dock">
          <Icon label="Previous page" disabled={visibleStart === 0} action={() => step(-1)}>
            <ChevronLeft />
          </Icon>
          <button className="rr-location" onClick={() => panel('Contents')}>
            {pageLabel}
          </button>
          <input
            type="range"
            aria-label="Reading progress"
            min={0}
            max={100}
            value={percent}
            onChange={(e) => {
              const value = +e.target.value;
              pauseScroll();
              if (layout === 'Scroll') {
                const el = view.current!;
                el.scrollTop = ((el.scrollHeight - el.clientHeight) * value) / 100;
              } else jump(Math.min(length - 1, Math.floor((value * length) / 100)));
            }}
          />
          <span>{percent}%</span>
          <Icon label="Next page" disabled={visibleStart + (spread ? 2 : 1) >= length} action={() => step(1)}>
            <ChevronRight />
          </Icon>
          <i />
          {zoomControls}
          <i className="rr-wide" />
          {scroll.running ? (
            <Icon label="Pause auto-scroll" action={pauseScroll} on>
              <Pause />
            </Icon>
          ) : (
            tool('Auto-scroll', <ChevronsDown />)
          )}
          <Icon label="Focus mode" action={focusMode}>
            <Expand />
          </Icon>
        </div>
      )}
      {scroll.count > 0 && <div className="rr-count">{scroll.count}</div>}
      {speech.state !== 'idle' && drawer !== 'Read aloud' && <div className="rr-playing">{readControls}</div>}
      {selection && !drawer && (
        <div className="rr-selection" onMouseDown={(e) => e.preventDefault()}>
          {colors.map((shade, i) => (
            <button
              key={shade}
              aria-label={'Highlight ' + ['yellow', 'green', 'pink', 'blue'][i]}
              onClick={() => {
                selectColor(shade);
                add('highlight', shade);
              }}
            >
              <span style={{ background: shade }}>
                <Highlighter />
              </span>
            </button>
          ))}
          <Icon label="Underline" action={() => add('underline')}>
            <Underline />
          </Icon>
          <Icon label="Add note" action={() => add('note')}>
            <NotebookPen />
          </Icon>
          <Icon
            label="Cancel selection"
            action={() => {
              select(undefined);
              window.getSelection()?.removeAllRanges();
            }}
          >
            <X />
          </Icon>
        </div>
      )}
      {drawer && (
        <Panel title={drawer} close={() => panel()} left={left}>
          {items[drawer]}
        </Panel>
      )}
    </div>
  );
}
