'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowRightLeft,
  ChevronDown,
  CloudUpload,
  Download,
  Plus,
  LockKeyhole,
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
  destinations,
  limits,
  matches,
  sources,
  targets,
  routeCount,
  explanation,
  type Format,
  type Source,
  type Settings,
  isSource,
} from '@/lib/convert/formats';
import { inspect } from '@/lib/convert/inspect';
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
};
const presets: [Source, Format][] = [
  ['pdf', 'docx'],
  ['jpg', 'pdf'],
  ['png', 'webp'],
  ['mp4', 'gif'],
  ['csv', 'xlsx'],
  ['mp3', 'wav'],
];
const size = (n: number) =>
  n < 1024 ? n + ' B' : n < 1048576 ? Math.ceil(n / 1024) + ' KB' : (n / 1048576).toFixed(1) + ' MB';
function retarget(job: Job, to?: Format): Job {
  return !job.from || job.to === to
    ? job
    : { ...job, to, error: undefined, result: undefined, progress: undefined, options: defaults };
}

export function Converter() {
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
  const busy = !!action;
  const valid = jobs.filter((j) => j.from);
  const pending = valid.filter((j) => !j.result);
  const ready = valid.flatMap((j) => (j.result ? [j.result] : []));
  const loaded = !!valid.length;
  const mixed = new Set(valid.map((j) => j.from)).size > 1;
  const from = loaded ? (mixed ? undefined : valid[0].from) : source;
  const to = loaded ? (valid.every((j) => j.to === valid[0].to) ? valid[0].to : undefined) : target;
  const choices = loaded
    ? targets.filter((f) => valid.every((j) => matches(j.from!, f)))
    : from
      ? destinations(from)
      : targets;
  const reversible = !loaded && !!from && !!to && matches(to, from);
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
      title: job
        ? 'Convert ' + job.from?.toUpperCase() + ' to'
        : loaded && valid.length > 1
          ? 'Convert all to'
          : 'Convert to',
      choices: job ? destinations(job.from!) : choices,
      active: job ? job.to : to,
      prompt: job || loaded ? undefined : 'Clear output format',
      choose: (f) => {
        if (!job) setTarget(f);
        setJobs((old) => old.map((j) => (!job || job.id === j.id ? retarget(j, f) : j)));
        setStatus('');
      },
    });
  }
  function preset(s: Source, t: Format) {
    if (loaded || busy) return;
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
    async (files: File[], sample = false) => {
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
            row.from = await inspect(file);
            if (source && row.from !== source)
              row.notice = 'Detected ' + row.from.toUpperCase() + ' instead of ' + source.toUpperCase() + '.';
            const outputs = destinations(row.from);
            row.to =
              to && outputs.includes(to) ? to : outputs.length === 1 || sample ? outputs[0] : undefined;
            if (to && !outputs.includes(to))
              row.notice =
                (row.notice ? row.notice + ' ' : '') + to.toUpperCase() + ' is unavailable for this file.';
          } catch (e) {
            row.error = e instanceof Error ? e.message : 'Unable to open this file.';
          }
          if (controller.signal.aborted) return;
          additions.push(row);
        }
        setJobs((old) => [...old, ...additions]);
      } finally {
        task.current = null;
        setAction('');
      }
    },
    [jobs.length, source, to],
  );

  useEffect(() => () => task.current?.abort(), []);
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

  async function run() {
    if (task.current) return;
    const controller = new AbortController();
    const { signal } = controller;
    task.current = controller;
    setStatus('');
    setAction('Converting…');
    try {
      const { convert } = await import('@/lib/convert/engine');
      for (const j of pending) {
        if (!j.from || !j.to || signal.aborted) break;
        update(j.id, { progress: 0, error: undefined });
        try {
          const result = await convert({
            file: j.file,
            from: j.from,
            to: j.to,
            options: j.options,
            signal,
            progress: (n) => update(j.id, { progress: n }),
          });
          signal.throwIfAborted();
          update(j.id, { result, progress: undefined });
        } catch (e) {
          update(j.id, {
            progress: undefined,
            error: signal.aborted
              ? undefined
              : e instanceof Error
                ? e.message
                : 'Conversion failed. Try another file.',
          });
        }
      }
    } catch {
      setStatus('Could not load the converter. Reload and try again.');
    } finally {
      if (signal.aborted) setStatus('Stopped. Finished files are still available.');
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
        result?.blob || (await (await import('@/lib/convert/engine')).zipResults(ready, controller.signal));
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
      <section className="uc-hero">
        <div className="uc-intro">
          <div className="uc-copy">
            <div className="uc-eyebrow">
              <LockKeyhole size={14} /> Private by design
            </div>
            <h1>
              Universal <span>Converter</span>
            </h1>
            <p>Choose your formats or drop a file to get started. Everything runs on your device.</p>
          </div>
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
              <ArrowRightLeft size={20} />
            </button>
            <button
              className="uc-format"
              aria-label="Choose output format"
              aria-haspopup="dialog"
              disabled={busy || !choices.length}
              onClick={() => pickTo()}
            >
              <FileMark type={to} />
              <span>
                <small>To</small>
                <strong>{to?.toUpperCase() || (!choices.length ? 'Per file' : 'Choose')}</strong>
              </span>
              {!!choices.length && <ChevronDown size={18} />}
            </button>
          </div>
        </div>
      </section>
      <div className="uc-body">
        <section className="uc-box" aria-label="File converter">
          {jobs.length === 0 ? (
            <div className="uc-drop">
              <div className="uc-cloud">
                <CloudUpload size={34} />
              </div>
              <h2>{from ? 'Drop ' + from.toUpperCase() + ' files here' : 'Drop files here'}</h2>
              <p>{from && to ? explanation(from, to) : 'Drag and drop, paste, or browse your device.'}</p>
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
                  {jobs.length} file{jobs.length > 1 ? 's' : ''}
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
                <article key={j.id} className="uc-row">
                  <div className="uc-summary">
                    <FileMark type={j.from} />
                    <div className="uc-name">
                      <strong title={j.file.name}>{j.file.name}</strong>
                      <small>
                        {j.from?.toUpperCase() || 'Unavailable'} · {size(j.file.size)}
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
                    {j.result && (
                      <button
                        className="uc-download"
                        disabled={busy}
                        aria-label={'Download ' + j.result.name}
                        onClick={() => save(j.result)}
                      >
                        <Download size={17} />
                        <span>Download</span>
                      </button>
                    )}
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
                  </div>
                  {j.notice && <p>{j.notice}</p>}
                  {j.from && j.to && !j.result && (
                    <>
                      <p>{explanation(j.from, j.to)}</p>
                      <fieldset disabled={busy}>
                        <SettingsPanel
                          from={j.from}
                          to={j.to}
                          options={j.options}
                          change={(changes) =>
                            update(j.id, { options: { ...j.options, ...changes }, error: undefined })
                          }
                        />
                      </fieldset>
                    </>
                  )}
                  {j.error && (
                    <p role="alert" className="uc-error">
                      <CircleAlert size={16} />
                      {j.error}
                    </p>
                  )}
                  {j.progress !== undefined && (
                    <progress aria-label="Conversion progress" value={j.progress || undefined} max={100} />
                  )}
                  {j.result && (
                    <p role="status" className="uc-done">
                      <Check size={16} />
                      Ready · {j.result.name.split('.').pop()?.toUpperCase()} · {size(j.result.blob.size)}{' '}
                      {j.result.note && ' · ' + j.result.note}
                    </p>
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
                        Cancel
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    {pending.some((j) => !j.to) && <span>Choose an output for each file.</span>}
                    {ready.length > 1 && (
                      <button className={pending.length ? 'uc-select' : 'uc-primary'} onClick={() => save()}>
                        <Download size={18} />
                        Download ZIP
                      </button>
                    )}
                    {!!pending.length && (
                      <button className="uc-primary" disabled={pending.some((j) => !j.to)} onClick={run}>
                        {pending.length > 1 ? 'Convert all' : 'Convert'}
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
          No uploads <i /> No sign-up <i /> Up to 12 files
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
              {presets.map(([a, b]) => (
                <button
                  key={a}
                  disabled={busy}
                  aria-label={a.toUpperCase() + ' to ' + b.toUpperCase()}
                  aria-pressed={a === from && b === to}
                  onClick={() => preset(a, b)}
                >
                  <FileMark type={a} />
                  {a.toUpperCase()} <ArrowRight size={15} /> {b.toUpperCase()}
                </button>
              ))}
            </div>
          </section>
        )}
        <details className="uc-catalog" open={jobs.length > valid.length || undefined}>
          <summary>
            All {routeCount} conversions and file limits <ChevronDown size={18} />
          </summary>
          <div>
            {sources.map((s) => (
              <div key={s}>
                <strong>
                  {s.toUpperCase()}
                  <small>{limits[s]} MiB</small>
                </strong>
                {destinations(s).map((t) => (
                  <button key={t} disabled={busy || loaded} onClick={() => preset(s, t)}>
                    {t.toUpperCase()}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </details>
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
