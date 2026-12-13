import type {Node, Step, Op, Lane, Kind} from './engine';

export type OpDef = {op: Op; label: string; hint: string; group: 'Pages' | 'Convert' | 'Clean up'; kinds: Kind[]};

export const OPERATIONS: OpDef[] = [
  {op: 'rotate', label: 'Turn pages', hint: '90° clockwise, every page', group: 'Pages', kinds: ['pdf']},
  {op: 'fit', label: 'Fit to A4', hint: 'Scale each page to A4', group: 'Pages', kinds: ['pdf']},
  {op: 'numbers', label: 'Page numbers', hint: 'Bottom centre, from 1', group: 'Pages', kinds: ['pdf']},
  {op: 'watermark', label: 'Watermark', hint: 'DRAFT across the page', group: 'Pages', kinds: ['pdf']},
  {op: 'img-to-pdf', label: 'Image → PDF', hint: 'One page per image', group: 'Convert', kinds: ['image']},
  {op: 'txt-to-pdf', label: 'Text → PDF', hint: 'A4, 11pt, plain', group: 'Convert', kinds: ['text']},
  {op: 'compress', label: 'Smaller file', hint: 'Repack, keep text selectable', group: 'Clean up', kinds: ['pdf']}
];

let counter = 0;
export const uid = (p: string) => `${p}${(++counter).toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export const step = (op: Op): Step => {
  const def = OPERATIONS.find(o => o.op === op)!;
  return {id: uid('s'), type: 'op', op, label: def.label, hint: def.hint, enabled: true};
};

export const lane = (name: string, match: Kind[]): Lane => ({id: uid('l'), name, match, steps: []});

export const branch = (): Node => ({id: uid('b'), type: 'branch', by: 'kind', lanes: [lane('Images', ['image']), lane('PDFs', ['pdf'])]});

export const DEFAULT_NODES: Node[] = [
  {...step('compress'), hint: 'Repack, keep text selectable', rule: {field: 'pages', cmp: '>', value: 1, action: 'run'}},
  {id: uid('b'), type: 'branch', by: 'kind', lanes: [
    {...lane('Images', ['image']), steps: [{...step('img-to-pdf'), hint: 'One page per image'}]},
    {...lane('PDFs', ['pdf']), steps: [{...step('fit'), hint: 'Every page'}]},
    {...lane('Text', ['text']), steps: [{...step('txt-to-pdf'), hint: 'A4, 11pt, plain'}]}
  ]},
  {...step('numbers'), hint: 'Bottom centre, from 1'}
];

export const labelFor = (op: Op) => OPERATIONS.find(o => o.op === op)?.label ?? op;
