'use client';
import {useState, useSyncExternalStore} from 'react';
import './reload-notice.css';

/* A reload throws away the files this tab was holding, because they live in memory
   only. The workspace records what was open in sessionStorage before the reload; this
   reads that record once, on the client, and says what closed with it.

   The read is a module cache rather than component state: the page that comes back
   after a reload replaces its React tree, so state set in an effect is lost before it
   renders. useSyncExternalStore keeps the server snapshot empty, so hydration still
   matches the HTML the server sent. */
let notice = '';
let read = false;

function readOnce(): string {
  if (read) return notice;
  read = true;
  try {
    const raw = sessionStorage.getItem('pdf-studio-open-files');
    if (!raw) return '';
    sessionStorage.removeItem('pdf-studio-open-files');
    const kept = JSON.parse(raw) as {names?: string[]; pages?: number};
    const names = (kept.names ?? []).filter(Boolean);
    if (!names.length) return '';
    const shown = names.slice(0, 2).join(', ') + (names.length > 2 ? ' and ' + (names.length - 2) + ' more' : '');
    notice = shown + (kept.pages ? ' · ' + kept.pages + (kept.pages === 1 ? ' page' : ' pages') : '');
  } catch {
    /* Storage can be blocked; there is then nothing to report. */
  }
  return notice;
}

const subscribe = () => () => {};
const serverSnapshot = () => '';

export function ReloadNotice() {
  const text = useSyncExternalStore(subscribe, readOnce, serverSnapshot);
  const [dismissed, setDismissed] = useState(false);
  if (!text || dismissed) return null;
  return (
    <div className="task-input-hint reload-notice" role="status">
      <span>
        <b>This tab was reloaded.</b> Your file closed with it: {text}. Files stay on your device, so add it again.
      </span>
      <button type="button" className="secondary" onClick={() => setDismissed(true)}>
        Dismiss
      </button>
    </div>
  );
}
