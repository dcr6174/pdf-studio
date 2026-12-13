import { formats, type Format, type Source, type Settings } from '@/lib/convert/formats';
export function SettingsPanel({
  from,
  to,
  options,
  change,
}: {
  from: Source;
  to: Format;
  options: Settings;
  change: (values: Partial<Settings>) => void;
}) {
  const group = formats[from][0];
  const photo = group === 'Images';
  return (
    <div className="uc-controls">
      {(to === 'jpg' || to === 'webp') && (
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
      {photo && to === 'jpg' && (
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
    </div>
  );
}
