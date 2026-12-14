import {PDFDocument, StandardFonts, degrees, rgb} from 'pdf-lib';

export type Kind = 'pdf' | 'image' | 'text';
export type Rule = {field: 'size' | 'pages'; cmp: '>' | '<' | '='; value: number; action: 'run' | 'skip'};
export type Op = 'rotate' | 'fit' | 'watermark' | 'numbers' | 'img-to-pdf' | 'txt-to-pdf';
export type Step = {id: string; type: 'op'; op: Op; label: string; hint: string; enabled: boolean; rule?: Rule};
export type Lane = {id: string; name: string; match: Kind[]; steps: Step[]};
export type BranchNode = {id: string; type: 'branch'; by: 'kind'; lanes: Lane[]};
export type Node = Step | BranchNode;
export type Input = {id: string; name: string; kind: Kind; bytes: number; pages?: number; file: File};

export const kindOf = (name: string): Kind | undefined => {
  const n = name.toLowerCase();
  if (n.endsWith('.pdf')) return 'pdf';
  if (/\.(jpe?g|png|webp)$/.test(n)) return 'image';
  if (n.endsWith('.txt')) return 'text';
  return undefined;
};

export const kindLabel = (k: Kind) => (k === 'pdf' ? 'PDF' : k === 'image' ? 'IMAGE' : 'TEXT');

export const ruleHolds = (rule: Rule | undefined, input: Input): boolean => {
  if (!rule) return true;
  const v = rule.field === 'size' ? input.bytes / (1024 * 1024) : input.pages;
  if (v === undefined || !Number.isFinite(rule.value)) return false;
  const hit = rule.cmp === '>' ? v > rule.value : rule.cmp === '<' ? v < rule.value : Math.abs(v - rule.value) < 0.001;
  return rule.action === 'run' ? hit : !hit;
};

export const describeRule = (r: Rule) =>
  `${r.field === 'size' ? 'size' : 'pages'} ${r.cmp === '>' ? 'over' : r.cmp === '<' ? 'under' : 'at'} ${r.value}${r.field === 'size' ? ' MB' : ''}`;

const A4: [number, number] = [595.28, 841.89];

async function toPdf(input: Input, pdfDoc?: PDFDocument): Promise<PDFDocument> {
  const bytes = new Uint8Array(await input.file.arrayBuffer());
  if (input.kind === 'pdf') return PDFDocument.load(bytes);
  const doc = pdfDoc ?? await PDFDocument.create();
  if (input.kind === 'image') {
    const png = /\.webp$/i.test(input.name) ? await decodeWebp(bytes) : /\.png$/i.test(input.name) ? bytes : null;
    const img = png ? await doc.embedPng(png) : await doc.embedJpg(bytes);
    const scale = Math.min(1, (A4[0] - 72) / img.width, (A4[1] - 72) / img.height);
    const page = doc.addPage([A4[0], A4[1]]);
    page.drawImage(img, {
      x: (A4[0] - img.width * scale) / 2,
      y: (A4[1] - img.height * scale) / 2,
      width: img.width * scale,
      height: img.height * scale
    });
    return doc;
  }
  const text = new TextDecoder().decode(bytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const size = 11;
  const max = Math.floor((A4[0] - 96) / (size * 0.5));
  let page = doc.addPage(A4);
  let y = A4[1] - 56;
  for (const raw of text.split(/\r?\n/)) {
    const words = raw.split(/\s+/);
    let line = '';
    for (const w of words) {
      if ((line + ' ' + w).trim().length > max) { page.drawText(line.trim(), {x: 48, y, size, font}); y -= size * 1.5; line = w; }
      else line += ' ' + w;
      if (y < 48) { page = doc.addPage(A4); y = A4[1] - 56; }
    }
    page.drawText(line.trim(), {x: 48, y, size, font});
    y -= size * 1.5;
    if (y < 48) { page = doc.addPage(A4); y = A4[1] - 56; }
  }
  return doc;
}

async function applyStep(step: Step, doc: PDFDocument, pages: number[]): Promise<void> {
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (const index of pages) {
    const page = doc.getPage(index);
    if (step.op === 'rotate') page.setRotation(degrees(((page.getRotation().angle + 90) % 360)));
    if (step.op === 'fit') {
      const {width, height} = page.getSize();
      const s = Math.min(A4[0] / width, A4[1] / height);
      page.scaleContent(s, s);
      page.setSize(A4[0], A4[1]);
    }
    if (step.op === 'watermark') {
      page.drawText('DRAFT', {x: 90, y: 260, size: 64, font, color: rgb(0.1, 0.1, 0.1), opacity: 0.12, rotate: degrees(38)});
    }
    if (step.op === 'numbers') {
      page.drawText(String(index + 1), {x: page.getWidth() / 2 - 3, y: 18, size: 9, font, color: rgb(0.3, 0.3, 0.3)});
    }
  }
}

async function decodeWebp(bytes: Uint8Array): Promise<Uint8Array> {
  if (typeof createImageBitmap !== 'function') throw new Error('WebP decoding is unavailable in this browser.');
  const bitmap = await createImageBitmap(new Blob([bytes.slice().buffer], {type: 'image/webp'}));
  try {
    if (bitmap.width * bitmap.height > 25_000_000) throw new Error('Choose an image below 25 megapixels.');
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width; canvas.height = bitmap.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('WebP decoding is unavailable in this browser.');
    ctx.drawImage(bitmap, 0, 0);
    const png = await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Could not decode this WebP.')), 'image/png'));
    return new Uint8Array(await png.arrayBuffer());
  } finally { bitmap.close(); }
}

export type RunEvent = {nodeId: string; fileId?: string; status: 'start' | 'done' | 'failed' | 'skipped'; note?: string};
export type PipelineIssue = {id: string; name: string; reason: string};

export async function runPipeline(files: Input[], nodes: Node[], emit: (e: RunEvent) => void = () => {}) {
  const out = await PDFDocument.create();
  const issues: PipelineIssue[] = [];
  let count = 0;
  for (const input of files) {
    let active = 'input';
    try {
      let doc: PDFDocument | undefined = input.kind === 'pdf' ? await toPdf(input) : undefined;
      // Branches match the original input kind. Each step acts on the current
      // document, not a re-read of the original; later operations compose.
      for (const node of nodes) {
        const steps = node.type === 'op' ? [node] : node.lanes.find(lane => lane.match.includes(input.kind))?.steps ?? [];
        for (const step of steps) {
          active = step.id;
          if (!step.enabled || !ruleHolds(step.rule, input)) {
            emit({nodeId: active, fileId: input.id, status: 'skipped'});
            continue;
          }
          const target = step.op === 'img-to-pdf' ? 'image' : step.op === 'txt-to-pdf' ? 'text' : undefined;
          if (target ? doc || input.kind !== target : !doc) {
            emit({nodeId: active, fileId: input.id, status: 'skipped'});
            continue;
          }
          emit({nodeId: active, fileId: input.id, status: 'start'});
          if (target) doc = await toPdf(input);
          else if (doc) await applyStep(step, doc, doc.getPageIndices());
          emit({nodeId: active, fileId: input.id, status: 'done'});
        }
      }
      if (!doc) throw new Error('No enabled conversion step matched this file.');
      const copied = await out.copyPages(doc, doc.getPageIndices());
      if (!copied.length) throw new Error('The file has no pages.');
      copied.forEach(p => out.addPage(p));
      count++;
    } catch (error) {
      const raw = error instanceof Error ? error.message : '';
      const reason = raw.includes('WinAnsi') ? 'This text contains characters the current PDF font cannot encode.' :
        raw.includes('encrypted') ? 'Unlock this PDF before running it.' :
        active === 'input' && input.kind === 'pdf' ? 'This PDF could not be read.' :
        raw || 'Could not process this file.';
      issues.push({id: input.id, name: input.name, reason});
      emit({nodeId: active, fileId: input.id, status: 'failed', note: reason});
    }
  }
  return {bytes: count ? await out.save({useObjectStreams: true}) : null, count, issues};
}
