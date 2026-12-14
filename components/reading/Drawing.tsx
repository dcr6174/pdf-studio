import { useEffect, useRef, type PointerEvent } from 'react';
import { Check, Undo2, Redo2 } from 'lucide-react';
import type { Brush, DrawingTool, Mark, Point } from '@/lib/reading/model';
import { paintStroke, eraseHit } from '@/lib/reading/ink';
import { clamp } from '@/lib/reading/formats';
import { Icon } from './Controls';

const tools: DrawingTool[] = [
  'Pen',
  'Pencil',
  'Marker',
  'Highlighter',
  'Eraser',
  'Line',
  'Arrow',
  'Rectangle',
  'Ellipse',
  'Sticky note',
  'Callout',
];
export const initialBrush: Brush = { tool: 'Pen', color: '#07745a', width: 4 };
export function Palette({
  brush,
  set,
  done,
  undo,
  redo,
}: {
  brush: Brush;
  set: (v: Brush) => void;
  done: () => void;
  undo?: () => void;
  redo?: () => void;
}) {
  return (
    <div role="toolbar" aria-label="Drawing tools" className="rr-palette">
      <select
        aria-label="Drawing tool"
        value={brush.tool}
        onChange={(e) => {
          const tool = e.target.value as DrawingTool;
          set({ ...brush, tool, color: tool === 'Highlighter' ? '#ffc827' : brush.color });
        }}
      >
        {tools.map((t) => (
          <option key={t}>{t}</option>
        ))}
      </select>
      <input
        type="color"
        aria-label="Ink color"
        value={brush.color}
        onChange={(e) => set({ ...brush, color: e.target.value })}
      />
      <input
        type="range"
        min={1}
        max={18}
        aria-label="Stroke width"
        value={brush.width}
        onChange={(e) => set({ ...brush, width: Number(e.target.value) })}
      />
      <Icon label="Undo stroke" disabled={!undo} action={() => undo?.()}>
        <Undo2 />
      </Icon>
      <Icon label="Redo stroke" disabled={!redo} action={() => redo?.()}>
        <Redo2 />
      </Icon>
      <Icon label="Finish drawing" on action={done}>
        <Check />
      </Icon>
    </div>
  );
}
export type DrawProps = {
  brush?: Brush;
  onInk: (mark: Mark, remove?: boolean) => void;
  editPin: (mark: Mark) => void;
};
export function Drawing({
  page,
  marks,
  brush,
  onInk,
  editPin,
  rotation,
}: DrawProps & { page: number; marks: Mark[]; rotation: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const preview = useRef<Mark | null>(null);
  const pointer = useRef<number | null>(null);
  function redraw(el: HTMLCanvasElement) {
    const ctx = el.getContext('2d')!;
    ctx.clearRect(0, 0, el.width, el.height);
    for (const mark of marks) if (mark.page === page && mark.drawing) paintStroke(ctx, mark);
    if (preview.current) paintStroke(ctx, preview.current);
  }
  useEffect(() => {
    const el = ref.current!;
    const observer = new ResizeObserver(() => {
      const ratio = Math.min(
        2,
        Math.sqrt(3500000 / Math.max(1, el.clientWidth * el.clientHeight)),
        4096 / Math.max(1, el.clientWidth, el.clientHeight),
      );
      el.width = Math.max(1, Math.round(el.clientWidth * ratio));
      el.height = Math.max(1, Math.round(el.clientHeight * ratio));
      redraw(el);
    });
    observer.observe(el);
    return () => observer.disconnect();
  });
  function point(e: PointerEvent<HTMLCanvasElement>): Point {
    const r = e.currentTarget.getBoundingClientRect();
    const x = clamp((e.clientX - r.left) / r.width, 0, 1);
    const y = clamp((e.clientY - r.top) / r.height, 0, 1);
    return {
      ...(rotation === 90
        ? { x: y, y: 1 - x }
        : rotation === 180
          ? { x: 1 - x, y: 1 - y }
          : rotation === 270
            ? { x: 1 - y, y: x }
            : { x, y }),
      pressure: e.pointerType === 'pen' && e.pressure ? e.pressure : 0.5,
    };
  }
  function down(e: PointerEvent<HTMLCanvasElement>) {
    if (!brush || pointer.current !== null || e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    const p = point(e),
      el = e.currentTarget;
    if (brush.tool === 'Eraser') {
      const tmp = document.createElement('canvas');
      tmp.width = 800;
      tmp.height = Math.min(2400, Math.round((800 * el.height) / el.width));
      const ctx = tmp.getContext('2d', { willReadFrequently: true })!;
      const hit = marks.findLast((m) => m.page === page && m.drawing && eraseHit(ctx, m, p));
      if (hit) onInk(hit, true);
      return;
    }
    pointer.current = e.pointerId;
    el.setPointerCapture(e.pointerId);
    preview.current = {
      page,
      kind: 'drawing',
      id: crypto.randomUUID(),
      start: 0,
      end: 0,
      note: '',
      quote: '',
      time: Date.now(),
      fraction: p.y,
      color: brush.color,
      drawing: { width: brush.width, tool: brush.tool, points: [p] },
    };
    redraw(el);
  }
  function move(e: PointerEvent<HTMLCanvasElement>) {
    const drawing = preview.current?.drawing;
    if (pointer.current !== e.pointerId || !drawing) return;
    if (['Pen', 'Pencil', 'Marker', 'Highlighter'].includes(drawing.tool)) {
      if (drawing.points.length < 12000) drawing.points.push(point(e));
    } else if (drawing.tool !== 'Sticky note' && preview.current) {
      preview.current = {
        ...preview.current,
        drawing: { ...drawing, points: [drawing.points[0], point(e)] },
      };
    }
    redraw(e.currentTarget);
  }
  function finish(e: PointerEvent<HTMLCanvasElement>) {
    if (pointer.current !== e.pointerId) return;
    const item = preview.current;
    pointer.current = null;
    preview.current = null;
    if (item && e.type !== 'pointercancel') onInk(item);
    redraw(e.currentTarget);
  }
  return (
    <>
      <canvas
        aria-label={'Drawing layer on page ' + (page + 1)}
        ref={ref}
        className={'rr-draw' + (brush ? ' rr-draw-active' : '')}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={finish}
        onPointerCancel={finish}
        onClick={(e) => e.stopPropagation()}
      />
      {!brush &&
        marks
          .filter((m) => m.page === page && m.drawing?.tool === 'Sticky note')
          .map((m) => (
            <button
              className="rr-pin"
              key={m.id}
              aria-label={'Sticky note: ' + m.note}
              title={m.note}
              style={{
                pointerEvents: 'auto',
                left: m.drawing!.points[0].x * 100 + '%',
                top: m.drawing!.points[0].y * 100 + '%',
              }}
              onClick={() => editPin(m)}
            />
          ))}
    </>
  );
}
