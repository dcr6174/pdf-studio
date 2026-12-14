import { useCallback, useRef, useState } from 'react';
import { formats, type Format, type Source, type Settings } from '@/lib/convert/formats';
import { Scissors, Play, RotateCcw } from 'lucide-react';

function clock(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return minutes + ':' + (seconds % 60).toFixed(1).padStart(4, '0');
}
function Waveform({ file }: { file: File }) {
  const paint = useCallback(
    (canvas: HTMLCanvasElement | null) => {
      if (!canvas) return;
      let active = true;
      const context = canvas.getContext('2d');
      if (!context || typeof OfflineAudioContext === 'undefined') return;
      const draw = async () => {
        const buffer = await new OfflineAudioContext(1, 1, 8000).decodeAudioData(await file.arrayBuffer());
        if (!active) return;
        const samples = buffer.getChannelData(0);
        context.fillStyle = getComputedStyle(canvas).color;
        for (let x = 0; x < canvas.width; x += 5) {
          const first = Math.floor((samples.length * x) / canvas.width);
          const last = Math.floor((samples.length * (x + 5)) / canvas.width);
          let peak = 0;
          for (let i = first; i < last; i++) peak = Math.max(peak, Math.abs(samples[i]));
          const h = Math.max(2, Math.min(1, peak * 1.5) * canvas.height);
          context.fillRect(x, (canvas.height - h) / 2, 3, h);
        }
      };
      void draw().catch(() => {
        canvas.hidden = true;
      });
      return () => {
        active = false;
      };
    },
    [file],
  );
  return <canvas width={800} height={128} ref={paint} aria-label="Audio waveform" />;
}
export function ClipControls({
  file,
  from,
  to,
  options: o,
  change,
}: {
  file: File;
  from: Source;
  to: Format;
  options: Settings;
  change: (values: Partial<Settings>) => void;
}) {
  const media = useRef<HTMLMediaElement | null>(null);
  const [duration, setDuration] = useState(0);
  const [cursor, setCursor] = useState(0);
  const [unavailable, setUnavailable] = useState(false);
  const isVideo = formats[from][0] === 'Video';
  const movie = formats[to][0] === 'Video';
  const end = o.end || duration;
  const invalid =
    o.start < 0 || o.end < 0 || (!!end && end <= o.start) || (!!duration && end > duration + 0.05);
  const bind = useCallback(
    (node: HTMLMediaElement | null) => {
      if (!node) return;
      const url = URL.createObjectURL(file);
      media.current = node;
      node.src = url;
      return () => {
        media.current = null;
        node.pause();
        node.removeAttribute('src');
        URL.revokeObjectURL(url);
      };
    },
    [file],
  );
  const props = {
    ref: bind,
    controls: true,
    preload: 'metadata',
    muted: movie && o.mute,
    onLoadedMetadata: () => {
      const d = media.current?.duration;
      if (d && Number.isFinite(d)) setDuration(d);
    },
    onError: () => setUnavailable(true),
    onTimeUpdate: () => {
      const m = media.current;
      if (m) {
        setCursor(m.currentTime);
        if (o.end && m.currentTime >= o.end && !m.paused) m.pause();
      }
    },
  };
  function seek(value: number) {
    if (media.current && duration) {
      media.current.currentTime = Math.min(duration, Math.max(0, value));
      setCursor(value);
    }
  }
  const lossy = to !== 'wav' && to !== 'flac';
  return (
    <div className="uc-cut">
      <div className="uc-monitor">
        <div className="uc-cutbar">
          <strong>
            <Scissors size={15} /> Source clip
          </strong>
          <span>{duration ? clock(cursor) + ' / ' + clock(duration) : from.toUpperCase()}</span>
        </div>
        {unavailable ? (
          <p>Playback unavailable in this browser. Set the times in seconds to export locally.</p>
        ) : isVideo ? (
          <video {...props} playsInline aria-label="Source video" />
        ) : (
          <>
            {duration > 0 && duration <= 300 && file.size < 16 * 1024 * 1024 && <Waveform file={file} />}
            <audio {...props} aria-label="Source audio" />
          </>
        )}
        {duration > 0 && (
          <>
            <div className="uc-scrub">
              <div
                style={{
                  left: Math.min(100, (o.start / duration) * 100) + '%',
                  right: Math.max(0, 100 - (end / duration) * 100) + '%',
                }}
              />
              <input
                type="range"
                min={0}
                max={duration}
                step={0.01}
                value={cursor}
                onChange={(e) => seek(+e.target.value)}
                aria-label="Seek in source"
              />
            </div>
            <div className="uc-markers">
              <button type="button" onClick={() => change({ start: +cursor.toFixed(2) })}>
                Set start
              </button>
              <button
                type="button"
                disabled={invalid}
                onClick={() => {
                  seek(o.start);
                  void media.current?.play().catch(() => setUnavailable(true));
                }}
              >
                <Play size={14} /> {invalid ? 'Preview' : clock(end - o.start)}
              </button>
              <button
                type="button"
                disabled={cursor === 0}
                onClick={() => change({ end: +cursor.toFixed(2) })}
              >
                Set end
              </button>
            </div>
          </>
        )}
      </div>
      <div className="uc-adjust">
        <div className="uc-cutbar">
          <strong>Selection</strong>
          <button
            type="button"
            onClick={() => {
              change({ start: 0, end: 0 });
              seek(0);
            }}
          >
            <RotateCcw size={14} />
            Full length
          </button>
        </div>
        <div className="uc-controls">
          <label>
            Start (s)
            <input
              type="number"
              step="0.01"
              min="0"
              value={o.start || ''}
              placeholder="0"
              onChange={(e) => {
                change({ start: +e.target.value });
                seek(+e.target.value);
              }}
            />
          </label>
          <label>
            End (s)
            <input
              type="number"
              min="0"
              step="0.01"
              value={o.end || ''}
              placeholder={duration ? duration.toFixed(2) : 'Full length'}
              onChange={(e) => change({ end: +e.target.value })}
            />
          </label>
        </div>
        {invalid && (
          <p role="alert" className="uc-error">
            Choose an end after the start within this recording.
          </p>
        )}
        {movie && (
          <div className="uc-controls">
            <label>
              Resolution
              <select
                value={o.maxEdge && ![1920, 1280, 854, 640].includes(o.maxEdge) ? -1 : o.maxEdge}
                onChange={(e) => change({ maxEdge: +e.target.value === -1 ? 960 : +e.target.value })}
              >
                <option value={0}>Original</option>
                {[1920, 1280, 854, 640].map((n) => (
                  <option value={n} key={n}>
                    Up to {n} px
                  </option>
                ))}
                <option value={-1}>Custom</option>
              </select>
            </label>
            <label>
              Sound
              <select
                value={o.mute ? 'mute' : 'keep'}
                onChange={(e) => change({ mute: e.target.value === 'mute' })}
              >
                <option value="keep">Keep audio</option>
                <option value="mute">Mute video</option>
              </select>
            </label>
            {!!o.maxEdge && ![1920, 1280, 854, 640].includes(o.maxEdge) && (
              <label>
                Longest edge (px)
                <input
                  type="number"
                  min="2"
                  max="4096"
                  value={o.maxEdge || ''}
                  onChange={(e) => change({ maxEdge: +e.target.value || -1 })}
                />
              </label>
            )}
          </div>
        )}
        <div className="uc-controls">
          {movie && !o.targetMiB && (
            <label>
              Video quality
              <select value={o.crf} onChange={(e) => change({ crf: +e.target.value })}>
                <option value={18}>High</option>
                <option value={23}>Balanced</option>
                <option value={31}>Compact</option>
              </select>
            </label>
          )}
          {lossy && (!movie || !o.mute) && (
            <label>
              Audio (kbps)
              <select value={o.bitrate} onChange={(e) => change({ bitrate: +e.target.value })}>
                {[96, 128, 160, 192, 256].map((n) => (
                  <option value={n} key={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        {(movie || isVideo) && (
          <details>
            <summary>Advanced export</summary>
            <div className="uc-controls">
              {movie && (
                <label>
                  Target MiB (approx.)
                  <input
                    type="number"
                    min="0"
                    max="96"
                    step="0.1"
                    value={o.targetMiB || ''}
                    placeholder="Automatic"
                    onChange={(e) => change({ targetMiB: +e.target.value })}
                  />
                </label>
              )}
              {(!movie || !o.mute) && (
                <label>
                  Audio track
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={o.audioTrack || ''}
                    onChange={(e) => change({ audioTrack: +e.target.value })}
                  />
                </label>
              )}
            </div>
          </details>
        )}
      </div>
    </div>
  );
}
