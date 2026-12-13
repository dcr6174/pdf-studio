'use client';
import {useCallback, useMemo, useRef, useState} from 'react';
import {Upload, Plus, Play, Loader2, Search, Download, Check, FileText, X, Settings2} from './icons';
import './universal-automation.css';
import {kindOf, runPipeline, ruleHolds, type Input, type Node, type Step} from './engine';
import {OPERATIONS, DEFAULT_NODES, step as makeStep, lane as makeLane, uid} from './ops';
import {StepCard, BranchCard, type NodeRun} from './parts';

const mb = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / (1024 * 1024)).toFixed(1)} MB`);

export function UniversalAutomation() {
  const [files, setFiles] = useState<Input[]>([]);
  const [nodes, setNodes] = useState<Node[]>(DEFAULT_NODES);
  const [over, setOver] = useState(false);
  const [libOpen, setLibOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState('');
  const [runs, setRuns] = useState<Record<string, NodeRun>>({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{name: string; url: string; count: number} | null>(null);
  const [stopBetween, setStopBetween] = useState(false);
  const [toast, setToast] = useState('');
  const input = useRef<HTMLInputElement>(null);

  const addFiles = useCallback(async (list: FileList | null) => {
    if (!list?.length) return;
    const next: Input[] = [];
    for (const file of Array.from(list)) {
      const kind = kindOf(file.name);
      let pages: number | undefined;
      if (kind === 'pdf') {
        try {
          const {PDFDocument} = await import('pdf-lib');
          const doc = await PDFDocument.load(new Uint8Array(await file.arrayBuffer()), {ignoreEncryption: true});
          pages = doc.getPageCount();
        } catch { pages = undefined; }
      }
      next.push({id: uid('f'), name: file.name, kind, bytes: file.size, pages, file});
    }
    setFiles(f => [...f, ...next]);
  }, []);

  const steps = useMemo(() => nodes.filter((n): n is Step => n.type === 'op'), [nodes]);
  const branches = nodes.filter(n => n.type === 'branch');
  const ruleCount = steps.filter(s => s.rule).length + 0;

  const patchStep = (id: string, patch: Partial<Step>) =>
    setNodes(list => list.map(n => (n.id === id && n.type === 'op' ? {...n, ...patch} : n)));

  const addOp = (op: string) => {
    const def = OPERATIONS.find(o => o.op === op);
    if (!def) return;
    setNodes(list => {
      const next = [...list];
      next.splice(Math.max(0, next.length - 1), 0, makeStep(def.op));
      return next;
    });
    setLibOpen(false);
    setQuery('');
  };

  const run = async () => {
    if (!files.length || busy) return;
    setBusy(true); setResult(null); setRuns({});
    const next: Record<string, NodeRun> = {};
    try {
      const out = await runPipeline(files, nodes, e => {
        const cur = next[e.nodeId] ?? {status: 'idle' as const, done: 0, total: files.length};
        if (e.status === 'start') next[e.nodeId] = {...cur, status: 'running'};
        if (e.status === 'done') next[e.nodeId] = {...cur, status: 'done', done: (cur.done ?? 0) + (e.fileId ? 1 : 0)};
        if (e.status === 'skipped') next[e.nodeId] = {...cur, status: 'skipped'};
        if (e.status === 'failed') next[e.nodeId] = {...cur, status: 'failed', error: e.note};
        setRuns({...next});
      });
      if (out) {
        const blob = new Blob([out.bytes as unknown as BlobPart], {type: 'application/pdf'});
        setResult({name: out.name, url: URL.createObjectURL(blob), count: out.count});
      } else {
        setToast('Nothing came out. Check that at least one file can be read.');
      }
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'The run stopped');
    } finally {
      setBusy(false);
      setTimeout(() => setToast(''), 2600);
    }
  };

  const matched = (laneMatch: string[]) => files.filter(f => laneMatch.includes(f.kind)).length;
  const skippedByRule = files.filter(f => steps.some(s => s.rule && !ruleHolds(s.rule, f))).length;
  const filtered = OPERATIONS.filter(o => o.label.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="ua">
      <header className="ua-top">
        <span className="ua-wordmark">pdf studio</span>
        <span className="dot" />
        <span className="tag">Universal Automation</span>
        <span className="spacer" />
        <a className="back" href="/tools/pdf-workflows">Straight sequences? PDF Workflow Automation →</a>
      </header>

      <div className="ua-wrap">
        <section className="ua-hero">
          <span className="ua-eyebrow"><i /> One job, one run</span>
          <h1>A mixed batch in, <em>one result</em> out.</h1>
          <p className="lede">PDFs, photos and text files share one pipeline. Split the batch, run different steps on each part, and merge it back. Rules decide which file gets which treatment.</p>
          <span className="ua-fact"><span className="pulse" /><b>Runs only when you press Run.</b> In your browser, nothing scheduled, nothing in the background.</span>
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
                    <p>PDF, JPG, PNG or TXT. Files stay on your device.</p>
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
              <input ref={input} type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.webp,.txt" hidden onChange={e => void addFiles(e.target.files)} />
            </section>

            <section className="ua-card">
              <div className="ua-card-head">
                <h2>Pipeline</h2>
                <span className="count">{nodes.length} steps · {branches.length} branch · {ruleCount} rule</span>
                <div className="right"><span className="ua-note"><Settings2 size={11} style={{display: 'inline', verticalAlign: -2}} /> saved on this device</span></div>
              </div>
              <div className="ua-seq">
                <div className="ua-rail">
                  {nodes.map((n, i) =>
                    n.type === 'branch' ? (
                      <BranchCard
                        key={n.id}
                        node={n}
                        index={i}
                        run={runs[n.id]}
                        onRemove={() => setNodes(list => list.filter(x => x.id !== n.id))}
                        onAddLane={() => setNodes(list => list.map(x => x.id === n.id && x.type === 'branch'
                          ? {...x, lanes: [...x.lanes, makeLane(`Branch ${String.fromCharCode(65 + x.lanes.length)}`, [])]}
                          : x))}
                        onAddStep={laneId => setNodes(list => list.map(x => x.id === n.id && x.type === 'branch'
                          ? {...x, lanes: x.lanes.map(l => l.id === laneId ? {...l, steps: [...l.steps, makeStep('img-to-pdf')]} : l)}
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
                        run={runs[n.id]}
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
                <label>Output name</label>
                <input defaultValue="universal-result.pdf" />
              </div>
              <button type="button" className="ua-go" disabled={!files.length || busy} onClick={run}>
                {busy ? <Loader2 size={16} className="ua-spin" /> : <Play size={15} />} {busy ? 'Running' : 'Run pipeline'}
              </button>
              <label className="stop">
                <span className={`ua-switch ${stopBetween ? '' : 'off'}`} onClick={() => setStopBetween(v => !v)} />
                Stop after each step
              </label>
              {result ? (
                <div className="ua-result" style={{marginTop: 14}}>
                  <span className="ic"><Check size={15} /></span>
                  <div>
                    <h4>{result.name}</h4>
                    <p>{result.count} of {files.length} files</p>
                  </div>
                  <a href={result.url} download={result.name}><Download size={13} style={{display: 'inline', verticalAlign: -2}} /> PDF</a>
                </div>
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
      {toast ? <div className="ua-toast">{toast}</div> : null}
    </div>
  );
}
