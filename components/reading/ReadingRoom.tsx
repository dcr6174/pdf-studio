'use client';
import { ReaderLanguages } from './ReaderLanguages';
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  ArrowUpRight,
  Camera,
  BookOpen,
  BookOpenText,
  ChevronRight,
  FolderOpen,
  LibraryBig,
  LockKeyhole,
  Settings2,
  Sun,
  Moon,
  ShieldCheck,
  Headphones,
  Highlighter,
  ChevronsDown,
  Glasses,
  Info,
  X,
} from 'lucide-react';
import {
  defaults,
  loadSettings,
  initialRecord,
  preferenceKey,
  themes,
  type Book,
  type Settings,
} from '@/lib/reading/model';
import { prepareOffline, clearOffline } from '@/lib/reading/offline';
import { getFile, listBooks, getProgress, saveBook, updateBook, forget } from '@/lib/reading/storage';
import { pickerFormats } from '@/lib/reading/formats';
import { samples, sampleFile, comics, comicFile } from '@/lib/reading/samples';
import Link from '@/components/browser-link';
import { Appearance, Icon, Panel, Toggle } from './Controls';
import { Cover, Panorama } from './Scenery';
import { Scanner } from './Scanner';
import { Desk, type Tab } from './Desk';

import { Library, ShelfItem, useReadingClock, type Entry } from './Library';
import { profiles, firstProfile, type Profile } from '@/lib/reading/personal';
type Menu = 'Scan pages' | 'My bookshelf' | 'Reading preferences' | 'Supported formats' | 'Privacy & offline';
type Password = { retry: boolean; accept: (value: string) => void };
const storageMessage =
  'Device storage is unavailable or full. Reading still works, but changes may not be saved.';

export function ReadingRoom() {
  const [profile, setProfile] = useState<Profile>();
  useEffect(() => {
    const frame = requestAnimationFrame(() => setProfile(profiles()[0]));
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <Room key={profile?.id ?? ''} profile={profile ?? firstProfile} ready={!!profile} switchTo={setProfile} />
  );
}
function Room({
  profile,
  switchTo,
  ready,
}: {
  profile: Profile;
  switchTo: (p: Profile) => void;
  ready: boolean;
}) {
  const scope = profile.id;
  const input = useRef<HTMLInputElement>(null),
    opening = useRef<AbortController | null>(null);
  const [s, setSettings] = useState<Settings>(defaults),
    [dark, setDark] = useState(false);
  const [tabs, setTabs] = useState<Tab[]>([]);
  const openTabs = useRef<Tab[]>([]);
  const [selected, choose] = useState('');
  const [evening, setEvening] = useState(false);
  const [opened, reportOpen] = useState(0);
  const [loading, setLoading] = useState(false),
    [message, tell] = useState('');
  const [failure, setFailure] = useState('');
  const persistent = !!failure && failure === message;
  const [password, setPassword] = useState<Password>(),
    [drag, setDrag] = useState(false);
  const [shelf, setShelf] = useState<Entry[]>([]),
    [menu, setMenu] = useState<Menu>();
  useReadingClock(scope, !!tabs.length && s.remember, tell);
  const [offline, setOffline] = useState(false),
    [offlineState, report] = useState(''),
    [preparing, prepare] = useState(false);
  async function offlineBundle(clear = false) {
    prepare(true);
    report(clear ? 'Removing offline bundle…' : 'Preparing for offline reading…');
    try {
      if (clear) await clearOffline();
      else await prepareOffline();
      report(
        clear
          ? 'Extra offline bundle removed. Shared browser caches are unchanged.'
          : 'Reader and format engines saved. Try your file online once to load any special fonts and OCR data.',
      );
    } catch {
      report('Could not update offline files. Check your connection and available browser storage.');
    } finally {
      prepare(false);
    }
  }
  const refresh = useCallback(async () => {
    try {
      const items = await listBooks(scope);
      setShelf(
        await Promise.all(
          items.map(async (item) => ({ ...item, progress: await getProgress(item.id, scope) })),
        ),
      );
    } catch {
      tell(storageMessage);
    }
  }, [scope]);
  useEffect(() => {
    if (!ready) return;
    const media = matchMedia('(prefers-color-scheme: dark)');
    const update = () => setDark(media.matches);
    const frame = requestAnimationFrame(() => {
      setSettings(loadSettings(scope));
      update();
      void refresh();
    });
    const check = () => setOffline(!!navigator.serviceWorker?.controller);
    if ('serviceWorker' in navigator) {
      void navigator.serviceWorker.ready.then(check);
      navigator.serviceWorker.addEventListener('controllerchange', check);
    }
    media.addEventListener('change', update);
    return () => {
      cancelAnimationFrame(frame);
      media.removeEventListener('change', update);
      opening.current?.abort();
      navigator.serviceWorker?.removeEventListener('controllerchange', check);
    };
  }, [refresh, ready, scope]);
  useEffect(() => {
    const tick = () => {
      const hour = new Date().getHours();
      setEvening(hour >= 19 || hour < 7);
    };
    tick();
    const timer = window.setInterval(tick, 30000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
      for (const t of openTabs.current) t.book.dispose();
    };
  }, []);
  function removeTab(id: string) {
    const leaving = openTabs.current.find((t) => t.book.id === id);
    const remaining = openTabs.current.filter((t) => t !== leaving);
    openTabs.current = remaining;
    setTabs(remaining);
    if (selected === id) choose(remaining.at(-1)?.book.id ?? '');
    leaving?.book.dispose();
    if (!remaining.length) {
      void refresh();
    }
  }
  useEffect(() => {
    if (!message || persistent) return;
    const timer = setTimeout(() => tell(''), 6500);
    return () => clearTimeout(timer);
  }, [message, persistent]);
  const change = useCallback(
    (patch: Partial<Settings>) => {
      const next = { ...s, ...patch };
      setSettings(next);
      try {
        localStorage.setItem(preferenceKey + scope, JSON.stringify(next));
      } catch {
        tell(storageMessage);
      }
    },
    [s, scope],
  );
  function cancel() {
    opening.current?.abort();
    setPassword(undefined);
    setLoading(false);
  }
  async function open(file: File, sample?: number, openScan = false, destination?: number) {
    cancel();
    // The recognition language belongs to the document in front of you, not to
    // the reader: a Telugu setting left over from the last book silently reads
    // the next one as Telugu. Every new document starts on English again.
    if (s.language !== 'eng') change({ language: 'eng' });
    setMenu(undefined);
    setFailure('');
    reportOpen(0);
    setLoading(true);
    tell('');
    const controller = new AbortController(),
      signal = controller.signal;
    opening.current = controller;
    try {
      const { openBook, readLeaf } = await import('@/lib/reading/open');
      const book = await openBook(
        file,
        signal,
        (retry, accept) => {
          if (!signal.aborted) setPassword({ retry, accept });
        },
        reportOpen,
      );
      book.profile = scope;
      book.sample = sample;
      book.openScan = openScan;
      const start = s.remember
        ? await getProgress(book.id, scope).catch(() => {
            tell(storageMessage);
            return undefined;
          })
        : undefined;
      const alias = shelf.find((item) => item.id === book.id)?.title ?? start?.title;
      if (alias) book.title = alias;
      const phone = matchMedia('(max-width: 740px)').matches;
      if (start) start.marks = start.marks.filter((m) => m.page < book.pages.length);
      if (start && destination !== undefined) {
        start.page = destination;
        start.fraction = 0;
      }
      if (start) {
        start.page = Math.max(0, Math.min(book.pages.length - 1, start.page));
        const previous = { layout: start.layout, zoom: start.zoom };
        if (start.phone) start.phoneView ??= previous;
        else start.desktopView ??= previous;
        const view = phone ? start.phoneView : start.desktopView;
        start.layout = view?.layout ?? 'Scroll';
        start.zoom = view?.zoom ?? 100;
        if (book.pdf && start.reflow && !signal.aborted) {
          // Render the saved page first, even if full-text indexing takes a while.
          try {
            book.pages[start.page] = await readLeaf(book, start.page);
          } catch {
            start.reflow = false;
          }
        }
      }
      if (signal.aborted) {
        book.dispose();
        return;
      }
      const same = openTabs.current.find((t) => t.book.id === book.id);
      if (same) {
        book.dispose();
        choose(same.book.id);
        tell('Already open in a tab.');
        return;
      }
      const next = [
        ...openTabs.current,
        {
          book,
          start: start ?? { ...initialRecord(), page: Math.min(destination ?? 0, book.pages.length - 1) },
        },
      ];
      openTabs.current = next;
      setTabs(next);
      choose(book.id);
      window.scrollTo(0, 0);
      if (book.warning) tell(book.warning);
      else if (['PPTX', 'XLSX', 'ODT', 'DOCX'].includes(book.format))
        tell('Reading view shows document content. Complex layouts and graphics may differ.');
    } catch (e) {
      if (!signal.aborted) {
        const reason = e instanceof Error ? e.message : 'Unable to open this document.';
        setFailure(reason);
        tell(reason);
      }
    } finally {
      if (!signal.aborted) {
        setLoading(false);
        setPassword(undefined);
      }
    }
  }
  async function openComic(index: number) {
    cancel();
    reportOpen(0);
    setLoading(true);
    tell('');
    const controller = new AbortController();
    opening.current = controller;
    try {
      const file = await comicFile(comics[index], controller.signal);
      if (!controller.signal.aborted) await open(file, index + samples.length);
    } catch {
      if (!controller.signal.aborted) {
        setLoading(false);
        tell('Connect once to open this comic or prepare offline reading.');
      }
    }
  }
  const pick = () => input.current?.click();
  async function resume(id: string, destination?: number) {
    try {
      const file = await getFile(id, scope);
      if (file) await open(file, undefined, false, destination);
      else tell('This saved file is no longer available. Choose it again.');
    } catch {
      tell(storageMessage);
    }
  }
  async function remove(id?: string) {
    if (
      !confirm(
        id
          ? 'Delete this copy, progress, notes and related vocabulary from this profile?'
          : 'Erase this Reader profile’s books, progress, notes, vocabulary, history and goals? Other profiles, My files, temporary transfers and editor drafts are separate.',
      )
    )
      return;
    try {
      await forget(scope, id);
      if (!id) {
        // A whole-profile clear removes every copy of the document this browser
        // made, not only the reader's own shelf: the offline bundle, a workspace
        // draft and any transfer waiting for another tool all hold the same bytes.
        await clearOffline().catch(() => {});
        await import('@/lib/workspace').then(({ draft }) => draft('delete')).catch(() => {});
        await import('@/lib/file-handoff').then(({ clearHandoffs }) => clearHandoffs()).catch(() => {});
      }
      await refresh();
      tell(
        id
          ? 'Book and reading records removed from this profile.'
          : 'Cleared this Reader profile’s reading records, saved books, offline copy and transfers.',
      );
    } catch {
      tell(storageMessage);
    }
  }
  function rename(id: string, title: string) {
    const next = openTabs.current.map((t) => (t.book.id === id ? { ...t, book: { ...t.book, title } } : t));
    openTabs.current = next;
    setTabs(next);
    const saved = shelf.find((item) => item.id === id);
    if (saved) {
      const { author, format, size, saved: when, favorite, collection, cover } = saved;
      void updateBook({ id, title, author, format, size, saved: when, favorite, collection, cover }, scope)
        .then(refresh)
        .catch(() => tell(storageMessage));
    }
  }
  async function save(book: Book) {
    try {
      await saveBook(book);
      await refresh();
      tell('Saved to My bookshelf on this device.');
    } catch {
      tell(storageMessage);
    }
  }
  const resolved =
    s.theme === 'Scheduled'
      ? evening
        ? 'Dark'
        : 'Paper'
      : s.theme === 'System'
        ? dark
          ? 'Dark'
          : 'Light'
        : s.theme;
  const [paper, ink, accent] = resolved === 'Custom' ? [s.paper, s.ink, s.ink] : themes[resolved];
  const night = resolved === 'Dark' || resolved === 'OLED';
  function showShelf() {
    setMenu('My bookshelf');
  }
  return (
    <main
      className="rr"
      data-night={night}
      data-drag={drag}
      style={{ '--paper': paper, '--ink': ink, '--leaf': accent } as CSSProperties}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault();
          setDrag(true);
        }
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDrag(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        const file = e.dataTransfer.files[0];
        if (file) void open(file);
      }}
    >
      <input
        hidden
        ref={input}
        type="file"
        aria-label="Open a local document"
        accept={pickerFormats}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void open(file);
          e.target.value = '';
        }}
      />
      {tabs.length ? (
        <Desk
          tabs={tabs}
          selected={selected}
          choose={choose}
          remove={removeTab}
          rename={rename}
          pick={pick}
          save={save}
          saved={(id) => shelf.some((item) => item.id === id)}
          s={s}
          night={night}
          change={change}
          tell={tell}
        />
      ) : (
        <div className="rr-home">
          <header className="rr-head">
            <div className="rr-brand">
              <span>
                <BookOpen />
              </span>
              <b>
                PDF Studio <em>Reader</em>
              </b>
            </div>
            <div className="rr-row">
              <button className="rr-nav" onClick={showShelf} aria-label="My bookshelf">
                <LibraryBig />
                <span>{profile.id ? profile.name : 'My bookshelf'}</span>
              </button>
              <i />
              <Icon
                label={night ? 'Light mode' : 'Dark mode'}
                action={() => change({ theme: night ? 'Paper' : 'Dark' })}
              >
                {night ? <Sun /> : <Moon />}
              </Icon>
              <Icon label="Reading preferences" action={() => setMenu('Reading preferences')}>
                <Settings2 />
              </Icon>
            </div>
          </header>
          <section className="rr-hero" aria-label="Open a document">
            <Panorama />
            <div className="rr-intro">
              <div className="rr-ornament" aria-hidden="true">
                <span />
                <BookOpenText />
                <span />
              </div>
              <h1>
                Read anything. <em>Your way.</em>
              </h1>
              <p>A quiet place for your books and documents.</p>
              <button className="rr-primary rr-picker" onClick={pick}>
                <FolderOpen />
                Open a file
              </button>
              <button className="rr-camera" onClick={() => setMenu('Scan pages')}>
                <Camera />
                Scan pages
              </button>
            </div>
          </section>
          <div className="rr-under">
            <button onClick={() => setMenu('Supported formats')}>
              <span>PDF · EPUB · DOCX · ODT · PPTX · XLSX · CBZ · Images · TXT · MD · HTML · CSV · TSV</span>
              <Info />
            </button>
            <button onClick={() => setMenu('Privacy & offline')}>
              <LockKeyhole />
              Free and private · Files stay on your device
            </button>
          </div>
          <p className="rr-resume">
            {s.remember
              ? 'Reopen the same file to resume. Only books saved to your bookshelf appear in Continue reading.'
              : 'Session only. Export notes before closing.'}
          </p>
          {!!shelf.length && (
            <section className="rr-section">
              <div className="rr-between">
                <h2>Continue reading</h2>
                <button onClick={showShelf}>
                  View all <ChevronRight />
                </button>
              </div>
              <div className="rr-cards">
                {[...shelf]
                  .sort((a, b) => (b.progress?.updated ?? b.saved) - (a.progress?.updated ?? a.saved))
                  .slice(0, 3)
                  .map((book) => (
                    <div className="rr-saved" key={book.id}>
                      <ShelfItem item={book} resume={resume} />
                    </div>
                  ))}
              </div>
            </section>
          )}
          <section className="rr-section">
            <div className="rr-between">
              <h2>Try a sample</h2>
              <span>Stories & comics</span>
            </div>
            <div className="rr-cards">
              {samples.map((item, i) => (
                <button key={item.title} onClick={() => void open(sampleFile(i), i)} className="rr-story">
                  <Cover index={i} />
                  <span>
                    <small>{item.genre}</small>
                    <strong>{item.title}</strong>
                    <span>
                      {item.duration} read <ArrowUpRight />
                    </span>
                  </span>
                </button>
              ))}
              {comics.map((item, i) => (
                <button
                  key={item.slug}
                  className="rr-story rr-comic"
                  aria-label={'Read ' + item.title}
                  onClick={() => void openComic(i)}
                >
                  <span
                    className="rr-cover rr-cover-art"
                    role="img"
                    aria-label={item.alt}
                    style={{ backgroundImage: 'url(/reader/' + item.slug + '-cover.webp)' }}
                  />
                  <span>
                    <small>{item.genre}</small>
                    <strong>{item.title}</strong>
                    <span>
                      Comic · 13 pages <ArrowUpRight />
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </section>
          <div className="rr-features">
            <span>
              <ChevronsDown />
              Auto-scroll
            </span>
            <span>
              <Glasses />
              Eye comfort
            </span>
            <span>
              <Headphones />
              Read aloud
            </span>
            <span>
              <Highlighter />
              Highlights & notes
            </span>
            <span>
              <BookOpenText />
              Private study
            </span>
          </div>
          <footer>
            <Link href="/">
              All PDF Studio tools <ArrowUpRight />
            </Link>
            <button onClick={() => setMenu('Privacy & offline')}>
              <ShieldCheck />
              Privacy & offline
            </button>
          </footer>
        </div>
      )}
      {/* Keep the language links in the initial HTML inside the closed preferences dialog. */}
      {(menu || !tabs.length) && (
        <Panel title={menu ?? 'Reading preferences'} close={() => setMenu(undefined)} modal active={!!menu}>
          {(!menu || menu === 'Reading preferences') && <ReaderLanguages />}
          {!menu ? null : menu === 'Scan pages' ? (
            <Scanner open={(file) => void open(file, undefined, true)} />
          ) : menu === 'My bookshelf' ? (
            <Library
              profile={profile}
              switchTo={switchTo}
              shelf={shelf}
              refresh={refresh}
              manage={() => setMenu('Privacy & offline')}
              resume={resume}
              pick={pick}
              remove={remove}
              remember={s.remember}
            />
          ) : menu === 'Reading preferences' ? (
            <>
              <Toggle
                label="Remember progress and notes"
                value={s.remember}
                set={(remember) => change({ remember })}
              />
              <Appearance s={s} change={change} />
              <button className="rr-soft" onClick={() => setMenu('Privacy & offline')}>
                Privacy & offline
              </button>
            </>
          ) : menu === 'Supported formats' ? (
            <>
              <p>
                <b>Original pages</b>
                <br />
                PDF, CBZ comics, JPG, PNG and WebP images.
              </p>
              <p>
                <b>Reading view</b>
                <br />
                Unencrypted EPUB, DOCX, ODT, TXT, Markdown, HTML, CSV and TSV. PPTX and XLSX show slide text
                and cell values. Layouts, formulas, styles and images may differ.
              </p>
              <p className="rr-hint">
                Up to 500 MB per PDF and 3,000 pages. Plain text and markup up to 4 MB, images up to 30 MB or
                30 megapixels. Archives have separate expansion limits. Convert older DOC files or DRM-free
                MOBI books to PDF or EPUB first.
              </p>
              <button className="rr-primary" onClick={pick}>
                Open a file
              </button>
            </>
          ) : (
            <>
              <p>
                Files open in memory. Only “Save to bookshelf” keeps a copy. The browser can remove local
                data, so keep your originals and export important notes.
              </p>
              <Toggle
                label="Remember progress and notes"
                value={s.remember}
                set={(remember) => change({ remember })}
              />
              <p className="rr-hint">
                When enabled, a file fingerprint, title, reading time, position, highlights and notes are
                stored on this device. Turning this off leaves earlier data intact.
              </p>
              <h3>Offline reading</h3>
              <p>
                {offline
                  ? 'Offline caching is active. Prepare the reader once, then run OCR in each language you need while online.'
                  : 'Connect to PDF Studio and refresh after the first visit to activate offline caching in supported browsers.'}
              </p>
              <p className="rr-hint">
                Install PDF Studio from the browser menu. Reopen /read to use previously cached formats with a
                local file or saved copy.
              </p>
              {offline && (
                <>
                  <button className="rr-primary" disabled={preparing} onClick={() => void offlineBundle()}>
                    Prepare for offline reading
                  </button>
                  <button className="rr-soft" disabled={preparing} onClick={() => void offlineBundle(true)}>
                    Remove extra offline bundle
                  </button>
                  <span className="rr-hint" role="status">
                    {offlineState}
                  </span>
                </>
              )}
              <p className="rr-hint">
                Only this Reader profile is cleared, along with the offline copy, any transfer waiting for
                another tool and the editor draft this browser holds. Other profiles and My files are
                separate. Export a backup first if needed.
              </p>
              <button className="rr-soft" onClick={() => void remove()}>
                Clear this profile’s reading data
              </button>
            </>
          )}
        </Panel>
      )}
      {loading &&
        (password ? (
          <Panel title="Unlock PDF" modal close={cancel}>
            <form
              className="rr-stack"
              onSubmit={(e) => {
                e.preventDefault();
                password.accept(String(new FormData(e.currentTarget).get('password')));
                setPassword(undefined);
              }}
            >
              {password.retry && <p role="alert">Incorrect password. Try again.</p>}
              <input
                type="password"
                name="password"
                aria-label="PDF password"
                data-first
                required
                autoComplete="off"
              />
              <button className="rr-primary">Unlock</button>
            </form>
          </Panel>
        ) : (
          <div className="rr-busy" role="status">
            {opened ? 'Opening locally · ' + opened + '%' : 'Opening locally…'}
            <button onClick={cancel}>Cancel</button>
          </div>
        ))}
      {message && (
        <div className="rr-toast" role="status" aria-live="polite">
          {message}
          <Icon label="Dismiss" action={() => tell('')}>
            <X />
          </Icon>
        </div>
      )}
      {drag && <div className="rr-drop">Drop to open in Reader</div>}
    </main>
  );
}
