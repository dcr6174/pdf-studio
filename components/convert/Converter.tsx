'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  ArrowRight,
  ArrowRightLeft,
  ExternalLink,
  Table2,
  Printer,
  ChevronDown,
  CloudUpload,
  Download,
  Plus,
  Eye,
  RotateCcw,
  SlidersHorizontal,
  Check,
  Trash2,
  X,
  CircleAlert,
  LoaderCircle,
  FilePlus2,
  Play,
  ShieldCheck,
  ListFilter,
} from 'lucide-react';
import {
  defaults,
  destinations as allDestinations,
  matches,
  sources,
  targets as allTargets,
  routeCount as registeredCount,
  explanation,
  formats,
  transcodes,
  type Format,
  type Source,
  type Settings,
  isSource,
} from '@/lib/convert/formats';
import { usesImageCodec, isStack } from '@/lib/convert/photo-formats';
import { Explorer, Suggestions } from './Explorer';
import { ClipControls } from './ClipControls';
import { Preview } from './Preview';
import { NextTools, openConverterFile } from './NextTools';
import { SPREADSHEET_PRINT_MAX_BYTES } from '@/lib/spreadsheet-print-sheets';
import { REGION_TABLE_MAX_BYTES } from '@/lib/pdf-region-table-client';
import { inspect, type Details } from '@/lib/convert/inspect';
import type { Result } from '@/lib/convert/engine';
import { downloadLocal } from '@/lib/download-local';
import { brandDownloadName } from '@/lib/export-filename';
import { FileMark, FormatPicker, type Menu } from './FormatPicker';
import { SettingsPanel } from './Settings';

type Job = {
  id: number;
  file: File;
  from?: Source;
  to?: Format;
  options: Settings;
  error?: string;
  result?: Result;
  progress?: number;
  notice?: string;
  details?: Details;
  queued?: boolean;
  cancelled?: boolean;
  previous?: { result: Result; to: Format; options: Settings };
};
const presets: [Source, Format][] = [
  ['pdf', 'docx'],
  ['pptx', 'pdf'],
  ['jpg', 'pdf'],
  ['png', 'webp'],
  ['webm', 'mp4'],
  ['mp4', 'gif'],
  ['heic', 'jpg'],
  ['wav', 'mp3'],
  ['csv', 'xlsx'],
  ['mp3', 'wav'],
];

const SWAP_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 7H7.7" />
    <path d="M11.5 3.5 7.3 7 11.5 10.5" />
    <path d="M5 17h11.3" />
    <path d="M12.5 13.5 16.7 17 12.5 20.5" />
  </svg>
);
const STAR_ICON = (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2c.4 4.4 2.2 6.6 7 7-4.8.4-6.6 2.6-7 7-.4-4.4-2.2-6.6-7-7 4.8-.4 6.6-2.6 7-7z" />
  </svg>
);
type ArtKind = 'doc' | 'word' | 'slides' | 'image' | 'video' | 'audio' | 'sheet';
function artKind(format: Format): ArtKind {
  const group = formats[format]?.[0];
  if (format === 'docx' || format === 'txt') return 'word';
  if (format === 'pptx') return 'slides';
  if (group === 'Images') return 'image';
  if (group === 'Video') return 'video';
  if (group === 'Audio') return 'audio';
  if (group === 'Data') return 'sheet';
  return 'doc';
}
const WAVE = [10, 18, 22, 13, 20, 11, 19, 15, 9];
const presetBlurb: Partial<Record<string, string>> = {
  'pdf-docx': 'Editable Word document',
  'pptx-pdf': 'Slides that open anywhere',
  'jpg-pdf': 'Photos into one document',
  'png-webp': 'Smaller, same quality',
  'webm-mp4': 'Plays on every device',
  'mp4-gif': 'Looping clips for chat',
  'heic-jpg': 'iPhone photos, anywhere',
  'wav-mp3': 'Compact audio',
  'csv-xlsx': 'Spreadsheet with formulas',
  'mp3-wav': 'Editable audio',
};

function ArtBody({ kind }: { kind: ArtKind }) {
  if (kind === 'word')
    return (
      <>
        <i className="uc-bar" />
        <i className="uc-wbox">W</i>
        <i className="uc-ln" style={{ left: 8, top: 27, width: 52 }} />
        <i className="uc-ln" style={{ left: 8, top: 37, width: 44 }} />
        <i className="uc-ln" style={{ left: 8, top: 47, width: 54 }} />
        <i className="uc-ln" style={{ left: 8, top: 76, width: 38 }} />
        <i className="uc-ln" style={{ left: 8, top: 86, width: 50 }} />
      </>
    );
  if (kind === 'slides')
    return (
      <>
        <i className="uc-slide">
          <i className="uc-sbar" />
          <i className="uc-sln" />
        </i>
        <i className="uc-cap" style={{ bottom: 34, width: 46 }} />
        <i className="uc-cap" style={{ bottom: 22, width: 32 }} />
      </>
    );
  if (kind === 'image')
    return (
      <>
        <i className="uc-pic">
          <i className="uc-sun" />
          <i className="uc-hill" />
          <i className="uc-hill b" />
        </i>
        <i className="uc-cap" style={{ bottom: 34, width: 48 }} />
        <i className="uc-cap" style={{ bottom: 22, width: 30 }} />
      </>
    );
  if (kind === 'video')
    return (
      <>
        <i className="uc-frame">
          <i className="uc-play" />
        </i>
        <i className="uc-tl">
          <i />
        </i>
        <i className="uc-cap" style={{ bottom: 12, width: 38 }} />
      </>
    );
  if (kind === 'audio')
    return (
      <>
        <i className="uc-wave">
          {WAVE.map((h, i) => (
            <i key={i} style={{ height: h }} />
          ))}
        </i>
        <i className="uc-cap" style={{ bottom: 14, width: 40 }} />
      </>
    );
  if (kind === 'sheet')
    return (
      <>
        <i className="uc-grid" />
        <i className="uc-cap" style={{ bottom: 14, width: 36 }} />
      </>
    );
  return (
    <>
      <i className="uc-fold" />
      <i className="uc-ln" style={{ left: 10, top: 28, width: 42 }} />
      <i className="uc-ln" style={{ left: 10, top: 38, width: 52 }} />
      <i className="uc-ln" style={{ left: 10, top: 48, width: 34 }} />
      <i className="uc-ln" style={{ left: 10, top: 74, width: 46 }} />
      <i className="uc-ln" style={{ left: 10, top: 84, width: 30 }} />
    </>
  );
}
function ArtPair({ from, to }: { from: Format; to: Format }) {
  const fromGroup = formats[from]?.[0];
  const toGroup = formats[to]?.[0];
  return (
    <span className="uc-art" aria-hidden="true">
      <span className="uc-art-glow" data-type={from} data-group={fromGroup} />
      <span className="uc-art-glow to" data-type={to} data-group={toGroup} />
      <span className="uc-art-in">
        <span className="uc-pg l" data-type={from} data-group={fromGroup}>
          <span className="uc-bd">
            <ArtBody kind={artKind(from)} />
          </span>
        </span>
        <span className="uc-pg r" data-type={to} data-group={toGroup}>
          <span className="uc-bd">
            <ArtBody kind={artKind(to)} />
          </span>
        </span>
        <span className="uc-bdg l" data-type={from} data-group={fromGroup}>
          {from.toUpperCase()}
        </span>
        <span className="uc-bdg r" data-type={to} data-group={toGroup}>
          {to.toUpperCase()}
        </span>
        <span className="uc-swap" data-type={to} data-group={toGroup}>
          {SWAP_ICON}
        </span>
        <span className="uc-sp a" data-type={from} data-group={fromGroup}>
          {STAR_ICON}
        </span>
        <span className="uc-sp b">{STAR_ICON}</span>
        <span className="uc-sp c" data-type={to} data-group={toGroup}>
          {STAR_ICON}
        </span>
      </span>
    </span>
  );
}
const size = (n: number) =>
  n < 1024 ? n + ' B' : n < 1048576 ? Math.ceil(n / 1024) + ' KB' : (n / 1048576).toFixed(1) + ' MB';
function reconfigure(job: Job) {
  if (!job.result || !job.to) return job;
  return { ...job, previous: { result: job.result, to: job.to, options: job.options }, result: undefined };
}
function retarget(job: Job, to?: Format): Job {
  return !job.from || job.to === to
    ? job
    : {
        ...reconfigure(job),
        to,
        error: undefined,
        progress: undefined,
        cancelled: false,
        options: { ...defaults, separator: job.details?.separator || ',' },
      };
}

// Some browsers silently write PNG when asked for WebP. Probe a single, empty pixel.
let supportsWebp: boolean | undefined;
function webpEncoder() {
  if (supportsWebp === undefined) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    try {
      supportsWebp = canvas.toDataURL('image/webp').startsWith('data:image/webp;');
    } catch {
      supportsWebp = false;
    }
  }
  return supportsWebp;
}
const subscribe = () => () => {};

function BatchPreview({ result, format }: { result: Result; format: Format }) {
  const [open, setOpen] = useState(false);
  return (
    <details className="uc-batch-preview" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>
        <Eye size={16} />
        Preview
      </summary>
      {open && <Preview result={result} format={format} />}
    </details>
  );
}

export function Converter() {
  const webp = useSyncExternalStore(subscribe, webpEncoder, () => true);
  const destinations = useCallback(
    (from: Source) => allDestinations(from).filter((t) => webp || t !== 'webp'),
    [webp],
  );
  const targets = allTargets.filter((t) => webp || t !== 'webp');
  const routeCount = webp
    ? registeredCount
    : sources.flatMap((s) => destinations(s).filter((t) => t !== s)).length;
  const [source, setSource] = useState<Source>();
  const [target, setTarget] = useState<Format>();
  const [menu, setMenu] = useState<Menu>();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [status, setStatus] = useState('');
  const [action, setAction] = useState('');
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const hero = useRef<HTMLElement>(null);
  const next = useRef(0);
  const task = useRef<AbortController | null>(null);
  const generation = useRef(0);
  const queue = useRef(new Map<number, AbortController>());
  const busy = !!action;
  const valid = jobs.filter((j) => j.from);
  const pending = valid.filter((j) => !j.result);
  const ready = valid.flatMap((j) => (j.result ? [j.result] : []));
  const needsConsent = (j: Job) =>
    !!(j.from && j.to && usesImageCodec(j.from, j.to) && isStack(j.from) && !j.options.singleFrame);
  const configured = pending.filter((j) => j.to && !needsConsent(j));
  const active = pending.length ? pending : valid;
  const loaded = !!valid.length;
  const mixed = new Set(active.map((j) => j.from)).size > 1;
  const from = loaded ? (mixed ? undefined : active[0].from) : source;
  const to = loaded ? (active.every((j) => j.to === active[0].to) ? active[0].to : undefined) : target;
  const choices = loaded
    ? targets.filter((f) => active.every((j) => matches(j.from!, f)))
    : from
      ? destinations(from)
      : targets;
  const reversible = !loaded && !!from && !!to && targets.includes(from) && matches(to, from);
  function update(id: number, patch: Partial<Job>) {
    setJobs((old) => old.map((j) => (j.id === id ? { ...j, ...patch } : j)));
  }
  function pickFrom() {
    setMenu({
      title: 'Convert from',
      choices: !source && target ? sources.filter((f) => matches(f, target)) : sources,
      active: source,
      prompt: 'Detect from file',
      choose: (f) => {
        setSource(f && isSource(f) ? f : undefined);
        if (f && target && !matches(f, target)) setTarget(undefined);
      },
    });
  }
  function pickTo(job?: Job) {
    setMenu({
      from: job?.from || from,
      title: job
        ? 'Convert ' + job.from?.toUpperCase() + ' to'
        : loaded && active.length > 1
          ? 'Convert pending files to'
          : 'Convert to',
      choices: job ? destinations(job.from!) : choices,
      active: job ? job.to : to,
      prompt: job || loaded ? undefined : 'Clear output format',
      choose: (f) => {
        if (!job) setTarget(f);
        setJobs((old) => old.map((j) => ((job ? job.id === j.id : !j.result) ? retarget(j, f) : j)));
        setStatus('');
      },
    });
  }
  function preset(s: Source, t: Format) {
    if (busy) return;
    if (loaded) {
      setJobs((old) => old.map((j) => (j.from === s && !j.result ? retarget(j, t) : j)));
      hero.current?.scrollIntoView({ block: 'start' });
      return;
    }
    setSource(s);
    setTarget(t);
    setStatus('');
    hero.current?.scrollIntoView({ block: 'start' });
  }
  function clear() {
    setJobs([]);
    setStatus('');
    setTarget(undefined);
    setSource(undefined);
  }
  const add = useCallback(
    async (files: File[], sample = false, chain = false) => {
      if (task.current || !files.length) return;
      const controller = new AbortController();
      task.current = controller;
      setStatus('');
      setAction('Checking files…');
      try {
        const additions: Job[] = [];
        const accepted = files.slice(0, 12 - jobs.length);
        if (accepted.length < files.length)
          setStatus('You can convert up to 12 files at a time. Remove a file to add more.');
        for (const file of accepted) {
          const row: Job = { file, id: ++next.current, options: defaults };
          try {
            const details: Details = {};
            row.from = await inspect(file, details);
            row.details = details;
            if (details.separator) row.options = { ...defaults, separator: details.separator };
            if (!chain && source && row.from !== source)
              row.notice = 'Detected ' + row.from.toUpperCase() + ' instead of ' + source.toUpperCase() + '.';
            const outputs = destinations(row.from);
            row.to =
              !chain && to && outputs.includes(to)
                ? to
                : outputs.length === 1 || sample
                  ? outputs[0]
                  : undefined;
            if (!chain && to && !outputs.includes(to))
              row.notice =
                (row.notice ? row.notice + ' ' : '') + to.toUpperCase() + ' is unavailable for this file.';
          } catch (e) {
            row.error = e instanceof Error ? e.message : 'Unable to open this file.';
          }
          if (controller.signal.aborted) return;
          additions.push(row);
        }
        setJobs((old) => [...old, ...additions]);
        if ((chain || jobs.length) && additions.length)
          requestAnimationFrame(() =>
            document.getElementById('uc-job-' + additions[0].id)?.scrollIntoView({ block: 'center' }),
          );
      } finally {
        task.current = null;
        setAction('');
      }
    },
    [jobs.length, source, to, destinations],
  );

  useEffect(
    () => () => {
      task.current?.abort();
    },
    [],
  );
  useEffect(() => {
    const over = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files')) return;
      e.preventDefault();
      if (!busy && !menu) setDrag(true);
    };
    const leave = (e: DragEvent) => {
      if (!e.relatedTarget) setDrag(false);
    };
    const drop = (e: DragEvent) => {
      if (!e.dataTransfer?.files.length) return;
      e.preventDefault();
      setDrag(false);
      if (!menu) void add(Array.from(e.dataTransfer.files));
    };
    const paste = (e: ClipboardEvent) => {
      if (!menu && e.clipboardData?.files.length) {
        e.preventDefault();
        void add(Array.from(e.clipboardData.files));
      }
    };
    window.addEventListener('dragover', over);
    window.addEventListener('dragleave', leave);
    window.addEventListener('drop', drop);
    window.addEventListener('paste', paste);
    return () => {
      window.removeEventListener('dragover', over);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('drop', drop);
      window.removeEventListener('paste', paste);
    };
  }, [add, busy, menu]);

  async function sample() {
    try {
      const response = await fetch('/test-fixtures/scan.png');
      if (!response.ok) throw Error();
      await add([new File([await response.blob()], 'Sample.png', { type: 'image/png' })], true);
    } catch {
      setStatus('Sample unavailable. Choose a file from your device.');
    }
  }

  function stop(id: number) {
    const row = queue.current.get(id);
    if (!row) return;
    row.abort();
    update(id, { queued: false, progress: undefined, cancelled: true });
  }

  async function run(batch: Job[]) {
    if (task.current || !batch.length) return;
    const controller = new AbortController();
    const runId = ++generation.current;
    task.current = controller;
    controller.signal.addEventListener('abort', () => queue.current.forEach((_, id) => stop(id)), {
      once: true,
    });
    for (const job of batch) {
      queue.current.set(job.id, new AbortController());
      update(job.id, { queued: true, cancelled: false, error: undefined });
    }
    setStatus('');
    setAction('Converting…');
    try {
      const { convert } = await import('@/lib/convert/engine');
      for (const job of batch) {
        const row = queue.current.get(job.id);
        if (!row || row.signal.aborted || !job.from || !job.to) continue;
        const { signal } = row;
        const progress = (n: number) => {
          if (!signal.aborted && queue.current.get(job.id) === row)
            update(job.id, { progress: Math.min(n, 99) });
        };
        progress(0);
        try {
          const result = await convert({
            jobId: job.id,
            generation: runId,
            file: job.file,
            from: job.from,
            to: job.to,
            options: job.options,
            signal,
            progress,
          });
          signal.throwIfAborted();
          update(job.id, { result, previous: undefined, progress: undefined, queued: false });
        } catch (e) {
          if (!signal.aborted)
            update(job.id, {
              progress: undefined,
              queued: false,
              error: e instanceof Error ? e.message : 'Conversion failed. Check this file and retry.',
            });
        } finally {
          queue.current.delete(job.id);
        }
      }
    } catch {
      queue.current.forEach((_, id) => update(id, { queued: false, progress: undefined }));
      setStatus('Could not load the converter. Reload and try again.');
    } finally {
      queue.current.clear();
      setAction('');
      task.current = null;
    }
  }

  async function save(result?: Result) {
    if (task.current) return;
    const controller = new AbortController();
    task.current = controller;
    setAction('Preparing download…');
    try {
      const blob =
        result?.blob ||
        (await (await import('@/lib/convert/engine')).zipResults(ready, controller.signal, true));
      controller.signal.throwIfAborted();
      setStatus(await downloadLocal(blob, result?.name || brandDownloadName('Converted files.zip')));
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'Unable to save. Try again.');
    } finally {
      task.current = null;
      setAction('');
    }
  }

  return (
    <main className="uc" ref={hero}>
      <input
        ref={input}
        type="file"
        multiple
        hidden
        aria-label="Add files"
        disabled={busy}
        onChange={(e) => {
          void add(Array.from(e.target.files || []));
          e.target.value = '';
        }}
      />
      <div className="uc-body">
        <header className="uc-intro">
          <h1>
            Universal <span>Converter</span>
          </h1>
          <p>
            {!jobs.length
              ? 'Convert documents, images, data, captions, video and audio on your device.'
              : !loaded
                ? 'Check the files below and choose a supported format.'
                : !pending.length
                  ? 'Preview, download or continue in another tool.'
                  : pending.length === 1
                    ? 'Choose an output and adjust the settings below.'
                    : 'Choose an output for each file, or set one for the whole queue.'}
          </p>
        </header>
        <section className="uc-box" aria-label="File converter">
          <div className="uc-pair">
            <button
              className="uc-format"
              aria-label="Choose input format"
              aria-haspopup="dialog"
              disabled={busy || loaded}
              onClick={pickFrom}
            >
              <FileMark type={from} auto />
              <span>
                <small>From</small>
                <strong>{mixed ? 'Mixed' : from?.toUpperCase() || 'Auto detect'}</strong>
              </span>
              {!loaded && <ChevronDown size={18} />}
            </button>
            <button
              className="uc-swap"
              aria-label="Swap formats"
              title={
                reversible
                  ? 'Reverse this conversion'
                  : 'Swap is available for two-way formats before adding files'
              }
              disabled={!reversible}
              onClick={() => {
                if (to && isSource(to)) {
                  setSource(to);
                  setTarget(from);
                }
              }}
            >
              {reversible ? <ArrowRightLeft size={20} /> : <ArrowRight size={20} />}
            </button>
            <button
              className="uc-format"
              aria-label="Choose output format"
              aria-haspopup="dialog"
              disabled={busy || !choices.length || (loaded && !pending.length)}
              onClick={() => pickTo()}
            >
              <FileMark type={to} />
              <span>
                <small>{ready.length && pending.length ? 'Pending to' : 'To'}</small>
                <strong>{to?.toUpperCase() || (!choices.length ? 'Per file' : 'Choose')}</strong>
              </span>
              {!!choices.length && (!loaded || !!pending.length) && <ChevronDown size={18} />}
            </button>
          </div>
          {jobs.length === 0 ? (
            <div className="uc-drop">
              <div className="uc-stack" aria-hidden="true">
                <FileMark type={from || 'jpg'} />
                <FileMark type={to || 'pdf'} />
                <FileMark type="xlsx" />
              </div>
              <h2>{from ? 'Drop ' + from.toUpperCase() + ' files here' : 'Drop files here'}</h2>
              <p>
                {from && to
                  ? explanation(from, to)
                  : 'Drag and drop, paste from the clipboard or browse your device.'}
              </p>
              <button className="uc-primary" disabled={busy} onClick={() => input.current?.click()}>
                <FilePlus2 size={20} />
                Choose files
              </button>
              {!from && !to && (
                <button className="uc-sample" disabled={busy} onClick={sample}>
                  <Play size={13} />
                  Try a sample
                </button>
              )}
              {(from || to) && (
                <button className="uc-sample" disabled={busy} onClick={clear}>
                  Reset formats
                </button>
              )}
            </div>
          ) : (
            <div className="uc-queue">
              <div className="uc-bar">
                <h2>
                  {ready.length
                    ? ready.length + ' of ' + jobs.length + ' ready'
                    : jobs.length + ' file' + (jobs.length > 1 ? 's' : '')}
                </h2>
                <button
                  className="uc-link"
                  disabled={busy || jobs.length >= 12}
                  onClick={() => input.current?.click()}
                >
                  <Plus size={16} /> Add files
                </button>
                <button
                  className="uc-icon"
                  aria-label="Clear all"
                  title="Clear all"
                  disabled={busy}
                  onClick={clear}
                >
                  <Trash2 size={18} />
                </button>
              </div>
              {jobs.map((j) => (
                <article key={j.id} id={'uc-job-' + j.id} className="uc-row" data-ready={!!j.result}>
                  <div className="uc-summary">
                    <FileMark type={j.from} />
                    <div className="uc-name">
                      <strong title={j.file.name}>{j.file.name}</strong>
                      <small>
                        {j.from?.toUpperCase() || 'Unavailable'} · {size(j.file.size)}
                        {j.details?.dimensions && (
                          <span className="uc-dimensions">{j.details.dimensions}</span>
                        )}
                      </small>
                    </div>
                    {j.from && (
                      <>
                        <ArrowRight className="uc-arrow" size={17} />
                        <button
                          className="uc-select"
                          disabled={busy}
                          aria-haspopup="dialog"
                          aria-label={'Output for ' + j.file.name}
                          onClick={() => pickTo(j)}
                        >
                          {j.to?.toUpperCase() || 'Choose'}
                          <ChevronDown size={16} />
                        </button>
                      </>
                    )}
                    {j.queued && (
                      <button
                        className="uc-icon"
                        aria-label={'Cancel ' + j.file.name}
                        title="Cancel this file"
                        onClick={() => stop(j.id)}
                      >
                        <X size={18} />
                      </button>
                    )}
                    {!j.queued && (
                      <button
                        aria-label={'Remove ' + j.file.name}
                        disabled={busy}
                        className="uc-icon"
                        onClick={() => {
                          setJobs((old) => old.filter((row) => row.id !== j.id));
                          setStatus('');
                        }}
                      >
                        <X size={18} />
                      </button>
                    )}
                  </div>
                  {j.from && !j.to && (
                    <Suggestions
                      from={j.from}
                      choices={destinations(j.from)}
                      busy={busy}
                      choose={(target) => update(j.id, retarget(j, target))}
                      more={() => pickTo(j)}
                    />
                  )}
                  {j.from === 'pdf' && !j.result && j.file.size <= REGION_TABLE_MAX_BYTES && (
                    <div className="uc-table-review">
                      <div>
                        <strong>Need an Excel table?</strong>
                        <p>Choose a table area and check the rows before exporting. Scanned pages need OCR first.</p>
                      </div>
                      <button
                        type="button"
                        className="uc-link"
                        disabled={busy}
                        aria-label={'Review ' + j.file.name + ' for Excel'}
                        onClick={() =>
                          void openConverterFile(j.file, '/utilities/pdf-table-region-review', setStatus, 'application/pdf')
                        }
                      >
                        <Table2 size={17} aria-hidden="true" />
                        Review for Excel
                        <ExternalLink size={14} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                  {(j.from === 'xlsx' || j.from === 'xls' || j.from === 'csv') &&
                    !j.result && j.file.size <= SPREADSHEET_PRINT_MAX_BYTES && (
                    <div className="uc-table-review">
                      <div>
                        <strong>Need a printable PDF?</strong>
                        <p>Pick sheets and print searchable tables. Original styles and charts aren’t kept.</p>
                      </div>
                      <button
                        type="button"
                        className="uc-link"
                        disabled={busy}
                        aria-label={'Open ' + j.file.name + ' for spreadsheet printing'}
                        onClick={() => {
                          const ext = j.from;
                          if (ext !== 'xlsx' && ext !== 'xls' && ext !== 'csv') return;
                          const name = j.file.name.toLowerCase().endsWith('.' + ext)
                            ? j.file.name
                            : (j.file.name.replace(/\.[^.]+$/, '') || 'spreadsheet') + '.' + ext;
                          const file = new File([j.file], name, {
                            type: formats[ext][2],
                            lastModified: j.file.lastModified,
                          });
                          void openConverterFile(file, '/tools/spreadsheet-to-pdf', setStatus);
                        }}
                      >
                        <Printer size={17} aria-hidden="true" />
                        Print as PDF
                        <ExternalLink size={14} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                  {j.notice && <p>{j.notice}</p>}
                  {j.from && j.to && !j.result && (
                    <>
                      <p>{explanation(j.from, j.to, j.options)}</p>
                      {j.from !== 'pptx' && (
                        <fieldset disabled={busy}>
                          <legend>
                            <SlidersHorizontal size={14} />
                            Settings
                          </legend>
                          {transcodes(j.to) && (
                            <ClipControls
                              file={j.file}
                              from={j.from}
                              to={j.to}
                              options={j.options}
                              change={(changes) =>
                                update(j.id, { options: { ...j.options, ...changes }, error: undefined })
                              }
                            />
                          )}
                          <SettingsPanel
                            track={j.details?.track}
                            header={j.details?.header}
                            from={j.from}
                            to={j.to}
                            options={j.options}
                            change={(changes) =>
                              update(j.id, { options: { ...j.options, ...changes }, error: undefined })
                            }
                          />
                        </fieldset>
                      )}
                    </>
                  )}
                  {j.error && (
                    <p role="alert" className="uc-error">
                      <CircleAlert size={16} />
                      {j.error}
                    </p>
                  )}
                  {j.queued && (
                    <p role="status">
                      {j.progress === undefined
                        ? 'Waiting in queue…'
                        : j.progress >= 99
                          ? 'Checking output…'
                          : j.progress === 0 && j.from && j.to && usesImageCodec(j.from, j.to)
                            ? 'Loading the image engine…'
                            : 'Converting…'}
                      {j.progress !== undefined && (
                        <progress
                          aria-label="Conversion progress"
                          value={j.progress || undefined}
                          max={100}
                        />
                      )}
                    </p>
                  )}
                  {j.from === 'pptx' && j.error && (
                    <Link className="uc-link" href="/utilities/pptx-text-to-pdf" target="_blank" rel="noopener noreferrer" prefetch={false}>
                      Try text-only PowerPoint to PDF <ExternalLink size={14} aria-hidden="true" />
                    </Link>
                  )}
                  {j.cancelled && <p role="status">Cancelled. Your original is still here.</p>}
                  {j.from && j.to && (j.error || j.cancelled) && (
                    <button disabled={busy} className="uc-link" onClick={() => run([j])}>
                      <RotateCcw size={15} />
                      Retry this file
                    </button>
                  )}
                  {j.previous && (
                    <button
                      className="uc-link"
                      disabled={busy}
                      onClick={() =>
                        update(j.id, {
                          ...j.previous,
                          previous: undefined,
                          cancelled: false,
                          error: undefined,
                        })
                      }
                    >
                      Restore previous result
                    </button>
                  )}
                  {j.result && j.to && (
                    <>
                      <div className="uc-finish">
                        <p role="status" className="uc-done">
                          <Check size={17} />
                          Ready · {j.result.name.split('.').pop()?.toUpperCase()} · {size(j.result.blob.size)}{' '}
                          {j.result.note && ' · ' + j.result.note}
                        </p>
                        <button
                          className="uc-download"
                          disabled={busy}
                          aria-label={'Download ' + j.result.name}
                          onClick={() => save(j.result)}
                        >
                          <Download size={17} />
                          Download
                        </button>
                      </div>
                      {jobs.length === 1 ? (
                        <Preview result={j.result} format={j.to} />
                      ) : (
                        <BatchPreview result={j.result} format={j.to} />
                      )}
                      <NextTools
                        format={j.to}
                        result={j.result}
                        busy={busy}
                        again={() => update(j.id, reconfigure(j))}
                        chain={(file) => add([file], false, true)}
                        notify={setStatus}
                      />
                    </>
                  )}
                </article>
              ))}
              <div className="uc-actions">
                {busy ? (
                  <>
                    <span role="status">
                      <LoaderCircle size={17} className="uc-spin" />
                      {action}
                    </span>
                    {action === 'Converting…' && (
                      <button className="uc-select" onClick={() => task.current?.abort()}>
                        Cancel all
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    {configured.length < pending.length && (
                      <span>
                        {pending.some(needsConsent)
                          ? 'Confirm first image export in Settings.'
                          : configured.length
                            ? 'Files without an output will wait.'
                            : 'Choose an output to continue.'}
                      </span>
                    )}
                    {ready.length > 1 && (
                      <button className={pending.length ? 'uc-select' : 'uc-primary'} onClick={() => save()}>
                        <Download size={18} />
                        Download ready ZIP
                      </button>
                    )}
                    {!!pending.length && (
                      <button
                        className="uc-primary"
                        disabled={!configured.length}
                        onClick={() => run(configured)}
                      >
                        {pending.length > 1 && configured.length
                          ? 'Convert ' + configured.length + (configured.length === 1 ? ' file' : ' files')
                          : to
                            ? 'Convert to ' + to.toUpperCase()
                            : 'Convert'}
                        <ArrowRight size={19} />
                      </button>
                    )}
                    {!pending.length && (
                      <button className="uc-select" onClick={clear}>
                        Start over
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
          {status && (
            <p className="uc-status" role="status">
              {status}
            </p>
          )}
        </section>
        <div className="uc-trust">
          <ShieldCheck size={16} />
          No uploads <i /> Originals kept <i /> Up to 12 files
        </div>
        {!loaded && (
          <section className="uc-quick" aria-label="Quick conversions">
            <div className="uc-bar">
              <h2>Popular conversions</h2>
              <button className="uc-link" disabled={busy} onClick={pickFrom}>
                Browse formats <ListFilter size={17} />
              </button>
            </div>
            <div className="uc-tiles">
              {presets
                .filter(([a, b]) => destinations(a).includes(b))
                .map(([a, b]) => (
                  <button
                    key={a}
                    disabled={busy}
                    aria-label={a.toUpperCase() + ' to ' + b.toUpperCase()}
                    aria-pressed={a === from && b === to}
                    onClick={() => preset(a, b)}
                    onPointerMove={(e) => {
                      const box = e.currentTarget.getBoundingClientRect();
                      e.currentTarget.style.setProperty('--mx', String(((e.clientX - box.left) / box.width - 0.5) * 2));
                      e.currentTarget.style.setProperty('--my', String(((e.clientY - box.top) / box.height - 0.5) * 2));
                    }}
                    onPointerLeave={(e) => {
                      e.currentTarget.style.removeProperty('--mx');
                      e.currentTarget.style.removeProperty('--my');
                    }}
                  >
                    <ArtPair from={a} to={b} />
                    <span className="uc-tile-title">
                      {a.toUpperCase()} to {b.toUpperCase()}
                    </span>
                    <span className="uc-tile-desc">{presetBlurb[a + '-' + b] ?? formats[b][1]}</span>
                  </button>
                ))}
            </div>
          </section>
        )}
        {!webp && <p className="uc-status">This browser can’t save WebP. Choose another output format.</p>}
        <Explorer
          count={routeCount}
          expanded={jobs.length > valid.length}
          available={destinations}
          active={from}
          busy={busy || !!(loaded && !pending.length)}
          pending={pending.map((j) => j.from!)}
          select={preset}
        />
      </div>
      {drag && (
        <div className="uc-drag">
          <CloudUpload size={52} />
          Drop to add files
        </div>
      )}
      {menu && <FormatPicker menu={menu} close={() => setMenu(undefined)} />}
    </main>
  );
}
