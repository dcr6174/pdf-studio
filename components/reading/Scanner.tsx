import { useEffect, useRef, useState } from 'react';
import { Camera, Images, RotateCw, Trash2 } from 'lucide-react';
import { Toggle, Icon } from './Controls';
import type { Photo } from '@/lib/reading/scan';
import BrowserImage from '@/components/browser-image';
type Sheet = Photo & { source: File; turn: number; url: string };
export function Scanner({ open }: { open: (file: File) => void }) {
  const shot = useRef<HTMLInputElement>(null),
    picker = useRef<HTMLInputElement>(null);
  const [sheets, set] = useState<Sheet[]>([]),
    [index, choose] = useState(0),
    [edges, crop] = useState(true),
    [straight, align] = useState(true),
    [clean, contrast] = useState(true),
    [busy, wait] = useState(false),
    [message, say] = useState('');
  const active = sheets[index];
  const urls = useRef(new Set<string>()),
    work = useRef<AbortController | undefined>(undefined);
  useEffect(() => {
    const cache = urls.current;
    return () => {
      work.current?.abort();
      cache.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);
  async function add(files: File[], replace = false, turn = 0) {
    if (!files.length || busy) return;
    const controller = new AbortController();
    work.current = controller;
    wait(true);
    try {
      const { processPhoto } = await import('@/lib/reading/scan');
      for (const [i, source] of files.entries()) {
        say('Preparing scan ' + (i + 1) + ' of ' + files.length + '…');
        const result = await processPhoto(source, edges, straight, clean, turn, controller.signal);
        controller.signal.throwIfAborted();
        const url = URL.createObjectURL(result.blob);
        urls.current.add(url);
        const next = { ...result, source, turn, url };
        if (replace) {
          URL.revokeObjectURL(active.url);
          urls.current.delete(active.url);
        }
        set((prev) => (replace ? prev.map((s, j) => (j === index ? next : s)) : [...prev, next]));
        if (!replace) choose(sheets.length + i);
      }
      say('');
    } catch (e) {
      say(
        controller.signal.aborted
          ? 'Stopped. Prepared pages are ready.'
          : e instanceof Error
            ? e.message
            : 'Could not prepare scan.',
      );
    } finally {
      wait(false);
    }
  }
  function select(input: HTMLInputElement) {
    void add(Array.from(input.files ?? []));
    input.value = '';
  }
  return (
    <div className="rr-stack rr-scanner">
      <input
        hidden
        ref={shot}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        aria-label="Capture a page"
        onChange={(e) => select(e.target)}
      />
      <input
        hidden
        ref={picker}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        aria-label="Select page photos"
        onChange={(e) => select(e.target)}
      />
      <div className="rr-row">
        <button className="rr-primary" disabled={busy} onClick={() => shot.current?.click()}>
          <Camera />
          Take photo
        </button>
        <button className="rr-soft" disabled={busy} onClick={() => picker.current?.click()}>
          <Images />
          Photos
        </button>
      </div>
      {active && (
        <>
          <BrowserImage src={active.url} alt="Prepared scan" className="rr-scan-preview" />
          <div className="rr-row">
            <select
              aria-label="Preview scan page"
              value={index}
              disabled={busy}
              onChange={(e) => choose(+e.target.value)}
            >
              {sheets.map(({ url }, i) => (
                <option key={url} value={i}>
                  Page {i + 1} of {sheets.length}
                </option>
              ))}
            </select>
            <Icon
              label="Rotate scan"
              disabled={busy}
              action={() => void add([active.source], true, (active.turn + 1) % 4)}
            >
              <RotateCw />
            </Icon>
            <Icon
              label="Remove scan page"
              disabled={busy}
              action={() => {
                URL.revokeObjectURL(active.url);
                urls.current.delete(active.url);
                set(sheets.filter((s) => s !== active));
                choose(Math.max(0, index - 1));
              }}
            >
              <Trash2 />
            </Icon>
          </div>
          <p className="rr-hint">
            {active.cropped ? 'Edges detected' : 'Full frame'} ·{' '}
            {active.angle ? active.angle + '° correction' : 'No tilt correction'}. Check the edges before
            saving.
          </p>
        </>
      )}
      <Toggle label="Detect paper edges" value={edges} set={crop} />
      <Toggle label="Straighten text" value={straight} set={align} />
      <Toggle label="Reduce shadows" value={clean} set={contrast} />
      {active && (
        <button
          className="rr-soft"
          disabled={busy}
          onClick={() => void add([active.source], true, active.turn)}
        >
          Reapply to preview
        </button>
      )}
      {message && <p role="status">{message}</p>}
      {busy ? (
        <button className="rr-soft" onClick={() => work.current?.abort()}>
          Stop
        </button>
      ) : (
        active && (
          <button
            className="rr-primary"
            onClick={async () => {
              wait(true);
              const task = new AbortController();
              work.current = task;
              try {
                const f = await (await import('@/lib/reading/scan')).scanFile(sheets);
                if (!task.signal.aborted) open(f);
              } catch {
                say('Could not create a PDF. Try fewer photos.');
              } finally {
                wait(false);
              }
            }}
          >
            Open {sheets.length} {sheets.length === 1 ? 'page' : 'pages'} for OCR
          </button>
        )
      )}
    </div>
  );
}
