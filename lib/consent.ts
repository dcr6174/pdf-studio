// Analytics consent. GTM (which carries the GA4 tags), Google Analytics and
// Microsoft Clarity load only after the visitor accepts; the choice is kept on
// this device because the site has no backend.
export const CONSENT_STORAGE_KEY = 'pdf-studio-analytics-consent';
export type ConsentChoice = 'granted' | 'denied';

const GTM_CONTAINER_ID = 'GTM-MF7Z82MD';
// Microsoft Clarity loads its tag from www.clarity.ms and the recorder itself
// from scripts.clarity.ms; both hosts are allowed by lib/security-headers.ts.
const CLARITY_TAG_URL = 'https://www.clarity.ms/tag/';
const CLARITY_PROJECT_ID = 'ztbzah1zqj';

/** The reader and converter keep a strict CSP that forbids third-party scripts. */
export function analyticsAllowedHere(pathname: string): boolean {
  const path = pathname.replace(/\/+$/, '');
  return path !== '/read' && path !== '/convert';
}

// The choice is browser state, so the prompt reads it as an external store: no
// copy in React state, and nothing to read while rendering on the server.
const listeners = new Set<() => void>();

export function readConsent(): ConsentChoice | null {
  try {
    const value = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    return value === 'granted' || value === 'denied' ? value : null;
  } catch {
    return null;
  }
}

export function writeConsent(choice: ConsentChoice): void {
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    // Private mode with storage blocked: the choice still applies to this page.
  }
  listeners.forEach((listener) => listener());
}

export function subscribeConsent(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === CONSENT_STORAGE_KEY || event.key === null) listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function consentSnapshot(): ConsentChoice | null {
  return readConsent();
}

export function consentServerSnapshot(): ConsentChoice | null {
  return null;
}

/** Queue for GTM. Events fired before the container arrives are kept. */
function ensureDataLayer(): void {
  const w = window as unknown as {dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void};
  w.dataLayer = w.dataLayer || [];
  if (!w.gtag) w.gtag = function gtag(...args: unknown[]) { w.dataLayer!.push(args); };
  w.gtag('js', new Date());
}

function startTagManager(): void {
  ensureDataLayer();
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtm.js?id=' + GTM_CONTAINER_ID;
  document.head.appendChild(script);
}

function startClarity(): void {
  (function (c: Window & {clarity?: unknown}, l: Document, a: 'clarity', r: 'script', i: string) {
    const w = c as unknown as Record<string, unknown>;
    w[a] = w[a] || function (...args: unknown[]) { ((w[a] as {q?: unknown[]}).q = (w[a] as {q?: unknown[]}).q || []).push(args); };
    const t = l.createElement(r) as HTMLScriptElement;
    t.async = true;
    t.src = CLARITY_TAG_URL + i;
    const y = l.getElementsByTagName(r)[0];
    y.parentNode?.insertBefore(t, y);
  })(window, document, 'clarity', 'script', CLARITY_PROJECT_ID);
}

/**
 * Load the three trackers after the page has painted, so none of them competes
 * with the first input. Only called once the visitor has accepted.
 */
let analyticsStarted = false;

export function loadAnalytics(): void {
  if (analyticsStarted) return;
  if (!analyticsAllowedHere(window.location.pathname)) return;
  analyticsStarted = true;
  const start = () => {
    startTagManager();
    startClarity();
  };
  if (document.readyState === 'complete') {
    if (window.requestIdleCallback) window.requestIdleCallback(start, {timeout: 1500});
    else setTimeout(start, 300);
  } else {
    window.addEventListener('load', () => {
      if (window.requestIdleCallback) window.requestIdleCallback(start, {timeout: 1500});
      else setTimeout(start, 300);
    }, {once: true});
  }
}
