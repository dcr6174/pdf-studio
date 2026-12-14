export type MoveStage = 'packing' | 'packed' | 'arrived' | 'unpacked';

export type MovingBox = {
  code: string;
  room: string;
  contents: string;
  openFirst: boolean;
  stage: MoveStage;
};

export const MAX_BOXES = 250;
export const MAX_MOVE_BACKUP_BYTES = 768 * 1024;
export const MOVE_STAGES: readonly MoveStage[] = ['packing', 'packed', 'arrived', 'unpacked'];
export const MOVE_STAGE_LABEL: Record<MoveStage, string> = {
  packing: 'Packing', packed: 'Packed', arrived: 'Arrived', unpacked: 'Unpacked',
};

function cleanField(v: unknown, label: string, max: number, multiline = false) {
  if (typeof v !== 'string') throw new Error(label + ' must be text.');
  const out = (multiline ? v.replace(/\r\n?/g, '\n') : v).normalize('NFC').trim();
  const unsafeControls = multiline ? /[\x00-\x08\x0b-\x1f\x7f]/ : /[\x00-\x1f\x7f]/;
  if (unsafeControls.test(out) || /[\u202a-\u202e\u2066-\u2069]/.test(out)) {
    throw new Error(label + ' contains an unsupported control character.');
  }
  if (out.length > max) throw new Error(label + ' is too long (maximum ' + max + ' characters).');
  return out;
}

export function validateMovingBox(input: unknown): MovingBox {
  if (!input || Array.isArray(input) || typeof input !== 'object') throw new Error('Each box must have its own record.');
  const row = input as Partial<MovingBox>;
  const code = cleanField(row.code, 'Box code', 16).toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9-]{0,15}$/.test(code)) throw new Error('Use letters, numbers, or hyphens for the box code, like KIT-01.');
  const room = cleanField(row.room, 'Room or destination', 48);
  if (!room) throw new Error('Enter a room or destination.');
  const contents = cleanField(row.contents, 'Contents', 400, true);
  if (typeof row.openFirst !== 'boolean' || !row.stage || !MOVE_STAGES.includes(row.stage)) throw new Error('A box has an invalid priority or status.');
  return {code, room, contents, openFirst: row.openFirst, stage: row.stage};
}

export function validateMovingInventory(items: unknown): MovingBox[] {
  if (!Array.isArray(items) || items.length > MAX_BOXES) throw new Error('A move can contain up to 250 boxes.');
  const codes = new Set<string>();
  return items.map((row, i) => {
    try {
      const item = validateMovingBox(row);
      if (codes.has(item.code)) throw new Error('Box code ' + item.code + ' is used twice.');
      codes.add(item.code);
      return item;
    } catch (error) {
      throw new Error('Box ' + (i + 1) + ': ' + (error as Error).message);
    }
  });
}

export function saveMovingBackup(items: readonly MovingBox[]): string {
  return JSON.stringify({format:'pdf-studio-moving-boxes',version:1,boxes:validateMovingInventory(items)}, null, 2) + '\n';
}

export function loadMovingBackup(bytes: ArrayBuffer): MovingBox[] {
  if (bytes.byteLength < 2 || bytes.byteLength > MAX_MOVE_BACKUP_BYTES) throw new Error('Choose a nonempty Moving Box Finder backup up to 768 KiB.');
  let root: unknown;
  try { root = JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(bytes)); }
  catch { throw new Error('This file is not a readable UTF-8 JSON backup.'); }
  if (!root || typeof root !== 'object' || Array.isArray(root)) throw new Error('This is not a Moving Box Finder backup.');
  const data = root as {format?: unknown; version?: unknown; boxes?: unknown};
  if (data.format !== 'pdf-studio-moving-boxes' || data.version !== 1) throw new Error('This is not a supported Moving Box Finder backup.');
  return validateMovingInventory(data.boxes);
}

const folded = (s: string) => s.normalize('NFC').toLowerCase();
export function findMovingBoxes(items: readonly MovingBox[], options: {
  query: string;
  room: string;
  stage: MoveStage | '';
  onlyFirst: boolean;
}) {
  const words = folded(options.query).trim().split(/\s+/u).filter(Boolean);
  return items.filter(box => {
    if (options.room && options.room !== box.room) return false;
    if (options.stage && options.stage !== box.stage) return false;
    if (options.onlyFirst && !box.openFirst) return false;
    const haystack = folded([box.code,box.room,box.contents].join('\n'));
    return words.every(word => haystack.includes(word));
  });
}
const escapeText = (s: string) => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c] ?? c));
export function movingLabelsHtml(items: readonly MovingBox[]) {
  const checked = validateMovingInventory(items);
  if (!checked.length) throw new Error('Add a box before making labels.');
  const labels = checked.map(box =>
    '<article><strong dir="auto">' + escapeText(box.code) + '</strong><span dir="auto">' +
    escapeText(box.room) + '</span>' + (box.openFirst ? '<small>OPEN FIRST</small>' : '') + '</article>'
  ).join('\n');
  return '<!doctype html>\n<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<meta http-equiv="Content-Security-Policy" content="default-src &#39;none&#39;; style-src &#39;unsafe-inline&#39;; base-uri &#39;none&#39;; form-action &#39;none&#39;">' +
    '<title>Moving box labels</title><style>' +
    '*{box-sizing:border-box}body{font:16px system-ui;color:#111;background:#fff;margin:12mm}' +
    'main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4mm}' +
    'article{min-height:33mm;border:1px solid #555;border-radius:2mm;padding:3mm;display:grid;gap:1mm;align-content:center;break-inside:avoid;overflow-wrap:anywhere}' +
    'strong{font-size:23pt;line-height:1.05}span{font-size:14pt}small{font-weight:700}' +
    '@media print{@page{margin:10mm}body{margin:0}header{display:none}}' +
    '@media screen and (max-width:460px){body{margin:12px}main{grid-template-columns:minmax(0,1fr)}}</style>' +
    '<header><h1>Moving box labels</h1><p>Use your browser’s Print command. These labels include box codes and rooms, not contents.</p></header><main>' +
    labels + '</main></html>\n';
}

export const MOVING_SAMPLE: readonly MovingBox[] = [
  {code:'KIT-01',room:'Kitchen',contents:'Kettle\nTea bags\nTwo mugs',openFirst:true,stage:'arrived'},
  {code:'KIT-12',room:'Kitchen',contents:'Baking trays\nMeasuring cups',openFirst:false,stage:'packed'},
  {code:'BED-03',room:'Bedroom',contents:'Pillow cases\nSpare sheets',openFirst:true,stage:'arrived'},
];
export function summarizeMovingSample(input: string): string {
  return JSON.stringify(findMovingBoxes(MOVING_SAMPLE,{query:input.slice(0,120),room:'',stage:'',onlyFirst:false}).map(b=>b.code));
}
