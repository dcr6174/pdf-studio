'use client';

import { Check, Download, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { INSTALL_CHANGED, isStudioInstalled, type RelatedApp } from '@/lib/install-state';
import './install-app.css';

type Choice = { outcome: 'accepted' | 'dismissed' };
type Prompt = Event & {
  prompt: () => Promise<Choice | void>;
  userChoice?: Promise<Choice>;
};
type InstallState = { prompt: Prompt | null; installed: boolean; busy: boolean; revision: number };
type Browser = Navigator & { standalone?: boolean; getInstalledRelatedApps?: () => Promise<RelatedApp[]> };
declare global {
  interface Window { __pdfStudioInstall?: InstallState }
}

function subscribe(onChange: () => void) {
  window.addEventListener(INSTALL_CHANGED, onChange);
  return () => window.removeEventListener(INSTALL_CHANGED, onChange);
}
function snapshot() {
  return window.__pdfStudioInstall?.revision ?? 0;
}
function notify(state: InstallState) {
  state.revision++;
  window.dispatchEvent(new Event(INSTALL_CHANGED));
}

function instructions() {
  const ua = navigator.userAgent;
  const apple = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (/FBAN|FBAV|Instagram|Line\/|Twitter|; wv\)/.test(ua)) {
    return ['Open this page in ' + (apple ? 'Safari' : 'your regular browser') + ' using the menu in this app.',
      'Choose Install app on the PDF Studio site map.'];
  }
  if (apple) return ['Open pdf-studio.in in Safari and tap Share.',
    'Choose Add to Home Screen. Turn on Open as Web App if shown, then tap Add.'];
  if (/Mobile|Tablet|Android/.test(ua)) return ['Open the browser menu in Chrome or Edge.',
    'Choose Install app or Add to Home screen, then confirm Install.'];
  if (/Safari/.test(ua) && !/Chrome|Chromium|Edg\//.test(ua)) return ['Open the File menu in Safari.',
    'Choose Add to Dock, then select Add.'];
  if (/Edg\//.test(ua)) return ['Open the Edge menu and choose Apps.',
    'Choose Install this site as an app, then confirm Install.'];
  if (/Chrome|Chromium/.test(ua)) return ['Select the install icon in the address bar, or open the Chrome menu.',
    'Under Cast, save and share, choose Install page as app and confirm Install.'];
  return ['Open pdf-studio.in in a regular Chrome or Edge window.',
    'Choose Install app here or use the install icon in the address bar.'];
}

export function InstallApp({ header = false }: { header?: boolean }) {
  const [help, setHelp] = useState<string[] | null>(null);
  const [standalone, setStandalone] = useState(false);
  const [notice, setNotice] = useState('');
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  const revision = useSyncExternalStore(subscribe, snapshot, () => -1);
  const state = revision < 0 ? undefined : window.__pdfStudioInstall;

  useEffect(() => {
    let active = true;
    const nav = navigator as Browser;
    const mode = matchMedia('(display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay)');
    const check = async () => {
      const isApp = mode.matches || Boolean(nav.standalone);
      setStandalone(isApp);
      const current = window.__pdfStudioInstall;
      if (!current || current.prompt || current.busy || current.installed || isApp) return;
      const before = current.revision;
      // A previous installation can be uninstalled without a storage event.
      // Only current browser evidence may suppress the button.
      try {
        const related = await nav.getInstalledRelatedApps?.();
        if (active && current.revision === before && related && isStudioInstalled(related, location.origin)) {
          current.installed = true;
          notify(current);
        }
      } catch { /* Browser policy can disable installed-app detection. */ }
    };
    const refresh = () => { if (document.visibilityState === 'visible') void check(); };
    void check();
    mode.addEventListener('change', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      active = false;
      mode.removeEventListener('change', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  useEffect(() => {
    if (!help) return;
    panel.current?.focus({ preventScroll: true });
    const outside = (event: Event) => {
      if (event.target instanceof Node && !panel.current?.contains(event.target) && !button.current?.contains(event.target)) {
        setHelp(null);
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [help]);

  function close() {
    setHelp(null);
    button.current?.focus({ preventScroll: true });
  }
  async function requestInstall() {
    const current = window.__pdfStudioInstall;
    if (current?.busy || current?.installed) return;
    setNotice('');
    if (!current?.prompt) {
      if (help) close();
      else setHelp(instructions());
      return;
    }
    const prompt = current.prompt;
    current.prompt = null;
    current.busy = true;
    setHelp(null);
    try {
      // Call before awaiting anything so the original user gesture is retained.
      const response = prompt.prompt();
      notify(current);
      const choice = (await response) ?? await prompt.userChoice;
      if (choice?.outcome === 'dismissed') setNotice('Installation cancelled.');
      else if (choice?.outcome === 'accepted') setNotice('Installation requested.');
      else setHelp(instructions());
    } catch {
      setHelp(instructions());
    } finally {
      current.busy = false;
      notify(current);
    }
  }

  if (standalone) return null;
  if (header && (!state?.prompt || state.installed)) return null;
  if (state?.installed) return <span className="web-install-done" role="status"><Check size={18}/>Installed</span>;
  return (
    <div className={`install-app web-install${header ? ' web-install-header' : ''}`}>
      <button type="button" className="source-top" aria-label="Install PDF Studio" ref={button}
        aria-expanded={Boolean(help)} aria-controls={help ? id : undefined}
        onClick={requestInstall} disabled={state?.busy}>
        <Download className="install-button-icon" size={18} aria-hidden="true"/>
        <span className="install-button-label">{state?.busy ? 'Installing…' : 'Install app'}</span>
      </button>
      {notice && !state?.prompt && <span className="web-install-notice" role="status">{notice}</span>}
      {help && <div className="install-help web-install-panel" ref={panel} id={id} role="region" tabIndex={-1}
        aria-labelledby={id + '-title'} onKeyDown={e => {
          if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
        }}>
        <div className="web-install-heading">
          <strong id={id + '-title'}>Install PDF Studio</strong>
          <button type="button" onClick={close} aria-label="Close installation instructions"><X size={18}/></button>
        </div>
        {state?.prompt ? <button type="button" className="web-install-now" onClick={requestInstall}>Install now</button> :
          <><ol>{help.map(line => <li key={line}>{line}</li>)}</ol>
          <p>If the option is missing, check whether PDF Studio is already installed or open it outside private browsing.</p></>}
      </div>}
    </div>
  );
}
