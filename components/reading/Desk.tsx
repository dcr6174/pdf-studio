import { useCallback, useEffect, useRef, useState } from 'react';
import { Columns2, FileText, Link2, Link2Off, Plus, X } from 'lucide-react';
import type { Book, Location, RecordData, SettingChange, Settings } from '@/lib/reading/model';
import { Icon } from './Controls';
import { Workspace } from './Workspace';

export type Tab = {
  book: Book;
  start: RecordData;
  lines?: Record<number, import('@/lib/reading/ocr').Line[]>;
  scans?: Record<number, number>;
  recognized?: Record<number, string>;
  indexed?: number;
  trail?: Location[];
  forward?: Location[];
  fit?: string;
};

type Props = {
  tabs: Tab[];
  selected: string;
  choose: (id: string) => void;
  remove: (id: string) => void;
  rename: (id: string, title: string) => void;
  pick: () => void;
  save: (book: Book) => void;
  saved: (id: string) => boolean;
  s: Settings;
  change: SettingChange;
  tell: (message: string) => void;
  night: boolean;
};

export function Desk({
  tabs,
  selected,
  choose,
  remove,
  rename,
  pick,
  save,
  saved,
  s,
  change,
  tell,
  night,
}: Props) {
  const tabName = (book: Book) =>
    tabs.some((t) => t.book !== book && t.book.title === book.title)
      ? book.file.name.replace(/\.[^.]+$/, '') || book.title
      : book.title;
  const primary = tabs.find((t) => t.book.id === selected) ?? tabs[0];
  const [other, setOther] = useState('');
  const [linked, setLinked] = useState(false);
  const [active, setActive] = useState('');
  const second = tabs.find((t) => t.book.id === other && t !== primary);
  const current = second && active === second.book.id ? second : primary;
  const strip = useRef<HTMLDivElement>(null);
  const positions = useRef(new Map<string, { read: () => Location; move: (p: Location) => void }>());
  const register = useCallback((id: string, read: () => Location, move: (p: Location) => void) => {
    const peers = positions.current;
    peers.set(id, { read, move });
    return () => {
      peers.delete(id);
    };
  }, []);
  const sync = useCallback((id: string) => {
    const leader = positions.current.get(id);
    if (!leader) return;
    for (const [key, pane] of positions.current) if (key !== id) pane.move(leader.read());
  }, []);
  useEffect(() => {
    strip.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    if (second && linked) sync(primary.book.id);
  }, [primary, second, linked, sync]);
  function single(id: string) {
    setOther('');
    setLinked(false);
    setActive('');
    choose(id);
  }
  function select(id: string) {
    if (second && (id === primary.book.id || id === other)) setActive(id);
    else single(id);
  }
  function close(id: string) {
    if (second) {
      single(id === primary.book.id ? other : primary.book.id);
    }
    remove(id);
  }
  return (
    <div className="rr-desk" data-split={!!second} data-tabs={tabs.length > 1}>
      {tabs.length > 1 && (
        <div className="rr-switcher">
          <div className="rr-tabs" ref={strip} role="navigation" aria-label="Open documents">
            {tabs.map(({ book }) => (
              <div
                className="rr-tab"
                key={book.id}
                data-open={book === primary.book || book === second?.book}
              >
                <button
                  title={book.title}
                  aria-current={book === current.book ? 'page' : undefined}
                  onClick={() => select(book.id)}
                >
                  <FileText />
                  <span>{tabName(book)}</span>
                </button>
                <Icon label={'Close ' + tabName(book)} action={() => close(book.id)}>
                  <X />
                </Icon>
              </div>
            ))}
          </div>
          <Icon label="New tab" action={pick}>
            <Plus />
          </Icon>
          {second && (
            <Icon
              label={linked ? 'Unlink scrolling' : 'Link scrolling'}
              on={linked}
              action={() => {
                setLinked(!linked);
                if (!linked) sync(current.book.id);
              }}
            >
              {linked ? <Link2 /> : <Link2Off />}
            </Icon>
          )}
          <button
            className="rr-compare"
            aria-label={second ? 'Exit split view' : 'Split view'}
            aria-pressed={!!second}
            onClick={() => {
              if (second) single(current.book.id);
              else {
                setOther(tabs.find((t) => t !== primary)!.book.id);
                setActive(primary.book.id);
              }
            }}
          >
            <Columns2 />
            <span>{second ? 'Exit split' : 'Split view'}</span>
          </button>
        </div>
      )}
      <div className="rr-panes">
        {(second ? [primary, second] : [primary]).map((tab) => {
          const { book } = tab;
          const activate = () => {
            if (second && tab !== current) setActive(book.id);
          };
          return (
            <div
              key={book.id}
              className="rr-pane"
              data-active={current === tab}
              onPointerDownCapture={activate}
              onWheelCapture={activate}
              onFocusCapture={activate}
              aria-label={book.title}
              role="region"
            >
              <Workspace
                book={book}
                rename={(name) => rename(book.id, name)}
                start={tab.start}
                tab={tab}
                activePane={current === tab}
                split={!!second}
                exitSplit={() => single(current.book.id)}
                register={register}
                sync={linked && second ? sync : undefined}
                night={night}
                s={s}
                change={change}
                tell={tell}
                save={() => save(book)}
                saved={saved(book.id)}
                pick={pick}
                leave={() => close(book.id)}
                others={tabs
                  .filter((t) => t !== tab)
                  .map(({ book: other, recognized }) => {
                    if (!recognized || !Object.keys(recognized).length) return other;
                    return {
                      ...other,
                      pages: other.pages.map((leaf, i) =>
                        recognized[i] === undefined
                          ? leaf
                          : { ...leaf, text: recognized[i], clean: recognized[i] },
                      ),
                    };
                  })}
                compare={(id) => {
                  choose(book.id);
                  setActive(book.id);
                  setOther(id);
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
