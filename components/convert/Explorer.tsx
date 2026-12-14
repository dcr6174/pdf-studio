import { tableAliases } from '@/lib/convert/table-formats';
import { useState } from 'react';
import { ChevronDown, Search, ArrowUpRight, SlidersHorizontal } from 'lucide-react';
import { formats, limits, sources, type Format, type Source } from '@/lib/convert/formats';
import { captionAliases } from '@/lib/convert/caption-formats';
import { aliases } from '@/lib/convert/photo-formats';
import { FileMark } from './FormatPicker';

function normalized(text: string) {
  return text
    .trim()
    .toLowerCase()
    .replaceAll('.', '')
    .split(/\s+(?:to|→)\s+|\s*->\s*/)
    .map((part) =>
      Object.hasOwn(tableAliases, part)
        ? tableAliases[part]
        : Object.hasOwn(captionAliases, part)
          ? captionAliases[part]
          : Object.hasOwn(aliases, part)
            ? aliases[part]
            : part,
    );
}

export function Explorer({
  count,
  available,
  select,
  busy,
  pending,
  active,
  expanded,
}: {
  count: number;
  available: (id: Source) => Format[];
  select: (s: Source, t: Format) => void;
  busy: boolean;
  pending: Source[];
  active?: Source;
  expanded: boolean;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState('All');
  const [picked, setPicked] = useState<Source>();
  const [needle, output] = normalized(query);
  const categories = ['All', ...new Set(sources.map((id) => formats[id][0]))];
  const match = (id: Format, q: string) => !q || id.startsWith(q) || formats[id][1].toLowerCase().includes(q);
  const list = sources.filter(
    (s) =>
      (category === 'All' || formats[s][0] === category) &&
      match(s, needle) &&
      available(s).some((t) => match(t, output)),
  );
  const exact = list.find((s) => s === needle);
  const current = [picked, exact, active, ...pending, ...list].find(
    (s): s is Source => !!s && list.includes(s),
  );
  const options = current
    ? available(current)
        .filter((t) => match(t, output))
        .sort((a, b) => Number(b === output) - Number(a === output))
    : [];
  const applicable = !!current && (!pending.length || pending.includes(current));
  const [manuallyClosed, setManuallyClosed] = useState(false);
  const shown = open || (expanded && !manuallyClosed);
  function apply(source: Source, target: Format) {
    setOpen(false);
    setManuallyClosed(true);
    setQuery('');
    setPicked(undefined);
    setCategory('All');
    select(source, target);
  }
  return (
    <section className="uc-explorer">
      <button
        className="uc-discover"
        aria-expanded={shown}
        aria-controls="uc-search-space"
        onClick={() => {
          setOpen(!shown);
          setManuallyClosed(shown);
        }}
      >
        <Search size={18} /> Explore {count.toLocaleString('en-US')} conversions <ChevronDown size={18} />
      </button>
      <div id="uc-search-space" hidden={!shown}>
        {shown && (
          <>
            <label className="uc-filter">
              <Search size={17} />
              <input
                aria-label="Find a conversion"
                placeholder="Try TIFF to JPG or CSV"
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPicked(undefined);
                  setCategory('All');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && applicable && current && output && options[0] === output && !busy)
                    apply(current, options[0]);
                }}
              />
            </label>
            <div className="uc-tabs">
              {categories.map((c) => (
                <button
                  type="button"
                  key={c}
                  aria-pressed={c === category}
                  onClick={() => {
                    setCategory(c);
                    setQuery('');
                    setPicked(undefined);
                  }}
                >
                  {c}
                </button>
              ))}
            </div>
            {current ? (
              <div className="uc-match">
                <div className="uc-sources" aria-label="Input formats">
                  {list.map((s) => (
                    <button key={s} aria-pressed={current === s} onClick={() => setPicked(s)}>
                      {s.toUpperCase()}
                      <small>{available(s).length}</small>
                    </button>
                  ))}
                </div>
                <div className="uc-destinations">
                  <div className="uc-dest-title">
                    <FileMark type={current} />
                    <span>
                      <strong>{formats[current][1]}</strong>
                      <small>
                        {limits[current]} MiB input limit · {options.length}{' '}
                        {options.length === 1 ? 'output' : 'outputs'}
                      </small>
                    </span>
                  </div>
                  {!applicable && <p>Add a {current.toUpperCase()} file to use these outputs.</p>}
                  <div>
                    {options.map((t) => (
                      <button
                        disabled={busy || !applicable}
                        key={t}
                        aria-label={'Select ' + current.toUpperCase() + ' to ' + t.toUpperCase()}
                        onClick={() => apply(current, t)}
                      >
                        {t.toUpperCase()}
                        <ArrowUpRight size={14} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <p role="status">No available conversion matches. Try just the input extension.</p>
            )}
          </>
        )}
      </div>
    </section>
  );
}

const goals: Partial<Record<Format, string>> = {
  srt: 'Video players',
  vtt: 'Web video',
  sbv: 'YouTube',
  ass: 'Subtitle editors',
  ttml: 'Timed text',
  lrc: 'Lyrics',
  webp: 'For the web',
  jpg: 'Easy sharing',
  png: 'Keep detail',
  pdf: 'For printing',
  docx: 'Edit text',
  txt: 'Plain text',
  xlsx: 'Spreadsheet',
  json: 'Records',
  csv: 'Table',
  gif: 'Short loop',
  wav: 'Uncompressed',
  avif: 'Compact image',
};
export function Suggestions({
  from,
  choices,
  choose,
  more,
  busy,
}: {
  from: Source;
  choices: Format[];
  choose: (id: Format) => void;
  more: () => void;
  busy: boolean;
}) {
  const top = choices.filter((t) => goals[t]).slice(0, 3);
  if (!top.length) return null;
  return (
    <div className="uc-suggest" aria-label="Recommended outputs">
      {top.map((t) => (
        <button key={t} disabled={busy} onClick={() => choose(t)}>
          <FileMark type={t} />
          <span>
            {t.toUpperCase()}
            <small>
              {from === 'mp4' || from === 'webm'
                ? t === 'pdf'
                  ? 'Storyboard'
                  : t === 'png'
                    ? 'One frame'
                    : goals[t]
                : from === 'pdf' && t === 'png'
                  ? 'Page images'
                  : t === 'gif' && formats[from][0] === 'Images'
                    ? 'Still image'
                    : goals[t]}
            </small>
          </span>
        </button>
      ))}
      {choices.length > top.length && (
        <button aria-haspopup="dialog" disabled={busy} onClick={more}>
          <SlidersHorizontal size={17} />
          All {choices.length}
        </button>
      )}
    </div>
  );
}
