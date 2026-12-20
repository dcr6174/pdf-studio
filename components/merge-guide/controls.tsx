'use client';
import { useEffect, useRef, useState } from 'react';
import { saveLanguage, readLanguagePreference } from '@/lib/language-preference';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  Globe2,
  GripVertical,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sun,
} from 'lucide-react';
import {
  languages,
  guideLocales,
  pathFor,
  sections,
  type Locale,
  type Guide,
} from '@/lib/merge-guide/routes';
import type { GuideCopy } from '@/lib/merge-guide/copy';

const languageKey = 'pdf-studio.merge-guide.language';
const anchors = ['steps', 'details', 'proof', 'practice', 'check', 'tips', 'questions', 'more'];
function visibleSection() {
  const active = anchors.filter((id) => {
    const node = document.getElementById(id);
    return node && node.getBoundingClientRect().top <= Math.min(185, innerHeight * 0.36);
  });
  // Sections at the end of a page may be too short to scroll all the way up.
  const link = location.hash.slice(1);
  const target = anchors.includes(link) && document.getElementById(link);
  if (
    target &&
    target.getBoundingClientRect().top >= 60 &&
    target.getBoundingClientRect().top < innerHeight * 0.8
  )
    return link;
  return active.at(-1) || '';
}
function LanguageName({ id }: { id: Locale }) {
  const { label, tag, english } = languages[id];
  return (
    <span className="mg-language-name">
      <span lang={tag}>{label}</span>
      {english && <span lang="en"> ({english})</span>}
    </span>
  );
}

export function HeaderTools({
  locale,
  labels,
  guide,
}: {
  guide: Guide;
  locale: Locale;
  labels: GuideCopy['header'];
}) {
  const box = useRef<HTMLDetailsElement>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [dark, setDark] = useState(false);
  const [fragment, setFragment] = useState('');
  useEffect(() => {
    const root = document.documentElement;
    root.lang = languages[locale].tag;
    const appearance = () => setDark(root.dataset.theme === 'dark');
    appearance();
    const watch = new MutationObserver(appearance);
    watch.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && box.current?.open) {
        box.current.open = false;
        box.current.querySelector('summary')?.focus();
      }
    };
    const outside = (e: Event) => {
      if (box.current?.open && !box.current.contains(e.target as Node)) box.current.open = false;
    };
    document.addEventListener('keydown', escape);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      watch.disconnect();
      document.removeEventListener('keydown', escape);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      root.lang = 'en';
    };
  }, [locale]);
  function theme() {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('pdf-studio-appearance', next);
    } catch {
      /* Session only. */
    }
  }
  function prepare() {
    if (!box.current?.open) return;
    const section = visibleSection();
    setFragment(section ? '#' + section : '');
    try {
      setSaved(readLanguagePreference());
    } catch {
      /* Direct links always work. */
    }
  }
  return (
    <div className="mg-controls">
      <button
        type="button"
        onClick={theme}
        className="mg-theme"
        aria-pressed={dark}
        aria-label={labels.theme}
        title={labels.theme}
      >
        {dark ? <Sun size={19} /> : <Moon size={19} />}
      </button>
      <details ref={box} className="mg-switch" onToggle={prepare}>
        <summary>
          <span className="mg-language-prompt">{labels.language} · </span>
          <Globe2 size={18} />
          <LanguageName id={locale} />
          <ChevronDown size={16} />
        </summary>
        <nav aria-label={labels.language}>
          <strong>{labels.language}</strong>
          {guideLocales(guide).map((id) => (
            <a
              key={id}
              href={pathFor(id, guide) + fragment}
              hrefLang={languages[id].tag}
              aria-current={id === locale ? 'page' : undefined}
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                try {
                  localStorage.setItem(languageKey, id);
                } catch {
                  /* Keep navigation available. */
                }
                saveLanguage(id);
                if (id === locale) event.preventDefault();
                if (box.current) box.current.open = false;
              }}
            >
              <span>
                <LanguageName id={id} />
                {saved === id && <small>{labels.saved}</small>}
              </span>
              {locale === id && <Check size={17} />}
            </a>
          ))}
        </nav>
      </details>
    </div>
  );
}

export function Contents({ labels }: { labels: GuideCopy['header'] }) {
  const [active, setActive] = useState('steps');
  useEffect(() => {
    let frame = 0;
    function update() {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const id = visibleSection();
        setActive(id === 'more' ? 'questions' : id === 'details' ? 'steps' : id || 'steps');
      });
    }
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    window.addEventListener('hashchange', update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      window.removeEventListener('hashchange', update);
    };
  }, []);
  return (
    <nav className="mg-toc" aria-label={labels.contents}>
      <strong>{labels.contents}</strong>
      {sections.map((id, i) => (
        <a key={id} aria-current={id === active ? 'location' : undefined} href={'#' + id}>
          <span>0{i + 1}</span>
          {labels.outline[i]}
        </a>
      ))}
    </nav>
  );
}

export function PageSequence({ pages = ['A1', 'A2', 'A3', 'B1', 'B2'] }: { pages?: string[] }) {
  return (
    <div className="mg-sequence" dir="ltr">
      {pages.map((page, index) => (
        <span key={page + index} data-source={page[0]}>
          {page}
        </span>
      ))}
    </div>
  );
}

export function SequencePlayer({
  labels,
  hero = false,
  flow,
}: {
  flow?: string[];
  labels: GuideCopy['diagram'];
  hero?: boolean;
}) {
  const [playing, setPlaying] = useState(true),
    [run, setRun] = useState(0),
    [hidden, setHidden] = useState(false);
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setReduce(mq.matches);
      setHidden(document.hidden);
    };
    sync();
    mq.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      mq.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);
  return (
    <figure
      className={hero ? 'mg-board' : 'mg-story'}
      data-playing={playing && !hidden && !reduce}
      aria-label={labels.description}
    >
      {hero && (
        <div className="mg-inputs" data-flow={flow ? 'true' : undefined} aria-hidden="true">
          {['A', 'B'].map((letter, i) => (
            <div key={letter}>
              <div className="mg-stack" data-source={letter}>
                <span />
                <span />
                <b>
                  {flow ? (
                    <>
                      {(i ? labels.inputB : labels.inputA).split(' ')[0]}
                      <i>{(i ? labels.inputB : labels.inputA).split(' ').slice(1).join('')}</i>
                    </>
                  ) : (
                    <>
                      PDF <i>{letter}</i>
                    </>
                  )}
                </b>
              </div>
              {!flow && <small>{i ? labels.inputB : labels.inputA}</small>}
            </div>
          ))}
        </div>
      )}
      {hero && (
        <svg className="mg-path" viewBox="0 0 300 36" preserveAspectRatio="none" aria-hidden="true">
          <path
            d="M75 0v5q0 11 12 11h126q12 0 12-11V0M150 16V33m-6-6 6 6 6-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>
      )}
      <div key={run} className="mg-output">
        <PageSequence pages={flow} />
        {hero && <strong>{labels.output}</strong>}
      </div>
      <figcaption>
        <span>{labels.caption}</span>
        <div className="mg-player">
          <button
            type="button"
            aria-label={playing ? labels.pause : labels.play}
            title={playing ? labels.pause : labels.play}
            onClick={() => setPlaying((v) => !v)}
          >
            {playing ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <button
            type="button"
            title={labels.replay}
            aria-label={labels.replay}
            onClick={() => {
              setRun((n) => n + 1);
              setPlaying(true);
            }}
          >
            <RotateCcw size={16} />
          </button>
        </div>
      </figcaption>
    </figure>
  );
}

export function Practice({ labels }: { labels: GuideCopy['practice'] }) {
  const [firstA, setFirstA] = useState(false),
    [checked, setChecked] = useState(false);
  const [drag, setDrag] = useState('');
  const files = firstA ? ['A', 'B'] : ['B', 'A'];
  const pages = files.flatMap((folder) => (folder === 'A' ? ['A1', 'A2', 'A3'] : ['B1', 'B2']));
  function move() {
    setFirstA((v) => !v);
    setChecked(false);
  }
  return (
    <section id="practice" className="mg-practice">
      <h2>{labels.title}</h2>
      <p>{labels.body}</p>
      <ol>
        {files.map((file, i) => (
          <li
            key={file}
            data-source={file}
            draggable
            onDragStart={(e) => {
              setDrag(file);
              e.dataTransfer.setData('text/plain', file);
            }}
            onDragEnd={() => setDrag('')}
            onDragOver={(e) => {
              if (drag) e.preventDefault();
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (drag && drag !== file) move();
              setDrag('');
            }}
          >
            <GripVertical size={18} aria-hidden="true" />
            <strong>
              {i + 1}. PDF {file}
            </strong>
            <span>{file === 'A' ? 'A1 · A2 · A3' : 'B1 · B2'}</span>
            <button
              type="button"
              aria-label={(i ? labels.up : labels.down) + ' · PDF ' + file}
              onClick={move}
            >
              {i ? <ArrowUp size={17} /> : <ArrowDown size={17} />}
              {i ? labels.up : labels.down}
            </button>
          </li>
        ))}
      </ol>
      <div className="mg-preview" aria-live="polite">
        <strong>{labels.order}</strong>
        <PageSequence pages={pages} />
      </div>
      <div className="mg-actions">
        <button type="button" className="mg-primary" onClick={() => setChecked(true)}>
          {labels.verify}
          <Check size={17} />
        </button>
        <button
          type="button"
          onClick={() => {
            setFirstA(false);
            setChecked(false);
          }}
        >
          <RotateCcw size={15} />
          {labels.reset}
        </button>
      </div>
      <p role="status" data-pass={checked && firstA}>
        {checked ? (firstA ? labels.correct : labels.retry) : ''}
      </p>
    </section>
  );
}

type CheckProps = Pick<
  import('@/lib/merge-guide/lessons/types').Lesson,
  'question' | 'choices' | 'answer' | 'reason'
> &
  Pick<import('@/lib/merge-guide/lessons/types').Labels, 'correct' | 'retry' | 'reset'> & { title: string };

export function KnowledgeCheck({
  title,
  question,
  choices,
  answer,
  reason,
  correct,
  retry,
  reset,
}: CheckProps) {
  const [selected, select] = useState<number | null>(null);
  const pass = selected === answer;
  return (
    <section id="practice" className="mg-practice">
      <h2>{title}</h2>
      <p id="mg-question">{question}</p>
      <div className="mg-choices" role="group" aria-labelledby="mg-question">
        {choices.map((choice, i) => (
          <button type="button" key={choice} onClick={() => select(i)} aria-pressed={selected === i}>
            <span aria-hidden="true">{String.fromCharCode(65 + i)}</span>
            {choice}
          </button>
        ))}
      </div>
      <div className="mg-actions">
        <button type="button" onClick={() => select(null)}>
          <RotateCcw size={16} />
          {reset}
        </button>
      </div>
      <p role="status" data-pass={pass}>
        {selected !== null && (pass ? correct + ' ' + reason : retry)}
      </p>
    </section>
  );
}
