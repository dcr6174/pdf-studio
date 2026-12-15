'use client';
import {useEffect, useMemo, useRef, useState} from 'react';
import {ArrowRight, BookOpen, FileStack, FileType2, Newspaper, Search, Wrench} from 'lucide-react';
import {SiteFooter, SiteHeader} from '@/components/site-header';
import {homeTools, pdfEntries} from '@/lib/home-catalog';
import {everydayTools} from '@/lib/everyday-tools';
import {seoPages} from '@/lib/seo-tools';
import {articles} from '@/lib/articles';
import './mockup.css';

type Item = {title: string; href: string; note: string};
type Section = {id: string; label: string; icon: typeof FileStack; items: Item[]; words: string[][]};

const text = (value: unknown) => (typeof value === 'string' ? value : '');
const pdf = (id: string) => pdfEntries.find(item => item.pdfId === id)?.href ?? '/convert';

const formats: Item[] = [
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

const guideItems: Item[] = (seoPages as unknown as Record<string, unknown>[]).map(page => {
  const slug = text(page.slug);
  return {title: text(page.title) || text(page.heading) || slug, href: '/' + slug, note: text(page.intro)};
}).filter(item => item.title && item.href !== '/');

const sections: Section[] = [
  {id: 'tools', label: 'Tools', icon: FileStack, items: homeTools.map(tool => ({title: tool.title, href: tool.href, note: tool.description ?? ''}))},
  {id: 'guides', label: 'Guides', icon: BookOpen, items: guideItems},
  {id: 'blog', label: 'Blog', icon: Newspaper, items: articles.map(article => ({title: article.title, href: '/blog/' + article.slug, note: article.summary ?? ''}))},
  {id: 'formats', label: 'Formats', icon: FileType2, items: formats},
  {id: 'utilities', label: 'Utilities', icon: Wrench, items: everydayTools.map(utility => ({title: utility.title, href: '/utilities/' + utility.slug, note: utility.description ?? ''}))},
].map(section => ({
  ...section,
  words: section.items.map(item => normalize(item.title + ' ' + item.note).split(' ').filter(Boolean)),
}));

function normalize(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ');
}

/* One letter of slack, the same tolerance the live tool search uses. */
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

function scoreWords(words: string[], tokens: string[]) {
  let total = 0, matched = 0;
  for (const token of tokens) {
    let best = 0;
    for (const word of words) {
      if (word === token) { best = 10; break; }
      if (token.length >= 2 && word.startsWith(token)) best = Math.max(best, 6);
      else if (token.length >= 4 && near(token, word)) best = Math.max(best, 3);
    }
    if (best) { matched++; total += best; }
  }
  return {total, matched};
}

type Hit = {item: Item; score: number};
type Group = {section: Section; hits: Hit[]};

function search(query: string): Group[] {
  const q = normalize(query).trim();
  if (!q) return [];
  const tokens = q.split(' ').filter(Boolean);
  const strict: Group[] = [];
  const loose: Group[] = [];
  for (const section of sections) {
    const scored = section.items.map((item, index) => ({item, ...scoreWords(section.words[index], tokens)}));
    const all = scored.filter(entry => entry.matched === tokens.length && entry.total > 0).sort((a, b) => b.total - a.total);
    if (all.length) { strict.push({section, hits: all.map(({item, total}) => ({item, score: total}))}); continue; }
    const some = scored.filter(entry => entry.matched > 0).sort((a, b) => b.matched - a.matched || b.total - a.total);
    if (some.length) loose.push({section, hits: some.map(({item, total}) => ({item, score: total}))});
  }
  return strict.length ? strict : loose;
}

const suggestions = ['merge', 'sign a form', 'compress to 100kb', 'jpg to pdf', 'invoice', 'word counter'];

export function SearchMockup() {
  const [query, setQuery] = useState('');
  const [opened, setOpened] = useState<string | null>(null);
  const [shortcut, setShortcut] = useState('Ctrl K');
  const input = useRef<HTMLInputElement>(null);
  const groups = useMemo(() => search(query), [query]);
  const total = groups.reduce((sum, group) => sum + group.hits.length, 0);

  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.platform)) setShortcut('\u2318 K');
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        input.current?.focus();
        input.current?.select();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const openGroup = opened ? groups.find(group => group.section.id === opened) : undefined;
  const OpenIcon = openGroup?.section.icon;

  return <div className="studio-shell mock-shell">
    <SiteHeader/>
    <main className="mock-main">
      <p className="mock-kicker">Mockup</p>
      <h1>Search everything</h1>
      <p className="mock-lede">Tools, guides, articles, formats and utilities in one box. Press {shortcut} anywhere to jump here.</p>
      <div className="mock-search">
        <Search size={20} aria-hidden="true"/>
        <input ref={input} type="search" value={query} autoFocus aria-label="Search the whole site"
          placeholder="Try “merge”, “sign a form”, “jpg to pdf”…"
          onChange={event => { setQuery(event.target.value); setOpened(null); }}/>
        <kbd aria-hidden="true">{shortcut}</kbd>
      </div>

      {!query.trim() && <div className="mock-shortcuts">
        {sections.map(section => {
          const Icon = section.icon;
          return <button key={section.id} type="button" className="mock-shortcut" onClick={() => setQuery(section.label.toLowerCase())}>
            <span className="mock-row-icon"><Icon size={17} aria-hidden="true"/></span>
            <span><b>{section.label}</b><small>{section.items.length.toLocaleString('en-US')} in the index</small></span>
          </button>;
        })}
      </div>}

      {query.trim() && !total && <div className="mock-empty">
        <h2>Nothing matches “{query.trim()}”</h2>
        <p>Every word has to match. Try a shorter phrase, a different word, or one of these:</p>
        <div className="mock-suggests">{suggestions.map(suggestion =>
          <button key={suggestion} type="button" onClick={() => setQuery(suggestion)}>{suggestion}</button>)}</div>
      </div>}

      {query.trim() && total > 0 && !opened && groups.map(group => {
        const Icon = group.section.icon;
        return <section key={group.section.id} className="mock-section" aria-labelledby={'mock-' + group.section.id}>
          <div className="mock-section-head">
            <span className="mock-row-icon"><Icon size={17} aria-hidden="true"/></span>
            <h2 id={'mock-' + group.section.id}>{group.section.label}</h2>
            <span className="mock-section-count">{group.hits.length.toLocaleString('en-US')}</span>
            {group.hits.length > 3 && <button type="button" className="mock-seeall" onClick={() => setOpened(group.section.id)}>
              See all {group.hits.length.toLocaleString('en-US')} <ArrowRight size={14} aria-hidden="true"/></button>}
          </div>
          {group.hits.slice(0, 3).map(({item}) => <a key={item.href + item.title} className="mock-row" href={item.href}>
            <span className="mock-row-icon"><Icon size={16} aria-hidden="true"/></span>
            <span className="mock-row-copy"><b>{item.title}</b>{item.note && <small>{item.note}</small>}</span>
          </a>)}
        </section>;
      })}

      {openGroup && OpenIcon && <section className="mock-section" aria-labelledby="mock-open">
        <div className="mock-section-head">
          <span className="mock-row-icon"><OpenIcon size={17} aria-hidden="true"/></span>
          <h2 id="mock-open">{openGroup.section.label}</h2>
          <span className="mock-section-count">{openGroup.hits.length.toLocaleString('en-US')}</span>
        </div>
        {openGroup.hits.slice(0, 40).map(({item}) => <a key={item.href + item.title} className="mock-row" href={item.href}>
          <span className="mock-row-icon"><OpenIcon size={16} aria-hidden="true"/></span>
          <span className="mock-row-copy"><b>{item.title}</b>{item.note && <small>{item.note}</small>}</span>
        </a>)}
        <button type="button" className="mock-back" onClick={() => setOpened(null)}>Back to all sections</button>
      </section>}

      <p className="mock-note">Design mockup for review. This page is not linked from the site and is marked noindex. Results are drawn from the live catalog: {sections.map(section => section.label + ' ' + section.items.length.toLocaleString('en-US')).join(', ')}.</p>
    </main>
    <SiteFooter/>
  </div>;
}
