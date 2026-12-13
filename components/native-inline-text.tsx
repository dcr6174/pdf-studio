'use client';
import { createPortal } from 'react-dom';
import { useEffect, useLayoutEffect, useRef, useState, type RefObject, type PointerEvent } from 'react';
import type { TextObject } from '@/lib/text-worker-protocol';
import { editingFonts } from '@/lib/editing-font-catalog';
import type { EditingFont } from '@/lib/text-fonts';

import type { FrameOptions } from '@/lib/text-frame';

export type TextClick = { fraction: number; object: TextObject; time: number; word: boolean };
type Props = {
  click?: TextClick;
  geometry: FrameOptions;
  maxWidth?: number;
  pageHeight: number;
  onGeometry: (next: FrameOptions) => void;
  showOriginal: boolean;
  compact: boolean;
  dock: RefObject<HTMLDivElement | null>;
  objects: TextObject[];
  scanBounds?: { left: number; top: number; width: number; height: number };
  pageWidth: number;
  value: string;
  fontSize: number;
  color: string;
  lineHeight: number;
  spacing: number;
  paragraph: boolean;
  direction: 'auto' | 'ltr' | 'rtl';
  inputRef: RefObject<HTMLTextAreaElement | null>;
  onChange: (value: string, caret: number) => void;
  onDone: () => void;
  onCancel: () => void;
  onSettings: () => void;
  background: string;
  fontChoice: string;
  uploadedFont?: EditingFont;
  fit: boolean;
};
export function InlinePDFText({
  geometry,
  maxWidth,
  pageHeight,
  onGeometry,
  click,
  showOriginal,
  compact,
  dock,
  objects,
  scanBounds,
  pageWidth,
  value,
  fontSize,
  color,
  lineHeight,
  spacing,
  paragraph,
  direction,
  inputRef,
  onChange,
  onDone,
  onCancel,
  onSettings,
  background,
  fontChoice,
  uploadedFont,
  fit,
}: Props) {
  const frame = useRef<HTMLDivElement>(null),
    [scale, setScale] = useState(1),
    [previewFont, setPreviewFont] = useState(''),
    [measured, setMeasured] = useState(0);
  const [rows, setRows] = useState(1);
  const drag = useRef<{ x: number; y: number; start: FrameOptions; width: number; resize: boolean } | null>(
    null,
  );
  const firstClick = useRef(click);
  const left = scanBounds?.left ?? Math.min(...objects.map((o) => o.left)),
    top = scanBounds?.top ?? Math.min(...objects.map((o) => o.top));
  const originalWidth = scanBounds?.width ?? Math.max(...objects.map((o) => o.left + o.width)) - left,
    height = scanBounds?.height ?? Math.max(...objects.map((o) => o.top + o.height)) - top;
  const multiline = paragraph || /[\r\n]/.test(value);
  const font = objects[0]?.font ?? '';
  const baseWidth = originalWidth * pageWidth,
    available = maxWidth ?? baseWidth;
  const width =
    geometry.width ??
    (multiline || (geometry.align && geometry.align !== 'left')
      ? baseWidth
      : Math.min(available, Math.max(baseWidth, measured + 2)));
  const textScale = fit && !multiline && measured > width ? Math.max(0.5, width / measured) : 1;
  const weight = fontChoice === 'auto' && /bold/i.test(font) ? 700 : 400;
  const slant = fontChoice === 'auto' && /italic|oblique/i.test(font) ? 'italic' : 'normal';
  const widthPx = width * scale;
  function begin(e: PointerEvent<HTMLButtonElement>, resize: boolean) {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, start: geometry, width, resize };
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    if (!drag.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const { x, y, start, width: initial, resize } = drag.current;
    const dx = (e.clientX - x) / scale,
      dy = (e.clientY - y) / scale;
    const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
    onGeometry(
      resize
        ? { ...start, width: clamp(initial + dx, 4, (1 - left) * pageWidth - (start.dx ?? 0) - 3) }
        : {
            ...start,
            dx: clamp((start.dx ?? 0) + dx, -left * pageWidth, (1 - left) * pageWidth - initial - 3),
            dy: clamp((start.dy ?? 0) + dy, -top * pageHeight, (1 - top - height) * pageHeight - 3),
          },
    );
  }
  function handle(resize: boolean) {
    return (
      <button
        type="button"
        aria-label={resize ? 'Resize text box' : 'Move text box'}
        className={resize ? 'nt-size-handle' : 'nt-move-handle'}
        title={resize ? 'Drag to change width' : 'Drag to move text'}
        onPointerDown={(e) => begin(e, resize)}
        onPointerMove={move}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
        onKeyDown={(e) => {
          const x = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
          const y = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
          if (!x && !y) return;
          e.preventDefault();
          onGeometry(
            resize
              ? { ...geometry, width: Math.max(4, width + x) }
              : { ...geometry, dx: (geometry.dx ?? 0) + x, dy: (geometry.dy ?? 0) + y },
          );
        }}
      >
        {resize ? '↔' : '✥'}
      </button>
    );
  }
  const family = /courier|mono/i.test(font)
    ? 'monospace'
    : /times|serif/i.test(font)
      ? 'serif'
      : 'Arial, sans-serif';
  const displayedFamily = previewFont === fontChoice ? `"PDFInline-${fontChoice}", ${family}` : family;
  useEffect(() => {
    let valid = true;
    void document.fonts.ready.then(() => {
      if (!valid) return;
      const context = document.createElement('canvas').getContext('2d');
      if (!context) return;
      context.font = `${slant} ${weight} ${fontSize}px ${displayedFamily}`;
      const measured = context.measureText(value).width + Math.max(0, value.length - 1) * spacing;
      setMeasured(measured);
    });
    return () => {
      valid = false;
    };
  }, [value, fontSize, displayedFamily, spacing, slant, weight]);
  useEffect(() => {
    const page = frame.current?.parentElement;
    if (!page) return;
    const update = () => setScale(page.getBoundingClientRect().width / pageWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(page);
    return () => observer.disconnect();
  }, [pageWidth]);
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el || compact || !multiline) return;
    el.style.setProperty('height', '1px', 'important');
    const needed = Math.ceil(el.scrollHeight / (scale * fontSize * lineHeight) - 0.03);
    el.style.removeProperty('height');
    if (Number.isFinite(needed)) setRows(Math.min(400, Math.max(1, needed)));
  }, [inputRef, compact, multiline, scale, fontSize, lineHeight, value, widthPx, displayedFamily]);
  useLayoutEffect(() => {
    const el = inputRef.current,
      hit = firstClick.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    if (hit) {
      const ctx = document.createElement('canvas').getContext('2d')!;
      ctx.font = `${slant} ${weight} ${fontSize}px ${displayedFamily}`;
      const text = hit.object.text.trim(),
        full = ctx.measureText(text).width;
      let offset = 0,
        prev = 0;
      const fraction =
        direction === 'rtl' || (direction === 'auto' && /^[\u0590-\u08ff]/u.test(text))
          ? 1 - hit.fraction
          : hit.fraction;
      for (const { index, segment } of new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(
        text,
      )) {
        const next = ctx.measureText(text.slice(0, index + segment.length)).width;
        if (fraction * full < (prev + next) / 2) break;
        offset = index + segment.length;
        prev = next;
      }
      const before = objects.slice(
        0,
        objects.findIndex((o) => o.index === hit.object.index),
      );
      let cursor = 0;
      for (const o of before)
        cursor = Math.max(cursor, el.value.indexOf(o.text.trim(), cursor) + o.text.trim().length);
      const start = Math.max(0, el.value.indexOf(text, cursor)) + offset;
      el.setSelectionRange(start, start);
      if (hit.word) selectWord(el);
    }
    frame.current?.scrollIntoView({ block: compact ? 'center' : 'nearest', inline: 'nearest' });
    // Initial pointer placement only. Re-running while typing would move the caret.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputRef, compact]);
  function selectWord(el: HTMLTextAreaElement) {
    const at = el.selectionStart;
    for (const w of new Intl.Segmenter(undefined, { granularity: 'word' }).segment(el.value)) {
      if (w.isWordLike && w.index <= at && at <= w.index + w.segment.length) {
        el.setSelectionRange(w.index, w.index + w.segment.length);
        break;
      }
    }
  }
  useEffect(() => {
    const preset = editingFonts.find((f) => f[0] === fontChoice);
    if (!preset && !uploadedFont) return;
    let valid = true;
    const face = new FontFace(
      'PDFInline-' + fontChoice,
      uploadedFont ? (uploadedFont.bytes.slice().buffer as ArrayBuffer) : `url("${preset![2]}")`,
    );
    void face
      .load()
      .then((loaded) => {
        if (valid) {
          document.fonts.add(loaded);
          setPreviewFont(fontChoice);
        }
      })
      .catch(() => {});
    return () => {
      valid = false;
      document.fonts.delete(face);
    };
  }, [fontChoice, uploadedFont]);
  const preview = {
    color,
    textDecoration: geometry.underline ? 'underline' : 'none',
    textAlign: geometry.align,
    fontSize: `${fontSize * scale * textScale}px`,
    fontFamily: displayedFamily,
    fontWeight: fontChoice === 'auto' && /bold/i.test(font) ? 700 : 400,
    fontStyle:
      fontChoice === 'auto' && /italic|oblique/i.test(font) ? ('italic' as const) : ('normal' as const),
    lineHeight: multiline ? lineHeight : 1.15,
    letterSpacing: `${spacing * scale}px`,
    background,
  };
  const field = (
    <textarea
      ref={inputRef}
      aria-label="Edit text on PDF"
      aria-describedby="nt-inline-help"
      className="nt-inline-input"
      dir={direction}
      rows={multiline ? Math.max(2, value.split('\n').length) : 1}
      wrap={multiline || compact ? 'soft' : 'off'}
      value={value}
      onClick={(e) => {
        const hit = firstClick.current;
        if (hit && !compact && e.detail === 1 && Date.now() - hit.time < 410) selectWord(e.currentTarget);
        firstClick.current = undefined;
      }}
      spellCheck
      style={compact ? undefined : preview}
      onChange={(e) => onChange(e.target.value, e.target.selectionStart)}
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing) return;
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onCancel();
        } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          onDone();
        }
      }}
    />
  );
  const lines = Math.max(rows, value.split('\n').length);
  return (
    <>
      {!showOriginal && (geometry.dx || geometry.dy || geometry.width !== undefined) ? (
        <div
          className="nt-old-box"
          style={{
            left: left * 100 + '%',
            top: top * 100 + '%',
            width: originalWidth * 100 + '%',
            height: height * 100 + '%',
            background,
          }}
        />
      ) : null}
      <div
        ref={frame}
        className="nt-inline-frame"
        style={{
          visibility: showOriginal ? 'hidden' : 'visible',
          left: (left + (geometry.dx ?? 0) / pageWidth) * 100 + '%',
          top: (top + (geometry.dy ?? 0) / pageHeight) * 100 + '%',
          width: widthPx + 'px',
          height: `max(${height * 100}%, ${fontSize * scale * (multiline ? lineHeight * lines : 1.15)}px)`,
          background,
        }}
      >
        {compact && dock.current ? (
          <>
            <div className="nt-live-line" aria-hidden="true" dir={direction} style={preview}>
              {value}
            </div>
            {createPortal(
              <>
                {field}
                <div className="nt-inline-toolbar" role="group" aria-label="On-page text actions">
                  <button type="button" onClick={onDone}>
                    Done
                  </button>
                  <button type="button" onClick={onCancel}>
                    Cancel
                  </button>
                  <button type="button" onClick={onSettings}>
                    Style
                  </button>
                </div>
              </>,
              dock.current,
            )}
          </>
        ) : (
          field
        )}
        {maxWidth !== undefined && (
          <>
            {handle(false)}
            {handle(true)}
          </>
        )}
        <span id="nt-inline-help" className="nt-visually-hidden">
          Type directly on the PDF. Enter starts a new line. Ctrl or Command plus Enter saves. Escape cancels.
        </span>
      </div>
    </>
  );
}
