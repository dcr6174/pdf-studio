import {
  startTransition,
  useCallback,
  useDeferredValue,
  useLayoutEffect,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import {
  ArrowLeft,
  GraduationCap,
  History,
  ArrowRight,
  Columns2,
  Volume2,
  PlusSquare,
  Clock3,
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
  PanelsTopLeft,
  List,
  Maximize,
  Minimize,
  Minus,
  MoreHorizontal,
  NotebookPen,
  Pause,
  Pencil,
  Strikethrough,
  PenTool,
  Download,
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
  type Location,
} from '@/lib/reading/model';
import { clamp } from '@/lib/reading/formats';
import { exportMarks } from '@/lib/reading/storage';
import { searchPages, snippet, sourceSpan, cleanLines } from '@/lib/reading/search';
import { loadReaderOutline, type ReaderOutline } from '@/lib/reader-navigation';
import { ReaderLanguages } from './ReaderLanguages';
import { Appearance, Comfort, Icon, Options, Panel, Range, Toggle } from './Controls';
import { Surface, selectionHit } from './Surface';
import { useNarration, useScroll } from './usePlayback';
import { usePosition, useSave } from './usePosition';

import type { Tab } from './Desk';
import { usePinch } from './usePinch';
import { useAmbience } from './useAmbience';
import { Palette, initialBrush } from './Drawing';
import { Study } from './Study';
import { Studio } from './Studio';
import { printOriginal } from '@/lib/reading/print';
import { download } from '@/lib/reading/workspace';
import type { Line } from '@/lib/reading/ocr';
import { Previews } from './Previews';

type Props = {
  tab: Tab;
  rename: (name: string) => void;
  activePane: boolean;
  split: boolean;
  exitSplit: () => void;
  night: boolean;
  register: (id: string, read: () => Location, move: (p: Location) => void) => () => void;
  sync?: (id: string) => void;
  others: Book[];
  compare: (id: string) => void;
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
  | 'Studio tools'
  | 'Private study'
  | 'Reading space'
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
  Night: 'brightness(.64) contrast(.95)',
  Original: 'none',
};
const emptyHits: Hit[] = [];
function locationSnapshot(anchor: { current: Location }) {
  return { ...anchor.current };
}
function headings(rows: ReaderOutline[]): ReaderOutline[] {
  return rows.flatMap((row) => [row, ...headings(row.children)]);
}
function PdfScale({
  book,
  view,
  page,
  rotation,
}: {
  book: Book;
  view: React.RefObject<HTMLDivElement | null>;
  page: number;
  rotation: number;
}) {
  const [scale, setScale] = useState<number>();
  useEffect(() => {
    let stopped = false;
    const node = view.current?.querySelector<HTMLElement>('[data-page="' + page + '"]');
    if (!node || !book.pdf) return;
    let observer: ResizeObserver | undefined;
    void book.pdf
      .getPage(page + 1)
      .then((pdfPage) => {
        if (stopped) return;
        const base = pdfPage.getViewport({ scale: 96 / 72, rotation: pdfPage.rotate + rotation });
        observer = new ResizeObserver(() => setScale(Math.round((100 * node.clientWidth) / base.width)));
        observer.observe(node);
      })
      .catch(() => {
        if (!stopped) setScale(undefined);
      });
    return () => {
      stopped = true;
      observer?.disconnect();
    };
  }, [book, view, page, rotation]);
  return scale ? <p className="rr-hint">Actual PDF scale · {scale}% at 96 CSS pixels per inch</p> : null;
}

function useReadingSession(active: boolean, visible: boolean, tell: (message: string) => void) {
  const [reminder, setReminder] = useState('Off');
  const [seconds, setSeconds] = useState(0);
  const total = useRef(0);
  const due = useRef(Infinity);
  useEffect(() => {
    due.current = total.current + (parseInt(reminder) || Infinity) * 60_000;
  }, [reminder]);
  useEffect(() => {
    if (!active) return;
    let last = document.hidden ? null : performance.now();
    const tick = () => {
      const now = performance.now();
      if (last !== null) total.current += now - last;
      last = document.hidden ? null : now;
      if (visible) setSeconds(Math.floor(total.current / 1000));
      if (!document.hidden && total.current >= due.current) {
        tell('Time for a reading break. Look away from the screen for a moment.');
        due.current = total.current + parseInt(reminder) * 60_000;
      }
    };
    const timer = window.setInterval(tick, visible ? 1000 : 5000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      if (last !== null) total.current += performance.now() - last;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [active, visible, reminder, tell]);
  return { reminder, setReminder, seconds };
}

export function Workspace({
  book,
  start,
  s,
  change,
  tell,
  saved,
  save,
  pick,
  leave,
  activePane,
  split,
  exitSplit,
  register,
  sync,
  tab,
  others,
  compare,
  night,
  rename,
}: Props) {
  const shell = useRef<HTMLDivElement>(null);
  const [indexedPages, setPages] = useState(() => book.pages.slice()),
    [indexed, setIndexed] = useState(book.pdf ? (book.indexed ?? 0) : book.pages.length);
  const [outline, setOutline] = useState<ReaderOutline[]>([]);
  const [drawer, setDrawer] = useState<Drawer | undefined>(
      book.openScan && !tab.scans ? 'Recognize text' : undefined,
    ),
    [focus, setFocus] = useState(false),
    [full, setFull] = useState(false),
    [presenting, setPresenting] = useState(false);
  const [readerLayout, setLayout] = useState<Layout>(start.layout),
    [readerZoom, setZoom] = useState(start.zoom),
    [readerReflow, setReflow] = useState(start.reflow);
  const layout: Layout = presenting ? 'Page' : readerLayout;
  const zoom = presenting ? 100 : readerZoom;
  const reflow = !presenting && readerReflow;
  const presentControls = useRef<HTMLElement>(null);
  const restorePresentFocus = useRef(false);
  useLayoutEffect(() => {
    if (presenting) {
      restorePresentFocus.current = true;
      presentControls.current?.focus({ preventScroll: true });
    } else if (restorePresentFocus.current) {
      restorePresentFocus.current = false;
      shell.current?.querySelector<HTMLButtonElement>('button[aria-label="More"]')?.focus({ preventScroll: true });
    }
  }, [presenting]);
  const [brush, setBrush] = useState(initialBrush),
    [drawing, draw] = useState(false),
    [exporting, setExporting] = useState(false);
  const [alias, setAlias] = useState(book.title);
  const [noteFilter, filterNotes] = useState('');
  const [showSections, setSections] = useState(false);
  const [phone, isPhone] = useState(() => window.matchMedia('(max-width: 740px)').matches);
  const [modes, storeModes] = useState({ phone: start.phoneView, desktop: start.desktopView });
  const [readerFit, setFit] = useState(tab.fit ?? start.fit ?? 'Width');
  const fit = presenting ? 'Page fit' : readerFit;
  const [rotation, rotate] = useState(0);
  const [printing, setPrinting] = useState(false);
  const [pageError, setPageError] = useState('');
  useEffect(() => {
    const media = matchMedia('(max-width: 740px)');
    function switchMode() {
      storeModes((prev) => ({ ...prev, [phone ? 'phone' : 'desktop']: { layout: readerLayout, zoom: readerZoom } }));
      const next = modes[media.matches ? 'phone' : 'desktop'];
      isPhone(media.matches);
      setLayout(next?.layout ?? 'Scroll');
      setZoom(next?.zoom ?? 100);
      setFit('Width');
    }
    media.addEventListener('change', switchMode);
    return () => media.removeEventListener('change', switchMode);
  }, [readerLayout, phone, readerZoom, modes]);
  const [thumbs, showThumbs] = useState(false);
  const [trail, back] = useState<Location[]>(tab.trail ?? []);
  const [forward, ahead] = useState<Location[]>(tab.forward ?? []);
  const session = useReadingSession(activePane, drawer === 'Reading space', tell);
  const ambience = useAmbience(s.volume, activePane, tell);
  const [marks, setMarks] = useState(start.marks),
    [past, history] = useState<Mark[][]>([]),
    [future, redo] = useState<Mark[][]>([]);
  const [draft, edit] = useState<Mark>(),
    [color, selectColor] = useState(colors[0]);
  const [study, studySelection] = useState<{ page: number; quote: string }>();
  const [selection, select] = useState<ReturnType<typeof selectionHit>>();
  const [query, setQuery] = useState(''),
    [exact, setExact] = useState(false),
    [whole, setWhole] = useState(false),
    [match, setMatch] = useState(0);
  const [target, setTarget] = useState<Hit>();
  const [status, setStatus] = useState(''),
    [scans, setScans] = useState<Record<number, number>>(tab.scans ?? {});
  const [recognized, setRecognized] = useState<Record<number, string>>(tab.recognized ?? {});
  const [lines, setLines] = useState<Record<number, Line[]>>(tab.lines ?? {});
  const [columns, setColumns] = useState('Auto');
  const [cancelledScan, setCancelledScan] = useState(false);
  const [clearLight, setLight] = useState(false),
    [skip, setSkip] = useState(true),
    [hand, setHand] = useState(false),
    [summary, summarize] = useState('');
  const pages = useMemo(
    () =>
      indexedPages.map((leaf, i) =>
        recognized[i] !== undefined
          ? { ...leaf, grid: undefined, text: recognized[i], ...cleanLines(recognized[i]) }
          : leaf,
      ),
    [indexedPages, recognized],
  );
  const scan = useRef<AbortController | null>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const length = pages.length,
    fixed = !!book.pdf || book.format === 'CBZ' || !!pages[0].image;
  const flow = !fixed || reflow;
  const formatting = [
    rotation,
    zoom,
    reflow,
    fit,
    s.size,
    s.font,
    s.line,
    s.margin,
    s.spacing,
    s.width,
    s.align,
  ].join('-');
  const { view, page, percent, anchor, go, measure, spread } = usePosition(length, layout, start, formatting);
  const skipClick = usePinch(view, zoom, setZoom, measure, !presenting);
  const scroll = useScroll(view, s);
  const speech = useNarration(pages, s, go, tell);
  const { pause: pauseScroll } = scroll,
    { stop: stopSpeech } = speech;
  const record = useMemo(
    () => ({
      ...start,
      page,
      percent,
      marks,
      layout: readerLayout,
      zoom: readerZoom,
      reflow: readerReflow,
      fit: readerFit,
      title: book.title,
      phone,
      phoneView: phone ? { layout: readerLayout, zoom: readerZoom } : modes.phone,
      desktopView: phone ? modes.desktop : { layout: readerLayout, zoom: readerZoom },
    }),
    [page, percent, marks, readerLayout, readerZoom, readerReflow, readerFit, start, phone, book.title, modes],
  );
  const persist = useSave(book.profile, book.id, record, s.remember, anchor, tell);
  // In-memory checkpoints also work when persistence is disabled.
  useLayoutEffect(
    () => () => {
      Object.assign(tab, {
        start: { ...record, ...anchor.current },
        scans,
        recognized,
        lines,
        trail,
        forward,
        fit: readerFit,
      });
    },
    [tab, anchor, record, scans, recognized, lines, trail, forward, readerFit],
  );
  useLayoutEffect(
    () =>
      register(
        book.id,
        () => anchor.current,
        (next) => go(next.page, next.fraction),
      ),
    [book.id, anchor, register, go],
  );
  useEffect(() => {
    if (!activePane || !sync) return;
    const node = view.current!;
    let frame = 0;
    const relay = () => {
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          sync(book.id);
        });
    };
    node.addEventListener('scroll', relay);
    relay();
    return () => {
      node.removeEventListener('scroll', relay);
      cancelAnimationFrame(frame);
    };
  }, [activePane, book.id, sync, view, page]);
  const words = useMemo(() => {
    if (book.pdf && indexed < length) return 0;
    return pages.reduce((sum, p) => sum + (p.text.match(/\S+/gu)?.length ?? 0), 0);
  }, [book.pdf, pages, indexed, length]);
  const timeLeft = words ? Math.max(0, Math.ceil((words * (100 - percent)) / 100 / s.wpm)) : 0;
  const bookmarked = marks.find((m) => m.page === page && m.kind === 'bookmark');
  const chapters = useMemo(
    () =>
      book.format === 'EPUB'
        ? pages.map((leaf, i) => ({ title: leaf.chapter, i, depth: leaf.depth ?? 0 })).filter((c) => c.title)
        : [],
    [pages, book.format],
  );
  const text = useDeferredValue(query);
  const hits = useMemo(
    () => (text.trim() ? searchPages(pages, text, exact, whole) : emptyHits),
    [text, pages, exact, whole],
  );
  const active = speech.speaking ?? (drawer === 'Search' ? hits[match] : target);
  const left = drawer === 'Contents' || drawer === 'Search' || drawer === 'Notes & bookmarks';
  const visibleStart = spread ? page - (page % 2) : page;
  const pageLabel =
    spread && visibleStart + 1 < length
      ? visibleStart + 1 + '–' + (visibleStart + 2) + ' of ' + length
      : page + 1 + ' of ' + length;
  const continuous = layout === 'Scroll' || layout === 'Horizontal';
  const visible = continuous ? pages : pages.slice(visibleStart, visibleStart + (spread ? 2 : 1));

  useEffect(() => {
    const controller = new AbortController();
    if (book.pdf) {
      const signal = controller.signal;
      void import('@/lib/reading/open')
        .then(({ indexPDF }) =>
          indexPDF(book, signal, (batch, count) => {
            // Background text extraction must yield to touch and page navigation.
            startTransition(() => {
              setPages((prior) => prior.map((p, i) => batch.get(i) ?? p));
              setIndexed(count);
            });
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
      setFull(document.fullscreenElement === shell.current);
      if (!document.fullscreenElement) {
        setFocus(false);
        setPresenting(false);
      }
    };
    document.addEventListener('fullscreenchange', onFull);
    return () => document.removeEventListener('fullscreenchange', onFull);
  }, []);
  useEffect(() => {
    if (!s.wake || !activePane) return;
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
  }, [s.wake, tell, activePane]);
  const panel = useCallback(
    (name?: Drawer) => {
      pauseScroll();
      select(undefined);
      if (name !== 'Private study') studySelection(undefined);
      setDrawer(name);
      setPageError('');
      if (name) setFocus(false);
      if (name === 'Search') setMatch(0);
      if (name !== 'Edit note') edit(undefined);
    },
    [pauseScroll],
  );
  useEffect(() => {
    if (activePane) return;
    const frame = requestAnimationFrame(() => {
      panel();
      stopSpeech();
      setFocus(false);
      setPresenting(false);
      draw(false);
    });
    return () => cancelAnimationFrame(frame);
  }, [activePane, panel, stopSpeech]);
  const focusMode = useCallback(() => {
    setDrawer(undefined);
    select(undefined);
    if (document.fullscreenElement === shell.current || presenting) {
      if (document.fullscreenElement === shell.current) void document.exitFullscreen().catch(() => {});
      setFocus(false);
      setPresenting(false);
    } else setFocus((v) => !v);
  }, [presenting]);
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
  async function present() {
    if (!book.pdf || split || presenting) return;
    panel();
    stopSpeech();
    draw(false);
    setFocus(true);
    setPresenting(true);
    go(anchor.current.page);
    try {
      await shell.current?.requestFullscreen();
    } catch {
      tell('Presenting in this window. Fullscreen is unavailable here.');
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
    (n: number, fraction = 0, hit?: Hit, track = true) => {
      if (track) {
        const current = locationSnapshot(anchor);
        back((old) => [...old.slice(-49), current]);
        ahead([]);
      }
      pauseScroll();
      stopSpeech();
      setTarget(hit);
      go(n, fraction);
    },
    [go, pauseScroll, stopSpeech, anchor],
  );
  function retrace(reverse: boolean) {
    const stack = reverse ? trail : forward;
    const dest = stack.at(-1);
    if (!dest) return;
    const from = anchor.current;
    (reverse ? ahead : back)((old) => [...old, from]);
    (reverse ? back : ahead)(stack.slice(0, -1));
    jump(dest.page, dest.fraction, undefined, false);
    panel();
  }
  const step = useCallback(
    (direction: number) => {
      const next = visibleStart + direction * (spread ? 2 : 1);
      if (next < 0 || next >= length) return;
      if (s.turn && !presenting && !continuous && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const angle = direction * (layout === 'Manga' ? -1 : 1);
        view.current?.firstElementChild?.animate?.(
          [
            {
              transform: 'perspective(1100px) translateX(' + angle * 5 + '%) rotateY(' + angle * 10 + 'deg)',
              opacity: 0.68,
              transformOrigin: angle > 0 ? 'left' : 'right',
            },
            { transform: 'none', opacity: 1 },
          ],
          { duration: 255, easing: 'cubic-bezier(.22,.75,.3,1)' },
        );
      }
      jump(next, 0, undefined, false);
    },
    [jump, visibleStart, spread, length, s.turn, presenting, continuous, view, layout],
  );
  const magnify = useCallback((by: number) => {
    setZoom((v) => clamp(v + by, 50, 1000));
  }, []);
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (!activePane || e.defaultPrevented) return;
      if (e.key === 'Escape') {
        if (drawer) panel();
        else if (focus) focusMode();
        else if (split) {
          pauseScroll();
          exitSplit();
        } else pauseScroll();
        return;
      }
      if (presenting) {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        if (e.key === ' ' && e.target instanceof HTMLButtonElement) return;
        switch (e.key) {
          case 'ArrowLeft':
          case 'ArrowUp':
          case 'PageUp':
            step(-1);
            break;
          case 'ArrowRight':
          case 'ArrowDown':
          case 'PageDown':
            step(1);
            break;
          case ' ':
            step(e.shiftKey ? -1 : 1);
            break;
          case 'Home':
            jump(0, 0, undefined, false);
            break;
          case 'End':
            jump(length - 1, 0, undefined, false);
            break;
          default:
            return;
        }
        e.preventDefault();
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
        (e.target instanceof HTMLElement &&
          e.target.closest('textarea,input,select,dialog,[contenteditable=true]'))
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
  }, [
    drawer,
    focus,
    presenting,
    split,
    exitSplit,
    panel,
    focusMode,
    jump,
    step,
    length,
    layout,
    magnify,
    pauseScroll,
    view,
    activePane,
  ]);

  const commit = useCallback(
    (next: Mark[]) => {
      history((old) => [...old.slice(-29), marks]);
      redo([]);
      setMarks(next);
      select(undefined);
      window.getSelection()?.removeAllRanges();
    },
    [marks],
  );
  function startDrawing() {
    panel();
    stopSpeech();
    setReflow(false);
    draw(true);
  }
  const editPin = useCallback(
    (mark: Mark) => {
      edit(mark);
      panel('Edit note');
    },
    [panel],
  );
  const onInk = useCallback(
    (mark: Mark, remove = false) => {
      if (remove) commit(marks.filter((m) => m.id !== mark.id));
      else if (mark.drawing?.tool === 'Callout' || mark.drawing?.tool === 'Sticky note') editPin(mark);
      else commit([...marks, mark]);
    },
    [commit, editPin, marks],
  );
  async function downloadAnnotated() {
    if (exporting) return;
    setExporting(true);
    try {
      const { annotatedPDF } = await import('@/lib/reading/annotated');
      const result = await annotatedPDF(book, marks);
      const link = document.createElement('a');
      link.href = URL.createObjectURL(result.blob);
      link.download = 'pdf-studio-annotated.pdf';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      tell(
        result.unplaced
          ? 'PDF saved. Some text was unavailable. Check page notes for those passages.'
          : 'Annotated PDF saved as a separate copy.',
      );
    } catch {
      tell(
        'Could not export this PDF. Check encryption and available memory. You can still export notes as JSON.',
      );
    } finally {
      setExporting(false);
    }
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
  async function recognize(all = false) {
    cancelScan();
    const controller = new AbortController();
    scan.current = controller;
    const { signal } = controller;
    setCancelledScan(false);
    setStatus('Loading local recognition…');
    summarize('');
    try {
      const { recognizeBatch } = await import('@/lib/reading/ocr');
      const targets = all
        ? pages.map((_, i) => i).filter((i) => recognized[i] === undefined || !skip)
        : [page];
      const stats = await recognizeBatch(
        book,
        targets,
        s.language,
        signal,
        setStatus,
        (index, result) => {
          if (signal.aborted) return;
          setLines((old) => ({ ...old, [index]: result.lines }));
          setRecognized((old) => ({ ...old, [index]: result.text }));
          setScans((old) => ({ ...old, [index]: result.confidence }));
        },
        { clean: clearLight, skip: all && skip, hand, columns },
      );
      if (signal.aborted) return;
      if (all)
        summarize(
          stats.read +
            ' recognized · ' +
            (stats.skipped + pages.length - targets.length) +
            ' skipped · ' +
            stats.failed +
            ' unreadable. Check results before exporting.',
        );
      else if (stats.errors)
        summarize('Could not render or process this page. Try a smaller scan or reopen the document.');
      else if (!stats.read) summarize('No text found. Check the language, lighting or scan quality.');
      else {
        setReflow(true);
        go(page);
        panel();
        tell('Page ' + (page + 1) + ' recognized. Check the text against the original.');
      }
    } catch {
      if (!signal.aborted)
        summarize(
          navigator.onLine === false
            ? 'Local OCR could not start offline. Connect once and prepare the selected language.'
            : 'Local OCR could not start. Retry, check available memory and reconnect if the selected language is missing.',
        );
    } finally {
      if (!signal.aborted) setStatus('');
    }
  }
  async function exportSearchable() {
    cancelScan();
    const task = new AbortController();
    scan.current = task;
    setStatus('Preparing copy…');
    try {
      const { searchable } = await import('@/lib/reading/searchable');
      await searchable(book, recognized, lines, task.signal, setStatus);
      summarize('Searchable copy saved. The original is unchanged.');
    } catch {
      if (!task.signal.aborted)
        summarize('Could not export. Check the PDF password, device memory and offline fonts.');
    } finally {
      if (!task.signal.aborted) setStatus('');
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
      <button
        onClick={() => {
          setFit('Width');
          setZoom(100);
        }}
        title="Reset zoom"
      >
        {fixed && !reflow && fit !== 'Width' ? 'Fit × ' : ''}
        {zoom}%
      </button>
      <Icon label="Zoom in" action={() => magnify(10)} disabled={zoom >= 1000}>
        <Plus />
      </Icon>
    </div>
  );
  const layoutControls = (
    <>
      <h3>Page layout</h3>
      <Options
        label="Page layout"
        choices={['Scroll', 'Horizontal', 'Page', 'Spread', 'Manga']}
        value={layout}
        set={(v) => {
          pauseScroll();
          setLayout(v as Layout);
        }}
      />
      {!continuous && <Toggle label="Animate page turns" value={s.turn} set={(turn) => change({ turn })} />}
      {layout === 'Horizontal' && (
        <p className="rr-hint">Swipe sideways or use Shift + wheel to move along the document.</p>
      )}
      {layout === 'Manga' && (
        <p className="rr-hint">Two pages, right to left. Swipe right to move forward.</p>
      )}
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
          {!reflow && book.pdf && (
            <button className="rr-soft" onClick={() => rotate((r) => (r + 90) % 360)}>
              Rotate clockwise · {rotation}°
            </button>
          )}
          {!reflow && book.pdf && <PdfScale book={book} view={view} page={page} rotation={rotation} />}
          <p className="rr-hint">
            Zoom is relative to {fit === 'Width' ? 'fit width' : 'page fit'}. Choose a zoom preset to return
            to the width scale.
          </p>
          <Toggle label="Reflow extracted text" value={reflow} set={setReflow} />
          <p className="rr-hint">
            Reflow changes the layout. Scans need OCR first. Switch off to see original pages.
          </p>
        </>
      )}
      <Options
        label="Zoom presets"
        choices={['75%', '100%', '150%', '200%']}
        value={zoom + '%'}
        set={(v) => {
          setFit('Width');
          setZoom(parseInt(v));
        }}
      />
      <Range label="Zoom" value={zoom} unit="%" min={50} max={1000} step={5} set={setZoom} />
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
        <ReaderLanguages reading />
        {layoutControls}
        <Appearance
          s={s}
          change={change}
          fixed={fixed}
          flow={flow}
          resetView={() => {
            setLayout('Scroll');
            setFit('Width');
            setZoom(100);
            setReflow(false);
            rotate(0);
          }}
        />
      </>
    ),
    'Eye comfort': <Comfort s={s} change={change} />,
    'Auto-scroll': (
      <>
        <Range
          label="Scroll speed"
          value={s.speed}
          set={(speed) => change({ speed })}
          min={5}
          max={200}
          unit=" px/s"
        />
        <Options
          label="Speed presets"
          choices={['Slow', 'Relaxed', 'Normal', 'Fast']}
          value={
            ({ 10: 'Slow', 24: 'Relaxed', 50: 'Normal', 100: 'Fast' } as Record<number, string>)[s.speed] ??
            ''
          }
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
        <Toggle label="Gentle acceleration" value={s.ramp} set={(ramp) => change({ ramp })} />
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
            <select
              value={s.voice || speech.voices[0].voiceURI}
              onChange={(e) => change({ voice: e.target.value })}
            >
              {speech.voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} · {v.lang}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <p role="status">
            No local voices found. Install a device voice or try another browser. Online voices are excluded
            for privacy.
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
        <Range
          label="Pitch"
          value={s.pitch}
          set={(pitch) => change({ pitch })}
          min={0.5}
          max={2}
          step={0.1}
        />
        <label>
          Sleep timer
          <select value={speech.sleep} onChange={(e) => speech.setSleep(+e.target.value)}>
            {[0, 1, 5, 10, 15, 30, 45, 60, 90].map((n) => (
              <option key={n} value={n}>
                {n === 1 ? '1 minute' : n ? n + ' minutes' : 'Off'}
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
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            const value = Number(new FormData(e.currentTarget).get('page'));
            if (!Number.isInteger(value) || value < 1 || value > length) {
              setPageError('Enter a whole page number from 1 to ' + length + '.');
              return;
            }
            jump(value - 1);
            panel();
          }}
        >
          <input
            aria-label="Page number"
            name="page"
            aria-invalid={!!pageError}
            onChange={() => setPageError('')}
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
        {pageError && <p role="alert">{pageError}</p>}
        <div className="rr-row rr-history">
          <button className="rr-soft" disabled={!trail.length} onClick={() => retrace(true)}>
            <ArrowLeft />
            Back
          </button>
          <button className="rr-soft" disabled={!forward.length} onClick={() => retrace(false)}>
            Forward
            <ArrowRight />
          </button>
        </div>
        {book.pdf && (
          <Options
            label="Browse document"
            value={thumbs ? 'Thumbnails' : 'Outline'}
            choices={['Outline', 'Thumbnails']}
            set={(v) => showThumbs(v === 'Thumbnails')}
          />
        )}
        {thumbs && book.pdf ? (
          <Previews
            book={book}
            page={page}
            jump={(i) => {
              jump(i);
              panel();
            }}
          />
        ) : (
          <>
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
            {!!chapters.length && (
              <>
                <h3>Chapters</h3>
                {chapters.map(({ title, i, depth }) => (
                  <button
                    className="rr-result"
                    style={{ paddingInlineStart: 12 + 14 * depth }}
                    key={i}
                    aria-pressed={i === page}
                    onClick={() => {
                      jump(i);
                      panel();
                    }}
                  >
                    {title}
                  </button>
                ))}
                <button className="rr-soft" onClick={() => setSections(!showSections)}>
                  {showSections ? 'Hide sections' : 'Show all sections'}
                </button>
              </>
            )}
            {(!chapters.length || showSections) && <h3>Pages & sections</h3>}
            {(!chapters.length || showSections) &&
              pages.map((item, i) => (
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
        )}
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
        <div className="rr-row" role="status" aria-live="polite" aria-atomic="true">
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
        {fixed && !pages[page].text.trim() && (indexed >= length || !book.pdf) && (
          <p className="rr-hint">No selectable text on this page. Try local OCR.</p>
        )}
        {fixed && !pages[page].text.trim() && (
          <button className="rr-soft" onClick={() => panel('Recognize text')}>
            Scan this page with OCR
          </button>
        )}
        {hits.slice(Math.max(0, match - 12), match + 60).map((hit, i) => {
          const n = Math.max(0, match - 12) + i;
          const context = snippet(pages[hit.page], hit);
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
              <span>
                {context.before}
                <mark>{context.match}</mark>
                {context.after}
              </span>
            </button>
          );
        })}
      </>
    ),
    'Private study': drawer === 'Private study' && (
      <Study
        book={book}
        pages={pages}
        marks={marks}
        others={others}
        page={study?.page ?? page}
        quote={study?.quote ?? ''}
        indexed={indexed}
        pick={pick}
        remember={s.remember}
        chapters={
          book.pdf
            ? outline
                .map((row) => ({ i: row.page! - 1, title: row.title }))
                .filter((row) => row.i >= 0 && row.i < pages.length)
                .sort((a, b) => a.i - b.i)
            : chapters.length
              ? chapters
              : pages.flatMap((p, i) =>
                  p.blocks.some((b) => b.kind === 'h2') ? [{ i, title: p.label }] : [],
                )
        }
        go={(n) => {
          if (scans[n] !== undefined) setReflow(true);
          jump(n);
          panel();
        }}
        ocr={() => panel('Recognize text')}
      />
    ),
    'Studio tools': drawer === 'Studio tools' && (
      <Studio
        book={book}
        page={page}
        pages={pages}
        marks={marks}
        save={persist}
        go={(n) => {
          if (scans[n] !== undefined) setReflow(true);
          jump(n);
          panel();
        }}
        study={() => panel('Private study')}
        read={() => panel()}
        annotate={() => {
          if (fixed) startDrawing();
          else panel('Notes & bookmarks');
        }}
        ocr={() => panel('Recognize text')}
      />
    ),
    'Recognize text': drawer === 'Recognize text' && (
      <>
        <p className="rr-hint">
          Text stays on this device for this session. A language pack downloads the first time you use it.
        </p>
        <label>
          Language
          <select
            value={s.language}
            disabled={!!status}
            onChange={(e) => change({ language: e.target.value })}
          >
            {Object.entries({
              eng: 'English',
              tel: 'Telugu',
              hin: 'Hindi',
              tam: 'Tamil',
              kan: 'Kannada',
              mal: 'Malayalam',
              spa: 'Spanish',
              fra: 'French',
            }).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {status ? (
          <>
            <p role="status">{status}</p>
            <button
              className="rr-soft"
              onClick={() => {
                cancelScan();
                setCancelledScan(true);
                summarize('Cancelled. Previously recognized text is unchanged.');
              }}
            >
              Cancel recognition
            </button>
          </>
        ) : (
          <>
            <Options
              label="Column order"
              choices={['Auto', 'Single', 'Two']}
              value={columns}
              set={setColumns}
            />
            <p className="rr-hint">
              Auto checks for sideways text and wide gutters. Use Two for side-by-side columns. Check reading
              order before exporting.
            </p>
            <Toggle label="Reduce shadows" value={clearLight} set={setLight} />
            <Toggle label="Separated letters & print handwriting" value={hand} set={setHand} />
            {hand && (
              <p className="rr-hint">
                Experimental for spaced block letters. Cursive can be missed. Check every line.
              </p>
            )}
            <button className="rr-primary" onClick={() => void recognize()}>
              <ScanText />
              Recognize page {page + 1}
            </button>
            {length > 1 && (
              <>
                <button className="rr-soft" onClick={() => void recognize(true)}>
                  Recognize whole document
                </button>
                <Toggle label="Skip pages with text or corrections" value={skip} set={setSkip} />
              </>
            )}
            {summary && <p role="status">{summary}</p>}
            {scans[page] !== undefined && (
              <>
                <p>
                  {cancelledScan ? 'Previous result · ' : ''}Confidence {scans[page]}%.{' '}
                  {lines[page]?.[0]?.angle ? 'Sideways scan corrected. ' : ''}
                  {scans[page] < 65
                    ? 'Low confidence. Check page orientation and review every line.'
                    : 'Check names and numbers.'}
                </p>
                <label>
                  Correct recognized text
                  <textarea
                    rows={6}
                    className="rr-ocr-editor"
                    value={recognized[page]}
                    onChange={(e) => setRecognized({ ...recognized, [page]: e.target.value })}
                  />
                </label>
                <Toggle label="Show recognized text" value={reflow} set={setReflow} />
              </>
            )}
            {Object.keys(recognized).length > 0 && (
              <>
                <label>
                  Review a page
                  <select
                    value={scans[page] === undefined ? '' : page}
                    onChange={(e) => {
                      if (e.target.value !== '') jump(Number(e.target.value));
                    }}
                  >
                    <option value="" disabled>
                      Choose a recognized page
                    </option>
                    {Object.keys(recognized).map((i) => (
                      <option value={i} key={i}>
                        Page {+i + 1} · {scans[+i]}%
                      </option>
                    ))}
                  </select>
                </label>
                <button className="rr-primary" onClick={() => void exportSearchable()}>
                  <Download />
                  Save searchable PDF
                </button>
                <button
                  className="rr-soft"
                  onClick={() =>
                    download(
                      new Blob(
                        [
                          Object.entries(recognized)
                            .map(([n, t]) => 'Page ' + (+n + 1) + '\n' + t)
                            .join('\n\n'),
                        ],
                        { type: 'text/plain' },
                      ),
                      'recognized.txt',
                    )
                  }
                >
                  Save recognized text
                </button>
                <p className="rr-hint">
                  Corrections update the searchable layer. Visible pages stay as scanned. Existing text
                  remains in the PDF, so use the skip option to avoid duplicates.
                </p>
              </>
            )}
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
        {fixed && (
          <button className="rr-soft" onClick={startDrawing}>
            <PenTool />
            Draw & annotate
          </button>
        )}
        {book.pdf && !!marks.length && (
          <button className="rr-primary" disabled={exporting} onClick={() => void downloadAnnotated()}>
            <Download />
            {exporting ? 'Creating PDF…' : 'Export annotated PDF'}
          </button>
        )}
        <input
          type="search"
          value={noteFilter}
          aria-label="Search notes and highlights"
          placeholder="Search notes and highlights"
          onChange={(e) => filterNotes(e.target.value)}
        />
        {[...marks]
          .filter((m) =>
            (m.kind + ' ' + m.note + ' ' + cleanLines(m.quote).clean)
              .toLocaleLowerCase()
              .includes(noteFilter.toLocaleLowerCase()),
          )
          .sort((a, b) => a.page - b.page || a.start - b.start)
          .map((m) => {
            const orphan = m.quote && pages[m.page]?.text.slice(m.start, m.end) !== m.quote;
            return (
              <div key={m.id} className="rr-mark" style={{ borderLeftColor: m.color }}>
                <button
                  className="rr-result"
                  onClick={() => {
                    if (m.drawing) setReflow(false);
                    jump(m.page, m.fraction, orphan || m.drawing ? undefined : m);
                    panel();
                  }}
                >
                  <b>
                    {m.drawing?.tool ?? m.kind} · Page {m.page + 1}
                  </b>
                  <time dateTime={new Date(m.time).toISOString()}>{new Date(m.time).toLocaleString()}</time>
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
                  <Icon
                    label="Delete annotation"
                    action={() => commit(marks.filter((item) => item.id !== m.id))}
                  >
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
        <label>
          Annotation color{' '}
          <input
            type="color"
            value={draft.color}
            onChange={(e) => edit({ ...draft, color: e.target.value })}
          />
        </label>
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
          disabled={draft.kind === 'note' && !draft.note.trim()}
          onClick={() => {
            if (draft.kind === 'note' && !draft.note.trim()) return;
            commit([...marks.filter((m) => m.id !== draft.id), draft]);
            panel('Notes & bookmarks');
          }}
        >
          Save note
        </button>
      </>
    ),
    'Reading space': (
      <>
        <h3>
          Reading session · {Math.floor(session.seconds / 60)} min {session.seconds % 60} s
        </h3>
        <label>
          Break reminder
          <select value={session.reminder} onChange={(e) => session.setReminder(e.target.value)}>
            {['Off', '5 minutes', '10 minutes', '15 minutes', '30 minutes', '60 minutes'].map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </label>
        <p className="rr-hint">
          Counts time in this active pane while the tab is visible. Reminders appear here during this session.
        </p>
        <h3>Ambient sounds</h3>
        <Options
          label="Ambient sounds"
          value={ambience.kind}
          choices={['Off', 'Rain', 'Waves', 'Fire']}
          set={ambience.choose}
        />
        <Range
          label="Sound volume"
          min={0}
          max={100}
          value={s.volume}
          unit="%"
          set={(volume) => change({ volume })}
        />
        <p className="rr-hint">Generated on this device. Sound pauses when you leave the window.</p>
        <h3>Reading time</h3>
        <p className="rr-hint">
          {words
            ? timeLeft + ' min left at your selected pace. This estimate uses readable text only.'
            : indexed < length
              ? 'Counting words…'
              : 'Time estimates need readable text.'}
        </p>
        <Range
          label="Words per minute"
          min={80}
          max={500}
          step={10}
          value={s.wpm}
          set={(wpm) => change({ wpm })}
        />
        <h3>One-handed reading</h3>
        <Options
          label="Reading hand"
          choices={['Left', 'Off', 'Right']}
          value={s.hand}
          set={(hand) => change({ hand })}
        />
        <p className="rr-hint">
          In Page or Spread, tap the lower corner on your chosen side to advance and the upper corner to go
          back. Tap the middle to hide controls.
        </p>
        <button className="rr-soft" onClick={() => panel('Eye comfort')}>
          <Glasses />
          Eye comfort
        </button>
      </>
    ),
    More: (
      <>
        {fixed && (
          <button className="rr-soft" onClick={startDrawing}>
            <PenTool />
            Draw & annotate
          </button>
        )}
        <form
          className="rr-row rr-rename"
          onSubmit={(e) => {
            e.preventDefault();
            if (alias.trim()) {
              rename(alias.trim());
              tell('Reader title updated. Your file is unchanged.');
            }
          }}
        >
          <input
            aria-label="Document title"
            value={alias}
            maxLength={160}
            onChange={(e) => setAlias(e.target.value)}
          />
          <button type="submit" className="rr-soft" disabled={!alias.trim() || alias.trim() === book.title}>
            Rename
          </button>
        </form>

        <button
          className="rr-soft"
          onClick={() => {
            try {
              download(book.file, book.file.name);
            } catch {
              tell('Download unavailable. Check browser permissions and try again.');
            }
          }}
        >
          <Download /> Download original
        </button>
        {book.pdf && (
          <button
            className="rr-soft"
            disabled={printing}
            onClick={async () => {
              setPrinting(true);
              try {
                await printOriginal(book.pdf!);
              } catch (e) {
                tell(e instanceof Error ? e.message : 'Could not print this PDF.');
              } finally {
                setPrinting(false);
              }
            }}
          >
            {printing ? 'Preparing print preview…' : 'Print original PDF'}
          </button>
        )}
        {book.raw !== undefined && (
          <details className="rr-source">
            <summary>View raw Markdown</summary>
            <pre>{book.raw}</pre>
          </details>
        )}
        <button className="rr-primary" onClick={save} disabled={saved}>
          <LibraryBig />
          {saved ? 'Saved on this device' : 'Save to bookshelf'}
        </button>
        <p className="rr-hint">
          {saved
            ? 'Manage saved files from My bookshelf.'
            : 'Reopen the same file to resume when remembering is on. Save to bookshelf to list it in Continue reading.'}
        </p>
        <Toggle
          label="Remember progress and notes"
          value={s.remember}
          set={(remember) => change({ remember })}
        />
        <button className="rr-soft rr-launch" onClick={() => panel('Private study')}>
          <GraduationCap />
          Private study
        </button>
        <button className="rr-soft rr-launch" onClick={() => panel('Studio tools')}>
          <PanelsTopLeft />
          Studio tools
        </button>
        <div className="rr-more">
          <button onClick={() => panel('Reading space')}>
            <Volume2 />
            Reading space
          </button>
          <button onClick={pick}>
            <FolderOpen />
            Open another file
          </button>
          {others.map((doc) => (
            <button
              className="rr-doc-choice"
              key={doc.id}
              onClick={() => {
                panel();
                compare(doc.id);
              }}
            >
              <Columns2 />
              <span>Compare with {doc.title}</span>
            </button>
          ))}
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
          {book.pdf && !split && (
            <button onClick={() => void present()}>
              <Maximize />
              Present PDF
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
    <div
      className="rr-work"
      data-hand={s.hand}
      ref={shell}
      data-focus={focus}
      data-presenting={presenting}
      data-panel={drawer ? (left ? 'left' : 'right') : 'none'}
    >
      {!focus && (
        <header className="rr-toolbar">
          <Icon label="Back to Reader" action={close}>
            <ArrowLeft />
          </Icon>
          {tool('Contents', <List />)}
          {trail.length > 0 && (
            <Icon className="rr-wide" label="Jump back" action={() => retrace(true)}>
              <History />
            </Icon>
          )}
          {forward.length > 0 && (
            <Icon className="rr-wide" label="Jump forward" action={() => retrace(false)}>
              <ArrowRight />
            </Icon>
          )}
          <div className="rr-title">
            <b role="heading" aria-level={1} title={book.file.name}>
              {book.title}
            </b>
            <small>
              {book.sample !== undefined ? 'Sample' : book.format} ·{' '}
              {words
                ? timeLeft + ' min left to read'
                : saved
                  ? 'On bookshelf'
                  : s.remember
                    ? 'Progress saved locally'
                    : 'Session only'}
            </small>
          </div>
          <div className="rr-tools">
            <Icon label="Open in new tab" action={pick} className={others.length ? 'rr-hide-tabplus' : ''}>
              <PlusSquare />
            </Icon>
            {tool('Private study', <GraduationCap />, 'rr-wide')}
            {tool('Studio tools', <PanelsTopLeft />, 'rr-wide')}
            {tool('Search', <Search />, 'rr-wide')}
            <Icon
              label={bookmarked ? 'Remove bookmark' : 'Bookmark this page'}
              on={!!bookmarked}
              action={bookmark}
            >
              {bookmarked ? <BookmarkCheck /> : <Bookmark />}
            </Icon>
            {fixed && (
              <Icon
                label="Draw & annotate"
                className="rr-wide"
                on={drawing}
                action={() => (drawing ? draw(false) : startDrawing())}
              >
                <PenTool />
              </Icon>
            )}
            {tool('Notes & bookmarks', <NotebookPen />, 'rr-wide')}
            <i className="rr-wide" />
            {tool('Appearance', <span className="rr-aa">Aa</span>)}
            {tool('Eye comfort', <Glasses />, 'rr-wide')}
            {tool('Read aloud', <Headphones />, 'rr-wide')}
            <Icon className="rr-wide" label="Fullscreen" action={() => void fullscreen()}>
              <Maximize />
            </Icon>
            {tool('Reading space', ambience.kind === 'Off' ? <Clock3 /> : <Volume2 />, 'rr-wide')}
            {tool('More', <MoreHorizontal />)}
          </div>
        </header>
      )}
      <div
        className="rr-stage"
        style={
          {
            '--tone': filters[s.theme === 'Scheduled' && night ? 'Night' : s.pdfColors],
            '--reading-width': presenting ? '100vw' : s.width + 'px',
            '--letter': s.spacing + 'px',
            '--size': s.size + 'px',
            '--type': fonts[s.font],
            '--leading': s.line,
            '--edge': s.margin + '%',
            '--align': s.align.toLowerCase(),
            '--zoom': zoom / 100,
            '--page-ratio': rotation % 180 ? 1 / (pages[page].ratio ?? 1) : (pages[page].ratio ?? 1),
            '--comfort':
              'brightness(' + s.brightness + '%) sepia(' + s.warmth + '%) contrast(' + s.contrast + '%)',
          } as CSSProperties
        }
      >
        <div
          ref={view}
          className="rr-scroll"
          tabIndex={0}
          role="region"
          aria-label="Reading area"
          onScroll={measure}
          onPointerUp={() =>
            setTimeout(() => {
              if (view.current) {
                const hit = selectionHit(view.current);
                if (hit && reflow && pages[hit.page].clean !== undefined) {
                  const leaf = pages[hit.page],
                    span = sourceSpan(leaf, hit.start, hit.end);
                  select({ ...hit, ...span, quote: leaf.text.slice(span.start, span.end) });
                } else select(hit);
              }
            }, 30)
          }
          onKeyUp={() => {
            if (view.current) {
              const hit = selectionHit(view.current);
              if (hit && reflow && pages[hit.page].clean !== undefined) {
                const leaf = pages[hit.page],
                  span = sourceSpan(leaf, hit.start, hit.end);
                select({ ...hit, ...span, quote: leaf.text.slice(span.start, span.end) });
              } else select(hit);
            }
          }}
          onTouchStart={(e) => {
            touch.current =
              !drawing && e.touches.length === 1
                ? { x: e.touches[0].clientX, y: e.touches[0].clientY }
                : null;
          }}
          onTouchEnd={(e) => {
            if (!touch.current || continuous || zoom > 100 || window.getSelection()?.toString()) return;
            const dx = e.changedTouches[0].clientX - touch.current.x,
              dy = e.changedTouches[0].clientY - touch.current.y;
            if (Math.abs(dx) > 66 && Math.abs(dx) > 2 * Math.abs(dy))
              step((dx < 0 ? 1 : -1) * (layout === 'Manga' ? -1 : 1));
          }}
          onClick={(e) => {
            if (
              performance.now() < skipClick.current ||
              (e.target as HTMLElement).closest('a,button') ||
              window.getSelection()?.toString()
            )
              return;
            if (drawer) {
              panel();
              return;
            }
            setTarget(undefined);
            const rect = e.currentTarget.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width,
              y = (e.clientY - rect.top) / rect.height;
            if (
              !continuous &&
              zoom <= 100 &&
              (s.hand === 'Left' ? x < 0.25 : s.hand === 'Right' && x > 0.75)
            ) {
              step(y < 0.42 ? -1 : 1);
              return;
            }
            if (!presenting && x > 0.28 && x < 0.72 && (rect.width <= 740 || focus) && !split) focusMode();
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
              const n = continuous ? i : i + visibleStart;
              return (
                <Surface
                  key={n}
                  book={book}
                  page={n}
                  leaf={leaf}
                  rotation={rotation}
                  reflow={reflow}
                  marks={marks}
                  go={jump}
                  hits={drawer === 'Search' ? hits : emptyHits}
                  active={active}
                  current={page === n}
                  brush={drawing && !reflow ? brush : undefined}
                  onInk={onInk}
                  editPin={editPin}
                />
              );
            })}
          </div>
        </div>
        {s.ruler !== 'Off' && (
          <div
            className="rr-guide"
            data-mode={s.ruler}
            style={{ top: s.rulerY + '%', height: s.rulerHeight }}
          />
        )}
      </div>
      {presenting ? (
        <nav className="rr-present-controls" aria-label="PDF presentation controls" ref={presentControls} tabIndex={-1}>
          <Icon label="Previous slide" disabled={visibleStart === 0} action={() => step(-1)}>
            <ChevronLeft />
          </Icon>
          <span aria-live="polite">Slide {visibleStart + 1} of {length}</span>
          <Icon label="Next slide" disabled={visibleStart + 1 >= length} action={() => step(1)}>
            <ChevronRight />
          </Icon>
          <Icon label="Exit presentation" action={focusMode}>
            <Minimize />
          </Icon>
        </nav>
      ) : focus ? (
        <Icon className="rr-unfocus" label="Exit focus mode" action={focusMode}>
          <Minimize />
        </Icon>
      ) : (
        <div className="rr-dock">
          <Icon label="Previous page" disabled={visibleStart === 0} action={() => step(-1)}>
            <ChevronLeft />
          </Icon>
          <button className="rr-location" onClick={() => panel('Contents')}>
            <span className="rr-page-count" aria-live="polite">
              {pageLabel}
            </span>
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
              if (layout === 'Horizontal') {
                const el = view.current!;
                el.scrollLeft = ((el.scrollWidth - el.clientWidth) * value) / 100;
              } else if (layout === 'Scroll') {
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
      {drawing && !drawer && !reflow && (
        <Palette
          brush={brush}
          set={setBrush}
          done={() => draw(false)}
          undo={
            past.length
              ? () => {
                  redo([marks, ...future]);
                  setMarks(past.at(-1)!);
                  history(past.slice(0, -1));
                }
              : undefined
          }
          redo={
            future.length
              ? () => {
                  history([...past, marks]);
                  setMarks(future[0]);
                  redo(future.slice(1));
                }
              : undefined
          }
        />
      )}
      {spread && zoom > 100 && !focus && (
        <button className="rr-pan-hint" onClick={() => setZoom(100)}>
          ↔ Pan sideways · Fit spread
        </button>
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
          <label className="rr-custom-color" title="Custom highlight">
            <input
              aria-label="Custom highlight color"
              type="color"
              value={color}
              onChange={(e) => selectColor(e.target.value)}
            />
          </label>
          <Icon label="Highlight custom color" action={() => add('highlight', color)}>
            <Highlighter style={{ color }} />
          </Icon>
          <Icon label="Strikethrough" action={() => add('strikethrough')}>
            <Strikethrough />
          </Icon>
          <Icon label="Underline" action={() => add('underline')}>
            <Underline />
          </Icon>
          <Icon label="Add note" action={() => add('note')}>
            <NotebookPen />
          </Icon>
          <Icon
            label="Study selection"
            action={() => {
              studySelection({
                page: selection.page,
                quote: cleanLines(selection.quote).clean.slice(0, 3500),
              });
              window.getSelection()?.removeAllRanges();
              panel('Private study');
            }}
          >
            <GraduationCap />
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
