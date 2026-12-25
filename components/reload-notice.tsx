'use client';
import {useState, useSyncExternalStore} from 'react';
import './reload-notice.css';

/* A reload, a Back, or the logo throws away the files this tab was holding, because they live in
   memory only. The workspace records what was open in sessionStorage as files change; this reads
   that record and says what closed with it.

   The record is read fresh whenever this mounts, so a page change reports as well as a reload, and a
   record older than ten minutes is ignored so a forgotten one cannot resurface later. The read is a
   module cache keyed on the stored value rather than component state: the page that comes back after
   a reload replaces its React tree, so state set in an effect is lost before it renders, and
   useSyncExternalStore keeps the server snapshot empty so hydration still matches the HTML. */
const FRESH_MS = 10 * 60 * 1000;
const KEY = 'pdf-studio-open-files';
let cacheKey = '';
let cacheText = '';

function describe(raw: string): string {
  const kept = JSON.parse(raw) as {names?: string[]; pages?: number; at?: number};
  if (typeof kept.at === 'number' && Date.now() - kept.at > FRESH_MS) return '';
  const names = (kept.names ?? []).filter(Boolean);
  if (!names.length) return '';
  const shown = names.slice(0, 2).join(', ') + (names.length > 2 ? ' and ' + (names.length - 2) + ' more' : '');
  return shown + (kept.pages ? ' \u00b7 ' + kept.pages + (kept.pages === 1 ? ' page' : ' pages') : '');
}

function snapshot(): string {
  try {
    const raw = sessionStorage.getItem(KEY) ?? '';
    if (!raw) { cacheKey = ''; cacheText = ''; return ''; }
    if (raw === cacheKey) return cacheText;
    cacheText = describe(raw);
    cacheKey = raw;
    return cacheText;
  } catch {
    /* Storage can be blocked; there is then nothing to report. */
    return '';
  }
}

const subscribe = () => () => {};
const serverSnapshot = () => '';

export function ReloadNotice() {
  const text = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const [dismissed, setDismissed] = useState(false);
  if (!text || dismissed) return null;
  const dismiss = () => {
    setDismissed(true);
    try { sessionStorage.removeItem(KEY); } catch { /* ignore */ }
  };
  return (
    <div className="task-input-hint reload-notice" role="status">
      <span>
        <b>Your open file closed.</b> {text} closed with the page that held it. Files stay on your
        device, so add it again.
      </span>
      <button type="button" className="secondary" onClick={dismiss}>
        Dismiss
      </button>
    </div>
  );
}
