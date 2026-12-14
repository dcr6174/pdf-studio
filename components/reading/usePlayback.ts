import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { sentences, sourceSpan } from '@/lib/reading/search';
import type { Hit, Leaf, Settings } from '@/lib/reading/model';

export function useScroll(view: RefObject<HTMLDivElement | null>, s: Settings) {
  const [running, run] = useState(false),
    [count, setCount] = useState(0);
  const pause = useCallback(() => {
    run(false);
    setCount(0);
  }, []);
  const start = () => {
    if (s.countdown) setCount(3);
    else run(true);
  };
  useEffect(() => {
    const el = view.current;
    if (!el || (!running && !count)) return;
    const content = el.firstElementChild as HTMLElement | null;
    let elapsed = 0,
      frame = 0,
      last = 0,
      pendingMs = 0,
      remainder = 0,
      resume = 0,
      threshold = -1;
    const visibility = () => {
      if (document.hidden) pause();
    };
    const timer = count
      ? setTimeout(() => {
          setCount(count - 1);
          if (count === 1) run(true);
        }, 1000)
      : undefined;
    function step(now: number) {
      if (!el) return;
      if (document.hidden) {
        pause();
        return;
      }
      // Carry short frame delays forward instead of losing reading time. Discard
      // long suspensions and never replay time spent paused at a page boundary.
      const since = last ? now - Math.max(last, resume) : 0;
      last = now;
      if (now >= resume) {
        // Never queue more than half a screen or two seconds of travel.
        const limit = Math.min(2000, (el.clientHeight * 500) / Math.max(1, s.speed));
        pendingMs = since > 2000 ? 0 : Math.min(limit, pendingMs + Math.max(0, since));
        const delta = Math.min(250, pendingMs);
        pendingMs -= delta;
        const old = el.scrollTop;
        elapsed += delta;
        const ease = s.ramp ? 1 - Math.pow(1 - Math.min(1, elapsed / 1250), 3) : 1;
        const amount = remainder + (delta * s.speed * ease) / 1000;
        const pixels = Math.floor(amount);
        remainder = amount - pixels;
        if (pixels) {
          if (s.boundary && threshold < old) {
            const current = el.querySelector<HTMLElement>('[data-current="true"]');
            const next = current?.nextElementSibling as HTMLElement | null;
            threshold = next ? next.offsetTop : Infinity;
          }
          if (s.boundary && old < threshold && old + pixels >= threshold) {
            el.scrollTop = threshold;
            remainder = 0;
            elapsed = 0;
            pendingMs = 0;
            resume = now + s.boundary * 1000;
            threshold = -1;
          } else {
            el.scrollTop = old + pixels;
            // Some devices quantize scrollTop to physical pixels.
            remainder += old + pixels - el.scrollTop;
          }
          if (el.scrollHeight - el.clientHeight - el.scrollTop < 1) {
            pause();
            return;
          }
        }
      }
      // Interpolate subpixel travel on the compositor at slow reading speeds.
      if (content) content.style.translate = '0 ' + -remainder + 'px';
      frame = requestAnimationFrame(step);
    }
    if (running) frame = requestAnimationFrame(step);
    document.addEventListener('visibilitychange', visibility);
    const events = ['wheel', 'touchstart', 'pointerdown'] as const;
    for (const name of events) el.addEventListener(name, pause, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      if (content) content.style.removeProperty('translate');
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', visibility);
      for (const name of events) el.removeEventListener(name, pause);
    };
  }, [view, running, count, pause, s.speed, s.boundary, s.ramp]);
  return { running: running || !!count, count, start, pause };
}

type Cursor = { page: number; sentence: number };
export function useNarration(
  pages: Leaf[],
  s: Settings,
  go: (page: number) => void,
  tell: (m: string) => void,
) {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]),
    [state, setState] = useState<'idle' | 'reading' | 'paused'>('idle');
  const [speaking, setSpeaking] = useState<Hit>(),
    [sleep, setSleep] = useState(0);
  const cursor = useRef<Cursor>({ page: 0, sentence: 0 }),
    token = useRef(0);
  const latest = useRef({ pages, s, go, tell });
  useEffect(() => {
    latest.current = { pages, s, go, tell };
  }, [pages, s, go, tell]);
  const owns = useRef(false);
  const invalidate = useCallback(() => {
    token.current++;
  }, []);
  const stop = useCallback(() => {
    invalidate();
    if (owns.current) window.speechSynthesis?.cancel();
    owns.current = false;
    setState('idle');
    setSpeaking(undefined);
  }, [invalidate]);
  useEffect(() => {
    const speech = window.speechSynthesis;
    if (!speech) return;
    const update = () => setVoices(speech.getVoices().filter((v) => v.localService));
    const timer = setTimeout(update, 0);
    speech.addEventListener('voiceschanged', update);
    return () => {
      invalidate();
      clearTimeout(timer);
      speech.removeEventListener('voiceschanged', update);
      if (owns.current) speech.cancel();
      owns.current = false;
    };
  }, [invalidate]);
  useEffect(() => {
    if (!sleep) return;
    const timer = setTimeout(() => {
      stop();
      setSleep(0);
      tell('Sleep timer finished.');
    }, sleep * 60000);
    return () => clearTimeout(timer);
  }, [sleep, stop, tell]);
  const play = useCallback(
    function play(position: Cursor) {
      const { pages, s, go, tell } = latest.current;
      const speech = window.speechSynthesis;
      const local = speech?.getVoices().filter((voice) => voice.localService);
      const voice = local?.find((v) => v.voiceURI === s.voice) ?? local?.[0];
      if (!voice) {
        stop();
        tell('No local voice is available. Install a device voice and try again.');
        return;
      }
      let { page, sentence } = position;
      let parts = sentences(pages[page]?.clean ?? pages[page]?.text ?? '');
      while (page < pages.length && sentence >= parts.length) {
        page++;
        sentence = 0;
        parts = sentences(pages[page]?.clean ?? pages[page]?.text ?? '');
      }
      if (page >= pages.length) {
        stop();
        tell('No more readable text. Try OCR on scanned pages.');
        return;
      }
      const part = parts[sentence];
      const serial = ++token.current;
      cursor.current = { page, sentence };
      speech.cancel();
      const utterance = new SpeechSynthesisUtterance(part.text);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = s.rate;
      utterance.pitch = s.pitch;
      utterance.onend = () => {
        if (token.current === serial) play({ page, sentence: sentence + 1 });
      };
      utterance.onerror = () => {
        if (token.current === serial) {
          stop();
          tell('The selected device voice is unavailable. Try another local voice.');
        }
      };
      if (sentence === 0 || page !== position.page) go(page);
      setSpeaking({ page, ...sourceSpan(pages[page], part.start, part.end) });
      setState('reading');
      owns.current = true;
      speech.speak(utterance);
    },
    [stop],
  );
  function toggle(page: number) {
    if (state === 'reading') {
      token.current++;
      if (owns.current) window.speechSynthesis?.cancel();
      owns.current = false;
      setState('paused');
    } else play(state === 'paused' ? cursor.current : { page, sentence: 0 });
  }
  function skip(direction: number) {
    const { page, sentence } = cursor.current;
    if (direction < 0 && !sentence && page > 0)
      play({
        page: page - 1,
        sentence: Math.max(0, sentences(pages[page - 1].clean ?? pages[page - 1].text).length - 1),
      });
    else play({ page, sentence: Math.max(0, sentence + direction) });
  }
  return { voices, speaking, state, toggle, skip, stop, sleep, setSleep };
}
