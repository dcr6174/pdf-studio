import { useEffect, useState, useRef } from 'react';
import {
  BookmarkCheck,
  CalendarDays,
  BookMarked,
  LibraryBig,
  Users,
  Download,
  Upload,
  Heart,
  FolderPlus,
  Trash2,
  Check,
  PenLine,
} from 'lucide-react';
import type { RecordData, Stored } from '@/lib/reading/model';
import {
  dayKey,
  streak,
  emptyJournal,
  profiles,
  chooseProfile,
  type Profile,
  type Journal,
} from '@/lib/reading/personal';
import { records, editJournal, journal, forget, updateBook } from '@/lib/reading/storage';
import { preferenceKey } from '@/lib/reading/model';
import { MB } from '@/lib/reading/formats';
import { Icon, Toggle } from './Controls';

export type Entry = Stored & { progress?: RecordData };
export function ShelfItem({ item, resume }: { item: Entry; resume: (id: string) => void }) {
  return (
    <button onClick={() => resume(item.id)}>
      {item.cover ? (
        // Local data URL. A remote optimizer would violate Reader privacy.
        // eslint-disable-next-line @next/next/no-img-element
        <img loading="lazy" className="rr-thumb" src={item.cover} alt="" aria-hidden="true" />
      ) : (
        <i
          className="rr-thumb"
          aria-hidden="true"
          style={{
            backgroundColor: ['#295951', '#785638', '#5c5678', '#8c473b'][parseInt(item.id[0], 16) % 4],
          }}
        >
          {item.title.slice(0, 1).toUpperCase()}
        </i>
      )}
      <span>
        <b>{item.title}</b>
        <small>
          {item.format} · {item.author && item.author + ' · '}
          {item.progress?.percent ?? 0}% · {(item.size / MB).toFixed(2)} MB
        </small>
        <progress value={item.progress?.percent ?? 0} max={100} />
        {item.collection && <small>{item.collection}</small>}
      </span>
    </button>
  );
}
export function useReadingClock(profile: string, enabled: boolean, tell: (s: string) => void) {
  useEffect(() => {
    if (!enabled) return;
    let last = performance.now(),
      active = last,
      visible = !document.hidden;
    function tick() {
      const now = performance.now(),
        elapsed = Math.round(now - last);
      last = now;
      if (visible && elapsed > 0 && elapsed < 30000 && now - active <= 180000) {
        const day = dayKey();
        void editJournal(profile, (j) => {
          j.days[day] = (j.days[day] ?? 0) + elapsed;
        }).catch(() => tell('Reading time could not be saved.'));
      }
      visible = !document.hidden;
    }
    function activity() {
      active = performance.now();
    }
    function visibility() {
      tick();
      if (visible) activity();
    }
    const timer = setInterval(tick, 15000);
    const actions = ['pointerdown', 'keydown', 'scroll'];
    for (const name of actions) document.addEventListener(name, activity, true);
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', tick);
    return () => {
      clearInterval(timer);
      tick();
      for (const name of actions) document.removeEventListener(name, activity, true);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', tick);
    };
  }, [profile, enabled, tell]);
}

const sections = [
  ['Books', LibraryBig],
  ['Activity', CalendarDays],
  ['Words', BookMarked],
  ['Profiles', Users],
] as const;
export function Library({
  shelf,
  profile,
  switchTo,
  resume,
  pick,
  remove,
  refresh,
  manage,
  remember,
}: {
  shelf: Entry[];
  profile: Profile;
  switchTo: (profile: Profile) => void;
  resume: (id: string, page?: number) => void;
  pick: () => void;
  remove: (id: string) => void;
  refresh: () => Promise<void>;
  manage: () => void;
  remember: boolean;
}) {
  const [section, show] = useState<string>('Books'),
    [query, search] = useState(''),
    [sort, order] = useState('Recent'),
    [group, filter] = useState('');
  const [editing, edit] = useState(''),
    [log, setLog] = useState<Journal>(emptyJournal),
    [history, setHistory] = useState<[string, RecordData][]>([]);
  const [notice, say] = useState(''),
    [busy, working] = useState(false),
    [files, include] = useState(true);
  const restoreInput = useRef<HTMLInputElement>(null),
    job = useRef<AbortController | null>(null);
  const id = profile.id;
  const error = () => say('Could not update this library. Check available browser storage.');
  useEffect(() => {
    const task = new AbortController();
    job.current = task;
    void journal(id)
      .then((j) => {
        if (!task.signal.aborted) setLog(j);
      })
      .catch(error);
    if (section === 'Activity')
      void records(id)
        .then((rows) => {
          if (!task.signal.aborted) setHistory(rows.sort((a, b) => b[1].updated - a[1].updated));
        })
        .catch(error);
    return () => task.abort();
  }, [id, section, shelf]);
  function change(p: Profile, drop?: string) {
    try {
      chooseProfile(p, drop);
      switchTo(p);
    } catch {
      error();
    }
  }
  function update(data: Stored) {
    const item = { ...data } as Entry;
    delete item.progress;
    void updateBook(item, id).then(refresh).catch(error);
  }
  function adjust(fn: (j: Journal) => void) {
    void editJournal(id, fn).then(setLog).catch(error);
  }
  async function transfer(file?: File) {
    const signal = job.current!.signal;
    working(true);
    say(file ? 'Checking backup…' : 'Preparing download…');
    try {
      const tools = await import('@/lib/reading/backup');
      signal.throwIfAborted();
      if (file) {
        const newId = crypto.randomUUID();
        const title = await tools.restore(file, newId, signal);
        if (signal.aborted) {
          await forget(newId);
          return;
        }
        try {
          const restored = { id: newId, name: title.slice(0, 45) + ' · restored' };
          chooseProfile(restored);
          switchTo(restored);
        } catch (e) {
          await forget(newId);
          throw e;
        }
      } else {
        await tools.backup(profile, files);
        say('Backup ready. Store this unencrypted file somewhere private.');
      }
    } catch {
      say(
        file
          ? 'Could not restore this backup. Check the file and free space. Your existing library is unchanged.'
          : 'Backup failed. Check free space and try again.',
      );
    } finally {
      working(false);
    }
  }
  const groups = [...new Set(shelf.map((b) => b.collection).filter(Boolean))] as string[];
  const match = (value: string) => value.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
  const sorted = shelf
    .filter(
      (b) =>
        (!group || (group === '*' ? b.favorite : b.collection === group.slice(1))) &&
        match([b.title, b.author, b.format, b.collection].join(' ')),
    )
    .sort((a, b) => {
      if (sort === 'Title') return a.title.localeCompare(b.title);
      if (sort === 'Author') return a.author.localeCompare(b.author);
      if (sort === 'Progress') return (b.progress?.percent ?? 0) - (a.progress?.percent ?? 0);
      return (b.progress?.updated ?? b.saved) - (a.progress?.updated ?? a.saved);
    });
  const today = log.days[dayKey()] ?? 0;
  const words = log.words.filter((w) => match([w.term, w.meaning, w.title].join(' ')));
  return (
    <>
      <div className="rr-journal">
        <div>
          <small>{profile.name}</small>
          <strong>
            {Math.floor(today / 60000)} <span>/ {log.goal} min today</span>
          </strong>
        </div>
        <button disabled={busy} onClick={() => show('Activity')}>
          <BookmarkCheck />
          {streak(log)} day streak
        </button>
        <progress max={log.goal * 60000} value={today} aria-label="Daily goal" />
      </div>
      <nav className="rr-sections" aria-label="Personal library">
        {sections.map(([name, Symbol]) => (
          <button
            key={name}
            disabled={busy}
            aria-pressed={section === name}
            onClick={() => {
              show(name);
              say('');
              edit('');
              search('');
            }}
          >
            <Symbol />
            {name}
          </button>
        ))}
      </nav>
      {notice && (
        <p role="status" className="rr-hint">
          {notice}
        </p>
      )}
      {section === 'Books' && (
        <>
          <div className="rr-row">
            <span className="rr-hint">
              {shelf.length} saved · {(shelf.reduce((sum, it) => sum + it.size, 0) / MB).toFixed(2)} MB
            </span>
            <button onClick={manage}>Privacy & offline</button>
          </div>
          {shelf.length ? (
            <>
              <input
                aria-label="Search bookshelf"
                type="search"
                placeholder="Search title, author or format"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <div className="rr-duo">
                <select aria-label="Collection filter" value={group} onChange={(e) => filter(e.target.value)}>
                  <option value="">All books</option>
                  <option value="*">Favorites</option>
                  {groups.map((g) => (
                    <option value={'#' + g} key={g}>
                      {g}
                    </option>
                  ))}
                </select>
                <select aria-label="Sort books" value={sort} onChange={(e) => order(e.target.value)}>
                  {['Recent', 'Title', 'Author', 'Progress'].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </div>
              {sorted.map((item) => (
                <div key={item.id}>
                  <div className="rr-saved">
                    <ShelfItem item={item} resume={resume} />
                    <Icon
                      label="Favorite"
                      on={item.favorite}
                      action={() => update({ ...item, favorite: !item.favorite })}
                    >
                      <Heart fill={item.favorite ? 'currentColor' : 'none'} />
                    </Icon>
                    <Icon label="Set collection" action={() => edit(editing === item.id ? '' : item.id)}>
                      <FolderPlus />
                    </Icon>
                    <Icon
                      label="Remove saved book"
                      action={() => {
                        filter('');
                        remove(item.id);
                      }}
                    >
                      <Trash2 />
                    </Icon>
                  </div>
                  {editing === item.id && (
                    <form
                      className="rr-inline"
                      onSubmit={(e) => {
                        e.preventDefault();
                        update({
                          ...item,
                          collection: String(new FormData(e.currentTarget).get('collection')).trim(),
                        });
                        filter('');
                        edit('');
                      }}
                    >
                      <input
                        name="collection"
                        aria-label="Collection name"
                        list="rr-collections"
                        placeholder="Collection name"
                        maxLength={48}
                        defaultValue={item.collection ?? ''}
                      />
                      <datalist id="rr-collections">
                        {groups.map((g) => (
                          <option key={g}>{g}</option>
                        ))}
                      </datalist>
                      <button className="rr-soft">Save</button>
                    </form>
                  )}
                </div>
              ))}
              {!sorted.length && <p>No matching books.</p>}
            </>
          ) : (
            <p>Open a book and choose “Save to bookshelf” to keep a copy here for later.</p>
          )}
          <button className="rr-primary" onClick={pick}>
            Open a file
          </button>
        </>
      )}
      {section === 'Activity' && (
        <>
          <label>
            Daily reading goal
            <select
              value={log.goal}
              onChange={(e) => {
                const value = Number(e.target.value);
                adjust((j) => {
                  j.goal = value;
                });
              }}
            >
              {[5, 10, 15, 20, 30, 45, 60, 90, 120].map((n) => (
                <option key={n} value={n}>
                  {n} minutes
                </option>
              ))}
            </select>
          </label>
          <div className="rr-week">
            {Array.from({ length: 7 }, (_, i) => {
              const day = dayKey(new Date(), i - 6),
                minutes = Math.floor((log.days[day] ?? 0) / 60000);
              return (
                <div key={day} title={day + ' · ' + minutes + ' minutes'}>
                  <b>{minutes}</b>
                  <i style={{ height: Math.min(100, (100 * minutes) / log.goal) + '%' }} />
                  <small>{new Date(day + 'T12:00:00').toLocaleString(undefined, { weekday: 'short' })}</small>
                </div>
              );
            })}
          </div>
          <p className="rr-hint">
            {remember
              ? 'Read for one minute to keep a streak. Time pauses when hidden or idle for three minutes.'
              : 'Tracking is off. Enable “Remember progress and notes” to resume.'}
          </p>
          <h3>Reading history</h3>
          {!history.length && <p>Your recent reads will appear here.</p>}
          {history.map(([key, r]) => {
            const saved = shelf.find((b) => b.id === key);
            return (
              <button className="rr-result" key={key} onClick={() => (saved ? resume(key) : pick())}>
                <b>{saved?.title || r.title || 'Local document'}</b>
                <span>
                  {new Date(r.updated).toLocaleDateString()} · p. {r.page + 1} · {r.percent}% ·{' '}
                  {saved ? 'Resume' : 'Choose original file'}
                </span>
              </button>
            );
          })}
        </>
      )}
      {section === 'Words' && (
        <>
          <input
            aria-label="Search vocabulary"
            type="search"
            placeholder="Search vocabulary"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          <p className="rr-hint">
            {log.words.length
              ? log.words.filter((w) => w.learned).length + ' of ' + log.words.length + ' learned'
              : 'Select text while reading and choose Study selection to save a word with its meaning.'}
          </p>
          {words.map((w) => (
            <article className="rr-paper" key={w.id}>
              <div className="rr-row">
                <strong>{w.term}</strong>
                <Icon
                  label="Learned"
                  on={w.learned}
                  action={() =>
                    adjust((j) => {
                      const item = j.words.find((v) => v.id === w.id);
                      if (item) item.learned = !item.learned;
                    })
                  }
                >
                  <Check />
                </Icon>
              </div>
              <p>{w.meaning}</p>
              <div className="rr-inline">
                <button
                  disabled={!shelf.some((b) => b.id === w.source)}
                  onClick={() => resume(w.source, w.page)}
                >
                  {w.title} · p. {w.page + 1}
                </button>
                <Icon label="Edit word" action={() => edit(w.id)}>
                  <PenLine />
                </Icon>
                <Icon
                  label="Remove word"
                  action={() =>
                    adjust((j) => {
                      j.words = j.words.filter((v) => v.id !== w.id);
                    })
                  }
                >
                  <Trash2 />
                </Icon>
              </div>
              {editing === w.id && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const meaning = String(new FormData(e.currentTarget).get('meaning'));
                    adjust((j) => {
                      const item = j.words.find((v) => v.id === w.id);
                      if (item) item.meaning = meaning;
                    });
                    edit('');
                  }}
                >
                  <textarea name="meaning" aria-label="Meaning" maxLength={2000} defaultValue={w.meaning} />
                  <button className="rr-soft">Save meaning</button>
                </form>
              )}
            </article>
          ))}
        </>
      )}
      {section === 'Profiles' && (
        <>
          <p className="rr-hint">
            Separate books, preferences and notes on this device. Anyone with access to this browser can
            switch profiles.
          </p>
          {profiles().map((p) => (
            <button
              key={p.id}
              className="rr-soft"
              aria-pressed={id === p.id}
              disabled={busy || id === p.id}
              onClick={() => change(p)}
            >
              {id === p.id && <Check />}
              {p.name}
            </button>
          ))}
          <form
            className="rr-inline"
            onSubmit={(e) => {
              e.preventDefault();
              const name = String(new FormData(e.currentTarget).get('name')).trim();
              if (!name || profiles().some((p) => p.name === name))
                return say('Choose a unique profile name.');
              change({ name, id: crypto.randomUUID() });
            }}
          >
            <input
              name="name"
              maxLength={45}
              required
              placeholder="New profile name"
              aria-label="New profile name"
            />
            <button className="rr-soft" disabled={busy}>
              Create
            </button>
          </form>
          <h3>Backup & restore</h3>
          <p className="rr-hint">
            Saves this profile’s progress, annotations, vocabulary and activity. Restoring creates a separate
            profile. Device preferences and session-only OCR stay here.
          </p>
          <Toggle label="Include saved books" value={files} set={include} />
          <p className="rr-hint">Backups are unencrypted. Keep the file private.</p>
          <button className="rr-primary" disabled={busy} onClick={() => void transfer()}>
            <Download />
            Download backup
          </button>
          <input
            type="file"
            hidden
            ref={restoreInput}
            aria-label="Reader backup"
            accept=".psreader"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void transfer(file);
            }}
          />
          <button className="rr-soft" disabled={busy} onClick={() => restoreInput.current?.click()}>
            <Upload />
            Restore backup
          </button>
          {id && (
            <button
              disabled={busy}
              onClick={async () => {
                if (!confirm('Delete this profile, including all its books, history and notes?')) return;
                try {
                  await forget(id);
                  localStorage.removeItem(preferenceKey + id);
                  change(
                    profiles().find((p) => !p.id)!,
                    id,
                  );
                } catch {
                  error();
                }
              }}
            >
              Delete this profile
            </button>
          )}
        </>
      )}
    </>
  );
}
