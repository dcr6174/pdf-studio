'use client';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Download,
  FilePlus2,
  FileCheck2,
  X,
} from 'lucide-react';
import { loadFile, type Loaded } from '@/lib/pdf-client';
import { validateSelection, validatePages } from '@/lib/input-validation';
import type { ToolKey, Translation } from '@/lib/merge-guide/routes';
import type { Book } from '@/lib/reading/model';
import { pickerFormats } from '@/lib/reading/formats';
import { optionsFor, runJob, issue, type Product, type Labels, type Stamp, type Patch } from './operations';
import { Reader } from './reader';
import { Preview } from './preview';

function size(bytes: number) {
  return bytes > 999999 ? (bytes / 1e6).toFixed(2) + ' MB' : Math.ceil(bytes / 1000) + ' KB';
}
function Save({ result, t }: { result: Product; t: Labels }) {
  const link = useRef<HTMLAnchorElement>(null),
    textLink = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(result.blob);
    link.current!.href = url;
    const txt = result.transcript
      ? URL.createObjectURL(new Blob([result.transcript], { type: 'text/plain;charset=utf-8' }))
      : null;
    if (txt && textLink.current) textLink.current.href = txt;
    return () => {
      URL.revokeObjectURL(url);
      if (txt) URL.revokeObjectURL(txt);
    };
  }, [result]);
  return (
    <div className="lt-result">
      <FileCheck2 size={38} />
      <h2 role="status">{t.ready}</h2>
      <p>
        {result.name} · {size(result.blob.size)}
      </p>
      <p>{result.note ?? (result.target && !result.target.met ? t.target : result.keptOriginal ? t.same : t.check)}</p>
      <a className="lt-primary" ref={link} download={result.name}>
        <Download size={18} />
        {t.download}
      </a>
      {result.transcript && (
        <>
          <a ref={textLink} download={result.name.replace(/\.pdf$/i, '.txt')}>
            {t.download} · TXT
          </a>
          <pre>{result.transcript}</pre>
        </>
      )}
    </div>
  );
}
export function Workspace({
  id,
  t,
  action,
  lang,
}: {
  id: ToolKey;
  t: Labels;
  action: string;
  lang: Translation;
}) {
  const [files, setFiles] = useState<Loaded[]>([]),
    [o, update] = useState(() => optionsFor(id));
  const [page, setPage] = useState(0),
    [failed, setFailed] = useState(''),
    [notice, warn] = useState(''),
    [busy, setBusy] = useState(''),
    [progress, report] = useState(0);
  const [result, setResult] = useState<Product | null>(null),
    [book, open] = useState<Book | null>(null);
  const [stamp, sign] = useState<Stamp | null>(null),
    [patch, edit] = useState<Patch | null>(null);
  const [prompt, ask] = useState<{ retry: boolean; accept: (s: string) => void } | null>(null);
  const input = useRef<HTMLInputElement>(null),
    current = useRef<AbortController | null>(null);
  const multiple = id === 'merge' || id === 'images';
  const accept =
    id === 'reader'
      ? pickerFormats
      : id === 'images'
        ? '.jpg,.jpeg,.png,.webp'
        : id === 'docx'
          ? '.docx'
          : '.pdf';
  const total = files.reduce((n, f) => n + f.pages, 0);
  const file = files[0];
  const languages = [
    ['eng', 'English'],
    ['hin', 'हिन्दी'],
    ['tel', 'తెలుగు'],
  ];
  useEffect(() => {
    document.documentElement.lang = lang;
    return () => {
      current.current?.abort();
      document.documentElement.lang = 'en';
    };
  }, [lang]);
  useEffect(() => () => book?.dispose(), [book]);
  useEffect(() => {
    if (!files.length && !book && !busy) return;
    const guard = (e: MouseEvent) => {
      const a = (e.target as Element)?.closest('a[href]:not([download])');
      if (a && !e.metaKey && !e.ctrlKey && !window.confirm(t.leave)) e.preventDefault();
    };
    document.addEventListener('click', guard, true);
    return () => document.removeEventListener('click', guard, true);
  }, [files, book, busy, t.leave]);
  function changePage(i: number) {
    setPage(i);
    edit(null);
    sign(null);
    setFailed('');
  }
  function reset() {
    current.current?.abort();
    current.current = null;
    ask(null);
    setBusy('');
    setResult(null);
    setFiles([]);
    open(null);
    changePage(0);
    update(optionsFor(id));
    warn('');
  }
  function arrange(i: number, j: number) {
    const next = files.slice();
    const [item] = next.splice(i, 1);
    if (j >= 0) next.splice(j, 0, item);
    if (!next.length) {
      reset();
      return;
    }
    setFiles(next);
    changePage(0);
  }
  async function perform(label: string, doWork: (signal: AbortSignal) => Promise<void>) {
    if (current.current) return;
    const controller = new AbortController();
    current.current = controller;
    setBusy(label);
    report(0);
    setFailed('');
    try {
      await doWork(controller.signal);
    } catch (e) {
      if (!controller.signal.aborted) setFailed(issue(e, t));
    } finally {
      if (current.current === controller) {
        current.current = null;
        setBusy('');
        ask(null);
      }
    }
  }
  function load(list: File[]) {
    if (!list.length || book || result) return;
    void perform(t.opening, async (signal) => {
      if (list.some((f) => !f.size) || (!multiple && list.length > 1)) throw Error(t.invalid);
      if (id === 'reader') {
        const { openBook } = await import('@/lib/reading/open');
        signal.throwIfAborted();
        const b = await openBook(
          list[0],
          signal,
          (retry, accept) => {
            if (!signal.aborted) ask({ retry, accept });
          },
          report,
        );
        if (signal.aborted) b.dispose();
        else open(b);
        return;
      }
      let large = '';
      try {
        large = validateSelection(
          list,
          accept,
          multiple,
          files.reduce((n, f) => n + f.size, 0),
        );
      } catch {
        throw Error(t.invalid);
      }
      warn(large ? t.large : '');
      const next = multiple ? files.slice() : [];
      for (const f of list) {
        signal.throwIfAborted();
        const loaded = await loadFile(f, id === 'unlock');
        if (!loaded.pages && id !== 'unlock' && id !== 'docx') throw Error(t.invalid);
        next.push(loaded);
        validatePages(next.reduce((n, item) => n + item.pages, 0));
      }
      signal.throwIfAborted();
      setFiles(next);
      changePage(0);
    });
  }
  function run() {
    void perform(t.busy, async (signal) => {
      const done = await runJob(
        id,
        files,
        o,
        page,
        patch,
        stamp,
        t,
        (n) => {
          if (!signal.aborted) report(n);
        },
        signal,
      );
      signal.throwIfAborted();
      setResult(done);
      update({ ...o, password: '', passwordConfirm: '' });
    });
  }
  function select(field: keyof typeof o, label: string, choices: string[][]) {
    return (
      <label>
        {label}
        <select
          name={field}
          value={String(o[field])}
          onChange={(e) => update({ ...o, [field]: e.target.value })}
        >
          {choices.map(([key, value]) => (
            <option key={key} value={key}>
              {value}
            </option>
          ))}
        </select>
      </label>
    );
  }
  const preview = ['sign', 'edit', 'rotate', 'remove', 'split', 'reader', 'images', 'merge', 'ocr'].includes(
    id,
  );
  let offset = page;
  const visible = files.find((f) => {
    if (offset < f.pages) return true;
    offset -= f.pages;
    return false;
  });
  return (
    <section className="lt-work" aria-label={action}>
      <input
        type="file"
        hidden
        ref={input}
        accept={accept}
        multiple={multiple}
        onChange={(e) => {
          load(Array.from(e.currentTarget.files ?? []));
          e.currentTarget.value = '';
        }}
      />
      {busy && (
        <div className="lt-busy" aria-live="polite">
          <p>{busy}</p>
          {prompt ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const pw = String(new FormData(e.currentTarget).get('pw') || '');
                prompt.accept(pw);
                ask(null);
              }}
            >
              <label>
                {prompt.retry ? t.wrong : t.password}
                <input name="pw" type="password" autoComplete="off" required />
              </label>
              <button>{t.next}</button>
            </form>
          ) : (
            <progress max={100} value={progress || undefined} />
          )}
          <button
            type="button"
            onClick={() => {
              current.current?.abort();
              ask(null);
            }}
          >
            {t.cancel}
          </button>
        </div>
      )}
      {result ? (
        <Save result={result} t={t} />
      ) : book ? (
        <Reader book={book} t={t} />
      ) : !file ? (
        <div
          className="lt-drop"
          hidden={!!busy}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            load(Array.from(e.dataTransfer.files));
          }}
        >
          <FilePlus2 size={42} strokeWidth={1.5} />
          <button className="lt-primary" onClick={() => input.current?.click()}>
            {t.choose}
          </button>
          <span>{t.drop}</span>
          <small>
            {id === 'reader'
              ? 'PDF · EPUB · DOCX · TXT · CBZ'
              : accept.replaceAll('.', '').replaceAll(',', ' · ').toUpperCase()}
          </small>
        </div>
      ) : (
        <fieldset disabled={!!busy} hidden={!!busy}>
          <div className="lt-files">
            {files.map((f, i) => (
              <div key={f.id}>
                <span>
                  <strong>{f.name}</strong>
                  <small>
                    {size(f.size)}
                    {f.pages > 0 ? ' · ' + f.pages + ' ' + t.pages : ''}
                  </small>
                </span>
                {multiple && (
                  <>
                    <button disabled={!i} aria-label={t.up + ' ' + f.name} onClick={() => arrange(i, i - 1)}>
                      <ArrowUp size={17} />
                    </button>
                    <button
                      disabled={i === files.length - 1}
                      aria-label={t.down + ' ' + f.name}
                      onClick={() => arrange(i, i + 1)}
                    >
                      <ArrowDown size={17} />
                    </button>
                  </>
                )}
                <button aria-label={t.remove + ' ' + f.name} onClick={() => arrange(i, -1)}>
                  <X size={17} />
                </button>
              </div>
            ))}
          </div>
          {multiple && <button onClick={() => input.current?.click()}>+ {t.add}</button>}
          <div className={'lt-options' + (preview ? ' lt-has-preview' : '')}>
            {preview && visible && (
              <div>
                <div className="lt-row">
                  <button aria-label={t.previous} disabled={!page} onClick={() => changePage(page - 1)}>
                    <ChevronLeft />
                  </button>
                  <label>
                    {t.page}
                    <input
                      aria-label={t.page}
                      type="number"
                      min={1}
                      max={total}
                      value={page + 1}
                      onChange={(e) => {
                        const n = e.target.valueAsNumber;
                        if (n >= 1 && Number.isInteger(n) && n <= total) changePage(n - 1);
                      }}
                    />
                  </label>
                  <span>/ {total}</span>
                  <button
                    aria-label={t.next}
                    disabled={page + 1 === total}
                    onClick={() => changePage(page + 1)}
                  >
                    <ChevronRight />
                  </button>
                </div>
                <Preview
                  key={visible.id + '-' + offset}
                  id={id}
                  t={t}
                  page={offset}
                  file={visible}
                  patch={patch}
                  setPatch={edit}
                  stamp={stamp}
                  setStamp={sign}
                />
              </div>
            )}
            <div className="lt-settings">
              {['split', 'remove', 'rotate', 'ocr'].includes(id) && (
                <label>
                  {t.range}
                  <input
                    name="range"
                    type="text"
                    value={o.range}
                    placeholder="1, 3-5"
                    maxLength={5000}
                    onChange={(e) => update({ ...o, range: e.target.value })}
                  />
                  {['rotate', 'ocr'].includes(id) && <small>{t.all}</small>}
                </label>
              )}
              {id === 'split' &&
                select('splitOutput', t.output, [
                  ['one', t.one],
                  ['separate', t.separate],
                ])}
              {id === 'rotate' &&
                select(
                  'angle',
                  t.angle,
                  ['90', '180', '270'].map((a) => [a, a + '°']),
                )}
              {id === 'compress' && (
                <>
                  {select('quality', t.quality, [
                    ['images', t.balanced + ' (Balanced)'],
                    ['compact', t.keep + ' (Keep quality)'],
                    ['image-small', t.small + ' (Smaller file)'],
                  ])}
                  <label>
                    {t.limit}
                    <input
                      name="compressTarget"
                      value={o.compressTarget ?? ''}
                      inputMode="numeric"
                      placeholder="200"
                      onChange={(e) => update({ ...o, compressTarget: e.target.value })}
                    />
                  </label>
                </>
              )}
              {id === 'jpg' &&
                select('quality', t.quality, [
                  ['1', '72 DPI'],
                  ['2', '144 DPI'],
                  ['3', '216 DPI'],
                  ['4', '288 DPI'],
                ])}
              {id === 'images' &&
                select('imagePaper', t.paper, [
                  ['original', t.original],
                  ['a4', 'A4'],
                  ['letter', 'Letter'],
                ])}
              {id === 'word' && (
                <>
                  {select('wordMode', t.output, [
                    ['editable', t.editable + ' (Editable document)'],
                    ['appearance', t.appearance + ' (Page appearance)'],
                  ])}
                  {o.wordMode !== 'appearance' &&
                    select('wordOCR', t.recognition, [
                      ['auto', t.auto + ' (Automatic)'],
                      ['off', t.off],
                    ])}
                </>
              )}
              {(id === 'ocr' || (id === 'word' && o.wordMode !== 'appearance' && o.wordOCR !== 'off')) &&
                select('wordLanguage', t.lang, languages)}
              {['protect', 'unlock'].includes(id) && (
                <label>
                  {t.password}
                  <input
                    type="password"
                    name="password"
                    autoComplete="off"
                    value={o.password}
                    onChange={(e) => update({ ...o, password: e.target.value })}
                  />
                </label>
              )}
              {id === 'protect' && (
                <label>
                  {t.confirm}
                  <input
                    name="confirm"
                    autoComplete="off"
                    type="password"
                    value={o.passwordConfirm}
                    onChange={(e) => update({ ...o, passwordConfirm: e.target.value })}
                  />
                </label>
              )}
              {['remove', 'merge', 'sign'].includes(id) && (
                <label className="lt-check">
                  <input
                    type="checkbox"
                    checked={!!o.flattenForm}
                    onChange={(e) => update({ ...o, flattenForm: e.target.checked })}
                  />
                  {t.readOnly}
                </label>
              )}
              {notice && <p>{notice}</p>}
              <button className="lt-primary" data-run={id} onClick={run}>
                {action}
              </button>
            </div>
          </div>
        </fieldset>
      )}
      {failed && (
        <p className="lt-error" role="alert">
          {failed}
        </p>
      )}
      {!busy && (file || book || result) && (
        <div className="lt-row">
          {result && <button onClick={() => setResult(null)}>{t.back}</button>}
          <button onClick={reset}>{t.reset}</button>
        </div>
      )}
    </section>
  );
}
