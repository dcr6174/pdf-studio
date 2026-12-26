'use client';
import {useEffect, useRef, useSyncExternalStore} from 'react';
import {consentServerSnapshot, consentSnapshot, loadAnalytics, subscribeConsent, writeConsent, type ConsentChoice} from '@/lib/consent';
import './consent-gate.css';

// The choice lives in localStorage, so it is read as an external store rather
// than copied into state on mount. The server has no choice to read, and the
// prompt only renders once the page is hydrated.
const subscribeMounted = () => () => {};
const browserMounted = () => true;
const serverMounted = () => false;

/**
 * The site's only analytics prompt. Rendered client-side so the server HTML
 * carries no third-party script, and fixed to the viewport so it never moves
 * the page under the visitor.
 */
export function ConsentGate() {
  const mounted = useSyncExternalStore(subscribeMounted, browserMounted, serverMounted);
  const choice = useSyncExternalStore(subscribeConsent, consentSnapshot, consentServerSnapshot);
  const open = mounted && choice === null;
  const root = useRef<HTMLElement>(null);

  // A visitor who accepted earlier gets the trackers on this visit too, and
  // never before the page is interactive.
  useEffect(() => {
    if (choice === 'granted') loadAnalytics();
  }, [choice]);

  // Sit above any bar the page pins to the bottom (the mobile action bar), so
  // the prompt never covers it.
  useEffect(() => {
    if (!open) return;
    const measure = () => {
      let lift = 0;
      const nodes = document.body.querySelectorAll<HTMLElement>('body *');
      for (const node of nodes) {
        if (root.current?.contains(node)) continue;
        const style = getComputedStyle(node);
        // A bar can be pinned three ways: fixed to the viewport, sticky, or
        // absolute inside a full-height shell (the reader is a 100dvh workspace
        // with its own dock at the bottom of it).
        const pinned = style.position === 'fixed' || style.position === 'sticky' || style.position === 'absolute';
        if (!pinned) continue;
        if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') continue;
        const box = node.getBoundingClientRect();
        if (box.height < 24 || box.height > 200 || box.width < window.innerWidth * 0.5) continue;
        // Sits at the bottom of the screen, give or take the few pixels a dock
        // keeps as a gap. Lift by everything it covers, gap included, so the
        // prompt clears it rather than sitting on its top edge.
        if (box.bottom < window.innerHeight - 40) continue;
        lift = Math.max(lift, Math.min(window.innerHeight - box.top, 220));
      }
      document.documentElement.style.setProperty('--ps-consent-lift', lift + 'px');
      // Reserve the bar's own height at the end of the page, so the prompt never
      // covers copy while it is shown. Removed with the prompt.
      document.documentElement.style.setProperty('--ps-consent-space', Math.ceil(root.current?.getBoundingClientRect().height ?? 0) + 'px');
    };
    measure();
    const timers = [250, 1200].map((delay) => window.setTimeout(measure, delay));
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    // A tool's action bar only appears once a file is added, long after this
    // effect runs, so re-measure when the page changes instead of trusting the
    // first reading. Throttled: the prompt is open only until the visitor
    // answers, and measure() walks the page.
    let queued = 0;
    let lastRun = 0;
    const remeasure = () => {
      if (queued) return;
      const wait = Math.max(0, 250 - (performance.now() - lastRun));
      queued = window.setTimeout(() => {
        queued = 0;
        lastRun = performance.now();
        measure();
      }, wait);
    };
    const observer = new MutationObserver(remeasure);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'hidden'],
    });
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
      observer.disconnect();
      if (queued) window.clearTimeout(queued);
      document.documentElement.style.removeProperty('--ps-consent-space');
    };
  }, [open]);

  function choose(next: ConsentChoice) {
    // Recording the choice updates the store, which re-renders this component;
    // the effect above then loads the trackers once, for an accept.
    writeConsent(next);
  }

  if (!open) return null;

  return (
    <section className="ps-consent" role="region" aria-label="Analytics choice" ref={root}>
      <p className="ps-consent-copy">Analytics cookies help us improve PDF Studio.</p>
      <div className="ps-consent-actions">
        <button type="button" className="ps-consent-decline" onClick={() => choose('denied')}>Decline</button>
        <button type="button" className="ps-consent-accept" onClick={() => choose('granted')}>Accept</button>
      </div>
    </section>
  );
}
