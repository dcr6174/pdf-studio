import { isWorkbook } from '@/lib/convert/table-formats';
import { clock, type Track } from '@/lib/convert/caption-formats';
import { Minus, Plus, Undo2, Captions } from 'lucide-react';
import { usesImageCodec, keepsAlpha, isStack } from '@/lib/convert/photo-formats';
import { csvHeading } from '@/lib/convert/probe';
import { formats, transcodes, type Format, type Source, type Settings } from '@/lib/convert/formats';
export function SettingsPanel({
  from,
  to,
  options,
  change,
  header,
  track,
}: {
  header?: string;
  track?: Track;
  from: Source;
  to: Format;
  options: Settings;
  change: (values: Partial<Settings>) => void;
}) {
  if (transcodes(to)) return null;
  const group = formats[from][0];
  const photo = group === 'Images';
  const codec = usesImageCodec(from, to);
  return (
    <div className="uc-controls">
      {track && <CaptionControls track={track} options={options} change={change} />}
      {codec && isStack(from) && (
        <label className="uc-ack">
          <input
            type="checkbox"
            checked={options.singleFrame}
            onChange={(e) => change({ singleFrame: e.target.checked })}
          />
          {from === 'icns'
            ? 'Use the largest embedded PNG'
            : from === 'kra' || from === 'ora'
              ? 'Export the saved composite without layers'
              : 'Export only the first image or composite'}
        </label>
      )}
      {(to === 'ico' || to === 'cur') && (
        <label>
          Maximum icon size
          <select value={options.iconEdge} onChange={(e) => change({ iconEdge: +e.target.value })}>
            {[16, 24, 32, 48, 64, 128, 256].map((edge) => (
              <option value={edge} key={edge}>
                {edge} px
              </option>
            ))}
          </select>
        </label>
      )}
      {to === 'cur' && (
        <label>
          Cursor click point
          <select
            value={options.cursorPoint}
            onChange={(e) => change({ cursorPoint: e.target.value as Settings['cursorPoint'] })}
          >
            <option value="corner">Top left</option>
            <option value="center">Center</option>
            <option value="bottom">Bottom left</option>
          </select>
        </label>
      )}
      {photo && !['ico', 'cur', 'hrz'].includes(to) && (
        <label>
          Longest edge
          <select value={options.maxEdge} onChange={(e) => change({ maxEdge: +e.target.value })}>
            <option value={0}>Original size</option>
            {[3840, 1920, 1280, 800, 512].map((n) => (
              <option key={n} value={n}>
                Up to {n} px
              </option>
            ))}
          </select>
        </label>
      )}
      {from === 'docx' && to === 'pdf' && (
        <label>
          PDF layout
          <select
            value={options.structuredWordPdf ? 'structured' : 'text'}
            onChange={(event) => change({ structuredWordPdf: event.target.value === 'structured' })}
          >
            <option value="text">Text only</option>
            <option value="structured">Headings and tables</option>
          </select>
        </label>
      )}
      {to === 'pdf' && group !== 'Video' && (
        <label>
          Paper size
          <select
            value={options.paper}
            onChange={(e) => change({ paper: e.target.value === 'letter' ? 'letter' : 'a4' })}
          >
            <option value="a4">A4</option>
            <option value="letter">US Letter</option>
          </select>
        </label>
      )}
      {photo && to === 'pdf' && (
        <>
          <label>
            Orientation
            <select
              value={options.orientation}
              onChange={(e) => change({ orientation: e.target.value as Settings['orientation'] })}
            >
              <option value="auto">Match image</option>
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </select>
          </label>
          <label>
            Margins
            <select value={options.margin} onChange={(e) => change({ margin: +e.target.value })}>
              <option value={0}>None</option>
              <option value={24}>Standard · 24 pt</option>
              <option value={48}>Wide · 48 pt</option>
            </select>
          </label>
        </>
      )}
      {to === 'pdf' && (from === 'txt' || (from === 'docx' && !options.structuredWordPdf)) && (
        <label>
          Text size
          <select value={options.fontSize} onChange={(e) => change({ fontSize: +e.target.value })}>
            {[9, 10, 11, 12, 14, 16, 18, 24].map((n) => (
              <option key={n} value={n}>
                {n} pt
              </option>
            ))}
          </select>
        </label>
      )}
      {from === 'pdf' && (to === 'png' || to === 'jpg') && (
        <label>
          Resolution
          <select value={options.dpi} onChange={(e) => change({ dpi: +e.target.value })}>
            {[72, 96, 144, 200, 300].map((n) => (
              <option key={n} value={n}>
                {n} dpi
              </option>
            ))}
          </select>
        </label>
      )}
      {to === 'gif' && group === 'Video' && (
        <>
          <label>
            Clip length
            <select value={options.gifDuration} onChange={(e) => change({ gifDuration: +e.target.value })}>
              {[1, 2, 3, 4, 6, 8].map((n) => (
                <option key={n} value={n}>
                  {n} s
                </option>
              ))}
            </select>
          </label>
          <label>
            Frame rate
            <select value={options.gifFps} onChange={(e) => change({ gifFps: +e.target.value })}>
              {[4, 6, 8, 10, 12].map((n) => (
                <option key={n} value={n}>
                  {n} fps
                </option>
              ))}
            </select>
          </label>
          <label>
            Maximum width
            <select value={options.gifWidth} onChange={(e) => change({ gifWidth: +e.target.value })}>
              {[160, 240, 360, 480].map((n) => (
                <option key={n} value={n}>
                  {n} px
                </option>
              ))}
            </select>
          </label>
        </>
      )}
      {['jpg', 'webp', 'avif', 'jxl', 'jp2', 'j2k'].includes(to) && (
        <label>
          Quality {options.quality}%
          <input
            type="range"
            min="10"
            max="100"
            value={options.quality}
            onChange={(e) => change({ quality: +e.target.value })}
          />
        </label>
      )}
      {photo && (to === 'jpg' || (codec && !keepsAlpha(to))) && (
        <label>
          Background
          <input type="color" value={options.matte} onChange={(e) => change({ matte: e.target.value })} />
        </label>
      )}
      {from === 'pdf' && to !== 'docx' && (
        <label>
          Pages
          <input
            value={options.pages}
            maxLength={120}
            placeholder="All, or 1, 3-5"
            onChange={(e) => change({ pages: e.target.value })}
          />
        </label>
      )}
      {from === 'pdf' && to === 'docx' && (
        <label>
          Word output
          <select
            value={options.appearance ? 'fixed' : 'text'}
            onChange={(e) => change({ appearance: e.target.value === 'fixed' })}
          >
            <option value="text">Editable text</option>
            <option value="fixed">Page images</option>
          </select>
        </label>
      )}
      {isWorkbook(from) && (
        <label>
          Sheet number
          <input
            type="number"
            min={1}
            value={options.sheet || ''}
            onChange={(e) => change({ sheet: +e.target.value })}
          />
        </label>
      )}
      {from === 'csv' && (
        <label>
          Separator
          <select value={options.separator} onChange={(e) => change({ separator: e.target.value })}>
            <option value=",">Comma</option>
            <option value=";">Semicolon</option>
            <option value={'\t'}>Tab</option>
          </select>
        </label>
      )}
      {group === 'Data' && (
        <>
          {to === 'json' && (
            <label>
              JSON layout
              <select
                value={options.compactRecords ? 'compact' : 'indent'}
                onChange={(e) => change({ compactRecords: e.target.value === 'compact' })}
              >
                <option value="indent">Indented</option>
                <option value="compact">Compact</option>
              </select>
            </label>
          )}
          <label className="uc-ack">
            <input
              type="checkbox"
              checked={options.skipEmptyRows}
              onChange={(e) => change({ skipEmptyRows: e.target.checked })}
            />
            Skip empty rows
          </label>
          {header && <TableHeading header={header} separator={options.separator} />}
        </>
      )}
      {group === 'Video' &&
        (to === 'pdf' ? (
          <label>
            Seconds per frame
            <input
              type="number"
              min="1"
              value={options.interval || ''}
              onChange={(e) => change({ interval: +e.target.value })}
            />
          </label>
        ) : (
          <label>
            Start time (s)
            <input
              type="number"
              step="0.1"
              min="0"
              value={options.seconds}
              onChange={(e) => change({ seconds: +e.target.value })}
            />
          </label>
        ))}
      {codec && (
        <small className="uc-headings">
          Up to 12 MP · Image engine loads on demand (15 MB).{' '}
          <a target="_blank" rel="noreferrer" href="/vendor/convert/magick-0.0.47/NOTICE.txt">
            ImageMagick notices
          </a>
        </small>
      )}
    </div>
  );
}

function CaptionControls({
  track,
  options,
  change,
}: {
  track: Track;
  options: Settings;
  change: (values: Partial<Settings>) => void;
}) {
  const { first, count, fps, embeddedRate } = track;
  const scale = fps && !embeddedRate ? fps / options.captionFps : 1;
  const start = Math.round(first.start * scale) + options.offsetMs;
  const end = Math.round(first.end * scale) + options.offsetMs;
  const shift = (delta: number) =>
    change({ offsetMs: Math.min(3600000, Math.max(-3600000, options.offsetMs + delta)) });
  return (
    <div className="uc-time">
      <div className="uc-cue">
        <strong>
          <Captions size={18} /> {count.toLocaleString('en-US')} {count === 1 ? 'caption' : 'captions'}{' '}
          <small>First cue</small>
        </strong>
        <span data-invalid={start < 0}>
          {clock(start)} → {clock(end)}
        </span>
        <p>{first.text.slice(0, 240)}</p>
        {start < 0 && <small role="alert">Move captions later to keep the first cue in the video.</small>}
      </div>
      <div className="uc-sync">
        {fps && !embeddedRate && (
          <label>
            Video frame rate
            <select value={options.captionFps} onChange={(e) => change({ captionFps: +e.target.value })}>
              {[23.976, 24, 25, 29.97, 30, 50, 59.94, 60].map((v) => (
                <option key={v} value={v}>
                  {v} fps
                </option>
              ))}
            </select>
          </label>
        )}
        {fps && embeddedRate && <small>{fps} fps from file</small>}
        <label>
          Shift all captions (ms)
          <input
            type="number"
            min="-3600000"
            max="3600000"
            step="1"
            value={options.offsetMs}
            onChange={(e) => change({ offsetMs: Number(e.target.value) })}
          />
        </label>
        <div>
          <button type="button" onClick={() => shift(-500)} aria-label="Move captions 0.5 seconds earlier">
            <Minus size={14} />
            0.5 s
          </button>
          <button type="button" onClick={() => shift(500)} aria-label="Move captions 0.5 seconds later">
            <Plus size={14} />
            0.5 s
          </button>
          <button
            type="button"
            title="Reset timing"
            aria-label="Reset timing"
            onClick={() => change({ offsetMs: 0 })}
          >
            <Undo2 size={16} />
          </button>
        </div>
        <small>Negative moves text earlier. Positive delays it.</small>
      </div>
    </div>
  );
}

function TableHeading({ header, separator }: { header: string; separator: string }) {
  const { fields } = csvHeading(header, separator);
  const sep = separator === '\t' ? 'Tab' : separator === ',' ? 'Comma' : 'Semicolon';
  return (
    <div className="uc-columns uc-headings">
      <div>
        <strong>
          {fields.length} {fields.length === 1 ? 'column' : 'columns'}
        </strong>
        <span>{sep} separated</span>
      </div>
      <ol>
        {fields.slice(0, 6).map((field, index) => (
          <li key={index}>
            <small>{index + 1}</small>
            <span>{field.slice(0, 64) || 'Missing header'}</span>
          </li>
        ))}
      </ol>
      {fields.length > 6 && <small>+ {fields.length - 6} more columns</small>}
    </div>
  );
}
