// Browser-managed models only. No endpoints, API keys, external scripts or remote fallback.
type Pair = { sourceLanguage: string; targetLanguage: string };
type Observer = { addEventListener: (type: 'downloadprogress', f: (e: { loaded: number }) => void) => void };
type Options = { signal: AbortSignal; monitor: (m: Observer) => void };
type Session = {
  destroy: () => void;
  prompt?: (input: string, options: { signal: AbortSignal }) => Promise<string>;
  translate?: (text: string, options: { signal: AbortSignal }) => Promise<string>;
};
type Model = {
  availability: (pair?: Pair) => Promise<string>;
  create: (options: Options & Partial<Pair>) => Promise<Session>;
};
const engine = (pair?: Pair) => {
  const device = globalThis as typeof globalThis & { LanguageModel?: Model; Translator?: Model };
  return pair ? device.Translator : device.LanguageModel;
};
export async function capability(pair?: Pair) {
  try {
    if (pair && pair.sourceLanguage === pair.targetLanguage) return 'unavailable';
    return (await engine(pair)?.availability(pair)) ?? 'unavailable';
  } catch {
    return 'unavailable';
  }
}
export async function onDevice(input: string, signal: AbortSignal, update: (s: string) => void, pair?: Pair) {
  const api = engine(pair);
  if (!api) throw Error('No local model here.');
  const session = await api.create({
    ...pair,
    signal,
    monitor(m) {
      m.addEventListener('downloadprogress', (e) => {
        if (!signal.aborted) update('Loading on device · ' + Math.round(100 * e.loaded) + '%');
      });
    },
  });
  try {
    signal.throwIfAborted();
    update('Working on this device…');
    return pair ? await session.translate!(input, { signal }) : await session.prompt!(input, { signal });
  } finally {
    session.destroy();
  }
}
