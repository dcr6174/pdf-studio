'use client';
import Link from 'next/link';
import { utilityHref } from '@/lib/utility-groups';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Check,
  ChevronRight,
  Clipboard,
  Download,
  FileCode2,
  Play,
  ShieldCheck,
  Square,
  Trash2,
} from 'lucide-react';
import { workshopTools, type WorkshopRequest, type WorkshopResult } from '@/lib/workshop-catalog';
import workerURL from '@/lib/workshop.worker.ts?worker&url';
import { downloadLocal } from '@/lib/download-local';
import './workshop.css';

const examples: Record<string, string> = {
  JSON: '{\n  "id": 42,\n  "name": "Mira",\n  "active": true,\n  "tags": ["design", "code"],\n  "profile": { "city": "Hyderabad" }\n}',
  YAML: 'team: Studio\nmembers:\n  - name: Mira\n    active: true\n  - name: Noor\n    active: false',
  XML: '<album year="2026">\n  <track>Rain</track>\n  <track>Sunrise</track>\n</album>',
  HTML: '<section class="welcome">\n  <label for="email">Email</label>\n  <input id="email" required style="margin-top: 8px" />\n</section>',
  SQL: 'select name, count(*) as orders from customers join orders on customers.id = orders.customer_id where active = 1 group by name order by orders desc;',
  Text: 'Invoice INV-1024 paid.\nInvoice INV-3035 pending.',
  Count: '3',
};
function highlights(source: string, ranges: [number, number][]) {
  const pieces: ReactNode[] = [];
  let start = 0;
  for (const [a, b] of ranges) {
    pieces.push(source.slice(start, a), <mark key={a}>{a === b ? '▏' : source.slice(a, b)}</mark>);
    start = b;
  }
  pieces.push(source.slice(start));
  return pieces;
}

export function Workshop({ slug }: { slug: string }) {
  const tool = workshopTools.find((t) => t.slug === slug)!;
  const [source, setSource] = useState('');
  const [result, setResult] = useState<WorkshopResult>();
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [pattern, setPattern] = useState('INV-(\\d+)');
  const [flags, setFlags] = useState('g');
  const [dialect, setDialect] = useState('sql');
  const [unit, setUnit] = useState('paragraphs');
  const [inserts, setInserts] = useState(false);
  const worker = useRef<Worker | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const input = useRef<HTMLTextAreaElement>(null);
  const gutter = useRef<HTMLPreElement>(null);
  const resultBox = useRef<HTMLElement>(null);
  function stop() {
    window.clearTimeout(timer.current);
    worker.current?.terminate();
    worker.current = null;
  }
  useEffect(() => () => stop(), []);
  function reset() {
    stop();
    setBusy(false);
    setError('');
    setStatus('');
    setResult(undefined);
  }
  function replace(text: string) {
    reset();
    setSource(text);
    input.current?.focus();
  }
  function run() {
    reset();
    if (!source.trim()) {
      setError('Enter a value or load an example.');
      input.current?.focus();
      return;
    }
    const request: WorkshopRequest = { slug: tool.slug, source, pattern, flags, dialect, unit, inserts };
    const fail = (message: string) => {
      stop();
      setBusy(false);
      setError(message);
    };
    try {
      const w = new Worker(new URL(workerURL, window.location.origin), { type: 'module' });
      worker.current = w;
      setBusy(true);
      timer.current = window.setTimeout(
        () => fail('Time limit reached. Simplify the input and try again.'),
        tool.slug === 'regex-tester' ? 3500 : 12000,
      );
      w.onerror = () => fail('The local processor failed to start. Reload and try again.');
      w.onmessage = ({ data }: MessageEvent<WorkshopResult & { error?: string }>) => {
        if (worker.current !== w) return;
        if (data.error) return fail(data.error);
        stop();
        setBusy(false);
        setResult(data);
        setStatus(data.ranges ? data.ranges.length + ' matches found' : 'Output ready');
        if (window.innerWidth < 760) resultBox.current?.scrollIntoView({ block: 'nearest' });
      };
      w.postMessage(request);
    } catch {
      fail('Workers are unavailable. Use an updated browser.');
    }
  }
  async function save(copy: boolean) {
    if (!result) return;
    try {
      if (copy) {
        await navigator.clipboard.writeText(result.output);
        setStatus('Copied to clipboard.');
      } else
        setStatus(
          await downloadLocal(
            new Blob([result.output], { type: 'text/plain;charset=utf-8' }),
            'pdf-studio-' + slug + '.' + tool.extension,
          ),
        );
    } catch {
      setError(
        copy
          ? 'Clipboard access failed. Select the result and copy it manually.'
          : 'Could not start the download. Try copying the result.',
      );
    }
  }
  const numbered = tool.input !== 'Count';
  return (
    <section className="workshop">
      <nav aria-label="Breadcrumb">
        <Link href="/utilities">Utilities</Link>
        <ChevronRight size={14} />
        {tool.category}
      </nav>
      <header>
        <div>
          <h1>{tool.title}</h1>
          <p>{tool.description}</p>
        </div>
        <span>
          <ShieldCheck size={17} />
          Processed on this device
        </span>
      </header>
      <div className="wk-frame">
        <div className="wk-tools">
          <label>
            Tool
            <select
              aria-label="Tool"
              value={slug}
              onChange={(e) => {
                stop();
                window.location.assign(utilityHref('/utilities/' + e.target.value));
              }}
            >
              {workshopTools.map((t) => (
                <option value={t.slug} key={t.slug}>
                  {t.title}
                </option>
              ))}
            </select>
          </label>
          {tool.input === 'SQL' && (
            <label>
              Dialect
              <select
                value={dialect}
                onChange={(e) => {
                  reset();
                  setDialect(e.target.value);
                }}
              >
                {['sql', 'mysql', 'postgresql', 'sqlite'].map((d) => (
                  <option key={d} value={d}>
                    {d.toUpperCase()}
                  </option>
                ))}
              </select>
            </label>
          )}
          {tool.input === 'Count' && (
            <label>
              Units
              <select
                value={unit}
                onChange={(e) => {
                  reset();
                  setUnit(e.target.value);
                }}
              >
                <option value="words">Words</option>
                <option value="sentences">Sentences</option>
                <option value="paragraphs">Paragraphs</option>
              </select>
            </label>
          )}
          {tool.slug === 'json-to-mysql' && (
            <label>
              <input
                type="checkbox"
                checked={inserts}
                onChange={(e) => {
                  reset();
                  setInserts(e.target.checked);
                }}
              />{' '}
              Include INSERT statements
            </label>
          )}
          {tool.slug === 'regex-tester' && (
            <>
              <label>
                Pattern
                <input
                  value={pattern}
                  onChange={(e) => {
                    reset();
                    setPattern(e.target.value);
                  }}
                />
              </label>
              <label>
                Flags
                <input
                  className="wk-flags"
                  value={flags}
                  onChange={(e) => {
                    reset();
                    setFlags(e.target.value);
                  }}
                />
              </label>
            </>
          )}
        </div>
        <div className="wk-panels">
          <section>
            <div className="wk-bar">
              <strong>{tool.input} input</strong>
              <button onClick={() => replace(examples[tool.input])}>Example</button>
              <button aria-label="Clear" onClick={() => replace('')}>
                <Trash2 size={17} />
              </button>
            </div>
            <div className="wk-editor">
              {numbered ? (
                <>
                  <pre aria-hidden="true" ref={gutter}>
                    {Array.from({ length: Math.min(10000, source.split('\n').length) }, (_, i) => i + 1).join(
                      '\n',
                    )}
                  </pre>
                  <textarea
                    ref={input}
                    aria-label={tool.input + ' input'}
                    spellCheck={false}
                    wrap="off"
                    value={source}
                    onScroll={(e) => {
                      if (gutter.current) gutter.current.scrollTop = e.currentTarget.scrollTop;
                    }}
                    onChange={(e) => {
                      reset();
                      setSource(e.target.value);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                        e.preventDefault();
                        run();
                      }
                    }}
                    placeholder={'Paste ' + tool.input + ' or try the example'}
                  />
                </>
              ) : (
                <label>
                  Quantity
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={source}
                    onChange={(e) => {
                      reset();
                      setSource(e.target.value);
                    }}
                  />
                </label>
              )}
            </div>
            <div className="wk-foot">
              <span>{source.length.toLocaleString('en-US')} characters</span>
              <button
                className="wk-run"
                onClick={
                  busy
                    ? () => {
                        reset();
                        setStatus('Cancelled.');
                      }
                    : run
                }
              >
                {busy ? (
                  <>
                    <Square size={14} />
                    Cancel
                  </>
                ) : (
                  <>
                    <Play size={15} />
                    {tool.input === 'Text' ? 'Find matches' : tool.input === 'Count' ? 'Generate' : 'Run'}
                  </>
                )}
              </button>
            </div>
            {error && (
              <p className="wk-error" role="alert">
                {error}
              </p>
            )}
          </section>
          <section ref={resultBox} aria-label="Result">
            <div className="wk-bar">
              <strong>Result · .{tool.extension}</strong>
              <button disabled={!result} onClick={() => save(true)}>
                <Clipboard size={15} /> Copy
              </button>
              <button disabled={!result} aria-label="Download" onClick={() => save(false)}>
                <Download size={18} />
              </button>
            </div>
            {result ? (
              <pre className="wk-result" tabIndex={0}>
                {result.output}
              </pre>
            ) : (
              <div className="wk-empty">
                <FileCode2 size={32} />
                <strong>{busy ? 'Working on this device…' : 'Ready for input'}</strong>
                <span>{tool.note}</span>
              </div>
            )}
            <div className="wk-foot" role="status">
              {status && (
                <>
                  <Check size={16} />
                  {status}
                </>
              )}
            </div>
          </section>
        </div>
      </div>
      {result?.ranges && (
        <>
          <h2>Matched text</h2>
          <pre className="wk-result">{highlights(source, result.ranges)}</pre>
        </>
      )}
      {result && <p>{tool.note}</p>}
    </section>
  );
}
