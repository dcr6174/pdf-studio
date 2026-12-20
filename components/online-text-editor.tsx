'use client';
import './native-text-workspace.css';
import './writing-page.css';
import { ContinuousPDF, type PagePoint } from './continuous-pdf';
import { WritingPage } from './writing-page';
import { FileText, PenLine } from 'lucide-react';
import { downloadLocal } from '@/lib/download-local';
import { TextPageStrip } from './text-page-strip';
import { PanelsLeftBottom, Bold, Italic, RotateCcw } from 'lucide-react';
import { useEffectEvent } from 'react';
import { InlinePDFText, type TextClick } from './native-inline-text';
import { TextComparison, type Comparison } from './text-comparison';
import { searchText, replacementParts, type TextMatch as Match } from '@/lib/text-search';
import { planTextFrame, type FrameOptions } from '@/lib/text-frame';
import { AlignLeft, AlignRight, AlignCenter, Underline, SlidersHorizontal, Columns2 } from 'lucide-react';
import { useEffect, useMemo, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { processPDF, type Loaded, type PageItem, type Mark, type Output } from '@/lib/pdf-client';
import { TextWorkerClient } from '@/lib/text-worker-client';
import { textSelection, selectionText, type TextScope } from '@/lib/text-selection';
import { editingFonts } from '@/lib/editing-font-catalog';
import type { EditingFont } from '@/lib/text-fonts';
import { recoveryKey, textRecovery, trimTextHistory, type TextRecovery } from '@/lib/text-edit-recovery';
import type { TextView, TextObject, TextEditOptions } from '@/lib/text-worker-protocol';
import { validateTextInput } from '@/lib/input-validation';
import { exportFilename } from '@/lib/export-filename';
import {
  ChevronLeft,
  ChevronRight,
  Undo2,
  Redo2,
  Search,
  Download,
  Check,
  Loader2,
  Type,
  Trash2,
  X,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  ScanText,
  Upload,
} from 'lucide-react';
import type { OCRPage, OCRRow } from '@/lib/ocr-document';
export type TextEditorHandle = {
  commit: () => Promise<boolean>;
  exportPDF: () => Promise<void>;
  goToPage: (index: number) => Promise<void>;
};
type Props = {
  initialPage?: number;
  initialZoom?: number;
  onPageChange?: (index: number) => void;
  onZoomChange?: (zoom: number) => void;
  onOCR?: () => void;
  onAdd?: () => void;
  controller?: Ref<TextEditorHandle>;
  files: Loaded[];
  pages: PageItem[];
  marks: Mark[];
  onOutput: (output: Output | undefined) => void;
  onDirty: (dirty: boolean) => void;
  onCommit: (blob: Blob) => Promise<void>;
};

const message = (error: unknown) =>
  error instanceof Error ? error.message : 'The PDF could not be processed.';
export function OnlineTextEditor({
  controller,
  files,
  pages,
  marks,
  onOutput,
  onDirty,
  onCommit,
  initialPage = 0,
  initialZoom = 1,
  onPageChange,
  onZoomChange,
  onOCR,
  onAdd,
}: Props) {
  const [surface, setSurface] = useState<TextView>();
  const [pointer, setPointer] = useState<TextClick>();
  const [geometry, setGeometry] = useState<FrameOptions>({});
  const [comparison, setComparison] = useState<Comparison>();
  const [showPages, setShowPages] = useState(false);
  const [compact, setCompact] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [editClient, setEditClient] = useState<TextWorkerClient>();
  const searchBox = useRef<HTMLInputElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const [writing, setWriting] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [bytes, setBytes] = useState<Uint8Array>(),
    [page, setPage] = useState(initialPage),
    [count, setCount] = useState(0),
    [objects, setObjects] = useState<TextObject[]>([]),
    [selected, setSelected] = useState<number>(),
    [value, setValue] = useState(''),
    [zoom, setZoom] = useState(initialZoom),
    [busy, setBusy] = useState(true),
    [error, setError] = useState(''),
    [notice, setNotice] = useState(''),
    [dirty, setDirty] = useState(false),
    [fit, setFit] = useState(false),
    [query, setQuery] = useState(''),
    [fontSize, setFontSize] = useState(12),
    [color, setColor] = useState('#000000'),
    [historySize, setHistorySize] = useState(0),
    [futureSize, setFutureSize] = useState(0),
    [retry, setRetry] = useState(0),
    [previewRetry, setPreviewRetry] = useState(0),
    [downloaded, setDownloaded] = useState(false);
  const [scope, setScope] = useState<TextScope>('line'),
    [fontChoice, setFontChoice] = useState('auto'),
    [uploaded, setUploaded] = useState<EditingFont[]>([]),
    [spacing, setSpacing] = useState(0),
    [lineHeight, setLineHeight] = useState(1.25),
    [direction, setDirection] = useState<'auto' | 'ltr' | 'rtl'>('auto'),
    [fontStatus, setFontStatus] = useState(''),
    [expanded, setExpanded] = useState(false),
    [panelOpen, setPanelOpen] = useState(false),
    [mobileActions, setMobileActions] = useState(false),
    [searchAll, setSearchAll] = useState(false),
    [matches, setMatches] = useState<Match[]>([]),
    [searching, setSearching] = useState(0),
    [replaceValue, setReplaceValue] = useState(''),
    [reviewReplace, setReviewReplace] = useState(false),
    [recovery, setRecovery] = useState<TextRecovery>(),
    [autosave, setAutosave] = useState(true),
    [recoveryStatus, setRecoveryStatus] = useState(''),
    [scan, setScan] = useState<OCRPage>(),
    [scanSelected, setScanSelected] = useState<string>(),
    [language, setLanguage] = useState('eng'),
    [scanProgress, setScanProgress] = useState(''),
    [scanBackground, setScanBackground] = useState('#ffffff'),
    [batchProgress, setBatchProgress] = useState('');
  const [pageWidth, setPageWidth] = useState(612),
    [draftBackground, setDraftBackground] = useState('#ffffff');
  const canvas = useRef<HTMLCanvasElement>(null),
    worker = useRef<TextWorkerClient | undefined>(undefined),
    original = useRef<Uint8Array | undefined>(undefined),
    latest = useRef<Uint8Array | undefined>(undefined),
    history = useRef<Uint8Array[]>([]),
    future = useRef<Uint8Array[]>([]),
    alive = useRef(true),
    applying = useRef<Promise<boolean> | undefined>(undefined),
    redrawing = useRef<Uint8Array | undefined>(undefined),
    replacement = useRef<HTMLTextAreaElement>(null),
    recoveryId = useRef(''),
    searchVersion = useRef(0),
    deferred = useRef<{ point?: PagePoint; object?: TextObject; hit?: TextClick; draft?: TextRecovery['draft'] } | undefined>(undefined),
    scanAbort = useRef<AbortController | undefined>(undefined),
    uploadInput = useRef<HTMLInputElement>(null),
    root = useRef<HTMLElement>(null),
    batchCancelled = useRef(false);
  const group = useMemo(
      () => (selected === undefined ? [] : textSelection(objects, selected, scope)),
      [objects, selected, scope],
    ),
    autoWrap = scope === 'line' && !fit,
    wrapLines = scope === 'paragraph' || /[\r\n]/.test(value),
    frame = useMemo(() => {
      if (!surface || !group.length) return;
      try {
        return planTextFrame(surface, group, geometry, wrapLines, autoWrap);
      } catch {
        return {
          width: geometry.width ?? Math.max(...group.map((o) => o.width)) * surface.pageWidth,
          invalid: true,
        };
      }
    }, [surface, group, geometry, wrapLines, autoWrap]),
    active = group.length ? group.reduce((a, b) => (a.width >= b.width ? a : b)) : undefined,
    scanRow = scan?.rows.find((r) => r.id === scanSelected),
    draftOriginal = scanRow?.originalText ?? selectionText(group, scope),
    canStyle = !!active?.layout || !!active?.members || !!scanRow;
  const pending =
      !!(active || scanRow) &&
      (value !== draftOriginal ||
        !!geometry.width ||
        !!geometry.dx ||
        !!geometry.dy ||
        !!geometry.underline !== !!active?.underline ||
        (geometry.align ?? 'left') !== 'left' ||
        fontChoice !== 'auto' ||
        direction !== 'auto' ||
        (canStyle &&
          (fontSize !== (scanRow?.size ?? active?.size ?? 12) ||
            color !== (active?.color ?? '#000000') ||
            spacing !== 0 ||
            direction !== 'auto' ||
            lineHeight !== 1.25))),
    filtered = useMemo(() => searchText(objects, query, page), [objects, query, page]);
  const options = (): TextEditOptions => ({
    ...geometry,
    fit,
    size: canStyle ? fontSize : undefined,
    color: canStyle ? color : undefined,
    font: uploaded.find((f) => f.id === fontChoice),
    fontId: fontChoice !== 'auto' && !uploaded.some((f) => f.id === fontChoice) ? fontChoice : undefined,
    autoWrap: autoWrap && !scanRow,
    paragraph: scope === 'paragraph',
    multiline: /[\r\n]/.test(value),
    direction,
    spacing,
    lineHeight: lineHeight === 1.25 ? undefined : lineHeight,
  });
  function sampleBackground(selection: TextObject[]) {
    const c = canvas.current;
    if (!c) return;
    const x = Math.max(
        0,
        Math.min(c.width - 1, Math.floor(Math.min(...selection.map((o) => o.left)) * c.width)),
      ),
      y = Math.max(
        0,
        Math.min(c.height - 1, Math.floor(Math.min(...selection.map((o) => o.top)) * c.height) - 2),
      );
    const pixel = c.getContext('2d')?.getImageData(x, y, 1, 1).data;
    if (pixel) setDraftBackground(`rgb(${pixel[0]},${pixel[1]},${pixel[2]})`);
  }
  function choose(object: TextObject, list = objects, nextScope: TextScope = 'line', hit?: TextClick) {
    setConfirmDiscard(false);
    setPointer(hit);
    setGeometry({ underline: !!object.underline });
    setFit(false);
    const selectedGroup = textSelection(list, object.index, nextScope),
      main = selectedGroup.reduce((a, b) => (a.width >= b.width ? a : b));
    setScanSelected(undefined);
    setSelected(object.index);
    setScope(nextScope);
    setValue(selectionText(selectedGroup, nextScope));
    setFontSize(main.size ?? 12);
    setColor(main.color ?? '#000000');
    setFontChoice('auto');
    setSpacing(0);
    setLineHeight(1.25);
    setDirection('auto');
    setError('');
    setNotice('');
    setMobileActions(false);
    setFontStatus('');
    sampleBackground(selectedGroup);
    setTimeout(() => replacement.current?.focus({ preventScroll: true }), 0);
  }
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      worker.current?.close();
      scanAbort.current?.abort();
    };
  }, []);
  useEffect(() => {
    onDirty(dirty || pending);
  }, [dirty, pending, onDirty]);
  useEffect(() => {
    if (!dirty && !pending) return;
    const guard = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', guard);
    return () => window.removeEventListener('beforeunload', guard);
  }, [dirty, pending]);
  useEffect(() => {
    if (!expanded) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !pending) setExpanded(false);
    };
    window.addEventListener('keydown', escape);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', escape);
    };
  }, [expanded, pending]);
  useEffect(() => {
    let valid = true;
    worker.current?.close();
    const client = new TextWorkerClient();
    worker.current = client;
    queueMicrotask(() => {
      if (valid) {
        setEditClient(client);
        setQuery('');
        setSearchAll(false);
        setReplaceValue('');
        setFontStatus('');
        setRecoveryStatus('');
        setMobileActions(false);
        setBusy(true);
        setError('');
        setNotice('');
        setBytes(undefined);
        setSelected(undefined);
        setObjects([]);
        setDirty(false);
        setDownloaded(false);
        setRecovery(undefined);
        setScan(undefined);
        setScanSelected(undefined);
        setHistorySize(0);
        setFutureSize(0);
      }
    });
    history.current = [];
    future.current = [];
    latest.current = undefined;
    recoveryId.current = '';
    (async () => {
      try {
        validateTextInput(
          files.reduce((n, f) => n + f.size, 0),
          pages.length,
        );
        const fingerprints = await Promise.all(files.map((f) => recoveryKey(f.bytes)));
        const signature = new TextEncoder().encode(
          JSON.stringify({
            fingerprints,
            pages: pages.map((p) => [files.findIndex((f) => f.id === p.fileId), p.index, p.rotation]),
            marks: marks.map((mark) => ({
              ...mark,
              id: undefined,
              pageId: pages.findIndex((p) => p.id === mark.pageId),
            })),
          }),
        );
        const key = await recoveryKey(signature);
        const output = await processPDF(
          'organize',
          files,
          pages,
          marks,
          {
            range: '',
            text: '',
            title: '',
            author: '',
            subject: '',
            password: '',
            quality: 'balanced',
            angle: '90',
            margin: '20',
            start: '1',
            columns: '2',
            fields: {},
          },
          () => {},
        );
        const b = new Uint8Array(await output.blob.arrayBuffer());
        if (!valid) return;
        original.current = b;
        latest.current = b;
        recoveryId.current = key;
        setPage(Math.max(0, Math.min(initialPage, pages.length - 1)));
        setBytes(b);
        try {
          const saved = await textRecovery('read', key);
          if (valid && saved && Date.now() - saved.updated < 7 * 86400000) setRecovery(saved);
        } catch {
          if (valid) setRecoveryStatus('Recovery unavailable in this browser.');
        }
      } catch (e) {
        if (valid) {
          setError(message(e));
          setBusy(false);
        }
      }
    })();
    return () => {
      valid = false;
      client.close();
      scanAbort.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files, pages, marks, retry]);
  useEffect(() => {
    if (!bytes || !worker.current) return;
    let valid = true;
    const client = worker.current;
    queueMicrotask(() => {
      if (!valid) return;
      redrawing.current = bytes;
      setBusy(true);
      setError('');
      (async () => {
        try {
          const view = await client.inspect(bytes, page, Math.min(3, 1.5 * zoom));
          if (!valid) return;
          if (canvas.current) {
            canvas.current.width = view.width;
            canvas.current.height = view.height;
            canvas.current
              .getContext('2d')!
              .putImageData(new ImageData(new Uint8ClampedArray(view.rgba), view.width, view.height), 0, 0);
          }
          setSurface(view);
          setPageWidth(view.pageWidth);
          setCount(view.pageCount);
          setObjects(view.objects);
          const next = deferred.current;
          deferred.current = undefined;
          if (next?.draft) {
            const target = view.objects.find((o) => o.index === next.draft!.selected);
            if (target) {
              choose(target, view.objects, next.draft.scope);
              const { dx, dy, width, underline, align } = next.draft.options;
              setGeometry({ dx, dy, width, underline, align });
              setValue(next.draft.value);
              setFontSize(next.draft.options.size ?? target.size ?? 12);
              setColor(next.draft.options.color ?? target.color ?? '#000000');
              setSpacing(next.draft.options.spacing ?? 0);
              setDirection(next.draft.options.direction ?? 'auto');
              setLineHeight(next.draft.options.lineHeight ?? 1.25);
              setFit(next.draft.options.fit);
              if (next.draft.options.fontId) setFontChoice(next.draft.options.fontId);
              if (next.draft.options.font) {
                setUploaded((list) => [
                  ...list.filter((f) => f.id !== next.draft!.options.font!.id),
                  next.draft!.options.font!,
                ]);
                setFontChoice(next.draft.options.font.id);
              }
            }
          } else if (next?.point) {
            const {x,y,word} = next.point;
            const target = view.objects.find(o => x>=o.left && x<=o.left+o.width && y>=o.top && y<=o.top+o.height);
            if(target)choose(target,view.objects,'line',{object:target,word,time:Date.now(),fraction:(x-target.left)/Math.max(.00001,target.width)});
          } else if (next?.object) {
            // Reflow can move the next line down without changing its text.
            const previous=next.object;
            const target = view.objects.filter(o=>o.text===previous.text && Math.abs(o.left-previous.left)<.01)
              .sort((a,b)=>Math.abs(a.top-previous.top)-Math.abs(b.top-previous.top))[0];
            if (target) choose(target, view.objects, 'line', next.hit ? {...next.hit,object:target} : undefined);
            else setNotice('Your edit is saved. Choose another line to continue.');
          }
        } catch (e) {
          if (valid) setError(message(e));
        } finally {
          if (valid) {
            redrawing.current = undefined;
            setBusy(false);
          }
        }
      })();
    });
    return () => {
      valid = false;
      redrawing.current = undefined;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bytes, page, zoom, previewRetry]);
  useEffect(() => {
    if (!autosave || !bytes || !recoveryId.current || recovery || (!dirty && !pending)) return;
    const id = recoveryId.current;
    const timer = setTimeout(() => {
      const state: TextRecovery = {
        key: id,
        updated: Date.now(),
        bytes,
        history: history.current.slice(-10),
        future: future.current.slice(-10),
        page,
        draft: active ? { selected: active.index, value, scope, options: options() } : undefined,
      };
      void textRecovery('write', id, state)
        .then(() => {
          if (alive.current) setRecoveryStatus('Recovery saved on this device');
        })
        .catch(() => {
          if (alive.current) setRecoveryStatus('Recovery could not be saved. Download to keep your edits.');
        });
    }, 700);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    bytes,
    geometry,
    value,
    page,
    scope,
    fit,
    fontChoice,
    fontSize,
    color,
    spacing,
    direction,
    lineHeight,
    dirty,
    pending,
    autosave,
    recovery,
  ]);
  useEffect(() => {
    const version = ++searchVersion.current;
    const invalidate = () => {
      searchVersion.current++;
    };
    queueMicrotask(() => {
      if (version === searchVersion.current) setReviewReplace(false);
    });
    if (!query || !searchAll || !bytes || !worker.current) {
      queueMicrotask(() => {
        if (version === searchVersion.current) {
          setMatches([]);
          setSearching(0);
        }
      });
      return;
    }
    const client = worker.current,
      current = bytes;
    const timer = setTimeout(() => {
      setSearching(1);
      void (async () => {
        try {
          const result: Match[] = [];
          for (let i = 0; i < count; i++) {
            if (version !== searchVersion.current) return;
            const found = await client.objects(current, i);
            if (version !== searchVersion.current) return;
            result.push(...searchText(found, query, i));
            setMatches([...result]);
            setSearching(i + 1);
          }
          if (version === searchVersion.current) setSearching(0);
        } catch (e) {
          if (version === searchVersion.current) {
            setError(message(e));
            setSearching(0);
          }
        }
      })();
    }, 250);
    return () => {
      clearTimeout(timer);
      invalidate();
    };
  }, [query, searchAll, bytes, count]);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 760px)');
    const update = () => {
      setCompact(media.matches);
      setPanelOpen(false);
      setMobileActions(false);
    };
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const viewport = window.visualViewport,
      node = root.current;
    if (!node || !compact || !viewport) return;
    const size = () => {
      if (viewport.scale === 1) node.style.setProperty('--nt-visible', Math.round(viewport.height) + 'px');
    };
    size();
    viewport.addEventListener('resize', size);
    return () => {
      viewport.removeEventListener('resize', size);
      node.style.removeProperty('--nt-visible');
    };
  }, [compact]);
  const keyAction = useEffectEvent((event: KeyboardEvent) => {
    if (
      comparison ||
      exporting ||
      event.defaultPrevented ||
      event.isComposing ||
      event.altKey ||
      !(event.ctrlKey || event.metaKey)
    )
      return;
    const input =
      event.target instanceof HTMLElement &&
      event.target.closest('input,textarea,select,[contenteditable=true]');
    const key = event.key.toLowerCase();
    if (event.target === replacement.current && !busy && active && (key==='b'||key==='i'||(key==='u' && frame))) {
      event.preventDefault();
      if(key==='u') setGeometry({...geometry,underline:!geometry.underline});
      else styleText(key==='b'?'bold':'italic');
      return;
    }
    if (key === 's') {
      event.preventDefault();
      void exportPDF();
    }
    if (key === 'f') {
      event.preventDefault();
      openFind();
    }
    if (!input && !busy && (key === 'z' || key === 'y')) {
      event.preventDefault();
      undo(key === 'y' || event.shiftKey);
    }
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => keyAction(e);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);
  function openFind() {
    setPanelOpen(true);
    setMobileActions(compact);
    requestAnimationFrame(() => {
      searchBox.current?.focus();
      searchBox.current?.select();
    });
  }
  const isBold=fontChoice==='auto'?/bold|heavy/i.test(active?.font??''):fontChoice.includes('bold');
  const isItalic=fontChoice==='auto'?/italic|oblique/i.test(active?.font??''):fontChoice.includes('italic');
  function styleText(style: 'bold' | 'italic') {
    const bold = style === 'bold' ? !isBold : isBold;
    const italic = style === 'italic' ? !isItalic : isItalic;
    setFontChoice('sans' + (bold ? '-bold' : '') + (italic ? '-italic' : ''));
    setError('');
  }
  function changeInline(next: string) {
    setValue(next);
    setError('');
    setDownloaded(false);
    onOutput(undefined);
  }
  async function compareOriginal() {
    if (!surface || !worker.current || !original.current || !bytes) return;
    setBusy(true);
    try {
      const before = await worker.current.inspect(original.current, page, Math.min(3, 1.5 * zoom));
      setComparison({
        before,
        after: surface,
        result: { bytes, fontStatus: 'Original and current PDF · Page ' + (page + 1) },
        top: 0,
        bottom: 1,
        readOnly: true,
      });
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  async function previewChange() {
    if (busy || !surface || !worker.current || !bytes || !active || !pending || !value.trim()) return;
    setBusy(true);
    setError('');
    try {
      const result = await worker.current.edit(
        bytes,
        page,
        group.map((o) => o.index),
        value,
        options(),
      );
      const after = await worker.current.inspect(result.bytes, page, Math.min(3, 1.5 * zoom));
      const top = Math.min(...group.map((o) => o.top)),
        end = Math.max(...group.map((o) => o.top + o.height));
      const delta = (geometry.dy ?? 0) / surface.pageHeight;
      const changed = after.objects.filter(
        (o) =>
          !objects.some(
            (old) =>
              old.text === o.text &&
              Math.abs(old.left - o.left) < 0.0001 &&
              Math.abs(old.top - o.top) < 0.0001,
          ),
      );
      if (alive.current)
        setComparison({
          before: surface,
          after,
          result,
          top: Math.max(0, Math.min(top, top + delta, ...changed.map((o) => o.top)) - 0.06),
          bottom: Math.min(1, Math.max(end, end + delta, ...changed.map((o) => o.top + o.height)) + 0.06),
        });
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  async function finishInline() {
    if (pending) {
      await apply();
    } else {
      setSelected(undefined);
      setScanSelected(undefined);
    }
  }
  function cancel() {
    if (!dirty && autosave && recoveryId.current && !recovery)
      void textRecovery('delete', recoveryId.current).catch(() =>
        setRecoveryStatus('Could not remove the recovery copy.'),
      );
    setMobileActions(false);
    setSelected(undefined);
    setScanSelected(undefined);
    setError('');
    setNotice('');
  }
  async function select(object: TextObject, nextScope: TextScope = 'line', hit?: TextClick) {
    if (busy) return;
    // Changing scope is a request for a different selection, not a commit. Commit
    // first only when the scope stays the same, so a failed edit cannot swallow
    // the draft the reader is about to move to Paragraph.
    if (pending && nextScope !== scope) {
      const typed = value;
      choose(object, objects, nextScope, hit);
      setValue(typed);
      return;
    }
    if (!pending) {
      choose(object,objects,nextScope,hit);
      return;
    }
    // The PDF writer may renumber objects. Hand the next click to the new
    // inspection instead of racing a second extraction against the redraw.
    deferred.current = {object,hit};
    if (!(await apply())) {
      deferred.current=undefined;
      replacement.current?.focus({preventScroll:true});
    }
  }
  function record(next: Uint8Array, text: string) {
    if (!latest.current) return;
    history.current.push(latest.current);
    trimTextHistory(history.current);
    future.current = [];
    setHistorySize(history.current.length);
    setFutureSize(0);
    latest.current = next;
    setBytes(next);
    setSelected(undefined);
    setScanSelected(undefined);
    setScan(undefined);
    setDirty(true);
    setDownloaded(false);
    onOutput(undefined);
    setMobileActions(false);
    setNotice(text);
    setComparison(undefined);
  }
  function apply(): Promise<boolean> {
    if (applying.current) return applying.current;
    if (!pending) return Promise.resolve(true);
    if (
      canStyle &&
      ((fontSize !== (scanRow?.size ?? active?.size ?? 12) &&
        (!Number.isFinite(fontSize) || fontSize < 4 || fontSize > 144)) ||
        spacing < -10 ||
        spacing > 10 ||
        lineHeight < 0.9 ||
        lineHeight > 3)
    ) {
      setError(
        'Use a font size of 4–144 pt, character spacing from −10 to 10 pt and line spacing from 0.9 to 3.',
      );
      return Promise.resolve(false);
    }
    if (!worker.current || !bytes || (!active && !scanRow)) return Promise.resolve(false);
    const run = (async () => {
      setBusy(true);
      setError('');
      try {
        const editOptions = options();
        if (scanRow && scan) {
          const { reconstructTextRegion } = await import('@/lib/text-scan-reconstruction');
          const next = await reconstructTextRegion(bytes, scan, scanRow, value, editOptions, scanBackground);
          if (!alive.current) return false;
          record(next, 'Scanned region reconstructed. Review the updated page.');
          setFontStatus('Reconstructed text with an embedded font');
        } else {
          const result = await worker.current!.edit(
            bytes,
            page,
            group.map((o) => o.index),
            value,
            editOptions,
          );
          if (!alive.current) return false;
          record(
            result.bytes,
            value.trim() ? '' : 'Selected text removed. Undo can restore it.',
          );
          setFontStatus(result.fontStatus);
        }
        return true;
      } catch (e) {
        if (alive.current) setError(message(e));
        return false;
      } finally {
        if (alive.current) setBusy(false);
      }
    })();
    applying.current = run;
    void run.finally(() => {
      if (applying.current === run) applying.current = undefined;
    });
    return run;
  }
  async function openSheet(next:number,point?:PagePoint) {
    if (busy || exporting || next < 0 || next >= count || next === page) return false;
    if (!(await apply())) return false;
    if(point)deferred.current={point};
    setSelected(undefined);
    setScanSelected(undefined);
    setScan(undefined);
    setObjects([]);
    setFontStatus('');
    setPage(next);
    onPageChange?.(next);
    setNotice('');
    return true;
  }
  async function changePage(next:number){await openSheet(next);}
  function undo(redo = false) {
    if (busy) return;
    if (pending) {
      cancel();
      return;
    }
    const from = redo ? future.current : history.current,
      to = redo ? history.current : future.current,
      next = from.pop();
    if (!next || !latest.current) return;
    to.push(latest.current);
    trimTextHistory(to);
    latest.current = next;
    setBytes(next);
    setSelected(undefined);
    setScanSelected(undefined);
    setScan(undefined);
    setHistorySize(history.current.length);
    setFutureSize(future.current.length);
    setDirty(
      original.current
        ? next.length !== original.current.length || next.some((b, i) => b !== original.current![i])
        : true,
    );
    setDownloaded(false);
    onOutput(undefined);
    setFontStatus('');
    setError('');
    setNotice(redo ? 'Edit restored.' : 'Edit undone.');
    if (next === original.current && !recovery)
      void textRecovery('delete', recoveryId.current).catch(() =>
        setRecoveryStatus('Could not remove the recovery copy.'),
      );
  }
  async function exportPDF() {
    // A completed edit can be saved even while its preview is being repainted.
    // Don't let Ctrl+S race an unfinished batch, page change or draft.
    const canSave = dirty && !pending && selected === undefined && scanSelected === undefined &&
      redrawing.current && redrawing.current === latest.current;
    if (exporting || (busy && !applying.current && !canSave)) return;
    setExporting(true);
    try {
      if (!(await apply())) return;
      const current = latest.current;
      if (!current || !worker.current) return;
      setError('');
      setNotice('Checking every page before export…');
      await worker.current.validate(current, count);
      const blob = new Blob([current.slice().buffer as ArrayBuffer], { type: 'application/pdf' });
      const name = exportFilename('native-text', 'pdf-studio-edited.pdf', '', files[0]?.name);
      const status = await downloadLocal(blob, name);
      setDownloaded(true);
      setNotice(status + ' ' + name + ' · ' + count + ' pages checked');
    } catch (e) {
      setNotice('');
      setError(message(e));
    } finally {
      setExporting(false);
    }
  }
  async function commit() {
    if (busy && !applying.current) return false;
    if (!(await apply())) return false;
    const current = latest.current;
    if (!current) return false;
    if (!dirty && !pending) return true;
    setBusy(true);
    try {
      await worker.current!.validate(current, count);
      await onCommit(new Blob([current.slice().buffer as ArrayBuffer], { type: 'application/pdf' }));
      void textRecovery('delete', recoveryId.current).catch(() =>
        setRecoveryStatus('Could not remove the recovery copy.'),
      );
      setDirty(false);
      return true;
    } catch (e) {
      setError(message(e));
      setBusy(false);
      return false;
    }
  }
  async function restore() {
    if (!recovery) return;
    try {
      await worker.current!.validate(recovery.bytes, pages.length);
      history.current = recovery.history;
      future.current = recovery.future;
      trimTextHistory(history.current);
      trimTextHistory(future.current);
      setHistorySize(history.current.length);
      setFutureSize(future.current.length);
      deferred.current = { draft: recovery.draft };
      latest.current = recovery.bytes;
      setBytes(recovery.bytes);
      setPage(Math.min(recovery.page, pages.length - 1));
      setDirty(true);
      setRecovery(undefined);
      setNotice('Recovered your previous editing session.');
    } catch (e) {
      setError(message(e));
    }
  }
  async function discard() {
    if (!original.current) return;
    setConfirmDiscard(false);
    setFontStatus('');
    setError('');
    latest.current = original.current;
    setBytes(original.current);
    setSelected(undefined);
    setScanSelected(undefined);
    setScan(undefined);
    setDirty(false);
    setDownloaded(false);
    history.current = [];
    future.current = [];
    setHistorySize(0);
    setFutureSize(0);
    onOutput(undefined);
    setNotice('All text edits discarded.');
    try {
      await textRecovery('delete', recoveryId.current);
      setRecoveryStatus('');
    } catch {
      setRecoveryStatus('Could not remove the recovery copy.');
    }
  }
  async function uploadFont(file: File) {
    try {
      const font = await worker.current!.validateFont(new Uint8Array(await file.arrayBuffer()), file.name);
      setUploaded((list) => [...list, font]);
      setFontChoice(font.id);
      setNotice(`${font.name} ready. Apply to preview it in the PDF.`);
    } catch (e) {
      setError(message(e));
    }
  }
  async function openMatch(match: Match) {
    if (busy || !(await apply())) return;
    if (match.page === page) {
      const list = await worker.current!.objects(latest.current!, page),
        object = list.find(
          (o) =>
            o.text === match.object.text &&
            Math.abs(o.left - match.object.left) < 0.01 &&
            Math.abs(o.top - match.object.top) < 0.01,
        );
      if (object) {
        setObjects(list);
        choose(object, list);
      }
    } else {
      deferred.current = { object: match.object };
      setSelected(undefined);
      setScan(undefined);
      setPage(match.page);
      onPageChange?.(match.page);
    }
  }
  async function replaceReviewed() {
    if (busy || searching || !query || !matches.length || !latest.current) return;
    if (!(await apply())) return;
    setBusy(true);
    setError('');
    batchCancelled.current = false;
    setBatchProgress('Preparing replacements…');
    let current = latest.current;
    try {
      const editOptions: TextEditOptions = { fit: false, font: uploaded.find((f) => f.id === fontChoice) };
      editOptions.fontId = fontChoice !== 'auto' && !editOptions.font ? fontChoice : undefined;
      let edited = 0;
      for (const match of [...matches].sort((a, b) => b.page - a.page || b.object.top - a.object.top)) {
        if (batchCancelled.current) throw new Error('Replacement cancelled.');
        setBatchProgress(`Replacing region ${edited + 1} of ${matches.length}…`);
        for (const part of replacementParts(match, query, replaceValue)) {
          const list = await worker.current!.objects(current, match.page);
          const target = list.find(
            (o) =>
              o.text === part.object.text &&
              Math.abs(o.left - part.object.left) < 0.005 &&
              Math.abs(o.top - part.object.top) < 0.005,
          );
          if (!target) throw new Error('A search match changed. Search again before replacing.');
          const result = await worker.current!.edit(current, match.page, [target.index], part.value, {
            ...editOptions,
            fit: false,
            underline: target.underline,
          });
          current = result.bytes;
        }
        edited++;
      }
      if (batchCancelled.current) throw new Error('Replacement cancelled.');
      record(current, `${edited} reviewed text regions replaced. Undo restores the whole batch.`);
      setReviewReplace(false);
      setFontStatus('Every replacement checked');
    } catch (e) {
      setError(`Replace all stopped: ${message(e)} No batch changes were kept.`);
    } finally {
      setBusy(false);
      setBatchProgress('');
    }
  }
  async function recognize() {
    if (busy || !bytes || !(await apply())) return;
    const controller = new AbortController();
    scanAbort.current = controller;
    setMobileActions(false);
    setBusy(true);
    setError('');
    setScanProgress('Preparing recognition…');
    try {
      const { recognizePages } = await import('@/lib/ocr-document');
      const result = await recognizePages(latest.current!, [page], {
        language,
        scale: 2,
        skipText: false,
        signal: controller.signal,
        progress: setScanProgress,
      });
      if (alive.current && !controller.signal.aborted) {
        setScan(result[0]);
        setSelected(undefined);
        setScanSelected(undefined);
        setNotice('OCR regions ready. Choose a region and review the recognized words.');
      }
    } catch (e) {
      if (!controller.signal.aborted) setError(message(e));
    } finally {
      if (alive.current) {
        setBusy(false);
        setScanProgress('');
      }
    }
  }
  function selectScan(row: OCRRow) {
    if (busy || pending) return;
    setSelected(undefined);
    setSpacing(0);
    setLineHeight(1.25);
    setDirection('auto');
    setGeometry({});
    setPointer(undefined);
    setFit(true);
    setScanSelected(row.id);
    setValue(row.originalText);
    setFontSize(row.size);
    setColor('#000000');
    setFontChoice('auto');
    setScope('line');
    setMobileActions(false);
    setDraftBackground(scanBackground);
    setError('');
  }
  const writeView = writing && !scan && objects.some(o=>o.text.trim());
  const formatBar =
    active || scanRow ? (
      <div className="nt-format" onMouseDown={e=>{if((e.target as Element).closest('button'))e.preventDefault();}} inert={busy || exporting || !!comparison} role="group" aria-label="Text formatting">
        <div className="nt-tools">
          {active?.layout && (
            <label className="nt-field">
              Selection
              <select
                aria-label="Text selection"
                value={scope}
                disabled={busy}
                onChange={(e) => void select(active, e.target.value as TextScope)}
              >
                <option value="object">Text object</option>
                <option value="line">Line</option>
                <option value="paragraph">Paragraph</option>
              </select>
            </label>
          )}
          <label className="nt-field">
            Font
            <select
              aria-label="Replacement font"
              value={fontChoice}
              onChange={(e) => setFontChoice(e.target.value)}
            >
              <option value="auto">{active?.font?.replace(/^[A-Z]{6}\+/, '') || 'Automatic'}</option>
              {editingFonts.map((f) => (
                <option value={f[0]} key={f[0]}>
                  {f[1]}
                </option>
              ))}
              {uploaded.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} · uploaded
                </option>
              ))}
            </select>
          </label>
          {canStyle && (
            <label className="nt-field">
              Size
              <input
                aria-label="Font size in points"
                type="number"
                step={0.5}
                min={4}
                max={144}
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
              />
            </label>
          )}{' '}
          <div className="nt-quick" role="group" aria-label="Quick formatting">
            <button
              type="button"
              aria-label="Noto Sans bold"
              aria-pressed={isBold}
              title="Noto Sans bold"
              onClick={() => styleText('bold')}
            >
              <Bold size={17} />
            </button>
            <button
              type="button"
              aria-label="Noto Sans italic"
              aria-pressed={isItalic}
              title="Noto Sans italic"
              onClick={() => styleText('italic')}
            >
              <Italic size={17} />
            </button>
            {frame && (
              <>
                <button
                  aria-pressed={!!geometry.underline}
                  aria-label="Underline"
                  title="Underline"
                  onClick={() => setGeometry({ ...geometry, underline: !geometry.underline })}
                >
                  <Underline size={17} />
                </button>
                {(['left', 'center', 'right'] as const).map((align, i) => {
                  const Icon = [AlignLeft, AlignCenter, AlignRight][i];
                  return (
                    <button
                      key={align}
                      aria-label={'Align ' + align}
                      title={'Align ' + align}
                      aria-pressed={(geometry.align ?? 'left') === align}
                      onClick={() => setGeometry({ ...geometry, align })}
                    >
                      <Icon size={17} />
                    </button>
                  );
                })}
              </>
            )}
            {canStyle && (
              <input
                type="color"
                value={color}
                title="Text colour"
                aria-label="Text colour"
                onChange={(e) => setColor(e.target.value)}
              />
            )}
            <button
              type="button"
              title="Restore original style"
              aria-label="Restore original style"
              onClick={() => {
                setFontChoice('auto');
                setFontSize(scanRow?.size ?? active?.size ?? 12);
                setSpacing(0);
                setLineHeight(1.25);
                setGeometry({ underline: !!active?.underline });
                setDirection('auto');
                setColor(active?.color ?? '#000000');
                setError('');
              }}
            >
              <RotateCcw size={17} />
            </button>
          </div>
          {(
            <button
              className="nt-more"
              title="Spacing and more"
              aria-label="Spacing and more"
              onClick={() => {
                setPanelOpen(true);
                setMobileActions(compact);
                requestAnimationFrame(() => {
                  const panel = root.current?.querySelector('details.nt-appearance');
                  if (panel instanceof HTMLDetailsElement) {
                    panel.open = true;
                    panel.scrollIntoView({ block: 'nearest' });
                  }
                });
              }}
            >
              <SlidersHorizontal size={17} />
            </button>
          )}
        </div>
        {active && (
          <button
            className="nt-preview-button"
            disabled={!pending || busy || !value.trim()}
            onClick={() => void previewChange()}
            title="Compare before and after"
          >
            Preview
          </button>
        )}
        <div className="nt-draft-actions">
          <button
            className="nt-primary"
            aria-label="Finish editing" title="Finish editing (Ctrl or ⌘ Enter)"
            disabled={busy}
            onClick={() => void finishInline()}
          >
            {busy ? <Loader2 size={16} className="nt-spin" /> : <Check size={16} />}<span>Done</span>
          </button>
          <button aria-label="Cancel current edit" title="Cancel current edit (Esc)" disabled={busy} onClick={cancel}>
            <X size={16} />
          </button>
        </div>
      </div>
    ) : null;
  useImperativeHandle(controller, () => ({ exportPDF, goToPage: changePage, commit }));
  return (
    <section
      ref={root}
      className={`native-editor native-focused nt-writer ${expanded ? 'nt-expanded' : ''} ${panelOpen ? '' : 'nt-panel-hidden'} ${mobileActions ? 'nt-mobile-actions' : ''}`}
      aria-label="Edit existing PDF text"
      aria-busy={busy || exporting}
      data-editing={!!(active || scanRow)}
      data-writing={writeView}
      data-comparing={!!comparison}
    >
      <header className="nt-title flow-title">
        <div className="flow-name">
          <h1><Type size={20} aria-hidden="true" />Edit PDF text</h1>
          <p title={files.map(f=>f.name).join(', ')}>{files.map(f=>f.name).join(', ')}</p>
        </div>
      <div className="native-commandbar" inert={exporting || !!comparison ? true : undefined}>
        <div className="wp-modes" role="group" aria-label="Document view">
          <button aria-label="PDF layout" title="See text in its original position" aria-pressed={!writeView} disabled={busy}
            onClick={()=>{setWriting(false);setMobileActions(false);}}><FileText size={16}/><span>PDF</span></button>
          <button aria-label="Writing view" title="Write without the page layout" aria-pressed={writeView} disabled={busy||!objects.length||!!scan}
            onClick={()=>{setWriting(true);setMobileActions(false);}}><PenLine size={16}/><span>Write</span></button>
        </div>
        <div className="native-paging">
          <button
            className="nt-toggle-pages"
            aria-label="Page thumbnails"
            title="Show or hide page thumbnails"
            aria-pressed={showPages}
            disabled={count < 2}
            onClick={() => setShowPages((v) => !v)}
          >
            <PanelsLeftBottom size={18} />
          </button>
          <button
            aria-label="Previous page"
            disabled={busy || page === 0}
            onClick={() => void changePage(page - 1)}
          >
            <ChevronLeft size={18} />
          </button>
          <label>
            Page{' '}
            <select
              aria-label="Choose page"
              value={page}
              disabled={busy || !count}
              onChange={(e) => void changePage(Number(e.target.value))}
            >
              {Array.from({ length: count }, (_, i) => (
                <option value={i} key={i}>
                  {i + 1}
                </option>
              ))}
            </select>
            <span>of {count || '…'}</span>
          </label>
          <button
            aria-label="Next page"
            disabled={busy || page + 1 >= count}
            onClick={() => void changePage(page + 1)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
        {!compact && dirty && !active && !scanRow && (
          <button className="nt-before" disabled={busy} onClick={() => void compareOriginal()}>
            <Columns2 size={16} />
            Compare original
          </button>
        )}
        <div className="native-history">
          <button
            title="Undo text edit (Ctrl or ⌘ Z)"
            aria-label="Undo text edit"
            disabled={busy || (!historySize && !pending)}
            onClick={() => undo()}
          >
            <Undo2 size={18} />
          </button>
          <button
            title="Redo text edit (Ctrl or ⌘ Shift Z)"
            aria-label="Redo text edit"
            disabled={busy || pending || !futureSize}
            onClick={() => undo(true)}
          >
            <Redo2 size={18} />
          </button>
          <select
            aria-label="PDF zoom"
            value={zoom}
            disabled={busy}
            onChange={async (e) => {
              const next = Number(e.target.value);
              setZoom(next);
              onZoomChange?.(next);
            }}
          >
            <option value={0.75}>75%</option>
            <option value={1}>Fit width</option>
            <option value={1.25}>125%</option>
            <option value={1.5}>150%</option>
            <option value={2}>200%</option>
          </select>
        </div>
      </div>
        <div className="nt-header-actions" inert={!!comparison}>
          {onAdd && <button className="wp-switch" disabled={busy||dirty||pending} onClick={onAdd}>Change PDF</button>}
          <button
            title="Find text (Ctrl or ⌘ F)"
            aria-label="Find in document"
            className="nt-icon"
            onClick={openFind}
          >
            <Search size={18} />
          </button>
          <button
            className="nt-icon"
            aria-label={expanded ? 'Exit fullscreen workspace' : 'Use fullscreen workspace'}
            aria-pressed={expanded}
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
          </button>
          <button
            className="nt-icon"
            aria-label={panelOpen ? 'Hide editing controls' : 'Show editing controls'}
            aria-expanded={panelOpen}
            onClick={() => {
              setPanelOpen((v) => !v);
              setMobileActions(compact && !panelOpen);
            }}
          >
            {panelOpen ? <PanelRightClose size={18} /> : <PanelRightOpen size={18} />}
          </button>
          <button
            className="nt-download"
            title="Download PDF (Ctrl or ⌘ S)"
            disabled={busy || exporting || !!comparison || !bytes}
            onClick={() => void exportPDF()}
          >
            <Download size={17} />
            {exporting ? 'Checking…' : downloaded && !pending ? 'Download again' : 'Download PDF'}
          </button>
        </div>
      </header>
      {recovery && (
        <div className="nt-recovery" role="status">
          <span>A previous editing session is available.</span>
          <button disabled={busy} onClick={() => void restore()}>
            Restore edits
          </button>
          <button
            disabled={busy}
            onClick={() => {
              void textRecovery('delete', recovery.key).catch(() =>
                setRecoveryStatus('Could not remove the recovery copy.'),
              );
              setRecovery(undefined);
            }}
          >
            Dismiss
          </button>
        </div>
      )}
      {formatBar || <div className="wp-guide">
        <PenLine size={15}/>
        <span>{busy ? 'Opening page…' : writeView ? (compact ? 'Tap any text to type. Tap another line to keep the change.' : 'Click any text to type. Press Tab to edit the next line.') : compact ? 'Tap text to edit. Swipe to scroll through pages.' : 'Click text to edit in place. Long lines wrap automatically.'}</span>
        <span title={fontStatus}>{dirty ? downloaded ? 'Downloaded' : 'Edited locally' : 'On this device'}</span>
      </div>}
      {frame && 'invalid' in frame && (
        <p className="nt-box-warning" role="status">
          The box reaches other content. Move or resize it before saving.{' '}
          <button onClick={() => setGeometry({ underline: geometry.underline, align: geometry.align })}>
            Reset position
          </button>
        </p>
      )}
      {scanRow && !mobileActions && (
        <p className="nt-box-warning">
          Recognized text · Editing flattens this page and removes its links and forms.
        </p>
      )}
      <div className="nt-mobile-tabs" role="group" aria-label="Mobile workspace view">
        <button aria-pressed={!mobileActions} onClick={() => setMobileActions(false)}>
          PDF preview
        </button>
        <button
          aria-pressed={mobileActions}
          onClick={() => {
            setMobileActions(true);
            setPanelOpen(true);
          }}
        >
          {active || scanRow ? 'Text & style' : 'Find & edit'}
          {pending ? ' · draft' : ''}
        </button>
      </div>
      {batchProgress && (
        <div className="nt-processing" role="status">
          <span>{batchProgress}</span>
          <button
            onClick={() => {
              batchCancelled.current = true;
            }}
          >
            Cancel replacements
          </button>
        </div>
      )}
      {error && (
        <p className="native-error" role="alert">
          {error}{' '}
          {!pending && (
            <button onClick={() => (bytes ? setPreviewRetry((n) => n + 1) : setRetry((n) => n + 1))}>
              Retry
            </button>
          )}
        </p>
      )}
      {notice && (
        <p className="native-notice" role="status">
          <Check size={14} />
          {notice}
        </p>
      )}
      {comparison && (
        <TextComparison
          preview={comparison}
          back={() => setComparison(undefined)}
          save={() => {
            record(comparison.result.bytes, 'Text updated and export checked.');
            setFontStatus(comparison.result.fontStatus);
          }}
        />
      )}
      <div className="native-layout" inert={exporting || !!comparison ? true : undefined}>
        {showPages && !compact && editClient && bytes && count > 1 && (
          <TextPageStrip
            render={editClient}
            bytes={bytes}
            page={page}
            count={count}
            busy={busy}
            jump={(i) => void changePage(i)}
          />
        )}
        <div className="native-canvas-area">

          {scan && <div className="native-canvas-hint">Choose a recognized region</div>}
          {!busy && !objects.length && !scan && bytes && (
            <div className="nt-scan-start">
              <ScanText size={18} />
              <span>This page may be a scan.</span>
              <button onClick={() => void recognize()}>Recognize text</button>
              <button
                onClick={() => {
                  setPanelOpen(true);
                  setMobileActions(compact);
                  const el = root.current?.querySelector('details.nt-recognize');
                  if (el instanceof HTMLDetailsElement) el.open = true;
                }}
              >
                Language
              </button>
            </div>
          )}
          <div className="board-scroll" ref={board} onClick={e=>{if(!busy && e.target===e.currentTarget)void finishInline();}}>
            {writeView && <WritingPage
              objects={objects} selection={group} selected={selected} value={value} page={page} busy={busy}
              scope={scope} click={pointer} zoom={zoom}
              inputRef={replacement} change={changeInline}
              onSelect={(object,hit)=>void select(object,'line',hit)}
              finish={()=>void finishInline()} cancel={cancel}
              style={{
                ...(fontSize!==active?.size && active?.size ? {fontSize:Math.min(4,Math.max(.8,fontSize/active.size))+'em'} : {}),
                ...(fontChoice!=='auto'?{fontWeight:fontChoice.includes('bold')?700:400,fontStyle:fontChoice.includes('italic')?'italic':'normal'}:{}),
                color:color!==active?.color?color:undefined,letterSpacing:spacing+'pt',textDecoration:geometry.underline?'underline':'none',
                textAlign:geometry.align,direction:direction==='auto'?undefined:direction,
                lineHeight:lineHeight===1.25?undefined:lineHeight,
              }}/>}
            <ContinuousPDF page={page} count={count} client={editClient} bytes={bytes} surface={surface}
              hidden={writeView} busy={busy||exporting||!!comparison} open={openSheet} zoom={zoom}>
            <div
              hidden={writeView}
              className={`native-page ${active || scanRow ? 'nt-typing' : ''}`}
              style={{width:'100%'}}
            >
              <canvas
                ref={canvas}
                aria-label={`Actual PDF page ${page + 1}`}
                onClick={() => void finishInline()}
              />
              {!busy && !writeView &&
                !scan &&
                objects.map((o) => (
                  <button
                    key={o.index}
                    className={`native-hit ${group.some((g) => g.index === o.index) ? 'selected' : ''}`}
                    style={{
                      left: `${o.left * 100}%`,
                      top: `${o.top * 100}%`,
                      width: `${o.width * 100}%`,
                      height: `${o.height * 100}%`,
                    }}
                    aria-label={`Edit text: ${o.text}`}
                    aria-pressed={group.some((g) => g.index === o.index)}
                    onClick={(e) => {
                      const r = e.currentTarget.getBoundingClientRect();
                      void select(
                        o,
                        'line',
                        e.detail
                          ? {
                              object: o,
                              fraction: (e.clientX - r.left) / Math.max(1, r.width),
                              time: Date.now(),
                              word: e.detail > 1,
                            }
                          : undefined,
                      );
                    }}
                  />
                ))}
              {!busy &&
                scan?.rows.map((row) => (
                  <button
                    key={row.id}
                    className={`native-hit nt-scan-hit ${scanSelected === row.id ? 'selected' : ''}`}
                    style={{
                      left: `${(row.x / scan.width) * 100}%`,
                      top: `${(row.y / scan.height) * 100}%`,
                      width: `${(row.width / scan.width) * 100}%`,
                      height: `${(row.height / scan.height) * 100}%`,
                    }}
                    aria-label={`Reconstruct text: ${row.originalText}`}
                    onClick={() => selectScan(row)}
                  />
                ))}
              {!writeView && !busy && (active || scanRow) && (
                <InlinePDFText
                  key={`${page}:${selected ?? scanSelected}:${scope}`}
                  compact={compact}
                  click={pointer}
                  pageHeight={surface?.pageHeight ?? 792}
                  geometry={geometry}
                  maxWidth={frame?.width}
                  onGeometry={(next) => {
                    setGeometry(next);
                    setError('');
                  }}
                  objects={group}
                  scanBounds={
                    scanRow && scan
                      ? {
                          left: scanRow.x / scan.width,
                          top: scanRow.y / scan.height,
                          width: scanRow.width / scan.width,
                          height: scanRow.height / scan.height,
                        }
                      : undefined
                  }
                  pageWidth={pageWidth}
                  fit={fit}
                  fontChoice={fontChoice}
                  uploadedFont={uploaded.find((f) => f.id === fontChoice)}
                  value={value}
                  fontSize={fontSize}
                  color={color}
                  lineHeight={lineHeight}
                  spacing={spacing}
                  autoWrap={autoWrap&&!!frame&&!scanRow}
                  paragraph={scope === 'paragraph'}
                  direction={direction}
                  inputRef={replacement}
                  background={scanRow ? scanBackground : draftBackground}
                  onChange={changeInline}
                  onDone={() => void finishInline()}
                  onCancel={cancel}
                />
              )}
              {busy && (
                <div className="nt-loading" role="status">
                  <Loader2 size={24} className="nt-spin" />
                  {scanProgress || 'Processing PDF…'}
                  {scanProgress && (
                    <button onClick={() => scanAbort.current?.abort()}>Cancel recognition</button>
                  )}
                </div>
              )}
            </div>
            </ContinuousPDF>
          </div>
        </div>
        <aside
          className="native-controls"
          aria-label="Text editing controls"
          inert={busy ? true : undefined}
          hidden={!panelOpen}
        >

          <button className="wp-back" onClick={()=>{setPanelOpen(false);setMobileActions(false);requestAnimationFrame(()=>replacement.current?.focus());}}>Back to writing</button>
          <h2>{active || scanRow ? 'Edit selected text' : 'Choose text to edit'}</h2>
          {active || scanRow ? (
            <>
              {scanRow && (
                <p className="nt-scan-warning">
                  Reconstructed region · OCR confidence {Math.round(scanRow.confidence)}%. This page becomes
                  an image background with editable replacement text. Its links and form fields are removed.
                </p>
              )}
              <p className="nt-help">
                {pending
                  ? 'Click another line to keep your changes, or press Escape to undo this line.'
                  : 'Changes affect the original PDF text.'}{' '}
                <button
                  type="button"
                  className="nt-return-to-page"
                  onClick={() => {
                    setMobileActions(false);
                    setTimeout(() => replacement.current?.focus({ preventScroll: true }), 0);
                  }}
                >
                  Return to text
                </button>
              </p>
              <label className="nt-check">
                <input type="checkbox" checked={fit} onChange={(e) => setFit(e.target.checked)} /> Shrink text to stay on one line
              </label>
              <p id="nt-fit-help" className="nt-help">
                {scope === 'paragraph'
                  ? 'Wrap within the selected paragraph. Nearby content stays in place.'
                  : 'Long lines wrap automatically in clear space. Press Enter to start a new line.'}
              </p>
              <p className="nt-help">
                {fontChoice === 'auto'
                  ? 'Bold and italic switch to Noto Sans.'
                  : (editingFonts.find((f) => f[0] === fontChoice)?.[1] ?? 'Custom font')}
              </p>
              <details className="nt-appearance">
                <summary>Font and appearance</summary>
                <input
                  ref={uploadInput}
                  type="file"
                  accept=".ttf,.otf"
                  aria-label="Upload replacement font"
                  hidden
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void uploadFont(file);
                    e.target.value = '';
                  }}
                />
                <button
                  className="nt-font-upload"
                  disabled={busy}
                  onClick={() => uploadInput.current?.click()}
                >
                  <Upload size={14} />
                  Upload TTF / OTF
                </button>
                {canStyle && (
                  <div>
                    <label className="nt-field">
                      Character spacing (pt)
                      <input
                        type="number"
                        min={-10}
                        max={10}
                        step={0.1}
                        value={spacing}
                        onChange={(e) => setSpacing(Number(e.target.value))}
                      />
                    </label>
                    <label className="nt-field">
                      Line spacing
                      <input
                        type="number"
                        min={0.9}
                        max={3}
                        step={0.05}
                        value={lineHeight}
                        onChange={(e) => setLineHeight(Number(e.target.value))}
                      />
                    </label>
                  </div>
                )}
                <label className="nt-field">
                  Text direction
                  <select
                    value={direction}
                    onChange={(e) => setDirection(e.target.value as typeof direction)}
                  >
                    <option value="auto">Automatic</option>
                    <option value="ltr">Left to right</option>
                    <option value="rtl">Right to left</option>
                  </select>
                </label>
                {scanRow && (
                  <label className="nt-field">
                    Region background
                    <input
                      type="color"
                      value={scanBackground}
                      onChange={(e) => setScanBackground(e.target.value)}
                    />
                  </label>
                )}
                <p className="nt-help">
                  {active ? `Original font: ${active.font}. ` : ''}Fallback fonts are embedded in your PDF.
                  Upload a font for characters the available fonts cannot cover.
                </p>
              </details>
              <button
                className="nt-delete"
                disabled={busy}
                onClick={() => {
                  setValue('');
                  replacement.current?.focus();
                }}
              >
                <Trash2 size={14} />
                Remove selected text
              </button>
            </>
          ) : (
            <p className="nt-help">
              Select a line on page {page + 1} or search the document. Scanned pages need recognition first.
            </p>
          )}
          <div className="nt-find">
            <label>
              <Search size={16} />
              <input
                ref={searchBox}
                aria-label="Find PDF text"
                value={query}
                placeholder="Find text…"
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <label className="nt-check nt-search-scope">
              <input type="checkbox" checked={searchAll} onChange={(e) => setSearchAll(e.target.checked)} />{' '}
              Search all pages
            </label>
            {searching > 0 && (
              <p className="nt-help" role="status">
                Searching page {searching} of {count}…
              </p>
            )}
            <div className="native-text-list" aria-label="Existing PDF text">
              {searchAll && query
                ? matches.slice(0, 500).map((match, i) => (
                    <button
                      key={`${match.page}-${match.object.index}-${i}`}
                      disabled={busy}
                      onClick={() => void openMatch(match)}
                    >
                      <small>Page {match.page + 1}</small>
                      {match.label}
                    </button>
                  ))
                : filtered.map(({ object: o, label }) => (
                    <button
                      key={o.index}
                      disabled={busy}
                      aria-pressed={group.some((g) => g.index === o.index)}
                      onClick={() => void select(o)}
                    >
                      {label}
                    </button>
                  ))}
              {!busy && !error && !objects.length && !scan && (
                <div className="nt-empty">
                  <strong>No editable text found on this page</strong>
                  <p>
                    Try recognition for scans or text drawn as shapes. The original font cannot be recovered
                    from pixels.
                  </p>
                </div>
              )}
              {searchAll && matches.length > 500 && <p>Showing 500 of {matches.length} matching regions.</p>}
              {!busy && query && (searchAll ? !searching && !matches.length : !filtered.length) && (
                <p>No matching text.</p>
              )}
            </div>
            {searchAll && query && matches.length > 0 && (
              <details className="nt-replace">
                <summary>Replace across this PDF</summary>
                <label className="nt-field">
                  Replace with
                  <input
                    aria-label="Replace matches with"
                    value={replaceValue}
                    onChange={(e) => {
                      setReplaceValue(e.target.value);
                      setReviewReplace(false);
                    }}
                  />
                </label>
                <button disabled={busy || !!searching || pending} onClick={() => setReviewReplace((v) => !v)}>
                  Review {matches.length} regions
                </button>
                {reviewReplace && (
                  <div className="nt-replace-review">
                    <p>
                      Replace “{query}” with “{replaceValue || '(remove)'}” in these {matches.length} regions.
                      Every edit must fit; a failed batch keeps the previous PDF.
                    </p>
                    <ol>
                      {matches.slice(0, 500).map((m, i) => (
                        <li key={i}>
                          <b>Page {m.page + 1}</b> · {m.label}
                        </li>
                      ))}
                    </ol>
                    <button
                      className="nt-primary"
                      disabled={busy || !!searching}
                      onClick={() => void replaceReviewed()}
                    >
                      Apply reviewed replacements
                    </button>
                  </div>
                )}
              </details>
            )}
          </div>
          <details className="nt-recognize">
            <summary>
              <ScanText size={14} />
              Scanned or outlined text
            </summary>
            <p className="nt-help">
              Recognize this page, then reconstruct only the region you edit. Review the result before
              downloading.
            </p>
            <label className="nt-field">
              Recognition language
              <select value={language} onChange={(e) => setLanguage(e.target.value)}>
                <option value="eng">English</option>
                <option value="eng+hin">English + Hindi</option>
                <option value="eng+tam">English + Tamil</option>
                <option value="eng+tel">English + Telugu</option>
                <option value="eng+ben">English + Bengali</option>
                <option value="eng+ara">English + Arabic</option>
                <option value="chi_sim+eng">Chinese + English</option>
                <option value="jpn+eng">Japanese + English</option>
              </select>
            </label>
            <button disabled={busy || pending} onClick={() => void recognize()}>
              Recognize this page
            </button>
            {scan && (
              <button
                disabled={busy || pending}
                onClick={() => {
                  setScan(undefined);
                  setScanSelected(undefined);
                }}
              >
                Return to native text
              </button>
            )}
            {onOCR && (
              <button
                disabled={busy}
                onClick={async () => {
                  if (await commit()) onOCR();
                }}
              >
                Open OCR tool
              </button>
            )}
          </details>
          <details className="nt-limits">
            <summary>Recovery and editing limits</summary>
            <label className="nt-check">
              <input
                type="checkbox"
                checked={autosave}
                onChange={(e) => {
                  setAutosave(e.target.checked);
                  if (!e.target.checked) {
                    void textRecovery('delete', recoveryId.current).catch(() =>
                      setRecoveryStatus('Could not remove the recovery copy.'),
                    );
                    setRecoveryStatus('Recovery disabled');
                  }
                }}
              />{' '}
              Save recovery on this device
            </label>
            <p role="status">{recoveryStatus || 'Recovery copies expire after 7 days.'}</p>
            <p>
              Original font fidelity depends on embedded characters. Unsupported clipping, transparency, font
              formats, or unsafe fitting are rejected. Editing invalidates digital signatures. Removing text
              is not secure redaction.
            </p>
          </details>
          {(dirty || pending) && (
            <div className="nt-workspace-actions">
              <button disabled={busy} onClick={() => void commit()}>
                Keep edits in workspace
              </button>
              {confirmDiscard ? <div className="wp-discard">
                <p>Discard all edits and undo history?</p>
                <button disabled={busy} onClick={()=>void discard()}>Discard permanently</button>
                <button onClick={()=>setConfirmDiscard(false)}>Keep editing</button>
              </div> : <button disabled={busy} onClick={()=>setConfirmDiscard(true)}>Discard all edits</button>}
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
