'use client';
import {useEffect, useMemo, useRef, useState, type CSSProperties} from 'react';
import {CornerDownLeft, Search} from 'lucide-react';
import {SiteFooter, SiteHeader} from '@/components/site-header';
import {homeTools, pdfEntries} from '@/lib/home-catalog';
import {categoryCards} from '@/lib/home-categories';
import {everydayTools} from '@/lib/everyday-tools';
import {seoPages} from '@/lib/seo-tools';
import {articles} from '@/lib/articles';
import './mockup.css';

type Kind = 'Tool' | 'Category' | 'Guide' | 'Blog' | 'Format';
type Hit = {title: string; href: string; note: string; kind: Kind; words: string[]; score?: number};
const kinds: Kind[] = ['Tool', 'Category', 'Guide', 'Blog', 'Format'];
const hue: Record<Kind, number> = {Tool: 260, Category: 24, Guide: 228, Blog: 327, Format: 148};

const text = (value: unknown) => (typeof value === 'string' ? value : '');
const pdf = (id: string) => pdfEntries.find(item => item.pdfId === id)?.href ?? '/convert';

function normalize(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ');
}
/* One letter of slack, the tolerance the live tool search already uses. */
function near(a: string, b: string) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (a.length < b.length) j++;
    else { i++; j++; }
  }
  return true;
}

const formats: {title: string; href: string; note: string}[] = [
  {title: 'PDF to Word', href: pdf('word'), note: 'Editable DOCX from a PDF'},
  {title: 'PDF to Excel', href: pdf('xlsx'), note: 'Tables into a spreadsheet'},
  {title: 'PDF to PowerPoint', href: pdf('pptx'), note: 'Pages rebuilt as slides'},
  {title: 'PDF to JPG', href: pdf('jpg'), note: 'One image per page'},
  {title: 'PDF to PNG', href: pdf('png'), note: 'Lossless page images'},
  {title: 'PDF to text', href: pdf('text'), note: 'Selectable plain text'},
  {title: 'PDF to EPUB', href: pdf('epub'), note: 'Read it on an e-reader'},
  {title: 'PDF to Markdown', href: pdf('pdf-to-markdown'), note: 'Structured text export'},
  {title: 'Images to PDF', href: pdf('images'), note: 'Photos into one document'},
];

function build(): Hit[] {
  const make = (kind: Kind, items: {title: string; href: string; note: string}[]): Hit[] =>
    items.filter(item => item.title && item.href).map(item => ({...item, kind, words: normalize(item.title + ' ' + item.note).split(' ').filter(Boolean)}));
  return [
    ...make('Tool', homeTools.map(tool => ({title: tool.title, href: tool.href, note: tool.description ?? ''}))),
    ...make('Category', categoryCards.map(card => ({title: card.label, href: card.href, note: card.count.toLocaleString('en-US') + ' tools in this family'}))),
    ...make('Guide', (seoPages as unknown as Record<string, unknown>[]).map(page => {
      const slug = text(page.slug);
      return {title: text(page.title) || text(page.heading) || slug, href: '/' + slug, note: text(page.intro)};
    })),
    ...make('Blog', articles.map(article => ({title: article.title, href: '/blog/' + article.slug, note: article.summary ?? ''}))),
    ...make('Format', formats),
    ...make('Tool', everydayTools.map(utility => ({title: utility.title, href: '/utilities/' + utility.slug, note: utility.description ?? ''}))),
  ];
}
const index = build();
const counts = kinds.map(kind => ({kind, count: index.filter(hit => hit.kind === kind).length}));

function rank(query: string): Hit[] {
  const q = normalize(query).trim();
  if (!q) return [];
  const tokens = q.split(' ').filter(Boolean);
  const scored = index.map(hit => {
    let total = 0, matched = 0;
    if (normalize(hit.title).includes(q)) total += 8;
    for (const token of tokens) {
      let best = 0;
      for (const word of hit.words) {
        if (word === token) { best = 10; break; }
        if (token.length >= 2 && word.startsWith(token)) best = Math.max(best, 6);
        else if (token.length >= 4 && near(token, word)) best = Math.max(best, 3);
      }
      if (best) { matched++; total += best; }
    }
    return {hit, total, matched};
  });
  const strict = scored.filter(entry => entry.matched === tokens.length && entry.total > 0).sort((a, b) => b.total - a.total);
  const loose = strict.length ? strict : scored.filter(entry => entry.matched > 0).sort((a, b) => b.matched - a.matched || b.total - a.total);
  return loose.map(entry => ({...entry.hit, score: entry.total}));
}

const suggestions = ['merge', 'sign a form', 'compress to 100kb', 'jpg to pdf', 'invoice', 'word counter'];

export function SearchMockup() {
  const [open, setOpen] = useState(true);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const results = useMemo(() => rank(query), [query]);
  const shown = results.slice(0, 60);
  const empty = !query.trim();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setOpen(true); return; }
      if (!open) return;
      if (event.key === 'Escape') { event.preventDefault(); if (query) setQuery(''); else setOpen(false); }
      if (event.key === 'ArrowDown') { event.preventDefault(); setActive(value => Math.min(value + 1, Math.max(shown.length - 1, 0))); }
      if (event.key === 'ArrowUp') { event.preventDefault(); setActive(value => Math.max(value - 1, 0)); }
      if (event.key === 'Enter' && shown[active]) { event.preventDefault(); window.location.href = shown[active].href; }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, query, shown, active]);

  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  useEffect(() => { setActive(0); }, [query]);
  useEffect(() => {
    const row = list.current?.querySelector('[data-active=true]');
    row?.scrollIntoView({block: 'nearest'});
  }, [active]);

  return <div className="studio-shell mock-shell">
    <SiteHeader/>
    <main className="mock-main">
      <p className="mock-kicker">Mockup</p>
      <h1>Search everything</h1>
      <p className="mock-lede">One box over tools, categories, formats, guides and articles. This page is the mockup: the palette opens over it, exactly as it would on any page of the site.</p>
      <button type="button" className="mock-launch" onClick={() => setOpen(true)}><Search size={17} aria-hidden="true"/>Open search <kbd>Ctrl K</kbd></button>
    </main>
    <SiteFooter/>

    {open && <div className="mock-overlay" onClick={event => { if (event.target === event.currentTarget) setOpen(false); }}>
      <div className="mock-palette" role="dialog" aria-modal="true" aria-label="Search the whole site">
        <div className="mock-field">
          <Search size={19} aria-hidden="true"/>
          <input ref={input} type="search" value={query} aria-label="Search the whole site" autoComplete="off"
            placeholder="Search tools, categories, formats, guides and articles…"
            onChange={event => setQuery(event.target.value)}/>
          <kbd className="mock-esc">Esc</kbd>
        </div>

        <div className="mock-results" ref={list} role="listbox" aria-label="Results">
          {empty && <div className="mock-group">
            <p className="mock-group-label">Shortcuts</p>
            {index.filter(hit => hit.kind === 'Category').slice(0, 8).map((hit, i) => <button key={hit.href} type="button" className="mock-row" data-active={i === active}
              role="option" aria-selected={i === active} onMouseEnter={() => setActive(i)} onClick={() => { window.location.href = hit.href; }}>
              <span className="mock-row-copy"><b>{hit.title}</b><small>{hit.note}</small></span>
              <span className="mock-chip" style={{'--chip-hue': hue[hit.kind]} as CSSProperties}>{hit.kind}</span>
            </button>)}
          </div>}

          {!empty && !shown.length && <div className="mock-nothing">
            <b>No matches for “{query.trim()}”</b>
            <p>Every word has to match. Try a shorter phrase or one of these:</p>
            <div className="mock-suggests">{suggestions.map(suggestion =>
              <button key={suggestion} type="button" onClick={() => setQuery(suggestion)}>{suggestion}</button>)}</div>
          </div>}

          {!empty && shown.length > 0 && shown.map((hit, i) => <button key={hit.kind + hit.href + hit.title} type="button" className="mock-row" data-active={i === active}
            role="option" aria-selected={i === active} onMouseEnter={() => setActive(i)} onClick={() => { window.location.href = hit.href; }}>
            <span className="mock-row-copy"><b>{hit.title}</b>{hit.note && <small>{hit.note}</small>}</span>
            <span className="mock-chip" style={{'--chip-hue': hue[hit.kind]} as CSSProperties}>{hit.kind}</span>
          </button>)}
        </div>

        <div className="mock-foot">
          <span className="mock-keys"><kbd>↑</kbd><kbd>↓</kbd> navigate <kbd><CornerDownLeft size={11} aria-hidden="true"/></kbd> open <kbd>esc</kbd> close</span>
          <span className="mock-context">{empty ? counts.map(entry => entry.count.toLocaleString('en-US') + ' ' + entry.kind.toLowerCase() + 's').join(' · ') : shown.length.toLocaleString('en-US') + ' of ' + results.length.toLocaleString('en-US') + ' matches'}</span>
        </div>
      </div>
    </div>}
  </div>;
}
