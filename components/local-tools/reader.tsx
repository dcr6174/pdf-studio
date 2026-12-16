/* eslint-disable @next/next/no-img-element -- Local File and canvas URLs must stay on the device. */
import { useEffect, useRef, useState } from 'react';
import type { Book } from '@/lib/reading/model';
import type { Labels } from './operations';
import { ChevronLeft, ChevronRight, Volume2 } from 'lucide-react';

export function Reader({ book, t }: { book: Book; t: Labels }) {
  const [page, go] = useState(0),
    [zoom, setZoom] = useState(100),
    [query, search] = useState(''),
    [text, setText] = useState(''),
    [error, fail] = useState('');
  const host = useRef<HTMLDivElement>(null);
  const [reading, setReading] = useState(false);
  useEffect(() => {
    let active = true,
      cancel = () => {};
    const target = host.current!;
    target.replaceChildren();
    async function load() {
      fail('');
      setText('');
      setReading(false);
      if (!book.pdf) {
        setText(book.pages[page].text);
        return;
      }
      const pdfPage = await book.pdf.getPage(page + 1);
      if (!active) return;
      const base = pdfPage.getViewport({ scale: 1 });
      const viewport = pdfPage.getViewport({
        scale: Math.min(1800 / base.width, Math.sqrt(8000000 / (base.width * base.height))),
      });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const job = pdfPage.render({ canvasContext: canvas.getContext('2d')!, viewport });
      cancel = () => job.cancel();
      await job.promise;
      if (active) target.replaceChildren(canvas);
      const { readLeaf } = await import('@/lib/reading/open');
      const leaf = await readLeaf(book, page);
      if (active) setText(leaf.text);
    }
    void load().catch(() => {
      if (active) fail(t.failed);
    });
    return () => {
      active = false;
      cancel();
      window.speechSynthesis?.cancel();
    };
  }, [book, page, t.failed]);
  function speak() {
    if (reading) {
      speechSynthesis.cancel();
      setReading(false);
      return;
    }
    const s = new SpeechSynthesisUtterance(text);
    const lang = /[\u0c00-\u0c7f]/.test(text) ? 'te' : /[\u0900-\u097f]/.test(text) ? 'hi' : 'en';
    const voice = speechSynthesis.getVoices().find((v) => v.localService && v.lang.startsWith(lang));
    if (!voice) {
      fail(t.noVoice);
      return;
    }
    fail('');
    s.voice = voice;
    s.lang = voice.lang;
    s.onend = s.onerror = () => setReading(false);
    setReading(true);
    speechSynthesis.speak(s);
  }
  const matches = query ? text.toLocaleLowerCase().split(query.toLocaleLowerCase()) : [];
  const leaf = book.pages[page];
  return (
    <div className="lt-reader">
      <div className="lt-row">
        <button disabled={!page} onClick={() => go(page - 1)} aria-label={t.previous}>
          <ChevronLeft />
        </button>
        <label>
          {t.page}
          <input
            type="number"
            min={1}
            max={book.pages.length}
            value={page + 1}
            onChange={(e) => {
              const n = e.target.valueAsNumber;
              if (Number.isInteger(n) && n > 0 && n <= book.pages.length) go(n - 1);
            }}
          />
        </label>
        <span>/ {book.pages.length}</span>
        <button disabled={page === book.pages.length - 1} onClick={() => go(page + 1)} aria-label={t.next}>
          <ChevronRight />
        </button>
        <label>
          {t.zoom}
          <select value={zoom} onChange={(e) => setZoom(Number(e.target.value))}>
            {[75, 100, 125, 150, 200, 250].map((n) => (
              <option key={n} value={n}>
                {n}%
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="lt-scroll">
        <div style={{ width: zoom + '%' }} className="lt-sheet" ref={host} aria-label={t.preview} />
        {leaf.image && (
          <div style={{ width: zoom + '%' }}>
            <img alt={t.preview} src={leaf.image} />
          </div>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {text && (
        <>
          <div className="lt-row">
            <input
              type="search"
              placeholder={t.search}
              aria-label={t.search}
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            {query && <output>{matches.length - 1}</output>}
            {'speechSynthesis' in window && (
              <button type="button" onClick={speak}>
                <Volume2 size={17} />
                {reading ? t.stop : t.speak}
              </button>
            )}
          </div>
          <details open={!book.pdf || !!query}>
            <summary>{t.text}</summary>
            <div className="lt-text" style={{ fontSize: zoom + '%' }}>
              {query
                ? text
                    .split(new RegExp('(' + query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'))
                    .map((s, i) => (i % 2 ? <mark key={i}>{s}</mark> : s))
                : text}
            </div>
          </details>
        </>
      )}
    </div>
  );
}
