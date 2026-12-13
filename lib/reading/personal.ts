import type { Book } from './model';

export type Profile = { id: string; name: string };
export const firstProfile: Profile = { id: '', name: 'My library' };
const profileKey = 'pdf-studio.reader.profiles.v1';
export function profiles(): Profile[] {
  try {
    const items: Profile[] = JSON.parse(localStorage.getItem(profileKey) ?? '[]');
    if (
      Array.isArray(items) &&
      items.some((p) => p.id === '') &&
      items.every((p) => typeof p.name === 'string' && (!p.id || /^[a-f0-9-]{36}$/.test(p.id)))
    )
      return items;
  } catch {}
  return [firstProfile];
}
export function chooseProfile(p: Profile, remove?: string) {
  // Store the last used profile first. Open tabs keep their original storage scope.
  const next = [p, ...profiles().filter((x) => x.id !== p.id && x.id !== remove)];
  localStorage.setItem(profileKey, JSON.stringify(next));
  return next;
}
export type Word = {
  id: string;
  term: string;
  meaning: string;
  source: string;
  title: string;
  page: number;
  learned: boolean;
};
export type Journal = { goal: number; days: Record<string, number>; words: Word[] };
export const emptyJournal = (): Journal => ({ goal: 20, days: {}, words: [] });
export function dayKey(date = new Date(), offset = 0) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset, 12);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}
export function streak(j: Journal, date = new Date()) {
  const met = (i: number) => j.days[dayKey(date, -i)] >= 60000;
  let n = 0;
  const start = met(0) ? 0 : 1;
  while (met(start + n)) n++;
  return n;
}
export async function thumbnail(book: Book) {
  const canvas = document.createElement('canvas');
  const width = 112,
    height = 158;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, width, height);
  if (book.pdf) {
    const first = await book.pdf.getPage(1);
    const view = first.getViewport({ scale: 1 });
    const viewport = first.getViewport({ scale: Math.min(width / view.width, height / view.height) });
    await first.render({
      canvasContext: ctx,
      viewport,
      transform: [1, 0, 0, 1, (width - viewport.width) / 2, (height - viewport.height) / 2],
    }).promise;
  } else {
    const first = book.pages[0],
      src = first.image ?? first.blocks.find((b) => b.kind === 'image')?.src;
    if (!src?.startsWith('blob:')) return;
    const image = new Image();
    image.src = src;
    await image.decode();
    const scale = Math.max(width / image.width, height / image.height);
    const w = image.width * scale,
      h = image.height * scale;
    ctx.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
  }
  return canvas.toDataURL('image/jpeg', 0.8);
}
