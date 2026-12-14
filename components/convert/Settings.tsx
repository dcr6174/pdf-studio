import { usesImageCodec, keepsAlpha, isStack } from '@/lib/convert/photo-formats';
import { csvHeading } from '@/lib/convert/probe';
import { formats, transcodes, type Format, type Source, type Settings } from '@/lib/convert/formats';
export function SettingsPanel({
  from,
  to,
  options,
  change,
  header,
}: {
  header?: string;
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
      {codec && isStack(from) && (
        <label className="uc-ack">
          <input
            type="checkbox"
            checked={options.singleFrame}
            onChange={(e) => change({ singleFrame: e.target.checked })}
          />
          Export only the first image or composite
        </label>
      )}
      {photo && to !== 'ico' && (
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
      {to === 'pdf' && (from === 'txt' || from === 'docx') && (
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
      {from === 'xlsx' && (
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
      {from === 'csv' && header && (
        <small className="uc-headings">
          Columns ·{' '}
          {csvHeading(header, options.separator)
            .fields.slice(0, 8)
            .map((c) => c.slice(0, 48))
            .join('  /  ')}
        </small>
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
