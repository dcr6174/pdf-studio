import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { clamp } from '@/lib/reading/formats';

type Gesture = {
  node: HTMLElement;
  u: number;
  v: number;
  x: number;
  y: number;
  startX: number;
  startY: number;
  distance: number;
  zoom: number;
  next: number;
};

export function usePinch(
  view: RefObject<HTMLDivElement | null>,
  zoom: number,
  setZoom: (n: number) => void,
  measure: () => void,
  enabled = true,
) {
  const anchor = useRef<Gesture | null>(null);
  const skipClick = useRef(0);
  const latest = useRef(zoom);
  useLayoutEffect(() => {
    latest.current = zoom;
    const el = view.current,
      a = anchor.current;
    if (!el || !a || !a.node.isConnected || zoom !== a.next) return;
    const rect = a.node.getBoundingClientRect();
    el.scrollBy(rect.left + rect.width * a.u - a.x, rect.top + rect.height * a.v - a.y);
    anchor.current = null;
    measure();
  }, [view, measure, zoom]);
  useEffect(() => {
    if (!enabled) return;
    const el = view.current!;
    const sheet = el.firstElementChild as HTMLElement;
    let gesture: Gesture | null = null;
    function start(e: TouchEvent) {
      if (e.touches.length !== 2) return;
      if (e.cancelable) e.preventDefault();
      const [a, b] = Array.from(e.touches);
      const x = (a.clientX + b.clientX) / 2,
        y = (a.clientY + b.clientY) / 2;
      const node =
        document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-page]') ??
        el.querySelector<HTMLElement>('[data-current=true]');
      if (!node || !el.contains(node)) return;
      const rect = node.getBoundingClientRect(),
        paper = sheet.getBoundingClientRect();
      gesture = {
        node,
        x,
        y,
        startX: x,
        startY: y,
        u: (x - rect.left) / rect.width,
        v: (y - rect.top) / rect.height,
        distance: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)),
        zoom: latest.current,
        next: latest.current,
      };
      sheet.style.transformOrigin = x - paper.left + 'px ' + (y - paper.top) + 'px';
    }
    function move(e: TouchEvent) {
      if (!gesture || e.touches.length !== 2) return;
      if (e.cancelable) e.preventDefault();
      const [a, b] = Array.from(e.touches);
      gesture.x = (a.clientX + b.clientX) / 2;
      gesture.y = (a.clientY + b.clientY) / 2;
      gesture.next = clamp(
        Math.round((gesture.zoom * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)) / gesture.distance),
        50,
        1000,
      );
      // Preserve the touch targets until release. PDF.js can then repaint once.
      sheet.style.transform =
        'translate(' +
        (gesture.x - gesture.startX) +
        'px,' +
        (gesture.y - gesture.startY) +
        'px) scale(' +
        gesture.next / gesture.zoom +
        ')';
    }
    function end() {
      if (!gesture) return;
      sheet.style.removeProperty('transform');
      sheet.style.removeProperty('transform-origin');
      skipClick.current = performance.now() + 400;
      if (gesture.next !== gesture.zoom) {
        anchor.current = gesture;
        setZoom(gesture.next);
      }
      gesture = null;
    }
    el.addEventListener('touchstart', start, { passive: false });
    el.addEventListener('touchmove', move, { passive: false });
    el.addEventListener('touchend', end);
    el.addEventListener('touchcancel', end);
    return () => {
      if (gesture) {
        sheet.style.removeProperty('transform');
        sheet.style.removeProperty('transform-origin');
      }
      anchor.current = null;
      el.removeEventListener('touchstart', start);
      el.removeEventListener('touchmove', move);
      el.removeEventListener('touchend', end);
      el.removeEventListener('touchcancel', end);
    };
  }, [view, setZoom, enabled]);
  return skipClick;
}
