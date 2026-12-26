'use client';
import { InstallApp } from '@/components/install-app';
import { LanguageMenu } from './language-menu';
import { ThemeToggle } from './theme-toggle';
import { AccentPicker } from './accent-picker';
import Link from '@/components/browser-link';
import {CollectionContext} from './collection-context';
import { useContext, lazy, Suspense, useEffect, useState, useSyncExternalStore, type Ref } from 'react';
import {
  LayoutGrid,
  Menu,
  Search,
  FileText,
  ChevronDown,
  Heart,
  X,
  Map,
  FolderOpen,
  FileStack,
  Images,
  Wrench,
  AudioLines,
  CalendarRange,
  Archive,
  BriefcaseBusiness,
} from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
const StudioLibrary = lazy(() => import('./studio-library').then((module) => ({ default: module.StudioLibrary })));
import { tools } from '@/lib/tools';
import { seoTools } from '@/lib/seo-tools';
import { toolIcons } from '@/lib/tool-icons';

import { getRecent, clearRecent } from '@/lib/recent-tools';
import { shelf, type ShelfFile } from '@/lib/shelf';
import './tools-drawer.css';
const destinations = [
  ['/tools', 'PDF tools', FileStack],
  ['/lab', 'Images & creative', Images],
  ['/utilities', 'Utilities', Wrench],
  ['/media', 'Audio & video', AudioLines],
  ['/planning', 'Planning', CalendarRange],
  ['/archives', 'Archives', Archive],
  ['/business', 'Business documents', BriefcaseBusiness],
] as const;
const mobileQuery = '(max-width:1099px)';
function subscribeMobile(onChange: () => void) {
  const media = matchMedia(mobileQuery);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}
const mobileSnapshot = () => matchMedia(mobileQuery).matches;
const desktopSnapshot = () => false;
export type NavigationHistory = {
  currentFiles?: string[];
  draftFiles?: string[];
  onResume?: () => void;
  onRestoreDraft?: () => void;
  onOpenSaved?: (file: ShelfFile) => void;
};
export function ToolsDrawer({
  onSelect,
  disabled = false,
  currentFiles = [],
  draftFiles = [],
  onResume,
  onRestoreDraft,
  onOpenSaved,
  triggerRef,
}: { triggerRef?: Ref<HTMLButtonElement>; onSelect?: (id: string) => void; disabled?: boolean } & NavigationHistory) {
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState('');
  const collection=useContext(CollectionContext);
  useEffect(()=>{
    if(!collection||onSelect||open||disabled)return;
    const shortcut=(event:KeyboardEvent)=>{
      if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'&&!document.querySelector('dialog[open],[role="dialog"]')){
        event.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('keydown',shortcut);
    return ()=>window.removeEventListener('keydown',shortcut);
  },[collection,onSelect,open,disabled]);
  const mobile = useSyncExternalStore(subscribeMobile, mobileSnapshot, desktopSnapshot);
  const [recent, setRecent] = useState<string[]>([]),
    [saved, setSaved] = useState<ShelfFile[]>([]);
  useEffect(() => {
    if (!open) return;
    let alive = true;
    queueMicrotask(() => {
      if (alive) setRecent(getRecent());
    });
    shelf('list')
      .then((rows) => {
        if (alive) setSaved(rows);
      })
      .catch(() => {
        if (alive) setSaved([]);
      });
    return () => {
      alive = false;
    };
  }, [open]);
  const close = () => {
    setOpen(false);
    setQuery('');
  };

  return (
    <Dialog modal={true} open={open} onOpenChange={(value) => (value ? setOpen(true) : close())}>
      <DialogTrigger asChild>
        <button
          ref={triggerRef}
          className="navigation-drawer-trigger"
          aria-label={open ? 'Close studio navigation' : 'Open studio navigation'}
          title="Browse and search all tools"
          aria-expanded={open}
          aria-controls="studio-sitemap"
        >
          <Menu size={21} aria-hidden="true" />
          <span className="drawer-trigger-label">
            <LayoutGrid size={17} aria-hidden="true" />All tools
          </span>
        </button>
      </DialogTrigger>
      <DialogContent
        overlayClassName="studio-drawer-scrim"
        showCloseButton={false}
        viewportPositioned
        id="studio-sitemap"
        className="navigation-drawer"
        onEscapeKeyDown={event => {
          // Let the nested instructions close first and restore focus to Install.
          if (event.target instanceof Element && event.target.closest('.web-install-panel')) {
            event.preventDefault();
          }
        }}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          bottom: 0,
          right: 'auto',
          transform: 'none',
          translate: 'none',
          width: 'min(440px, 94vw)',
          height: '100dvh',
          maxHeight: '100dvh',
        }}
      >
        <div className="drawer-title-row">
          <button
            type="button"
            className="navigation-drawer-trigger"
            aria-label="Close studio navigation"
            onClick={close}
          >
            <X size={21} />{' '}
          </button>
          <DialogTitle>Your studio</DialogTitle>
          <Link className="drawer-map" onClick={close} href="/sitemap">
            <Map size={17} aria-hidden="true" />
            Site map
          </Link>
        </div>
        <DialogDescription className="sr-only">
          Pick a tool, return to your work, or explore something new.
        </DialogDescription>
        <div className="navigation-drawer-search">
          <Search size={18} />
          <input
            type="search"
            autoFocus={!mobile}
            aria-label="Find a tool"
            placeholder="Search every tool"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              aria-label="Clear tool search"
              onClick={(e) => {
                setQuery('');
                e.currentTarget.parentElement?.querySelector('input')?.focus();
              }}
            >
              <X size={17} />
            </button>
          )}
        </div>
        <nav
          aria-label="Site navigation"
          className="navigation-drawer-body"
          key={query.trim() ? 'matching' : 'all'}
        >
          {open && (
            <Suspense fallback={<p role="status">Opening tool library…</p>}>
              <StudioLibrary query={query} onSelect={onSelect} disabled={disabled} close={close} />
            </Suspense>
          )}
          {!query.trim() && (
            <div className="drawer-quick-links">
              <Link
                href="/#shelf"
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  if (disabled) {
                    e.preventDefault();
                    return;
                  }
                  if (onSelect) {
                    e.preventDefault();
                    onSelect('shelf');
                  }
                  close();
                }}
              >
                <FolderOpen size={18} aria-hidden="true" />
                My files
              </Link>
              {destinations.map(([href, title, Icon]) => (
                <Link key={href} href={href} onClick={close}
                  aria-current={collection?.path===href?'page':collection?.path.startsWith(href+'/')?'location':undefined}>
                  <Icon size={18} aria-hidden="true" />
                  {title}
                </Link>
              ))}
            </div>
          )}
          {!query.trim() && (
            <>
              {!collection&&<details className="drawer-history">
                <summary>
                  Recently used tools
                  <ChevronDown size={16} />
                </summary>
                {recent.length ? (
                  recent.map((id) => {
                    const t = tools.find((t) => t.id === id),
                      page = seoTools.find((p) => p.id === id),
                      Icon = toolIcons[id] ?? FileText;
                    return t && page ? (
                      <Link
                        key={id}
                        href={'/tools/' + page.slug}
                        aria-disabled={disabled}
                        onClick={(e) => {
                          if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
                          if (disabled) {
                            e.preventDefault();
                            return;
                          }
                          if (onSelect) {
                            e.preventDefault();
                            onSelect(id);
                          }
                          close();
                        }}
                      >
                        <Icon size={18} />
                        {t.name}
                      </Link>
                    ) : null;
                  })
                ) : (
                  <p>No tools used yet.</p>
                )}
                {recent.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      clearRecent();
                      setRecent([]);
                    }}
                  >
                    Clear tool history
                  </button>
                )}
              </details>}
              <details className="drawer-history">
                <summary>
                  Your recent files
                  <ChevronDown size={16} />
                </summary>
                {currentFiles.length > 0 && (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      onResume?.();
                      close();
                    }}
                  >
                    <FileText size={18} />
                    <span>Current document · {currentFiles.join(', ')}</span>
                  </button>
                )}
                {draftFiles.length > 0 && (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      onRestoreDraft?.();
                      close();
                    }}
                  >
                    <FileText size={18} />
                    <span>Saved draft · {draftFiles.join(', ')}</span>
                  </button>
                )}
                {saved.slice(0, 5).map((file) => (
                  <Link
                    key={file.id}
                    href="/#shelf"
                    onClick={(e) => {
                      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
                      if (disabled) {
                        e.preventDefault();
                        return;
                      }
                      if (onOpenSaved) {
                        e.preventDefault();
                        onOpenSaved(file);
                      }
                      close();
                    }}
                  >
                    <FileText size={18} />
                    <span>{file.name}</span>
                  </Link>
                ))}
                {!currentFiles.length && !draftFiles.length && !saved.length && <p>No saved files yet.</p>}
                <Link
                  href="/#shelf"
                  onClick={(e) => {
                    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
                    if (disabled) {
                      e.preventDefault();
                      return;
                    }
                    if (onSelect) {
                      e.preventDefault();
                      onSelect('shelf');
                    }
                    close();
                  }}
                >
                  Open My files
                </Link>
              </details>
            </>
          )}
          <div className="drawer-site-links">
            {[
              ['/guides', 'Guides'],
              ['/help', 'Help'],
              ['/blog', 'Blog'],
              ['/about', 'About'],
              ['/contact', 'Contact'],
              ['/privacy', 'Privacy'],
            ].map(([href, label]) => (
              <Link key={href} href={href} onClick={close}>
                {label}
              </Link>
            ))}
          </div>
        </nav>
        <section className="drawer-preferences" aria-label="Display preferences">
          <LanguageMenu />
          <ThemeToggle />
          <AccentPicker />
        </section>
        <section className="drawer-support">
          <div className="mobile-drawer-install">
            <InstallApp />
          </div>
          <Link
            className="drawer-donate"
            href="https://buymeacoffee.com/dcr6174"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Heart size={20} aria-hidden="true" />
            Donate<span aria-hidden="true">↗</span>
          </Link>
        </section>
      </DialogContent>
    </Dialog>
  );
}
