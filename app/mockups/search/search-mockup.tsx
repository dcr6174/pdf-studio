'use client';
import {useEffect, useMemo, useRef, useState, type CSSProperties} from 'react';
import {ArrowRight, CornerDownLeft, FileStack, Menu, PanelLeftClose, PanelLeftOpen, Search, X} from 'lucide-react';
import Link from 'next/link';
import {SiteFooter} from '@/components/site-header';
import {homeTools, pdfEntries} from '@/lib/home-catalog';
import {categoryCards} from '@/lib/home-categories';
import {everydayTools} from '@/lib/everyday-tools';
import {seoPages} from '@/lib/seo-tools';
import {articles} from '@/lib/articles';
import './mockup.css';

type Kind = 'Tool' | 'Category' | 'Guide' | 'Blog' | 'Format';
type Hit = {title: string; href: string; note: string; kind: Kind; words: string[]};
const kinds: Kind[] = ['Tool', 'Category', 'Guide', 'Blog', 'Format'];
const hue: Record<Kind, number> = {Tool: 260, Category: 24, Guide: 228, Blog: 327, Format: 148};

const text = (value: unknown) => (typeof value === 'string' ? value : '');
const pdf = (id: string) => pdfEntries.find(item => item.pdfId === id)?.href ?? '/convert';

function normalize(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ');
}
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

const formats = [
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
  return loose.map(entry => entry.hit);
}

const suggestions = ['merge', 'sign a form', 'compress to 100kb', 'jpg to pdf', 'invoice', 'word counter'];
const railGroups = [
  {id: 'pdf', label: 'PDF tools', items: ['Merge PDF', 'Split PDF', 'Compress PDF', 'Organize pages', 'Sign PDF', 'Edit text']},
  {id: 'image', label: 'Image tools', items: ['Image resizer', 'Image compressor', 'Crop image']},
  {id: 'utilities', label: 'Utilities', items: ['Word counter', 'JSON formatter', 'SIP calculator']},
  {id: 'planning', label: 'Planning', items: ['Weighted grade', 'Study planner']},
];
const railKey = 'pdf-studio-rail';

export function SearchMockup() {
  const [rail, setRail] = useState(true);
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(true);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const results = useMemo(() => rank(query), [query]);
  const shown = results.slice(0, 60);
  const empty = !query.trim();

  /* The collapsed-rail preference lives in the browser, so it is applied after paint:
     the server and the first client render agree, then the stored value takes over. */
  useEffect(() => {
    let stored: string | null = null;
    try { stored = localStorage.getItem(railKey); } catch { /* storage may be blocked */ }
    if (stored !== 'closed') return;
    const frame = requestAnimationFrame(() => setRail(false));
    return () => cancelAnimationFrame(frame);
  }, []);
  const toggleRail = () => setRail(value => {
    const next = !value;
    try { localStorage.setItem(railKey, next ? 'open' : 'closed'); } catch { /* ignore */ }
    return next;
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setPalette(true); return; }
      if (!palette) return;
      if (event.key === 'Escape') { event.preventDefault(); if (query) { setQuery(''); setActive(0); } else setPalette(false); }
      if (event.key === 'ArrowDown') { event.preventDefault(); setActive(value => Math.min(value + 1, Math.max(shown.length - 1, 0))); }
      if (event.key === 'ArrowUp') { event.preventDefault(); setActive(value => Math.max(value - 1, 0)); }
      if (event.key === 'Enter' && shown[active]) { event.preventDefault(); window.location.href = shown[active].href; }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [palette, query, shown, active]);
  useEffect(() => { if (palette) input.current?.focus(); }, [palette]);
  useEffect(() => { list.current?.querySelector('[data-active=true]')?.scrollIntoView({block: 'nearest'}); }, [active]);

  return <div className={`mock-shell${rail ? ' rail-open' : ' rail-closed'}${drawer ? ' drawer-open' : ''}`}>
    <header className="mock-header">
      <button type="button" className="mock-icon-btn mock-burger" aria-label="Open the menu" aria-expanded={rail || drawer}
        onClick={() => { if (window.matchMedia('(max-width:900px)').matches) setDrawer(value => !value); else toggleRail(); }}>
        <Menu size={20} aria-hidden="true"/>
      </button>
      <Link className="mock-logo" href="/"><span aria-hidden="true">P.</span> pdf studio</Link>
      <nav className="mock-nav" aria-label="Sections">
        <Link href="/tools">All tools</Link><Link href="/pdf">PDF tools</Link><Link href="/images">Image tools</Link><Link href="/utilities">Utilities</Link><Link href="/guides">Guides</Link>
      </nav>
      <div className="mock-header-right">
        <button type="button" className="mock-search-trigger" onClick={() => setPalette(true)}><Search size={16} aria-hidden="true"/>Search<kbd>Ctrl K</kbd></button>
      </div>
    </header>

    <div className="mock-body">
      <aside className="mock-rail" aria-label="Tool menu">
        <div className="mock-rail-head">
          <button type="button" className="mock-icon-btn" aria-label={rail ? 'Collapse the menu' : 'Expand the menu'} onClick={toggleRail}>
            {rail ? <PanelLeftClose size={18} aria-hidden="true"/> : <PanelLeftOpen size={18} aria-hidden="true"/>}
          </button>
          {rail && <span>All tools</span>}
          <button type="button" className="mock-icon-btn mock-rail-close" aria-label="Close the menu" onClick={() => setDrawer(false)}><X size={18} aria-hidden="true"/></button>
        </div>
        <div className="mock-rail-scroll">
          {categoryCards.map(card => <Link key={card.id} className="mock-rail-cat" href={card.href} title={card.label}>
            <FileStack size={17} aria-hidden="true"/>{rail && <><span>{card.label}</span><small>{card.count.toLocaleString('en-US')}</small></>}
          </Link>)}
          {rail && railGroups.map(group => <div key={group.id} className="mock-rail-group">
            <p>{group.label}</p>
            {group.items.map(item => <Link key={item} href="/tools">{item}</Link>)}
          </div>)}
        </div>
      </aside>
      {drawer && <button type="button" className="mock-scrim" aria-label="Close the menu" onClick={() => setDrawer(false)}/>}

      <main className="mock-main">
        <p className="mock-kicker">Mockup</p>
        <h1>Header, menu rail and one search box</h1>
        <p className="mock-lede">The hamburger sits first in the bar, the rail opens beside the page instead of over it and remembers its width, and Ctrl K opens the search palette over everything. The rail collapses to icons with the button in its header.</p>
        <div className="mock-actions">
          <button type="button" className="mock-launch" onClick={() => setPalette(true)}><Search size={17} aria-hidden="true"/>Open search <kbd>Ctrl K</kbd></button>
          <button type="button" className="mock-launch" onClick={toggleRail}>{rail ? <PanelLeftClose size={17} aria-hidden="true"/> : <PanelLeftOpen size={17} aria-hidden="true"/>}{rail ? 'Collapse the rail' : 'Expand the rail'}</button>
          <button type="button" className="mock-launch mock-launch-mobile" onClick={() => setDrawer(true)}><Menu size={17} aria-hidden="true"/>Open the drawer</button>
        </div>
        <section className="mock-edge" aria-labelledby="mock-edge-title">
          <h2 id="mock-edge-title">Homepage edge: option A, 8px</h2>
          <p className="mock-edge-lede">Today the homepage keeps an 18px frame at the sides and a 1,400px cap, so on a wide screen the content sits inside a visible margin. Option A drops the unit to 8px and lets the bands use the width. Same page, same cards, only the edge changes.</p>
          <div className="mock-edge-grid">
            {([['before', 'Before - 18px edge with a 1,400px cap', '18px'], ['after', 'After - A, 8px edge', '8px']] as const).map(([id, label, edge]) =>
              <figure key={id} className="mock-edge-item">
                <figcaption>{label}</figcaption>
                <div className="mock-edge-frame" style={{'--page-edge': edge} as CSSProperties}>
                  <div className="mock-edge-bar"/>
                  <div className="mock-edge-hero"><b>Make more of your files</b><i/></div>
                  <div className="mock-edge-cards">{['PDF', 'Image', 'Utility', 'Guide'].map(name => <span key={name}>{name}</span>)}</div>
                </div>
              </figure>)}
          </div>
        </section>
        <section className="mock-filler">
          <h2>Categories</h2>
          <div className="mock-cat-grid">{categoryCards.map(card => <Link key={card.id} href={card.href} className="mock-cat">
            <b>{card.label}</b><small>{card.count.toLocaleString('en-US')} tools</small><ArrowRight size={15} aria-hidden="true"/>
          </Link>)}</div>
        </section>
      </main>
    </div>

    <SiteFooter/>

    {palette && <div className="mock-overlay" onClick={event => { if (event.target === event.currentTarget) setPalette(false); }}>
      <div className="mock-palette" role="dialog" aria-modal="true" aria-label="Search the whole site">
        <div className="mock-field">
          <Search size={19} aria-hidden="true"/>
          <input ref={input} type="search" value={query} aria-label="Search the whole site" autoComplete="off"
            placeholder="Search tools, categories, formats, guides and articles…"
            onChange={event => { setQuery(event.target.value); setActive(0); }}/>
          <kbd className="mock-esc">Esc</kbd>
        </div>
        <div className="mock-results" ref={list} role="listbox" aria-label="Results">
          {empty && <div>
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
              <button key={suggestion} type="button" onClick={() => { setQuery(suggestion); setActive(0); }}>{suggestion}</button>)}</div>
          </div>}
          {!empty && shown.map((hit, i) => <button key={hit.kind + hit.href + hit.title} type="button" className="mock-row" data-active={i === active}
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
