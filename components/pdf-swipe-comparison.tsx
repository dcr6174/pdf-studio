'use client';
import { useEffect, useState } from 'react';
import { comparePage } from './page-difference';
import Image from '@/components/browser-image';
import type { Loaded } from '@/lib/pdf-client';
import { ChevronLeft, ChevronRight, MoveHorizontal } from 'lucide-react';

/** Read-only, optional view. It never changes files, page order or download bytes. */
export function PDFSwipeComparison({ original, revised }: { original: Loaded; revised: Loaded }) {
  const [open, setOpen] = useState(false);
  return (
    <details className="pdf-swipe-disclosure" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>
        <MoveHorizontal size={18} aria-hidden="true" />
        Swipe comparison <span>Overlay & differences</span>
      </summary>
      <p>
        Compare matching page numbers. Red highlights show visual changes. Small differences may be missed and
        inserted pages can shift later matches.
      </p>
      {open && <SwipePages key={original.id + revised.id} original={original} revised={revised} />}
    </details>
  );
}
function SwipePages({ original, revised }: { original: Loaded; revised: Loaded }) {
  const count = Math.max(original.pages, revised.pages);
  const [page, setPage] = useState(0);
  const [position, setPosition] = useState(50);
  const [mode, setMode] = useState('Swipe');
  const [zoom, setZoom] = useState(100);
  const [preview, setPreview] = useState<Awaited<ReturnType<typeof comparePage>>>();
  const [scan, setScan] = useState(false);
  const [message, setMessage] = useState('');
  const current = preview?.page === page ? preview : undefined;
  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    async function update() {
      if (scan || !current) setMessage('');
      if (scan) {
        for (let offset = 1; offset < count; offset++) {
          const index = (page + offset) % count;
          setMessage('Checking page ' + (index + 1) + '…');
          const result = await comparePage(original, revised, index, signal, false);
          signal.throwIfAborted();
          if (result.changed) {
            setPage(index);
            setScan(false);
            return;
          }
        }
        setScan(false);
        setMessage('No other visual changes detected.');
      } else if (!current) {
        const result = await comparePage(original, revised, page, signal, true);
        if (!signal.aborted) setPreview(result);
      }
    }
    void update().catch(() => {
      if (!signal.aborted) {
        setScan(false);
        setMessage('Preview unavailable. Try another page or use the side-by-side view.');
      }
    });
    return () => controller.abort();
  }, [original, revised, count, page, scan, current]);
  const paired = current?.before && current.after;
  const diff = mode === 'Difference' && current?.difference;
  const slider = paired && (mode === 'Swipe' || mode === 'Overlay');
  const modes = ['Swipe', 'Overlay', 'Difference', 'Original', 'Revised'];
  return (
    <div className="pdf-swipe-pages">
      <div className="pdf-swipe-navigation" style={{ flexWrap: 'wrap', gap: 6 }}>
        {modes.map((label) => (
          <button
            key={label}
            type="button"
            style={{
              padding: '0 10px',
              background: mode === label ? 'var(--primary)' : undefined,
              color: mode === label ? 'var(--primary-foreground)' : undefined,
            }}
            aria-pressed={mode === label}
            onClick={() => setMode(label)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="pdf-swipe-navigation" style={{ flexWrap: 'wrap', gap: 8 }}>
        <button
          type="button"
          aria-label="Previous comparison page"
          disabled={scan || page === 0}
          onClick={() => setPage(page - 1)}
        >
          <ChevronLeft size={18} />
        </button>
        <span>
          Page {page + 1} / {count}
        </span>
        <button
          type="button"
          aria-label="Next comparison page"
          disabled={scan || page >= count - 1}
          onClick={() => setPage(page + 1)}
        >
          <ChevronRight size={18} />
        </button>
        <button
          type="button"
          style={{ padding: '0 12px' }}
          disabled={count < 2}
          onClick={() => {
            setMessage('');
            setScan(!scan);
          }}
        >
          {scan ? 'Stop scan' : 'Next changed page'}
        </button>
        <select
          aria-label="Comparison zoom"
          style={{ minHeight: 44 }}
          value={zoom}
          onChange={(e) => setZoom(Number(e.target.value))}
        >
          {[100, 150, 200, 300].map((n) => (
            <option key={n} value={n}>
              {n}%
            </option>
          ))}
        </select>
      </div>
      <p role="status">
        {message ||
          (!current
            ? 'Opening comparison page…'
            : !paired
              ? current.before
                ? 'Only in original'
                : 'Only in revision'
              : !current.difference
                ? 'Page dimensions differ. Use Swipe or Overlay to review.'
                : current.changed
                  ? 'Visual changes detected'
                  : 'No visual changes detected')}
      </p>
      {current && (
        <>
          <div
            style={{ overflow: 'auto', maxHeight: '70vh' }}
            tabIndex={0}
            role="region"
            aria-label="Synchronized comparison preview"
          >
            <div className="pdf-swipe-frame" style={{ aspectRatio: current.ratio, width: zoom + '%' }}>
              {diff ? (
                <div className="pdf-swipe-image">
                  <Image unoptimized src={diff} width={1000} height={1400} alt="Visual changes in red" />
                </div>
              ) : (
                <>
                  {current.after && (
                    <div className="pdf-swipe-image">
                      <Image
                        unoptimized
                        src={current.after}
                        width={1000}
                        height={1400}
                        alt={'Revised PDF, page ' + (page + 1)}
                        draggable={false}
                      />
                    </div>
                  )}
                  {current.before && (
                    <div
                      className="pdf-swipe-image pdf-swipe-before"
                      style={{
                        clipPath:
                          paired && mode === 'Swipe' ? 'inset(0 ' + (100 - position) + '% 0 0)' : undefined,
                        opacity: !paired
                          ? 1
                          : mode === 'Revised'
                            ? 0
                            : mode === 'Overlay' || mode === 'Difference'
                              ? position / 100
                              : 1,
                      }}
                    >
                      <Image
                        unoptimized
                        src={current.before}
                        width={1000}
                        height={1400}
                        alt={'Original PDF, page ' + (page + 1)}
                        draggable={false}
                      />
                    </div>
                  )}
                  {slider && mode === 'Swipe' && (
                    <>
                      <span className="pdf-swipe-label pdf-swipe-original">Original</span>
                      <span className="pdf-swipe-label pdf-swipe-revised">Revised</span>
                      <span className="pdf-swipe-divider" style={{ left: position + '%' }} aria-hidden="true">
                        <MoveHorizontal size={22} />
                      </span>
                      <input
                        className="pdf-swipe-range"
                        type="range"
                        value={position}
                        onChange={(e) => setPosition(Number(e.target.value))}
                        aria-label="Original versus revised comparison"
                      />
                    </>
                  )}
                </>
              )}
            </div>
          </div>
          {slider && mode === 'Overlay' && (
            <label>
              Original opacity · {position}%
              <input
                style={{ width: '100%' }}
                type="range"
                value={position}
                onChange={(e) => setPosition(Number(e.target.value))}
              />
            </label>
          )}
        </>
      )}
    </div>
  );
}
