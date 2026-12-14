'use client';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import Link from '@/components/browser-link';
import {Upload, Plus, Play, Loader2, Search, Download, Check, FileText, X} from './icons';
import './universal-automation.css';
import {downloadLocal} from '@/lib/download-local';
import {kindOf, runPipeline, ruleHolds, type Input, type Node, type Step, type PipelineIssue} from './engine';
import {OPERATIONS, DEFAULT_NODES, step as makeStep, uid} from './ops';
import {StepCard, BranchCard} from './parts';

const mb = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / (1024 * 1024)).toFixed(1)} MB`);

export function UniversalAutomation() {
  const [files, setFiles] = useState<Input[]>([]);
  const [nodes, setNodes] = useState<Node[]>(DEFAULT_NODES);
  const [over, setOver] = useState(false);
  const [libOpen, setLibOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{name: string; bytes: Uint8Array | null; count: number; issues: PipelineIssue[]; total: number} | null>(null);
  const [outputName, setOutputName] = useState('pdf-studio-automation.pdf');
  const [toast, setToast] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const output = useRef<HTMLElement>(null);
  useEffect(() => {
    if (result && window.matchMedia('(max-width: 900px)').matches) {
      output.current?.focus({preventScroll: true});
      output.current?.scrollIntoView({block: 'end'});
    }
  }, [result]);

  const addFiles = useCallback(async (list: FileList | null) => {
    if (!list?.length) return;
    const remaining = Math.max(0, 24 - files.length);
    if (!remaining) { setToast('This batch already has 24 files.'); return; }
    const next: Input[] = [];
    const rejected: string[] = [];
    for (const file of Array.from(list)) {
      const kind = kindOf(file.name);
      if (!kind || !file.size || file.size > 32 * 1024 * 1024) { rejected.push(file.name); continue; }
      let pages: number | undefined;
      if (kind === 'pdf') {
        try {
          const {PDFDocument} = await import('pdf-lib');
          const doc = await PDFDocument.load(new Uint8Array(await file.arrayBuffer()), {});
          pages = doc.getPageCount();
        } catch { pages = undefined; }
      }
      next.push({id: uid('f'), name: file.name, kind, bytes: file.size, pages, file});
    }
    setFiles(f => [...f, ...next].slice(0,24));
    if (next.length > remaining) setToast('Only the first 24 supported files were added.');
    else if (rejected.length) setToast('Not added: ' + rejected.join(', ') + '. Use PDF, JPG, PNG, WebP or TXT files up to 32 MB each.');
  }, [files.length]);

  const steps = useMemo(() => nodes.filter((n): n is Step => n.type === 'op'), [nodes]);
  const branches = nodes.filter(n => n.type === 'branch');
  const ruleCount = steps.filter(s => s.rule).length;

  const patchStep = (id: string, patch: Partial<Step>) =>
    setNodes(list => list.map(n => (n.id === id && n.type === 'op' ? {...n, ...patch} : n)));

  const addOp = (op: string) => {
    const def = OPERATIONS.find(o => o.op === op);
    if (!def) return;
    setNodes(list => {
      const next = [...list];
      next.push(makeStep(def.op));
      return next;
    });
    setLibOpen(false);
    setQuery('');
  };

  const run = async () => {
    if (!files.length || busy) return;
    setBusy(true); setResult(null); setToast('');
    try {
      const out = await runPipeline(files, nodes);
      const stem = outputName.trim().replace(/\.pdf$/i, '').replace(/[^\p{L}\p{N} _.-]/gu, '_').replace(/^\.+|\.+$/g, '');
      setResult({...out, total: files.length, name: (stem || 'pdf-studio-automation') + '.pdf'});
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'The run stopped');
    } finally {
      setBusy(false);

    }
  };

  const skippedByRule = files.filter(f => steps.some(s => s.enabled && s.rule && !ruleHolds(s.rule, f))).length;
  const filtered = OPERATIONS.filter(o => o.label.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="ua">
      <header className="ua-top">
        <span className="ua-wordmark">pdf studio</span>
        <span className="dot" />
        <span className="tag">Universal Automation</span>
        <span className="spacer" />
        <Link className="back" href="/tools/pdf-workflows">Straight sequences? PDF Workflow Automation →</Link>
      </header>

      <div className="ua-wrap">
        <section className="ua-hero">
          <span className="ua-eyebrow"><i /> One job, one run</span>
          <h1>A mixed batch in, <em>one result</em> out.</h1>
          <p className="lede">PDFs, photos and text files share one pipeline. Split the batch, run different steps on each part, and merge it back. Rules decide which file gets which treatment.</p>
          <span className="ua-fact"><span className="pulse" /><b>Runs only when you press Run.</b> In this tab; the pipeline is not saved automatically.</span>
        </section>

        <div className="ua-grid">
          <div className="ua-main">
            <section className="ua-card">
              <div className="ua-card-head">
                <h2>Files</h2>
                <span className="count">{files.length ? `${files.length} in this run` : 'nothing yet'}</span>
                <div className="right">
                  {files.length ? <button type="button" className="ua-rule" onClick={() => setFiles([])}><X size={11} /> clear</button> : null}
                </div>
              </div>
              {!files.length ? (
                <div
                  className={`ua-drop ${over ? 'over' : ''}`}
                  onDragOver={e => {e.preventDefault(); setOver(true);}}
                  onDragLeave={() => setOver(false)}
                  onDrop={e => {e.preventDefault(); setOver(false); void addFiles(e.dataTransfer.files);}}
                >
                  <span className="glyph"><Upload size={20} /></span>
                  <div>
                    <h3>Drop a batch here</h3>
                    <p>PDF, JPG, PNG, WebP or TXT. Up to 24 files, 32 MB each.</p>
                  </div>
                  <button type="button" className="pick" onClick={() => input.current?.click()}>Choose files</button>
                </div>
              ) : (
                <div className="ua-files">
                  {files.map(f => (
                    <div className="ua-file" key={f.id}>
                      <span className={`k ${f.kind}`}>{f.kind === 'image' ? 'IMG' : f.kind.toUpperCase()}</span>
                      <span className="n">{f.name}</span>
                      <span className="m">{mb(f.bytes)}{f.pages ? ` · ${f.pages} ${f.pages === 1 ? 'page' : 'pages'}` : ''}</span>
                      <button type="button" className="x" onClick={() => setFiles(list => list.filter(x => x.id !== f.id))} aria-label="Remove"><X size={13} /></button>
                    </div>
                  ))}
                  <button type="button" className="ua-add" style={{marginTop: 10}} onClick={() => input.current?.click()}>
                    <Plus size={14} /> Add more files
                  </button>
                </div>
              )}
              <input ref={input} type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.webp,.txt" hidden onChange={e => {void addFiles(e.target.files); e.currentTarget.value = '';}} />
            </section>

            <section className="ua-card">
              <div className="ua-card-head">
                <h2>Pipeline</h2>
                <span className="count">{nodes.length} steps · {branches.length} branch · {ruleCount} rule</span>
                <div className="right"><span className="ua-note">This tab only</span></div>
              </div>
              <div className="ua-seq">
                <div className="ua-rail">
                  {nodes.map((n, i) =>
                    n.type === 'branch' ? (
                      <BranchCard
                        key={n.id}
                        node={n}
                        index={i}
                        onRemove={() => setNodes(list => list.filter(x => x.id !== n.id))}
                        onAddStep={(laneId, op) => setNodes(list => list.map(x => x.id === n.id && x.type === 'branch'
                          ? {...x, lanes: x.lanes.map(l => l.id === laneId ? {...l, steps: [...l.steps, makeStep(op)]} : l)}
                          : x))}
                        onToggleLaneStep={(laneId, stepId) => setNodes(list => list.map(x => x.id === n.id && x.type === 'branch'
                          ? {...x, lanes: x.lanes.map(l => l.id === laneId ? {...l, steps: l.steps.map(s => s.id === stepId ? {...s, enabled: !s.enabled} : s)} : l)}
                          : x))}
                      />
                    ) : (
                      <StepCard
                        key={n.id}
                        step={n}
                        index={i}
                        editing={editing === n.id}
                        onToggle={() => patchStep(n.id, {enabled: !n.enabled})}
                        onRemove={() => setNodes(list => list.filter(x => x.id !== n.id))}
                        onEditRule={() => setEditing(editing === n.id ? '' : n.id)}
                        onSaveRule={r => { patchStep(n.id, {rule: r}); setEditing(''); }}
                        onCloseRule={() => setEditing('')}
                      />
                    )
                  )}
                </div>

                {libOpen ? (
                  <div className="ua-lib">
                    <div className="search">
                      <Search size={14} />
                      <input autoFocus placeholder="Search operations" value={query} onChange={e => setQuery(e.target.value)} />
                      <button type="button" onClick={() => setLibOpen(false)} aria-label="Close"><X size={13} /></button>
                    </div>
                    <div className="groups">
                      {(['Pages', 'Convert', 'Clean up'] as const).map(g => {
                        const items = filtered.filter(o => o.group === g);
                        if (!items.length) return null;
                        return (
                          <div className="g" key={g}>
                            <h6>{g}</h6>
                            {items.map(o => (
                              <button type="button" key={o.op} onClick={() => addOp(o.op)}>
                                <span className="ic"><FileText size={12} /></span> {o.label}
                              </button>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <button type="button" className="ua-add" style={{marginTop: 14}} onClick={() => setLibOpen(true)}>
                    <Plus size={14} /> Add a step
                  </button>
                )}
              </div>
            </section>
          </div>

          <aside className="ua-run">
            <div className="ua-card inner">
              <h2>This run</h2>
              <div className="stats">
                <div className="stat">Files <b>{files.length}</b></div>
                <div className="stat">Branches <b>{branches.length}</b></div>
                <div className="stat">Rules <b>{ruleCount}</b></div>
                {skippedByRule ? <div className="stat">Passed over by a rule <b>{skippedByRule}</b></div> : null}
              </div>
              <div className="out">
                <label htmlFor="ua-output-name">Output name</label>
                <input id="ua-output-name" value={outputName} onChange={e => setOutputName(e.target.value)} maxLength={96} />
              </div>
              <button type="button" className="ua-go" disabled={!files.length || busy} onClick={run}>
                {busy ? <Loader2 size={16} className="ua-spin" /> : <Play size={15} />} {busy ? 'Running' : 'Run pipeline'}
              </button>
              {result ? (
                <section ref={output} tabIndex={-1} aria-label="Last run" aria-live="polite" style={{marginTop: 14}}>
                  <div className="ua-result">
                    <span className="ic"><Check size={15} /></span>
                    <div>
                      <h4>{result.count ? result.name : 'No PDF created'}</h4>
                      <p>{result.count} of {result.total} files included</p>
                    </div>
                    {result.bytes && <button type="button" onClick={() => {
                      const bytes = result.bytes;
                      if (bytes) void downloadLocal(new Blob([bytes.slice().buffer], {type: 'application/pdf'}), result.name).catch(() => setToast('Could not download this PDF.'));
                    }}><Download size={13} /> PDF</button>}
                  </div>
                  {result.issues.length ? <ul aria-label="Excluded files">
                    {result.issues.map(issue => <li key={issue.id}>{issue.name}: {issue.reason}</li>)}
                  </ul> : null}
                </section>
              ) : null}
              <p className="note">Nothing is uploaded. The run happens in this tab, on these files only.</p>
            </div>
          </aside>
        </div>
      </div>

      <div className="ua-mbar">
        <div className="who">
          <b>{files.length} files → 1 result</b>
          <span>{branches.length} branch · {ruleCount} rule</span>
        </div>
        <button type="button" className="ua-go" disabled={!files.length || busy} onClick={run}>
          {busy ? <Loader2 size={15} className="ua-spin" /> : <Play size={14} />} Run
        </button>
      </div>
      {toast ? <div className="ua-toast" role="status">{toast} <button type="button" aria-label="Dismiss notice" onClick={() => setToast('')}>×</button></div> : null}
    </div>
  );
}
