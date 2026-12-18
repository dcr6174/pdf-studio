'use client';
import { useState, useEffect } from 'react';
import {
  Search,
  ChevronDown,
  FileStack,
  Images,
  Wrench,
  AudioLines,
  CalendarRange,
  Archive,
  BriefcaseBusiness,
  Palette,
} from 'lucide-react';
import { findSavedTool, type Collection } from '@/lib/home-catalog';

import { getRecent, addRecent } from '@/lib/recent-tools';
import { getFavourites, toggleFavourite } from '@/lib/favourite-tools';
import { FileSuggestions } from './file-suggestions';
import { ToolSearchDialog } from '@/components/tool-search-dialog';

const aliases: Record<string, string> = {
  '/tools/compress-pdf': 'make a pdf smaller reduce shrink file size',
  '/tools/merge-pdf': 'combine join multiple pdf files together',
  '/tools/split-pdf': 'separate divide pdf pages',
  '/tools/compare-pdfs': 'compare two pdf files find differences',
  '/tools/ocr-pdf': 'make scanned pdf searchable extract text',
  '/lab/image-resizer': 'change photo dimensions resize image',
  '/tools/pdf-to-word': 'convert pdf to editable docx word',
};
type Entry = { id: string; href: string; title: string };
type Group = { key: Collection; label: string; href: string; tools: Entry[] };
const icons = {
  pdf: FileStack,
  image: Images,
  utilities: Wrench,
  planning: CalendarRange,
  media: AudioLines,
  creative: Palette,
  archives: Archive,
  business: BriefcaseBusiness,
};

function ToolIndex({ tools, saved, save }: { tools: Entry[]; saved: string[]; save: (id: string) => void }) {
  const [initial, setInitial] = useState('');
  const first = (t: Entry) => t.title[0]?.toUpperCase() || '#';
  const letters = [...new Set(tools.map(first))];
  const rows = initial ? tools.filter((t) => first(t) === initial) : tools;
  return (
    <>
      {tools.length > 60 && (
        <div className="map-letters" role="group" aria-label="Filter by first character">
          {['', ...letters].map((c) => (
            <button key={c} type="button" aria-pressed={initial === c} onClick={() => setInitial(c)}>
              {c || 'All'}
            </button>
          ))}
        </div>
      )}
      <div className="map-links">
        {rows.map((t) => (
          <div className="explore-tool" key={t.href}>
            <a href={t.href} onClick={() => addRecent(t.id)}>
              {t.title}
            </a>
            <button
              aria-label={'Favourite ' + t.title}
              aria-pressed={saved.includes(t.id)}
              onClick={() => save(t.id)}
            >
              <span aria-hidden="true">{saved.includes(t.id) ? '★' : '☆'}</span>
            </button>
          </div>
        ))}
      </div>
    </>
  );
}

export function MapDirectory({ groups }: { groups: Group[] }) {
  const [palette, setPalette] = useState(false);
  const [filter, setFilter] = useState('all');
  const [saved, setSaved] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => {
    const sync = () => {
      setSaved(getFavourites());
      setRecent(getRecent());
    };
    sync();
    window.addEventListener('pageshow', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('pageshow', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  const ids = filter === 'saved' ? saved : filter === 'recent' ? recent : null;
  const modes = ids ? [...new Set(ids)].flatMap(id => {
    if (typeof id !== 'string' || !id.startsWith('/utilities/')) return [];
    const tool = findSavedTool(id);
    return tool?.href.includes('#mode-') ? [{ id, title: tool.title, href: tool.href }] : [];
  }) : [];
  const terms: string[] = [];
  const matches = groups
    .filter((g) => ids || filter === 'all' || filter === g.key)
    .map((g) => ({
      ...g,
      tools: ids
        ? [...g.tools.filter((t) => ids.includes(t.id)), ...(g.key === 'utilities' ? modes : [])].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))
        : g.tools,
    }))
    .map((g) => ({
      ...g,
      tools: terms.length
        ? g.tools.filter((t) =>
            terms.every((s) =>
              (t.title + ' ' + t.href + ' ' + (aliases[t.href] ?? '')).toLowerCase().includes(s),
            ),
          )
        : g.tools,
    }))
    .filter((g) => g.tools.length);
  const total = matches.reduce((n, g) => n + g.tools.length, 0);
  return (
    <>
      {/* One search across the site: this opens the same palette the header opens. */}
      <button type="button" className="map-search" onClick={() => setPalette(true)} aria-label="Search tools, guides, articles and formats">
        <Search size={20} aria-hidden="true" />
        <span className="map-search-placeholder">Search tools or try “make PDF smaller”</span>
      </button>
      <ToolSearchDialog open={palette} onOpenChange={setPalette} />
      <div className="explore-filters">
        {Object.entries({ all: 'All tools', saved: 'Favourites', recent: 'Recent' }).map(([id, label]) => (
          <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>
            {label}
          </button>
        ))}
        <select
          aria-label="Category"
          value={ids ? 'all' : filter}
          onChange={(event) => setFilter(event.target.value)}
        >
          <option value="all">All categories</option>
          {groups.map((g) => (
            <option key={g.key} value={g.key}>
              {g.label}
            </option>
          ))}
        </select>
      </div>
      <FileSuggestions
        remember={(href) =>
          addRecent(groups.flatMap((g) => g.tools).find((t) => t.href === href)?.id ?? href)
        }
      />
      <p role="status">
        {terms.length
          ? total
            ? total + ' matching ' + (total === 1 ? 'tool' : 'tools')
            : 'No matches. Try a file type such as PDF or JPG.'
          : ids && !total
            ? filter === 'saved'
              ? 'Star a tool to save it here.'
              : 'Recently opened tools will appear here.'
            : ''}
      </p>
      <div className="map-groups">
        {matches.map((g) => {
          const Icon = icons[g.key];
          return (
            <details
              key={g.href + filter + (terms.length ? 'results' : 'all')}
              open={!!terms.length || filter !== 'all'}
            >
              <summary>
                <span className={'map-mark map-' + g.key}>
                  <Icon size={19} aria-hidden="true" />
                </span>
                {g.label}
                <span className="map-total">{g.tools.length}</span>
                <ChevronDown size={17} aria-hidden="true" />
              </summary>
              <a className="map-hub" href={g.href}>
                Browse {g.label} →
              </a>
              <ToolIndex
                saved={saved}
                save={(id) => setSaved(toggleFavourite(id))}
                key="map"
                tools={g.tools}
              />
            </details>
          );
        })}
      </div>
    </>
  );
}
