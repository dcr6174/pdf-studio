import {collections, homeTools, type Collection, type HomeTool} from './home-catalog';

/* The small picture each type shows: the shape of the result, not a description of it. */
export type CategoryArt =
  | {kind: 'pair'; from: string; to: string}
  | {kind: 'code'; lines: string[]}
  | {kind: 'figure'; value: string; label: string};

export type CategoryCard = {
  id: Collection;
  hue: number;
  label: string;
  href: string;
  count: number;
  featured: HomeTool;
  art: CategoryArt;
};

/* One hue per family, taken from the tool-icon palette so the band and the grid agree. */
const hues: Record<Collection, number> = {
  pdf: 260, image: 148, utilities: 24, planning: 228, media: 327, creative: 282, archives: 193, business: 355,
};

const arts: Record<Collection, CategoryArt> = {
  pdf: {kind: 'pair', from: 'PDF', to: 'DOCX'},
  image: {kind: 'pair', from: 'PNG', to: 'WEBP'},
  utilities: {kind: 'code', lines: ['{', '  "total": 42', '}']},
  planning: {kind: 'figure', value: '84.6%', label: 'Weighted grade'},
  media: {kind: 'pair', from: 'MP4', to: 'GIF'},
  creative: {kind: 'figure', value: 'A3', label: 'Poster tiles'},
  archives: {kind: 'pair', from: 'FILES', to: 'ZIP'},
  business: {kind: 'pair', from: 'FORM', to: 'PDF'},
};

// The tool whose result each type puts on show, found by name so a renamed tool never breaks the page.
const showpiece: Record<Collection, string[]> = {
  pdf: ['pdf to word'],
  image: ['image converter', 'compressor', 'resizer'],
  utilities: ['json formatter'],
  planning: ['weighted grade'],
  media: ['video to gif'],
  creative: ['giant poster', 'poster'],
  archives: ['create zip', 'zip'],
  business: ['invoice'],
};

/* Public counts round down to a friendly anchor with a plus: 2,376 reads 1,000+, 104 reads 100+. Never rounded up. */
export function countLabel(value: number) {
  if (!Number.isFinite(value) || value <= 0) return '0';
  if (value >= 1000) return '1,000+';
  if (value < 10) return value + '+';
  const step = value < 100 ? 10 : 100;
  return (Math.floor(value / step) * step).toLocaleString('en-US') + '+';
}

const byCollection = new Map<Collection, HomeTool[]>();
for (const tool of homeTools) {
  const pool = byCollection.get(tool.collection);
  if (pool) pool.push(tool); else byCollection.set(tool.collection, [tool]);
}

export function toolsInType(id: Collection) {
  return byCollection.get(id) ?? [];
}

function showpieceFor(id: Collection, pool: HomeTool[]) {
  for (const needle of showpiece[id]) {
    const hit = pool.find(tool => tool.title.toLowerCase().includes(needle));
    if (hit) return hit;
  }
  return pool[0];
}

export const categoryCards: CategoryCard[] = (Object.keys(collections) as Collection[]).flatMap(id => {
  const pool = toolsInType(id);
  const featured = showpieceFor(id, pool);
  if (!featured) return [];
  return [{id, hue: hues[id], label: collections[id].label, href: collections[id].href, count: pool.length, featured, art: arts[id]}];
});
