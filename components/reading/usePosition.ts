import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { Layout, Location, RecordData } from '@/lib/reading/model';
import { clamp } from '@/lib/reading/formats';
import { progress } from '@/lib/reading/storage';

export function usePosition(length: number, layout: Layout, start: RecordData, reformat: string) {
  const view = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(start.page),
    [percent, setPercent] = useState(start.percent);
  const anchor = useRef<Location>({ page: start.page, fraction: start.fraction });
  const pending = useRef<Location | null>({ page: start.page, fraction: start.fraction });
  const viewport = useRef({ width: 0, height: 0 });
  const pageTop = useRef(0);
  const pageHeight = useRef(0);
  const [jump, request] = useState(0);
  const across = layout === 'Horizontal';
  const spread = layout === 'Spread' || layout === 'Manga';
  const go = useCallback(
    (target: number, fraction = 0) => {
      const next = clamp(target, 0, length - 1);
      pending.current = { page: next, fraction };
      setPage(next);
      request((v) => v + 1);
    },
    [length],
  );
  const reserveEnd = useCallback(
    (el: HTMLDivElement) => {
      const stack = el.firstElementChild as HTMLElement | null;
      if (!stack) return;
      const last = stack.lastElementChild as HTMLElement | null;
      const space = layout === 'Scroll' && length > 1 && last ? el.clientHeight - last.offsetHeight - 18 : 0;
      const bottom = space > 18 ? space + 'px' : '';
      if (stack.style.paddingBottom !== bottom) stack.style.paddingBottom = bottom;
    },
    [layout, length],
  );
  const measure = useCallback(() => {
    const el = view.current;
    if (!el || pending.current) return;
    // Scroll events and PDF indexing frames can run before ResizeObserver.
    // The old pixel offset no longer describes the page in the new layout.
    if (viewport.current.width !== el.clientWidth || viewport.current.height !== el.clientHeight) return;
    const children = el.firstElementChild?.children;
    if (!children?.length) return;
    // Figures and fonts can change the height of earlier pages after indexing.
    // Preserve the reading line, including any scroll input since the last frame.
    if (layout === 'Scroll') {
      const previous = children[anchor.current.page] as HTMLElement | undefined;
      if (
        previous &&
        (previous.offsetTop !== pageTop.current || previous.offsetHeight !== pageHeight.current)
      ) {
        el.scrollTop +=
          previous.offsetTop -
          pageTop.current +
          anchor.current.fraction * (previous.offsetHeight - pageHeight.current);
      }
    }
    let lo = 0,
      hi = children.length - 1;
    const top = across ? el.scrollLeft : el.scrollTop;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      const child = children[mid] as HTMLElement;
      if ((across ? child.offsetLeft : child.offsetTop) <= top + (across ? el.clientWidth * 0.5 : 36))
        lo = mid;
      else hi = mid - 1;
    }
    const node = children[spread ? anchor.current.page % 2 : lo] as HTMLElement;
    if (!node) return;
    const current = Number(node.dataset.page);
    const fraction = clamp((el.scrollTop + 18 - node.offsetTop) / Math.max(1, node.offsetHeight), 0, 1);
    const bottom = el.scrollHeight - el.clientHeight - el.scrollTop < 2;
    const end = across
      ? el.scrollWidth - el.clientWidth - el.scrollLeft < 2 && bottom
      : spread
        ? current - (current % 2) + 2 >= length
        : bottom && (layout === 'Scroll' || current + 1 >= length);
    const pct = across
      ? top / Math.max(1, el.scrollWidth - el.clientWidth)
      : layout === 'Scroll'
        ? top / Math.max(1, el.scrollHeight - el.clientHeight)
        : (current + fraction) / length;
    anchor.current = { page: current, fraction };
    pageTop.current = node.offsetTop;
    pageHeight.current = node.offsetHeight;
    setPage(current);
    setPercent(end ? 100 : Math.min(99, Math.round(100 * pct)));
  }, [view, layout, length, spread, across]);
  const restore = useCallback(() => {
    const el = view.current;
    if (!el) return;
    const { page, fraction } = pending.current ?? anchor.current;
    anchor.current = { page, fraction };
    const node = el.querySelector<HTMLElement>('[data-page="' + page + '"]');
    if (!node) return;
    reserveEnd(el);
    viewport.current = { width: el.clientWidth, height: el.clientHeight };
    pageTop.current = node.offsetTop;
    pageHeight.current = node.offsetHeight;
    el.scrollTop = Math.max(0, node.offsetTop - 18 + node.offsetHeight * fraction);
    if (across) el.scrollLeft = Math.max(0, node.offsetLeft - 10);
    else if (pending.current) el.scrollLeft = 0;
    pending.current = null;
  }, [view, across, reserveEnd]);
  useLayoutEffect(() => {
    restore();
    const frame = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(frame);
  }, [restore, jump, reformat, layout, measure]);
  useEffect(() => {
    const el = view.current!;
    const resize = new ResizeObserver(() => {
      const { width, height } = viewport.current;
      if (width !== el.clientWidth || height !== el.clientHeight) restore();
      else reserveEnd(el);
      measure();
    });
    resize.observe(el);
    if (layout === 'Scroll' && el.firstElementChild) resize.observe(el.firstElementChild);
    return () => resize.disconnect();
  }, [view, measure, restore, layout, reserveEnd]);
  return { view, page, percent, anchor, go, measure, spread };
}

export function useSave(
  profile: string | undefined,
  id: string,
  record: RecordData,
  remember: boolean,
  anchor: RefObject<Location>,
  tell: (s: string) => void,
) {
  const recordRef = useRef(record);
  const dirty = useRef(false);
  const write = useCallback(() => {
    if (!dirty.current || !remember) return;
    dirty.current = false;
    const current = { ...recordRef.current, ...anchor.current, updated: Date.now() };
    void progress(id, current, profile).catch(() =>
      tell('Could not save progress. Export your notes before closing.'),
    );
  }, [remember, id, anchor, tell, profile]);
  useEffect(() => {
    recordRef.current = record;
    dirty.current = true;
    const timer = setTimeout(write, 550);
    return () => clearTimeout(timer);
  }, [record, write]);
  useEffect(() => {
    const hide = () => {
      if (document.hidden) write();
    };
    window.addEventListener('pagehide', write);
    document.addEventListener('visibilitychange', hide);
    return () => {
      window.removeEventListener('pagehide', write);
      document.removeEventListener('visibilitychange', hide);
      write();
    };
  }, [write]);
  return () => {
    dirty.current = true;
    write();
  };
}
