'use client';
import {useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent} from 'react';
import {
  BadgeCheck, Check, UsersRound, Layers3, Coffee, FileStack, ImageIcon, LayoutGrid, List, ArrowRight, Mail, Search,
  ShieldCheck, Star, X, AudioLines, Repeat2, Wrench, Flame, Grid2X2, CalendarDays, Palette, Archive, Briefcase, Clock, ChevronDown,
  SlidersHorizontal,
} from 'lucide-react';
import Link from '@/components/browser-link';
import {StudioGlyph} from './studio-glyph';
import Image from './browser-image';
import {collections, featuredTools, findHomeTools, homeTools, type Collection, type HomeTool} from '@/lib/home-catalog';
import {countLabel} from '@/lib/home-categories';
import {CONTACT_EMAIL} from '@/lib/contact';
import {COFFEE_URL} from '@/lib/coffee-nudge';
import {getFavourites, toggleFavourite} from '@/lib/favourite-tools';
import {getRecent} from '@/lib/recent-tools';
import {HomePdfIntake} from './home-pdf-intake';
import {HomeSpotlight} from './home-spotlight';
import {HomeCategories} from './home-categories';
import {HomePromotion} from './sponsor-slots';
import {DocumentConverters} from './home-collections';
import {getDocumentFormats} from './document-format';
import './home-explorer.css';

const collectionIds = Object.keys(collections) as Collection[];
/* Each filter pill takes the colour of the family it filters, from the same palette as Browse by type. */
const filterHues: Record<string, number> = {
  featured: 262, pdf: 260, converters: 215, image: 148, media: 327, utilities: 24,
  planning: 228, creative: 282, archives: 193, business: 355, recent: 210, favorites: 42,
};
const quickFilters = [
  ['featured','Popular', Flame], ['all','All tools',LayoutGrid], ['pdf','PDF tools',FileStack],
  ['converters','Convert',Repeat2], ['image','Images',ImageIcon], ['media','Audio & video',AudioLines],
  ['utilities','Utilities',Wrench],
] as const;
/* The four quieter families live behind More, so the row stays two lines instead of five. */
const moreFilters = [
  ['planning','Planning',CalendarDays], ['creative','Creative',Palette],
  ['archives','Archives',Archive], ['business','Business',Briefcase],
] as const;
const lastFilter = ['favorites','Favourites',Star] as const;
const recentFilter = ['recent','Recent',Clock] as const;
const converterTools = homeTools.filter(t => t.href === '/convert' || getDocumentFormats(t.pdfId ?? t.href.split('/').at(-1) ?? '') ||
  /-to-|converter/.test(t.href));
const cardNotes:Record<string,string> = {
  'native-text':'Change words already in a PDF.',merge:'Combine files into one PDF.',split:'Separate or extract pages.', compress:'Reduce the size of a PDF.',
  word:'Turn a PDF into a Word document.', sign:'Draw, type or import a signature.',
  edit:'Add text, images and notes.', images:'Combine photos into a PDF.',
  'image-resizer':'Set new dimensions for an image.', 'json-formatter':'Check and format JSON.',
  'weighted-grade':'Calculate your overall score.', 'video-to-gif':'Turn a video clip into a GIF.',
};
type View = Collection | 'featured' | 'converters' | 'all' | 'favorites' | 'recent';

export function HomeExplorer({onNavigate}: {onNavigate: (id: string) => void}) {
  const [shortcut,setShortcut] = useState('Ctrl K');
  const [query, setQuery] = useState('');
  const [view, setView] = useState<View>('featured');
  const [layout,setLayout] = useState<'grid'|'list'>('grid');
  const [limit, setLimit] = useState(12);
  const [favourites, setFavourites] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const firstResult = useRef<HTMLAnchorElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const hero = useRef<HTMLElement>(null);
  const selectedFileAction = useRef<((tool: HomeTool) => boolean) | null>(null);
  const registerFileAction = useCallback((handler: ((tool: HomeTool) => boolean) | null) => { selectedFileAction.current = handler; }, []);
  useEffect(() => {
    const sync = () => setFavourites(getFavourites());
    window.addEventListener('studio-favourites',sync);
    window.addEventListener('storage',sync);
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setFavourites(getFavourites());
      setRecent(getRecent());
      try { if (localStorage.getItem('pdf-studio-layout') === 'list') setLayout('list'); } catch {}
      if (/Mac|iPhone|iPad/.test(navigator.platform)) setShortcut('⌘ K');
    });
    return () => { active = false; window.removeEventListener('studio-favourites',sync); window.removeEventListener('storage',sync); };
  }, []);

  const searching = !!query.trim();
  const matches = useMemo(() => findHomeTools(query), [query]);
  const savedTools = useMemo(() => favourites.flatMap(id =>
    homeTools.find(tool => (tool.pdfId ?? tool.href) === id) ?? []), [favourites]);
  // Every filter shows how much it holds, so the size of the catalogue is readable without opening it.
  const counts = useMemo(() => {
    const map: Record<string, number> = {featured: featuredTools.length, all: homeTools.length,
      converters: converterTools.length, favorites: savedTools.length, recent: recent.length};
    for (const id of collectionIds) map[id] = homeTools.filter(tool => tool.collection === id).length;
    return map;
  }, [savedTools.length, recent.length]);
  const items = useMemo(() => {
    if (searching) return matches;
    if (view === 'featured') return featuredTools;
    if (view === 'all') return homeTools;
    if (view === 'converters') return converterTools;
    if (view === 'favorites') return savedTools;
    if (view === 'recent') {
      return recent.flatMap(id => homeTools.find(t => (t.pdfId ?? t.href) === id) ?? []);
    }
    return homeTools.filter(tool => tool.collection === view);
  }, [view, searching, matches, savedTools, recent]);
  const sectionTitle = searching ? 'Search results' : view === 'featured' ? 'Explore tools'
    : view === 'all' ? 'All tools' : view === 'converters' ? 'Converters' : view === 'favorites' ? 'Favourites' : view === 'recent' ? 'Recent tools' : collections[view].label;
  const selectView = (next: View, focus = true) => {
    setQuery('');
    setView(next);
    setLimit(12);
    if (focus) requestAnimationFrame(() => {
      heading.current?.focus({preventScroll:true});
      const region=heading.current?.closest('section');
      if (region && (region.getBoundingClientRect().top<70 || region.getBoundingClientRect().top>innerHeight*.6)) region.scrollIntoView({block:'start'});
    });
  };
  const changeQuery = (value: string) => { setQuery(value); setLimit(12); };
  const follow = (event: MouseEvent<HTMLAnchorElement>, item: HomeTool) => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (selectedFileAction.current?.(item)) { event.preventDefault(); return; }
    if (item.pdfId) { event.preventDefault(); onNavigate(item.pdfId); }
  };
  return <div className="tool-desk single-navigation">
    <div className="desk-main">
      <section ref={hero} className="desk-hero" aria-labelledby="desk-title">
        <div className="desk-hero-inner">
          <div className="desk-hero-left">
            <ul className="desk-proof" aria-label="Community and tools">
              <li><UsersRound size={16} aria-hidden="true"/><span><b>300K+</b> users</span></li>
              <li><Layers3 size={16} aria-hidden="true"/><span><b>{countLabel(homeTools.length)}</b> tools</span></li>
              <li><BadgeCheck size={16} aria-hidden="true"/><span><b>100%</b> Free</span></li>
            </ul>
            <div className="desk-hero-copy">
              <h1 id="desk-title">Make more of <em>your files.</em></h1>
              <p>Edit PDFs, convert documents and work with images, audio and video for free.</p>
            </div>
            <HomePdfIntake dropTarget={hero} onNavigate={onNavigate} onBrowseAll={() => selectView('all')} onFileSelected={() => selectView('all', false)} registerFileAction={registerFileAction}/>
            <ul className="desk-assurances" aria-label="Access and privacy">
              {['No watermark','No sign-up'].map(label=><li key={label}><Check size={15} strokeWidth={3} aria-hidden="true"/>{label}</li>)}
              <li><Link className="desk-privacy" href="/privacy" aria-label="Private — Files stay private on your device">
                <ShieldCheck size={16} strokeWidth={2.6} aria-hidden="true"/>
                <span>Files stay on your device</span><span>Private</span>
              </Link></li>
            </ul>
          </div>
          <div className="desk-art" aria-hidden="true">
            <Image src="/brand/file-folder-v1.webp" srcSet="/brand/file-folder-v1-280.webp 280w, /brand/file-folder-v1-440.webp 440w, /brand/file-folder-v1-560.webp 560w, /brand/file-folder-v1-900.webp 900w, /brand/file-folder-v1.webp 1120w" sizes="(max-width:680px) 40vw, (max-width:1070px) 46vw, 455px" alt="" fetchPriority="high" width={1120} height={747} draggable={false}/>
          </div>
        </div>
      </section>
      <nav className="desk-support" aria-label="Support and contact">
        <a className="coffee-link" href={COFFEE_URL} target="_blank" rel="noopener noreferrer"><Coffee size={19} aria-hidden="true"/>Buy me a coffee</a>
        <a className="contact-link" href={'mailto:' + CONTACT_EMAIL}><Mail size={20} aria-hidden="true"/>Contact me</a>
      </nav>
      <HomePromotion/>
      <HomeSpotlight follow={follow} explore={() => selectView('all')} welcome={view === 'featured' && !searching}/>
      <section className="desk-library" aria-labelledby="hx-popular-title" id="desk-results" data-catalog-size={homeTools.length}>
        <div className="desk-section-head">
          <h2 id="hx-popular-title" tabIndex={-1} ref={heading}>{sectionTitle}</h2>
          {view !== 'featured' || searching ? <span className="desk-count">{items.length.toLocaleString('en-US')}</span> : null}
        <div className="desk-search">
          <Search size={22} aria-hidden="true"/><input type="search" id="mobile-home-search" ref={input} value={query}
            aria-label="Search tools" aria-controls="desk-results" autoComplete="off" placeholder="Search all tools..."
            onChange={e => changeQuery(e.target.value)} onKeyDown={e => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === 'Escape') changeQuery('');
              if (e.key === 'Enter' && searching && firstResult.current) { e.preventDefault(); firstResult.current.click(); }
            }}/>
          {query ? <button type="button" aria-label="Clear search" onClick={() => { changeQuery(''); input.current?.focus(); }}><X size={18}/></button>
            : <kbd aria-hidden="true">{shortcut}</kbd>}
        </div>
        <div className="desk-views" role="group" aria-label="Tool layout">
          {([['grid',Grid2X2],['list',List]] as const).map(([mode,Icon])=><button key={mode} type="button" aria-label={mode==='grid'?'Grid view':'List view'}
            aria-pressed={layout===mode} onClick={()=>{setLayout(mode);document.documentElement.removeAttribute('data-desk-layout');try{localStorage.setItem('pdf-studio-layout',mode);}catch{}}}><Icon size={18}/></button>)}
        </div>
        </div>
        <div className="desk-discovery">
        <div className="desk-filters" role="group" aria-label="Filter tools">
          {[...quickFilters, lastFilter].map(([id, label, Icon]) =>
            <button key={id} type="button" data-filter={id} aria-pressed={!searching && view === id}
              style={id === 'all' ? undefined : {'--chip-hue': filterHues[id]} as CSSProperties}
              onClick={() => selectView(id,false)}><Icon size={16}/>{label}
              {counts[id] > 0 && <span className="desk-filter-count">{countLabel(counts[id])}</span>}</button>)}
          <label className="desk-catalog-filter" data-active={moreFilters.some(([id]) => id === view) ? 'true' : undefined}>
            <SlidersHorizontal size={16}/>{moreFilters.find(([id]) => id === view)?.[1] ?? 'More'} <ChevronDown size={15}/>
            <select value={searching ? '' : view} onChange={e => selectView(e.target.value as View, false)} aria-label="More tool categories">
              {searching && <option value="" disabled>Search results</option>}
              <optgroup label="Tool categories">{moreFilters.map(([id, label]) =>
                <option key={id} value={id}>{label} · {countLabel(counts[id])}</option>)}</optgroup>
              <optgroup label="Your workspace"><option value="recent">Recent tools · {countLabel(counts.recent)}</option>
                <option value="favorites">Favourites · {countLabel(counts.favorites)}</option></optgroup>
            </select>
          </label>
        </div>
        </div>
        <p className="sr-only" role="status">{searching ? matches.length + ' results. ' + (matches.length ? 'Press Enter to open ' + matches[0].title : '') : ''}</p>
        <div className="desk-cards" data-view={layout}>
          {items.slice(0, limit).map((item, index) => {
            const id = item.pdfId ?? item.href.split('/').at(-1)!;
            return <article key={item.href} className="desk-card" data-collection={item.collection}>
              <a ref={index === 0 ? firstResult : undefined} href={item.href} onClick={e => follow(e, item)}>
                <StudioGlyph id={id} category={item.collection}/>
                <h3>{item.title}</h3><p>{cardNotes[id] ?? item.description}</p>
              </a>
              <button className="desk-star" type="button" aria-pressed={favourites.includes(item.pdfId ?? item.href)}
                aria-label={favourites.includes(item.pdfId ?? item.href) ? 'Remove ' + item.title + ' from favourites' : 'Save ' + item.title + ' as a favourite'}
                onClick={() => setFavourites(toggleFavourite(item.pdfId ?? item.href))}><Star size={18}/></button>
            </article>;
          })}
        </div>
        {!items.length && <div className="desk-empty"><Search size={24}/><p>{searching ? 'No matching tools. Try “resize”, “merge” or “JSON”.' :
          view === 'favorites' ? 'Star a tool to keep it here.' : 'PDF tools you open will appear here.'}</p><button onClick={() => selectView('featured')}>Explore popular tools</button></div>}
        {items.length > limit && <button className="desk-more" type="button" onClick={() => setLimit(limit + 24)}>Show more tools <ChevronDown size={16}/></button>}
      </section>
      {!searching && view !== 'favorites' && savedTools.length > 0 && (
        <section className="desk-favourites" aria-labelledby="desk-fav-title">
          <div className="desk-fav-heading">
            <Star size={24} aria-hidden="true"/><h2 id="desk-fav-title">Favourite tools</h2>
            {savedTools.length > 0 && <button type="button" onClick={()=>selectView('favorites')}>
              Manage<ArrowRight size={17} aria-hidden="true"/>
            </button>}
          </div>
          {savedTools.length ? <div className="desk-shortcuts">
            {savedTools.slice(0,4).map(tool => (
              <a key={tool.href} href={tool.href} onClick={e=>follow(e,tool)}>
                <StudioGlyph id={tool.pdfId ?? tool.href.split('/').at(-1)!} category={tool.collection} size={38}/>
                <span>{tool.title}</span>
              </a>
            ))}
          </div> : null}
        </section>
      )}
      {!searching && <HomeCategories onSelect={id => selectView(id as View)}/>}
      {!searching && <DocumentConverters onOpen={follow}/>}


    </div>
  </div>;
}
