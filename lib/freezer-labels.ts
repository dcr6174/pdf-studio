export type LabelPaper = 'a4' | 'letter';
export type FreezerDraft = { name: string; packed: string; useFirst: string; note: string; copies: string };
export type FreezerLabel = { name: string; packed: string; useFirst: string; note: string };
export const blankFreezerLabel = (): FreezerDraft => ({ name: '', packed: '', useFirst: '', note: '', copies: '1' });
export const LABELS_PER_SHEET = 12;
export const MAX_LABELS = 96;
export const MAX_LABEL_ROWS = 16;
const POINTS = 72 / 25.4;
export const LABEL_WIDTH = 88 * POINTS;
export const LABEL_HEIGHT = 34 * POINTS;
export const LABEL_GAP = 5 * POINTS;
export const LABEL_PAPERS = {
  a4: { name: 'A4', width: 210 * POINTS, height: 297 * POINTS },
  letter: { name: 'US Letter', width: 612, height: 792 },
} as const;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function labelDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw Error('Enter a complete calendar date.');
  const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
  const max = month === 2
    ? (year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28)
    : ([4, 6, 9, 11].includes(month) ? 30 : 31);
  if (year < 1900 || year > 2199 || month < 1 || month > 12 || day < 1 || day > max) {
    throw Error('Enter a valid date from 1900 to 2199.');
  }
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

export function labelPosition(paper: LabelPaper, i: number) {
  const p = LABEL_PAPERS[paper];
  const left = (p.width - (2 * LABEL_WIDTH + LABEL_GAP)) / 2;
  const top = (p.height - (6 * LABEL_HEIGHT + 5 * LABEL_GAP)) / 2;
  return {x: left + i % 2 * (LABEL_WIDTH + LABEL_GAP), y: top + Math.floor(i / 2) * (LABEL_HEIGHT + LABEL_GAP)};
}

function textField(raw: string, description: string, max: number) {
  const v = raw.trim();
  if (Array.from(v).length > max || /[\p{Cc}\u2028\u2029\u202a-\u202e\u2066-\u2069]/u.test(v)) {
    throw Error(`${description} must be one line, up to ${max} characters.`);
  }
  return v;
}

export function prepareFreezerLabels(rows: readonly FreezerDraft[]) {
  const labels: FreezerLabel[] = [];
  const errors: Record<number, string> = {};
  let overflow = false;
  if (rows.length > MAX_LABEL_ROWS) throw Error('Too many rows.');
  rows.forEach((row, i) => {
    if (!row.name.trim() && !row.packed && !row.useFirst && !row.note.trim() && row.copies === '1') return;
    try {
      const name = textField(row.name, 'Name', 48);
      if (!name) throw Error('Enter what is in this container.');
      if (!row.packed) throw Error('Choose the date this food was packed.');
      const packed = labelDate(row.packed);
      const useFirst = row.useFirst ? labelDate(row.useFirst) : '';
      if (row.useFirst && row.useFirst < row.packed) throw Error('Use-first date cannot be before the packed date.');
      if (!/^(?:[1-9]|1[0-9]|2[0-4])$/.test(row.copies)) throw Error('Enter 1 to 24 copies.');
      const copies = Number(row.copies);
      const note = textField(row.note, 'Note', 48);
      if (labels.length + copies > MAX_LABELS) { overflow = true; return; }
      const label = {name, packed, useFirst, note};
      for (let j = 0; j < copies; j++) labels.push(label);
    } catch (err) {
      errors[i] = (err as Error).message;
    }
  });
  return {labels, errors, overflow, sheets: Math.ceil(labels.length / LABELS_PER_SHEET)};
}

export const freezerLabelsSample: readonly FreezerDraft[] = [
  {name: 'Tomato soup', packed: '2026-11-08', useFirst: '', note: '2 portions', copies: '4'},
  {name: 'Lemon rice', packed: '2026-11-08', useFirst: '2026-11-20', note: 'Lunch shelf', copies: '2'},
];
