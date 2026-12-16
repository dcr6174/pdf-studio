/* eslint-disable @next/next/no-img-element -- Local File and canvas URLs must stay on the device. */
import { useState, useEffect, useRef } from 'react';
import { render, type Loaded } from '@/lib/pdf-client';
import { withText, type Labels, type Stamp, type Patch } from './operations';
import type { ToolKey } from '@/lib/merge-guide/routes';

type Props = {
  id: ToolKey;
  t: Labels;
  file: Loaded;
  page: number;
  patch: Patch | null;
  setPatch: (p: Patch | null) => void;
  stamp: Stamp | null;
  setStamp: (s: Stamp | null) => void;
};
export function Preview({ id, t, file, page, patch, setPatch, stamp, setStamp }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<{ index: number; text: string }[]>([]);
  const [failed, fail] = useState(false),
    [ratio, setRatio] = useState(0.75);
  const pad = useRef<HTMLCanvasElement>(null);
  const [name, setName] = useState('');
  const [drawn, draw] = useState(false);
  useEffect(() => {
    if (file.image || !host.current) return;
    const controller = new AbortController();
    const { signal } = controller;
    const target = host.current;
    async function load() {
      const canvas = await render(file.bytes, page, 1.3, undefined, 0, signal);
      if (signal.aborted) {
        canvas.width = 0;
        return;
      }
      setRatio(canvas.width / canvas.height);
      target.replaceChildren(canvas);
      if (id === 'edit') {
        const items = await withText(file, (doc) => doc.objects(page));
        if (!signal.aborted) setLines(items.filter((o) => o.text.trim()));
      }
    }
    void load().catch(() => {
      if (!signal.aborted) fail(true);
    });
    return () => {
      controller.abort();
      target.replaceChildren();
    };
  }, [file, page, id]);
  function update(image: string, width = stamp?.w ?? 0.28) {
    const h = Math.min(0.45, (width * ratio) / 4),
      w = (h * 4) / ratio;
    setStamp({ image, w, h, x: Math.min(1 - w, stamp?.x ?? 0.1), y: Math.min(1 - h, stamp?.y ?? 0.7) });
  }
  function typed(value: string) {
    const canvas = pad.current!,
      ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 800, 200);
    draw(false);
    setName(value);
    if (!value.trim()) {
      setStamp(null);
      return;
    }
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#153468';
    ctx.font = 'italic 108px serif';
    ctx.fillText(value, 400, 100, 760);
    update(canvas.toDataURL());
  }
  function move(x: number, y: number) {
    if (stamp)
      setStamp({
        ...stamp,
        x: Math.max(0, Math.min(1 - stamp.w, x)),
        y: Math.max(0, Math.min(1 - stamp.h, y)),
      });
  }
  return (
    <>
      <div
        className="lt-preview"
        role={id === 'sign' ? 'button' : undefined}
        tabIndex={id === 'sign' ? 0 : undefined}
        aria-label={id === 'sign' ? t.position : t.preview}
        onKeyDown={(e) => {
          if (!stamp) return;
          const { x, y } = stamp;
          if (e.key.startsWith('Arrow')) e.preventDefault();
          if (e.key === 'ArrowUp') move(x, y - 0.02);
          if (e.key === 'ArrowDown') move(x, y + 0.02);
          if (e.key === 'ArrowLeft') move(x - 0.02, y);
          if (e.key === 'ArrowRight') move(x + 0.02, y);
        }}
        onClick={(e) => {
          if (!stamp) return;
          const r = e.currentTarget.getBoundingClientRect();
          move((e.clientX - r.left) / r.width - stamp.w / 2, (e.clientY - r.top) / r.height - stamp.h / 2);
        }}
      >
        {file.image ? <img alt={t.preview} src={file.image} /> : <div ref={host} />}
        {stamp && (
          <img
            className="lt-stamp"
            alt=""
            src={stamp.image}
            style={{
              left: 100 * stamp.x + '%',
              top: 100 * stamp.y + '%',
              width: 100 * stamp.w + '%',
              height: 100 * stamp.h + '%',
            }}
          />
        )}
      </div>
      {failed && <p role="alert">{t.invalid}</p>}
      {id === 'edit' && (
        <>
          <label>
            {t.editHint}
            <select
              value={patch?.index ?? ''}
              onChange={(e) => {
                const item = lines.find((l) => String(l.index) === e.target.value);
                setPatch(item ? { index: item.index, value: item.text } : null);
              }}
            >
              <option value="">{lines.length ? t.editHint : t.missing}</option>
              {lines.map((line) => (
                <option key={line.index} value={line.index}>
                  {line.text}
                </option>
              ))}
            </select>
          </label>
          {patch && (
            <label>
              {t.change}
              <input
                type="text"
                value={patch.value}
                onChange={(e) => setPatch({ ...patch, value: e.target.value })}
              />
            </label>
          )}
        </>
      )}
      {id === 'sign' && (
        <div className="lt-sign">
          <label>
            {t.name}
            <input
              type="text"
              autoComplete="off"
              maxLength={70}
              value={name}
              onChange={(e) => typed(e.target.value)}
            />
          </label>
          <span>{t.draw}</span>
          <canvas
            ref={pad}
            width="800"
            height="200"
            style={{ touchAction: 'none' }}
            aria-label={t.draw}
            onPointerDown={(e) => {
              const c = e.currentTarget;
              c.setPointerCapture(e.pointerId);
              const ctx = c.getContext('2d')!,
                r = c.getBoundingClientRect();
              if (!drawn) {
                ctx.clearRect(0, 0, 800, 200);
                setName('');
                setStamp(null);
                draw(true);
              }
              ctx.lineWidth = 5;
              ctx.lineCap = 'round';
              ctx.strokeStyle = '#153468';
              ctx.beginPath();
              ctx.moveTo(((e.clientX - r.left) * 800) / r.width, ((e.clientY - r.top) * 200) / r.height);
            }}
            onPointerMove={(e) => {
              const c = e.currentTarget;
              if (!c.hasPointerCapture(e.pointerId)) return;
              const ctx = c.getContext('2d')!,
                r = c.getBoundingClientRect();
              ctx.lineTo(((e.clientX - r.left) * 800) / r.width, ((e.clientY - r.top) * 200) / r.height);
              ctx.stroke();
            }}
            onPointerUp={(e) => {
              const c = e.currentTarget;
              if (
                c
                  .getContext('2d')!
                  .getImageData(0, 0, 800, 200)
                  .data.some((x) => x)
              )
                update(c.toDataURL());
            }}
          />
          <button onClick={() => typed('')}>{t.clear}</button>
          {stamp && (
            <label>
              {t.size}
              <input
                type="range"
                min=".1"
                max=".6"
                step=".01"
                value={stamp.w}
                onChange={(e) => update(stamp.image, e.target.valueAsNumber)}
              />
              {t.position}
            </label>
          )}
        </div>
      )}
    </>
  );
}
