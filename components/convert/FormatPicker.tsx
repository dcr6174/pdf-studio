import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Search,
  X,
  ScanLine,
  FileText,
  Image as Photo,
  Film,
  Music,
  Table2,
  FileBox,
  ArrowRight,
} from 'lucide-react';
import { formats, type Format } from '@/lib/convert/formats';

const glyphs = { Documents: FileText, Images: Photo, Video: Film, Audio: Music, Data: Table2 };
export function FileMark({ type, auto = false }: { type?: Format; auto?: boolean }) {
  const group = type ? formats[type][0] : undefined;
  const Icon = group ? glyphs[group] : auto ? ScanLine : FileBox;
  return (
    <span
      aria-hidden="true"
      className="uc-filemark"
      data-type={type || (auto ? 'auto' : 'target')}
      data-group={group}
    >
      <Icon size={22} strokeWidth={1.9} />
    </span>
  );
}

export type Menu = {
  title: string;
  choices: Format[];
  active?: Format;
  prompt?: string;
  choose: (value?: Format) => void;
};
export function FormatPicker({ menu, close }: { menu: Menu; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const groups = ['All', ...new Set(menu.choices.map((f) => formats[f][0]))];
  const q = query.trim().toLowerCase().replace(/^\./, '');
  const visible = menu.choices.filter((f) =>
    q
      ? [f, ...formats[f].slice(0, 2)].join(' ').toLowerCase().includes(q)
      : category === 'All' || formats[f][0] === category,
  );
  function pick(f?: Format) {
    menu.choose(f);
    close();
  }
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    node.querySelector('input')?.focus();
    return () => node.close();
  }, []);
  return (
    <dialog
      aria-labelledby="uc-picker-title"
      ref={dialog}
      className="uc-picker"
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          const list = Array.from(dialog.current!.querySelectorAll<HTMLButtonElement>('.uc-choice'));
          const pos = list.indexOf(document.activeElement as HTMLButtonElement);
          list[
            pos === -1 ? 0 : (pos + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length
          ]?.focus();
        }
      }}
    >
      <div className="uc-panel">
        <div className="uc-bar">
          <h2 id="uc-picker-title">{menu.title}</h2>
          <button type="button" className="uc-icon" onClick={close} aria-label="Close formats">
            <X size={19} />
          </button>
        </div>
        <label className="uc-filter">
          <Search size={18} />
          <input
            type="search"
            placeholder="Search by name or extension"
            aria-label="Search formats"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && visible[0]) pick(visible[0]);
            }}
          />
        </label>
        <div className="uc-tabs">
          {groups.map((g) => (
            <button
              key={g}
              type="button"
              aria-pressed={!q && category === g}
              onClick={() => {
                setQuery('');
                setCategory(g);
              }}
            >
              {g}
            </button>
          ))}
        </div>
        <div className="uc-options">
          {menu.prompt && !q && category === 'All' && (
            <button className="uc-choice uc-auto" type="button" onClick={() => pick()}>
              <ScanLine size={19} />
              {menu.prompt}
              <ArrowRight size={16} />
            </button>
          )}
          {visible.map((f) => (
            <button
              key={f}
              type="button"
              className="uc-choice"
              data-format={f}
              aria-pressed={menu.active === f}
              onClick={() => pick(f)}
            >
              <FileMark type={f} />
              <span>
                <strong>{f.toUpperCase()}</strong>
                <small>{formats[f][1]}</small>
              </span>
              {menu.active === f && <Check size={16} />}
            </button>
          ))}
          {!visible.length && (
            <p className="uc-none" role="status">
              No matching formats. Try a different extension.
            </p>
          )}
        </div>
      </div>
    </dialog>
  );
}
