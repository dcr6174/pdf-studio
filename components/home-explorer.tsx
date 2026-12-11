'use client';
import {UtilityMark} from '@/components/utility-mark';
import {useCallback, useEffect, useMemo, useRef, useState, type MouseEvent} from 'react';
import {
  ArrowDown, ArrowUpRight, Archive, ReceiptText, AudioLines, Braces, Calculator, ChevronDown, Coffee, FileStack,
  ImageIcon, LayoutGrid, Mail, MessageSquare, Palette, Search, ShieldCheck, Star, X,
} from 'lucide-react';
import Link from '@/components/browser-link';
import {ToolThumb} from './tool-thumb';
import {collections, featuredTools, findHomeTools, homeTools, pdfEntries, type Collection, type HomeTool} from '@/lib/home-catalog';
import {CONTACT_EMAIL} from '@/lib/contact';
import {COFFEE_URL} from '@/lib/coffee-nudge';
import {getFavourites, toggleFavourite} from '@/lib/favourite-tools';
import {getRecent} from '@/lib/recent-tools';
import {toolIcons} from '@/lib/tool-icons';
import {HomePdfIntake} from './home-pdf-intake';
import {DocumentConverters} from './home-collections';
import {DocumentFormat, getDocumentFormats} from './document-format';
import {SponsorSlots} from './sponsor-slots';
import './home-explorer.css';

const icons = {pdf: FileStack, image: ImageIcon, utilities: Braces, media: AudioLines, planning: Calculator, creative: Palette, archives: Archive, business: ReceiptText};
const collectionIds = Object.keys(collections) as Collection[];
const quickFilters = [
  ['featured','Essentials'], ['favorites','Favourites'], ['converters','Converters'], ['pdf','Documents'],
  ['image','Images'], ['media','Audio & video'], ['utilities','Utilities'],
] as const;
const converterTools = [
  ...['word','docx','sheet','xlsx','pptx','jpg'].map(id => pdfEntries.find(tool => tool.pdfId === id)!),
  ...homeTools.filter(tool => ['/media/video-to-gif','/utilities/pptx-text-to-pdf'].includes(tool.href)),
];
type View = Collection | 'featured' | 'converters' | 'all' | 'favorites' | 'recent';

export function HomeExplorer({onNavigate}: {onNavigate: (id: string) => void}) {
  const [query, setQuery] = useState('');
  const [view, setView] = useState<View>('featured');
  const [limit, setLimit] = useState(12);
  const [favourites, setFavourites] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const firstResult = useRef<HTMLAnchorElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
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
    });
    return () => { active = false; window.removeEventListener('studio-favourites',sync); window.removeEventListener('storage',sync); };
  }, []);

  const searching = !!query.trim();
  const matches = useMemo(() => findHomeTools(query), [query]);
  const items = useMemo(() => {
    if (searching) return matches;
    if (view === 'featured') return featuredTools;
    if (view === 'all') return homeTools;
    if (view === 'converters') return converterTools;
    if (view === 'favorites' || view === 'recent') {
      return (view === 'favorites' ? favourites : recent).flatMap(id => homeTools.find(t => (t.pdfId ?? t.href) === id) ?? []);
    }
    return homeTools.filter(tool => tool.collection === view);
  }, [view, searching, matches, favourites, recent]);
  const sectionTitle = searching ? 'Search results' : view === 'featured' ? 'Quick tools'
    : view === 'all' ? 'All tools' : view === 'converters' ? 'Converters' : view === 'favorites' ? 'Favorites' : view === 'recent' ? 'Recent tools' : collections[view].label;
  const selectView = (next: View, focus = true) => {
    setQuery('');
    setView(next);
    setLimit(12);
    if (focus) requestAnimationFrame(() => heading.current?.focus());
  };
  const changeQuery = (value: string) => { setQuery(value); setLimit(12); };
  const follow = (event: MouseEvent<HTMLAnchorElement>, item: HomeTool) => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (selectedFileAction.current?.(item)) { event.preventDefault(); return; }
    if (item.pdfId) { event.preventDefault(); onNavigate(item.pdfId); }
  };
  return <div className="tool-desk single-navigation">
    <div className="desk-main">
      <section className="desk-hero" aria-labelledby="desk-title">
        <div className="desk-hero-left">
          <div className="desk-hero-copy">
            <span className="folio-kicker"><i aria-hidden="true"/> On-device file workspace</span>
            <h1 id="desk-title">Make more of <em>your files.</em></h1>
            <p>Edit PDFs, convert documents, resize images and work with audio or video. Choose a file to see what you can do with it.</p>
          </div>
          <HomePdfIntake onNavigate={onNavigate} onBrowseAll={() => selectView('all')} onFileSelected={() => selectView('all', false)} registerFileAction={registerFileAction}/>
          <nav className="hero-collection-links" aria-label="Tool collections">
            {(['pdf','image','media','utilities'] as const).map(id=>{
              const Icon=icons[id];
              return <Link key={id} href={collections[id].href}><Icon size={18}/>{collections[id].label}</Link>;
            })}
          </nav>
        </div>
        <SponsorSlots/>
        <div className="hero-foot">
          <ul className="desk-proof" aria-label="Community, catalog and privacy">
            <li><i className="desk-pulse" aria-hidden="true"/><span><b>300K+</b> users</span></li>
            <li><span><b>{homeTools.length >= 1000 ? '1,000+' : homeTools.length.toLocaleString('en-US')}</b> tools &amp; presets</span></li>
            <li><ShieldCheck size={15} aria-hidden="true"/><Link href="/privacy">Privacy focused</Link></li>
          </ul>
          <a className="explore-link" href="#desk-results">Explore tools <ArrowDown size={15} aria-hidden="true"/></a>
        </div>
      </section>
      <nav className="desk-support" aria-label="Support and contact">
        <a className="coffee-link" href={COFFEE_URL} target="_blank" rel="noopener noreferrer"><Coffee size={16} aria-hidden="true"/>Buy me a coffee</a>
        <Link href="/contact"><MessageSquare size={16} aria-hidden="true"/>Contact me</Link>
        <a href={'mailto:' + CONTACT_EMAIL} aria-label={'Email me at ' + CONTACT_EMAIL}><Mail size={16} aria-hidden="true"/>{CONTACT_EMAIL}</a>
      </nav>
      <section className="desk-library" aria-labelledby="hx-popular-title" id="desk-results" data-catalog-size={homeTools.length}>
        <div className="desk-section-head">
          <h2 id="hx-popular-title" tabIndex={-1} ref={heading}>{sectionTitle}</h2>
          {view === 'featured' && !searching ? <button type="button" onClick={() => selectView('all')}>Browse all tools <LayoutGrid size={15}/></button>
            : <span>{items.length.toLocaleString('en-US')} {items.length === 1 ? 'tool' : 'tools'}</span>}
        </div>
        <div className="desk-discovery">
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
        <label className="desk-catalog-filter">Browse by category
          <select value={searching ? '' : view} onChange={e=>selectView(e.target.value as View,false)} aria-label="Browse by category">
            {searching && <option value="" disabled>Search results</option>}
            <optgroup label="Discover"><option value="featured">Quick tools</option><option value="all">All {homeTools.length.toLocaleString('en-US')} tools &amp; presets</option><option value="converters">Converters</option></optgroup>
            <optgroup label="Tool categories">{collectionIds.map(id=><option key={id} value={id}>{collections[id].label}</option>)}</optgroup>
            <optgroup label="Your workspace"><option value="favorites">Favorites</option><option value="recent">Recent tools</option></optgroup>
          </select>
        </label>
        <div className="desk-filters" aria-label="Filter quick tools">
          {quickFilters.map(([id, label]) =>
            <button key={id} type="button" aria-pressed={!searching && view === id}
              onClick={() => selectView(id)}>{label}</button>)}
        </div>
        </div>
        <p className="sr-only" role="status">{searching ? matches.length + ' results. ' + (matches.length ? 'Press Enter to open ' + matches[0].title : '') : ''}</p>
        <div className="desk-cards">
          {items.slice(0, limit).map((item, index) => {
            const format = getDocumentFormats(item.pdfId ?? item.href.split('/').at(-1) ?? '');
            const Icon = (item.pdfId ? toolIcons[item.pdfId] : undefined) ?? icons[item.collection];
            return <article key={item.href} className="desk-card" data-collection={item.collection}>
              <a ref={index === 0 ? firstResult : undefined} href={item.href} onClick={e => follow(e, item)}>
                {item.href.startsWith('/utilities/') ? <UtilityMark slug={item.href.split('/')[2]}/> : format ? <DocumentFormat format={format[1]}/> : <ToolThumb Icon={Icon}/>}<span className="desk-card-meta">{collections[item.collection].label}</span>
                <h3>{item.title}</h3><p>{item.description}</p><ArrowUpRight className="tool-open" size={16} aria-hidden="true"/>
              </a>
              {<button className="desk-star" type="button" aria-pressed={favourites.includes(item.pdfId ?? item.href)}
                aria-label={favourites.includes(item.pdfId ?? item.href) ? 'Remove ' + item.title + ' from favourites' : 'Save ' + item.title + ' as a favourite'}
                onClick={() => setFavourites(toggleFavourite(item.pdfId ?? item.href))}><Star size={15}/></button>}
            </article>;
          })}
        </div>
        {!items.length && <div className="desk-empty"><Search size={24}/><p>{searching ? 'No matching tools. Try “resize”, “merge” or “JSON”.' :
          view === 'favorites' ? 'Star a tool to keep it here.' : 'PDF tools you open will appear here.'}</p><button onClick={() => selectView('featured')}>Explore popular tools</button></div>}
        {items.length > limit && <button className="desk-more" type="button" onClick={() => setLimit(limit + 24)}>Show more tools <ChevronDown size={16}/></button>}
      </section>
      {!searching && <DocumentConverters/>}

    </div>
  </div>;
}
