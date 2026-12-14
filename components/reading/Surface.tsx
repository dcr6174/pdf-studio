import { Fragment, memo, useEffect, useRef, useState } from 'react';
import type { Block, Book, Hit, Leaf, Mark } from '@/lib/reading/model';
import { safeLink } from '@/lib/page-geometry';
import { acquireReaderRender } from '@/lib/reader-render-queue';
import { Drawing, type DrawProps } from './Drawing';
import { Figures } from './Figures';
import { readingSpan } from '@/lib/reading/search';
import { sharpen } from './detail';
import BrowserImage from '@/components/browser-image';

export function selectionHit(root: HTMLElement) {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || !selection.rangeCount) return;
  const range = selection.getRangeAt(0);
  const startNode = range.startContainer;
  const content = (startNode instanceof Element ? startNode : startNode.parentElement)?.closest<HTMLElement>(
    '[data-words]',
  );
  if (!content || !root.contains(content) || !content.contains(range.endContainer)) return;
  const prefix = range.cloneRange();
  prefix.selectNodeContents(content);
  prefix.setEnd(range.startContainer, range.startOffset);
  const start = prefix.toString().length,
    end = start + range.toString().length;
  if (start === end) return;
  return { page: Number(content.dataset.words), start, end, quote: range.toString() };
}

type Paint = {
  start: number;
  end: number;
  color: string;
  line?: boolean;
  strike?: boolean;
  active?: boolean;
};
function paint(host: HTMLElement, layer: HTMLElement, regions: Paint[], reveal: boolean) {
  const words = host.querySelector('[data-words]');
  layer.replaceChildren();
  if (!regions.length || !words) return;
  const walk = document.createTreeWalker(words, NodeFilter.SHOW_TEXT);
  const nodes: { node: Node; start: number; end: number }[] = [];
  for (let node = walk.nextNode(), i = 0; node; node = walk.nextNode()) {
    const end = i + (node.textContent?.length ?? 0);
    nodes.push({ node, start: i, end });
    i = end;
  }
  const box = host.getBoundingClientRect();
  let target: HTMLElement | undefined;
  for (const region of regions) {
    const a = nodes.find((n) => n.end > region.start),
      b = nodes.find((n) => n.end >= region.end);
    if (!a || !b || region.end <= region.start) continue;
    const range = new Range();
    range.setStart(a.node, region.start - a.start);
    range.setEnd(b.node, region.end - b.start);
    for (const rect of range.getClientRects()) {
      if (!rect.width || !rect.height) continue;
      const piece = document.createElement('span');
      Object.assign(piece.style, {
        left: rect.left - box.left + 'px',
        top: rect.top - box.top + (region.strike ? rect.height * 0.5 : 0) + 'px',
        width: rect.width + 'px',
        height: (region.strike ? 0 : rect.height) + 'px',
        background: region.line ? 'transparent' : region.color,
        opacity: region.line ? '1' : '.4',
        borderBottom: region.line ? '2px solid ' + region.color : '',
        outline: region.active ? '2px solid #cf8503' : '',
      });
      layer.appendChild(piece);
      if (region.active && !target) target = piece;
    }
  }
  if (target && reveal) {
    // A match near the top must not center the preceding page in the viewport.
    const scroll = host.closest<HTMLElement>('.rr-scroll');
    if (!scroll) return;
    const rect = target.getBoundingClientRect(),
      pane = scroll.getBoundingClientRect();
    const y = scroll.scrollTop + Math.max(box.top - 18, rect.top - pane.height * 0.38) - pane.top;
    scroll.scrollTop = Math.max(0, y);
    if (rect.left < pane.left || rect.right > pane.right) scroll.scrollLeft += rect.left - pane.left - 18;
  }
}

function inlineText({ text, runs }: Block, go: (page: number) => void) {
  if (!runs?.length) return text;
  let at = 0;
  const result = runs.map((run, i) => {
    const before = text.slice(at, run.start);
    const words = text.slice(run.start, run.end);
    const content = run.bold ? <strong>{words}</strong> : words;
    at = run.end;
    const url = run.href && /^(?:https?:|mailto:)/i.test(run.href) && safeLink(run.href);
    const target = run.target;
    return (
      <Fragment key={i}>
        {before}
        {target !== undefined ? (
          <a
            href={'#reader-page-' + (target + 1)}
            onClick={(e) => {
              e.preventDefault();
              go(target);
            }}
          >
            {content}
          </a>
        ) : url ? (
          <a href={url} target="_blank" rel="noopener noreferrer">
            {content}
          </a>
        ) : (
          content
        )}
      </Fragment>
    );
  });
  return (
    <>
      {result}
      {text.slice(at)}
    </>
  );
}

function blocksOf(leaf: Leaf, go: (page: number) => void) {
  const nodes = [];
  for (let i = 0; i < leaf.blocks.length; i++) {
    const block = leaf.blocks[i];
    const { kind, src } = block;
    if (i) nodes.push('\n');
    if (block.cells) {
      const rows = [];
      const start = i;
      for (; leaf.blocks[i]?.cells; i++) {
        const row = leaf.blocks[i],
          Cell = row.heading ? 'th' : 'td';
        rows.push(
          <tr key={i}>
            {row.cells!.map((v, j) => (
              <Cell key={j}>
                {j ? '\t' : i > start ? '\n' : ''}
                {v}
              </Cell>
            ))}
          </tr>,
        );
      }
      i--;
      nodes.push(
        <div className="rr-table" key={start}>
          <table>
            <tbody>{rows}</tbody>
          </table>
        </div>,
      );
      continue;
    }
    const Tag = kind === 'li' ? 'p' : kind === 'image' ? 'div' : kind;
    nodes.push(
      src ? (
        <BrowserImage key={i} src={src} alt="Document illustration" />
      ) : (
        <Tag key={i} className={'rr-block-' + kind}>
          {inlineText(block, go)}
        </Tag>
      ),
    );
  }
  return nodes;
}

type Props = DrawProps & {
  rotation: number;
  current: boolean;
  book: Book;
  leaf: Leaf;
  page: number;
  reflow: boolean;
  marks: Mark[];
  hits: Hit[];
  active?: Hit;
  go: (page: number) => void;
};
export const Surface = memo(function Surface({
  current,
  rotation,
  brush,
  onInk,
  editPin,
  book,
  leaf,
  page,
  reflow,
  marks,
  hits,
  active,
  go,
}: Props) {
  const host = useRef<HTMLElement>(null),
    raster = useRef<HTMLDivElement>(null),
    ink = useRef<HTMLDivElement>(null);
  const [visible, show] = useState(false),
    [failed, error] = useState(false);
  const pdf = book.pdf,
    original = !!(pdf || leaf.image) && !(reflow && leaf.text.trim());
  useEffect(() => {
    // Keep a short buffer across a quick change of scroll direction. Avoid
    // discarding a page on every intersection boundary crossing.
    let release: ReturnType<typeof setTimeout> | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(release);
        if (entry.isIntersecting) show(true);
        else if (
          entry.boundingClientRect.top < innerHeight * 4 &&
          entry.boundingClientRect.bottom > -innerHeight * 3
        )
          release = setTimeout(() => show(false), 260);
        else show(false);
      },
      { rootMargin: '950px 0px' },
    );
    observer.observe(host.current!);
    return () => {
      clearTimeout(release);
      observer.disconnect();
    };
  }, []);
  useEffect(() => {
    const root = raster.current;
    if (!visible || !pdf || !root || !original) return;
    const abort = new AbortController();
    const signal = abort.signal;
    let detach: (() => void) | undefined;
    let rendering: { cancel: () => void } | undefined,
      selection: { cancel: () => void } | undefined,
      version = 0;
    async function render(root: HTMLDivElement, width: number, seq: number) {
      if (!pdf || !width) return;
      const stale = () => signal.aborted || version !== seq;
      let release: (() => void) | undefined;
      try {
        release = await acquireReaderRender(signal);
        if (stale()) return;
        const p = await pdf.getPage(page + 1);
        if (stale()) return;
        const angle = (p.rotate + rotation) % 360;
        const base = p.getViewport({ scale: 1, rotation: angle }),
          scale = width / base.width;
        const viewport = p.getViewport({ scale, rotation: angle });
        if (
          !Number.isFinite(scale) ||
          !Number.isFinite(viewport.height) ||
          viewport.height > width * 20 ||
          viewport.height < width / 20
        )
          throw Error();
        const dpr = Math.min(
          devicePixelRatio || 1,
          2,
          Math.sqrt(5000000 / (viewport.width * viewport.height)),
          8192 / Math.max(viewport.width, viewport.height),
        );
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width * dpr);
        canvas.height = Math.ceil(viewport.height * dpr);
        canvas.setAttribute('aria-label', 'PDF page ' + (page + 1));
        const task = p.render({
          canvasContext: canvas.getContext('2d')!,
          viewport,
          transform: [dpr, 0, 0, dpr, 0, 0],
        });
        rendering = task;
        await task.promise;
        if (stale()) return;
        error(false);
        root.replaceChildren(canvas);
        if (dpr < 1) detach = sharpen(root, p, scale, angle);
        const pdfjs = await import('pdfjs-dist');
        if (stale()) return;
        const layer = document.createElement('div');
        layer.className = 'reader-text-layer';
        layer.style.setProperty('--scale-factor', String(scale));
        layer.dataset.words = String(page);
        root.appendChild(layer);
        const textLayer = new pdfjs.TextLayer({
          textContentSource: p.streamTextContent(),
          container: layer,
          viewport,
        });
        selection = textLayer;
        await textLayer.render();
        if (stale()) return;
        for (const br of layer.querySelectorAll('br')) br.replaceWith(document.createTextNode('\n'));
        root.dispatchEvent(new Event('paintmarks', { bubbles: true }));
        const links = await p.getAnnotations({ intent: 'display' });
        if (stale()) return;
        for (const link of links) {
          if (link.subtype !== 'Link' || !Array.isArray(link.rect)) continue;
          const url = typeof link.url === 'string' && safeLink(link.url);
          if (!url && !link.dest) continue;
          const el = document.createElement(url ? 'a' : 'button');
          el.className = 'reader-pdf-link';
          el.setAttribute('aria-label', url ? 'Open link: ' + url : 'Go to linked page');
          if (el instanceof HTMLAnchorElement && url) {
            el.href = url;
            el.rel = 'noopener noreferrer';
            el.target = '_blank';
          } else
            el.onclick = async () => {
              try {
                const dest = typeof link.dest === 'string' ? await pdf.getDestination(link.dest) : link.dest;
                if (!Array.isArray(dest)) return;
                const target = typeof dest[0] === 'number' ? dest[0] : await pdf.getPageIndex(dest[0]);
                if (!stale()) go(target);
              } catch {
                /* Ignore malformed destinations without executing embedded actions. */
              }
            };
          const [x, y, right, bottom] = viewport.convertToViewportRectangle(link.rect);
          Object.assign(el.style, {
            left: Math.min(x, right) + 'px',
            top: Math.min(y, bottom) + 'px',
            width: Math.abs(x - right) + 'px',
            height: Math.abs(y - bottom) + 'px',
          });
          root.appendChild(el);
        }
      } catch {
        if (!stale() && !root.querySelector('canvas')) error(true);
      } finally {
        release?.();
      }
    }
    let last = 0;
    const resize = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      if (width === last) return;
      last = width;
      detach?.();
      rendering?.cancel();
      selection?.cancel();
      void render(root, width, ++version);
    });
    resize.observe(root);
    return () => {
      abort.abort();
      resize.disconnect();
      detach?.();
      rendering?.cancel();
      selection?.cancel();
      root.replaceChildren();
    };
  }, [pdf, page, visible, original, go, rotation]);

  const previous = useRef<Hit | undefined>(undefined);
  useEffect(() => {
    const el = host.current!,
      layer = ink.current!;
    if (!visible) {
      layer.replaceChildren();
      return;
    }
    const regions: Paint[] = marks
      .filter((m) => m.page === page && m.quote && leaf.text.slice(m.start, m.end) === m.quote)
      .map((m) => ({
        ...m,
        line: m.kind === 'underline' || m.kind === 'strikethrough',
        strike: m.kind === 'strikethrough',
      }));
    for (const hit of hits)
      if (hit.page === page && hit !== active) regions.push({ ...hit, color: '#ffd254' });
    if (active && active.page === page) regions.push({ ...active, color: '#fcab32', active: true });
    const draw = () => {
      paint(
        el,
        layer,
        !original && leaf.clean !== undefined
          ? regions.map((r) => ({ ...r, ...readingSpan(leaf, r.start, r.end) }))
          : regions,
        active !== previous.current,
      );
      if (layer.childElementCount) previous.current = active;
    };
    const observer = new ResizeObserver(draw);
    observer.observe(el);
    el.addEventListener('paintmarks', draw);
    draw();
    return () => {
      observer.disconnect();
      el.removeEventListener('paintmarks', draw);
    };
  }, [marks, hits, active, visible, page, leaf, original]);
  const reading = leaf.clean ?? leaf.text;
  const caption =
    !original && pdf ? /\b(?:fig(?:ure)?|diagram|chart)\.?\s*\d[^\n]{0,150}(?:\n|$)/i.exec(reading) : null;
  const cut = caption ? caption.index + caption[0].length : reading.length;
  const figure = !original && pdf ? <Figures pdf={pdf} n={page} text={leaf.text} visible={visible} /> : null;
  return (
    <article
      ref={host}
      data-page={page}
      data-current={current}
      aria-label={leaf.label}
      className={original ? 'rr-leaf rr-fixed' : 'rr-leaf rr-prose'}
      style={original ? { aspectRatio: rotation % 180 ? 1 / (leaf.ratio ?? 1) : leaf.ratio } : undefined}
    >
      {original ? (
        pdf ? (
          <div key="raster" className="rr-raster" ref={raster} />
        ) : (
          visible && <BrowserImage src={leaf.image!} alt={leaf.label} onError={() => error(true)} />
        )
      ) : (
        <div key="prose" data-words={page} dir="auto">
          {leaf.blocks.length ? (
            blocksOf(leaf, go)
          ) : (
            <>
              <p>{reading.slice(0, cut)}</p>
              {figure}
              {cut < reading.length && <p>{reading.slice(cut)}</p>}
            </>
          )}
        </div>
      )}

      {visible && original && (brush || marks.some((m) => m.page === page && m.drawing)) && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            transform: 'rotate(' + rotation + 'deg)',
            ...(rotation % 180 && {
              width: (leaf.ratio ?? 1) * 100 + '%',
              height: 100 / (leaf.ratio ?? 1) + '%',
              top: '50%',
              left: '50%',
              translate: '-50% -50%',
            }),
          }}
        >
          <Drawing
            rotation={rotation}
            page={page}
            marks={marks}
            brush={brush}
            onInk={onInk}
            editPin={editPin}
          />
        </div>
      )}
      {failed && <p role="alert">This page could not be drawn. Try reading view or the next page.</p>}
      <div className="rr-ink" ref={ink} aria-hidden="true" />
    </article>
  );
});
