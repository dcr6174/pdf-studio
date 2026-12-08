'use client';
import {useEffect, useMemo, useRef, useState, type MouseEvent} from 'react';
import {
  AudioLines, Braces, Calculator, ChevronDown, Clock3, Coffee, FileStack,
  FolderOpen, Grid2X2, ImageIcon, LayoutGrid, Mail, MessageSquare, Palette, PanelLeftClose,
  PanelLeftOpen, Search, ShieldCheck, Sparkles, Star, Target, X,
} from 'lucide-react';
import Link from '@/components/browser-link';
import {collections, featuredTools, findHomeTools, homeTools, pdfEntries, type Collection, type HomeTool} from '@/lib/home-catalog';
import {CONTACT_EMAIL} from '@/lib/contact';
import {getFavourites, toggleFavourite} from '@/lib/favourite-tools';
import {getRecent} from '@/lib/recent-tools';
import {toolIcons} from '@/lib/tool-icons';
import {PDF_TOOL_COUNT} from '@/lib/tools';
import {HomePdfIntake} from './home-pdf-intake';
import {SponsorSlots} from './sponsor-slots';
import './home-explorer.css';

const icons = {pdf: FileStack, image: ImageIcon, utilities: Braces, media: AudioLines, planning: Calculator, creative: Palette};
const collectionIds = Object.keys(collections) as Collection[];
const collectionCounts = Object.fromEntries(collectionIds.map(id => [id, homeTools.filter(t => t.collection === id).length]));
const collectionKeys = [
  {id: 'pdf', label: 'PDF'}, {id: 'image', label: 'Image'},
  {id: 'utilities', label: 'Utilities'}, {id: 'media', label: 'Media'},
] as const;
type View = Collection | 'featured' | 'all' | 'favorites' | 'recent';

export function HomeExplorer({onNavigate}: {onNavigate: (id: string) => void}) {
  const [query, setQuery] = useState('');
  const [view, setView] = useState<View>('featured');
  const [limit, setLimit] = useState(12);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [favourites, setFavourites] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const firstResult = useRef<HTMLAnchorElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const mobileToggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setFavourites(getFavourites());
      setRecent(getRecent());
      try { setCollapsed(localStorage.getItem('pdf-studio-sitemap-collapsed') === 'yes'); } catch { /* optional preference */ }
    });
    return () => { active = false; };
  }, []);

  const searching = !!query.trim();
  const matches = useMemo(() => findHomeTools(query), [query]);
  const items = useMemo(() => {
    if (searching) return matches;
    if (view === 'featured') return featuredTools;
    if (view === 'all') return homeTools;
    if (view === 'favorites' || view === 'recent') {
      return (view === 'favorites' ? favourites : recent).flatMap(id => pdfEntries.find(t => t.pdfId === id) ?? []);
    }
    return homeTools.filter(tool => tool.collection === view);
  }, [view, searching, matches, favourites, recent]);
  const sectionTitle = searching ? 'Search results' : view === 'featured' ? 'Popular tools'
    : view === 'all' ? 'All tools' : view === 'favorites' ? 'Favorites' : view === 'recent' ? 'Recent tools' : collections[view].label;
  const selectView = (next: View) => {
    setQuery('');
    setView(next);
    setLimit(12);
    setMobileOpen(false);
    requestAnimationFrame(() => heading.current?.focus());
  };
  const changeQuery = (value: string) => { setQuery(value); setLimit(12); };
  const follow = (event: MouseEvent<HTMLAnchorElement>, item: HomeTool) => {
    if (item.pdfId && event.button === 0 && !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) {
      event.preventDefault();
      onNavigate(item.pdfId);
    }
  };
  const sidebarItem = (target: View, title: string, Icon: typeof Grid2X2, count?: number) =>
    <button type="button" key={target} data-collection={target} title={title}
      aria-pressed={!searching && view === target} onClick={() => selectView(target)}>
      <Icon size={18} aria-hidden="true"/><span>{title}</span>{count !== undefined && <small>{count}</small>}
    </button>;

  return <div className={'tool-desk' + (collapsed ? ' rail-closed' : '') + (mobileOpen ? ' mobile-sitemap-open' : '')}>
    <aside className="desk-sidebar" aria-label="Tool sitemap" onKeyDown={e => {
      if (e.key === 'Escape' && mobileOpen) { setMobileOpen(false); mobileToggle.current?.focus(); }
    }}>
      <div className="desk-rail-head"><span>Sitemap</span>
        <button type="button" className="desk-desktop-toggle" aria-controls="desk-sitemap" aria-expanded={!collapsed}
          aria-label={collapsed ? 'Expand sitemap' : 'Collapse sitemap'} title={collapsed ? 'Expand sitemap' : 'Collapse sitemap'}
          onClick={() => {
            setCollapsed(!collapsed);
            try { localStorage.setItem('pdf-studio-sitemap-collapsed', collapsed ? 'no' : 'yes'); } catch { /* optional preference */ }
          }}>{collapsed ? <PanelLeftOpen size={18}/> : <PanelLeftClose size={18}/>}</button>
        <button ref={mobileToggle} type="button" className="desk-mobile-toggle" aria-expanded={mobileOpen} aria-controls="desk-sitemap"
          onClick={() => setMobileOpen(!mobileOpen)}><LayoutGrid size={18}/>Tool sitemap<ChevronDown size={16}/></button>
      </div>
      <nav id="desk-sitemap" className="desk-sitemap" aria-label="Homepage sitemap">
        {sidebarItem('featured', 'Discover', Sparkles)}
        {sidebarItem('all', 'All tools', LayoutGrid, homeTools.length)}
        <h2>Collections</h2>
        {collectionIds.map(id => sidebarItem(id, collections[id].label, icons[id], id === 'pdf' ? PDF_TOOL_COUNT : collectionCounts[id]))}
        <h2>Your workspace</h2>
        {sidebarItem('favorites', 'Favorites', Star)}
        {sidebarItem('recent', 'Recent tools', Clock3)}
        <Link href="/#shelf"><FolderOpen size={18}/>My files</Link>

      </nav>
    </aside>
    <div className="desk-main">
      <section className="desk-hero" aria-labelledby="desk-title">
        <div className="desk-hero-copy">
          <h1 id="desk-title">What do you want <em>to do today?</em></h1>
          <p>Edit a PDF, resize a photo, format code or plan a project. Pick a tool and get started.</p>
        </div>
        <nav className="desk-keypad" aria-label="Quick collections">
          {collectionKeys.map(({id, label}) => {
            const Icon = icons[id];
            return <Link href={collections[id].href} key={id} data-key={id} aria-label={collections[id].label}>
              <Icon aria-hidden="true"/><span>{label}</span>
            </Link>;
          })}
        </nav>
        <div className="desk-search">
          <Search size={22} aria-hidden="true"/><input type="search" id="mobile-home-search" ref={input} value={query}
            aria-label="Search tools" aria-controls="desk-results" autoComplete="off" placeholder="Search tools by name or task"
            onChange={e => changeQuery(e.target.value)} onKeyDown={e => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === 'Escape') changeQuery('');
              if (e.key === 'Enter' && searching && firstResult.current) { e.preventDefault(); firstResult.current.click(); }
            }}/>
          {query ? <button type="button" aria-label="Clear search" onClick={() => { changeQuery(''); input.current?.focus(); }}><X size={18}/></button>
            : <kbd aria-hidden="true">Ctrl / ⌘ K</kbd>}
        </div>
      </section>
      <div className="desk-community">
      <ul className="desk-proof" aria-label="Community, catalog and privacy">
        <li><i className="desk-pulse" aria-hidden="true"/><span><b>300K+</b> users and counting</span></li>
        <li><Target size={17}/><span><b>1,000+ tools</b> {homeTools.length >= 1000 ? 'available' : 'goal'}</span></li>
        <li><ShieldCheck size={17}/><Link href="/privacy">Privacy focused</Link></li>
      </ul>
      <nav className="desk-support" aria-label="Support and contact">
        <a className="coffee-link" href="https://buymeacoffee.com/dcr6174" target="_blank" rel="noopener noreferrer"><Coffee size={16} aria-hidden="true"/>Buy me a coffee</a>
        <Link href="/contact"><MessageSquare size={16} aria-hidden="true"/>Contact me</Link>
        <a href={'mailto:' + CONTACT_EMAIL} aria-label={'Email me at ' + CONTACT_EMAIL}><Mail size={16} aria-hidden="true"/>{CONTACT_EMAIL}</a>
      </nav>
      </div>
      <div hidden={searching}><HomePdfIntake onNavigate={onNavigate}/></div>
      <section className="desk-library" aria-labelledby="hx-popular-title" id="desk-results">
        <div className="desk-section-head">
          <h2 id="hx-popular-title" tabIndex={-1} ref={heading}>{sectionTitle}</h2>
          {view === 'featured' && !searching ? <button type="button" onClick={() => selectView('all')}>Browse all tools <LayoutGrid size={15}/></button>
            : <span>{items.length.toLocaleString('en-US')} {items.length === 1 ? 'tool' : 'tools'}</span>}
        </div>
        <p className="sr-only" role="status">{searching ? matches.length + ' results. ' + (matches.length ? 'Press Enter to open ' + matches[0].title : '') : ''}</p>
        <div className="desk-cards">
          {items.slice(0, limit).map((item, index) => {
            const Icon = (item.pdfId ? toolIcons[item.pdfId] : undefined) ?? icons[item.collection];
            return <article key={item.href} className="desk-card" data-collection={item.collection}>
              <a ref={index === 0 ? firstResult : undefined} href={item.href} onClick={e => follow(e, item)}>
                <span className="desk-card-meta"><span className="desk-card-icon"><Icon size={21}/></span>{collections[item.collection].label}</span>
                <h3>{item.title}</h3><p>{item.description}</p>
              </a>
              {item.pdfId && <button className="desk-star" type="button" aria-pressed={favourites.includes(item.pdfId)}
                aria-label={favourites.includes(item.pdfId) ? 'Remove ' + item.title + ' from favourites' : 'Save ' + item.title + ' as a favourite'}
                onClick={() => setFavourites(toggleFavourite(item.pdfId!))}><Star size={15}/></button>}
            </article>;
          })}
        </div>
        {!items.length && <div className="desk-empty"><Search size={24}/><p>{searching ? 'No matching tools. Try “resize”, “merge” or “JSON”.' :
          view === 'favorites' ? 'Star a PDF tool to keep it here.' : 'PDF tools you open will appear here.'}</p><button onClick={() => selectView('featured')}>Explore popular tools</button></div>}
        {items.length > limit && <button className="desk-more" type="button" onClick={() => setLimit(limit + 24)}>Show more tools <ChevronDown size={16}/></button>}
      </section>
      {!searching && <section className="desk-collections" aria-labelledby="desk-collections-title">
        <h2 id="desk-collections-title">Browse collections</h2>
        <div>{collectionIds.map(id => {
          const Icon = icons[id];
          return <Link key={id} href={collections[id].href} data-collection={id}><Icon size={20}/>
            <span><b>{collections[id].label}</b><small>{collectionCounts[id]} tools</small></span>
          </Link>;
        })}</div>
      </section>}
    </div>
    <div className="hx-sponsor-zone">
      <SponsorSlots side="left"/><SponsorSlots side="right"/>
    </div>
  </div>;
}
