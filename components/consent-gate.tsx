'use client';
import {useEffect, useRef, useState} from 'react';
import {loadAnalytics, readConsent, writeConsent, type ConsentChoice} from '@/lib/consent';
import './consent-gate.css';

/**
 * The site's only analytics prompt. Rendered client-side so the server HTML
 * carries no third-party script, and fixed to the viewport so it never moves
 * the page under the visitor.
 */
export function ConsentGate() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const choice = readConsent();
    if (choice === 'granted') {
      loadAnalytics();
      return;
    }
    if (choice === 'denied') return;
    setOpen(true);
  }, []);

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
        if (style.position !== 'fixed' && style.position !== 'sticky') continue;
        if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') continue;
        const box = node.getBoundingClientRect();
        if (box.height < 24 || box.height > 200 || box.width < window.innerWidth * 0.5) continue;
        if (box.bottom < window.innerHeight - 4) continue;
        lift = Math.max(lift, box.height);
      }
      document.documentElement.style.setProperty('--ps-consent-lift', lift + 'px');
    };
    measure();
    const timers = [250, 1200].map((delay) => window.setTimeout(measure, delay));
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
    };
  }, [open]);

  function choose(choice: ConsentChoice) {
    writeConsent(choice);
    setOpen(false);
    if (choice === 'granted') loadAnalytics();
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
