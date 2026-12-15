import { tableAliases } from '@/lib/convert/table-formats';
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
  Captions,
} from 'lucide-react';
import { formats, type Format, type Source } from '@/lib/convert/formats';

import { captionAliases } from '@/lib/convert/caption-formats';
import { aliases } from '@/lib/convert/photo-formats';
const glyphs = { Captions, Documents: FileText, Images: Photo, Video: Film, Audio: Music, Data: Table2 };
export function FileMark({ type, auto = false, uniform = false }: { type?: Format; auto?: boolean; uniform?: boolean }) {
  const group = type ? formats[type][0] : undefined;
  const Icon = group ? glyphs[group] : auto ? ScanLine : FileBox;
  return (
    <span
      aria-hidden="true"
      className="uc-filemark"
      data-type={type || (auto ? 'auto' : 'target')}
      data-group={group}
      data-uniform={uniform ? 'true' : undefined}
    >
      <Icon size={22} strokeWidth={1.9} />
    </span>
  );
}

const intents: Partial<Record<Format, string>> = {
  docx: 'edit editable recover text OCR',
  pptx: 'powerpoint presentation slides deck',
  pdf: 'print save share document',
  png: 'transparent lossless',
  jpg: 'jpeg photo smaller compress',
  webp: 'web compress smaller transparent',
  txt: 'extract copy text',
  csv: 'spreadsheet table',
  xlsx: 'spreadsheet table',
  json: 'data export',
  gif: 'loop animation',
  wav: 'uncompressed audio pcm extract',
  mp3: 'music extract audio trim',
  m4a: 'audio aac music',
  mp4: 'video sound compress resize trim mute',
  webm: 'video sound compress resize trim mute',
  heic: 'heif phone photo iphone',
  tiff: 'tif lossless photo',
  bmp: 'bitmap windows',
};
function intent(format: Format, source?: Source) {
  if (source === format)
    return formats[format][0] === 'Video' ? 'Trim, resize or compress' : 'Trim or re-encode';
  if (source === 'mp4' || source === 'webm') {
    if (format === 'pdf') return 'Storyboard with timestamps';
    if (format === 'png') return 'Capture a video frame';
    if (format === 'gif') return 'Animated loop';
  }
  if ((source === 'mp3' || source === 'wav') && format === 'png') return 'Waveform image';
  if (source === 'pdf' && format === 'docx') return 'Editable Word document';
  if (source === 'pdf' && format === 'txt') return 'Extract selectable text';
  if (source === 'pptx' && format === 'pdf') return 'Simple slides as PDF';
  return formats[format][1];
}

export type Menu = {
  from?: Source;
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
  const term = query.trim().toLowerCase().replace(/^\./, '');
  const q = Object.hasOwn(tableAliases, term)
    ? tableAliases[term]
    : Object.hasOwn(captionAliases, term)
      ? captionAliases[term]
      : Object.hasOwn(aliases, term)
        ? aliases[term]
        : term;
  const visible = menu.choices.filter((f) =>
    q
      ? [f, ...formats[f].slice(0, 2), intent(f, menu.from), intents[f]].join(' ').toLowerCase().includes(q)
      : category === 'All' || formats[f][0] === category,
  );
  if (q) visible.sort((a, b) => Number(b === q) - Number(a === q));
  function pick(f?: Format) {
    menu.choose(f);
    close();
  }
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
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
            placeholder="Search formats or tasks"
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
                <small>{intent(f, menu.from)}</small>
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
