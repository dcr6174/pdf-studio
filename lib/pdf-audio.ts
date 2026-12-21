/** PDF to audio: choose pages, cut their text into utterances the browser can
 * speak, and report honestly what the device voice is doing. Nothing leaves the
 * browser and no audio file is produced: the speech comes from the device. */

/** "1-3, 5" -> [1,2,3,5], clamped to the document. Throws on nonsense rather
 * than reading the wrong pages. */
export function parsePages(input: string, pageCount: number): number[] {
  if (!(pageCount > 0)) throw new Error('This PDF has no pages.');
  const text = input.trim();
  if (!text) return Array.from({length: pageCount}, (_, index) => index + 1);
  const pages = new Set<number>();
  for (const part of text.split(',')) {
    const piece = part.trim();
    if (!piece) continue;
    const range = /^(\d+)\s*[-–]\s*(\d+)$/.exec(piece);
    if (range) {
      let from = Number(range[1]);
      let to = Number(range[2]);
      if (from > to) [from, to] = [to, from];
      for (let page = from; page <= to; page += 1) if (page >= 1 && page <= pageCount) pages.add(page);
      continue;
    }
    if (!/^\d+$/.test(piece)) throw new Error('Pages look like 1-3, 5. Check "' + piece + '".');
    const page = Number(piece);
    if (page >= 1 && page <= pageCount) pages.add(page);
  }
  const ordered = [...pages].sort((a, b) => a - b);
  if (!ordered.length) throw new Error('Those page numbers are outside this ' + pageCount + '-page PDF.');
  return ordered;
}

const MAX_UTTERANCE = 220;

/** Cut text into utterances at sentence ends, then at spaces, so no single
 * utterance is long enough to be dropped by a browser speech queue. */
export function utterances(text: string, limit = MAX_UTTERANCE): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const sentences = clean.match(/[^.!?]+[.!?]+|\S[^.!?]*$/g) ?? [clean];
  const result: string[] = [];
  for (const sentence of sentences) {
    const trimmed = sentence.trim();
    if (!trimmed) continue;
    if (trimmed.length <= limit) {
      result.push(trimmed);
      continue;
    }
    let current = '';
    for (const word of trimmed.split(' ')) {
      if (current && (current + ' ' + word).length > limit) {
        result.push(current);
        current = word;
      } else {
        current = current ? current + ' ' + word : word;
      }
    }
    if (current) result.push(current);
  }
  return result;
}

export type SpokenPage = {page: number; text: string; utterances: string[]};

/** The queue a player walks: one entry per utterance, tagged with its page so
 * the reader can say where it is. */
export function buildQueue(pages: {page: number; text: string}[], limit = MAX_UTTERANCE): SpokenPage[] {
  return pages
    .map((page) => ({page: page.page, text: page.text, utterances: utterances(page.text, limit)}))
    .filter((page) => page.utterances.length > 0);
}
