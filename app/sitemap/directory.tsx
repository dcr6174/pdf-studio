'use client';
import { useRef, useState } from 'react';
import {
  Search,
  X,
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
import type { Collection } from '@/lib/home-catalog';

type Entry = { href: string; title: string };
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

function ToolIndex({ tools }: { tools: Entry[] }) {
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
          <a key={t.href} href={t.href}>
            {t.title}
          </a>
        ))}
      </div>
    </>
  );
}

export function MapDirectory({ groups }: { groups: Group[] }) {
  const [query, setQuery] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = groups
    .map((g) => ({
      ...g,
      tools: terms.length
        ? g.tools.filter((t) => terms.every((s) => (t.title + ' ' + t.href).toLowerCase().includes(s)))
        : g.tools,
    }))
    .filter((g) => g.tools.length);
  const total = matches.reduce((n, g) => n + g.tools.length, 0);
  return (
    <>
      <div className="map-search">
        <Search size={20} aria-hidden="true" />
        <input
          ref={field}
          type="search"
          aria-label="Search site map"
          placeholder="Search tools and formats"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQuery('');
              field.current?.focus();
            }}
          >
            <X size={17} />
          </button>
        )}
      </div>
      <p role="status">
        {terms.length
          ? total
            ? total + ' matching ' + (total === 1 ? 'tool' : 'tools')
            : 'No matches. Try a file type such as PDF or JPG.'
          : ''}
      </p>
      <div className="map-groups">
        {matches.map((g) => {
          const Icon = icons[g.key];
          return (
            <details key={g.href + (terms.length ? 'results' : 'all')} open={!!terms.length}>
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
              <ToolIndex key={query} tools={g.tools} />
            </details>
          );
        })}
      </div>
    </>
  );
}
