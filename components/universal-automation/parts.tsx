'use client';
import {useState} from 'react';
import {Check, X, Trash2, AlertTriangle, Loader2, ChevronRight} from './icons';
import type {BranchNode, Op, Rule, Step} from './engine';
import {describeRule} from './engine';
import {OPERATIONS} from './ops';

export type NodeRun = {status: 'idle' | 'running' | 'done' | 'failed' | 'skipped'; done?: number; total?: number; error?: string};

const Switch = ({on, onClick}: {on: boolean; onClick: () => void}) => (
  <button type="button" className={`ua-switch ${on ? '' : 'off'}`} onClick={onClick} aria-label={on ? 'Disable step' : 'Enable step'} />
);

export function RuleEditor({rule, onSave, onClose}: {rule: Rule; onSave: (r: Rule) => void; onClose: () => void}) {
  const [field, setField] = useState<Rule['field']>(rule.field);
  const [cmp, setCmp] = useState<Rule['cmp']>(rule.cmp);
  const [value, setValue] = useState(String(rule.value));
  const ready = /^\d+(?:\.\d+)?$/.test(value) && Number.isFinite(Number(value)) && (field === 'size' || Number.isInteger(Number(value)));
  return (
    <div className="ua-edit">
      <div className="row">
        <label>When</label>
        <div className="ctl">
          <select value={field} onChange={e => setField(e.target.value as Rule['field'])}>
            <option value="size">File size</option>
            <option value="pages">Page count</option>
          </select>
          <select value={cmp} onChange={e => setCmp(e.target.value as Rule['cmp'])} style={{width: 62}}>
            <option value=">">{">"}</option>
            <option value="<">{"<"}</option>
            <option value="=">=</option>
          </select>
          <input className="num" value={value} onChange={e => setValue(e.target.value.replace(/[^0-9.]/g, ''))} inputMode="decimal" />
          <span style={{fontSize: 12, color: 'var(--ink-3)'}}>{field === 'size' ? 'MB' : 'pages'}</span>
        </div>
      </div>
      <div className="row">
        <label>Then</label>
        <div className="ctl">
          <span style={{fontSize: 12.5, color: 'var(--ink-2)'}}>Run this step on the files that match. The rest pass through untouched.</span>
        </div>
      </div>
      <div className="foot">
        <button type="button" onClick={onClose}>Cancel</button>
        <button type="button" className="go" disabled={!ready} onClick={() => onSave({field, cmp, value: Number(value), action: 'run'})}>Done</button>
      </div>
    </div>
  );
}

export function StepCard({step, index, run, editing, onToggle, onRemove, onEditRule, onSaveRule, onCloseRule}: {
  step: Step; index: number; run?: NodeRun; editing: boolean;
  onToggle: () => void; onRemove: () => void; onEditRule: () => void;
  onSaveRule: (r: Rule) => void; onCloseRule: () => void;
}) {
  return (
    <div className={`ua-step ${step.enabled ? 'on' : 'off'}`}>
      <span className="no">{run?.status === 'done' ? <Check size={14} /> : index + 1}</span>
      <div className="body">
        <h4>{step.label}</h4>
        <div className="hint">{step.hint}</div>
        {step.rule ? (
          <button type="button" className="ua-rule" onClick={onEditRule}>
            <b>IF</b> {describeRule(step.rule)} <span className="ed">{editing ? 'close' : 'edit'}</span>
          </button>
        ) : <button type="button" className="ua-rule" onClick={onEditRule}>Add rule</button>}
        {editing ? <RuleEditor rule={step.rule ?? {field: 'pages', cmp: '>', value: 1, action: 'run'}} onSave={onSaveRule} onClose={onCloseRule} /> : null}
        {run?.status === 'failed' ? (
          <div style={{marginTop: 10, border: '1px solid #f3c9be', background: '#fdf2ef', borderRadius: 12, padding: '9px 11px'}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: '#a5351a'}}>
              <AlertTriangle size={13} /> {run.error ?? 'This file could not be read'}
            </div>
            <div style={{fontSize: 11.5, color: '#8d5445', marginTop: 2}}>The rest of the batch carries on.</div>
          </div>
        ) : null}
      </div>
      <div className="acts">
        {run?.status === 'running' ? <Loader2 size={14} className="ua-spin" /> : null}
        <Switch on={step.enabled} onClick={onToggle} />
        <button type="button" onClick={onRemove} aria-label="Remove step"><Trash2 size={13} /></button>
      </div>
    </div>
  );
}

export function BranchCard({node, index, onRemove, onAddStep, onToggleLaneStep}: {
  node: BranchNode; index: number;
  onRemove: () => void; onAddStep: (laneId: string, op: Op) => void;
  onToggleLaneStep: (laneId: string, stepId: string) => void;
}) {
  return (
    <div className="ua-branch">
      <div className="head">
        <span className="no">{index + 1}</span>
        <div>
          <h4>Split into branches <span className="new">NEW</span></h4>
          <div className="hint">Each file goes to the branch that matches it, then everything merges back.</div>
        </div>
        <div className="acts">
          <button type="button" onClick={onRemove} aria-label="Remove branch"><X size={14} /></button>
        </div>
      </div>
      <div className="lanes">
        {node.lanes.map(l => (
          <div className="ua-lane" key={l.id}>
            <div className="ua-lane-top">
              <span className="nm">{l.name}</span>
              <span className="mt">{l.match.join(', ')}</span>
            </div>
            {l.steps.map(s => (
              <button type="button" className="mini" key={s.id} aria-pressed={s.enabled} onClick={() => onToggleLaneStep(l.id, s.id)}>
                <span className="ic"><ChevronRight size={13} /></span>
                <span className="label"><strong>{s.label}</strong><small>{s.enabled ? s.hint : 'Skipped'}</small></span>
              </button>
            ))}
            <select className="add" aria-label={'Add step to ' + l.name} value="" onChange={e => {
              const operation = OPERATIONS.find(o => o.op === e.target.value);
              if (operation) onAddStep(l.id, operation.op);
            }}>
              <option value="">Add a step…</option>
              {OPERATIONS.filter(o => o.group === 'Pages' || o.kinds.some(kind => l.match.includes(kind))).map(o =>
                <option key={o.op} value={o.op}>{o.label}</option>)}
            </select>
          </div>
        ))}
      </div>
      <div className="foot">
        <span className="note">Files enter at most one branch, based on their original type.</span>
      </div>
    </div>
  );
}
