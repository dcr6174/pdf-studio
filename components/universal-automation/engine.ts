import {PDFDocument, StandardFonts, degrees, rgb} from 'pdf-lib';

export type Kind = 'pdf' | 'image' | 'text';
export type Rule = {field: 'size' | 'pages'; cmp: '>' | '<' | '='; value: number; action: 'run' | 'skip'};
export type Op = 'rotate' | 'fit' | 'compress' | 'watermark' | 'numbers' | 'img-to-pdf' | 'txt-to-pdf';
export type Step = {id: string; type: 'op'; op: Op; label: string; hint: string; enabled: boolean; rule?: Rule};
export type Lane = {id: string; name: string; match: Kind[]; steps: Step[]};
export type BranchNode = {id: string; type: 'branch'; by: 'kind'; lanes: Lane[]};
export type Node = Step | BranchNode;
export type Input = {id: string; name: string; kind: Kind; bytes: number; pages?: number; file: File};

export const kindOf = (name: string): Kind => {
  const n = name.toLowerCase();
  if (n.endsWith('.pdf')) return 'pdf';
  if (/\.(jpe?g|png|webp)$/.test(n)) return 'image';
  return 'text';
};

export const kindLabel = (k: Kind) => (k === 'pdf' ? 'PDF' : k === 'image' ? 'IMAGE' : 'TEXT');

export const ruleHolds = (rule: Rule | undefined, input: Input): boolean => {
  if (!rule) return true;
  const v = rule.field === 'size' ? input.bytes / (1024 * 1024) : input.pages ?? 0;
  const hit = rule.cmp === '>' ? v > rule.value : rule.cmp === '<' ? v < rule.value : Math.abs(v - rule.value) < 0.001;
  return rule.action === 'run' ? hit : !hit;
};

export const describeRule = (r: Rule) =>
  `${r.field === 'size' ? 'size' : 'pages'} ${r.cmp === '>' ? 'over' : r.cmp === '<' ? 'under' : 'at'} ${r.value}${r.field === 'size' ? ' MB' : ''}`;

const A4: [number, number] = [595.28, 841.89];

async function toPdf(input: Input, pdfDoc?: PDFDocument): Promise<PDFDocument> {
  const bytes = new Uint8Array(await input.file.arrayBuffer());
  if (input.kind === 'pdf') return PDFDocument.load(bytes, {ignoreEncryption: true});
  const doc = pdfDoc ?? await PDFDocument.create();
  if (input.kind === 'image') {
    const img = /\.png$/i.test(input.name) ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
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

export type RunEvent = {nodeId: string; fileId?: string; status: 'start' | 'done' | 'failed' | 'skipped'; note?: string; pct?: number};

export async function runPipeline(files: Input[], nodes: Node[], emit: (e: RunEvent) => void): Promise<{name: string; bytes: Uint8Array; count: number} | null> {
  const perFile = new Map<string, Uint8Array>();
  const pagesByFile = new Map<string, number[]>();
  for (const f of files) perFile.set(f.id, new Uint8Array(await f.file.arrayBuffer()));

  for (const node of nodes) {
    if (node.type === 'branch') {
      emit({nodeId: node.id, status: 'start'});
      for (const lane of node.lanes) {
        for (const step of lane.steps.filter(s => s.enabled)) {
          for (const input of files.filter(f => lane.match.includes(f.kind))) {
            emit({nodeId: step.id, fileId: input.id, status: 'start'});
            try {
              if (!ruleHolds(step.rule, input)) { emit({nodeId: step.id, fileId: input.id, status: 'skipped'}); continue; }
              const doc = await toPdf(input, undefined);
              const all = doc.getPageIndices();
              await applyStep(step, doc, all);
              perFile.set(input.id, await doc.save());
              emit({nodeId: step.id, fileId: input.id, status: 'done'});
            } catch (error) {
              emit({nodeId: step.id, fileId: input.id, status: 'failed', note: error instanceof Error ? error.message : 'Could not read this file'});
            }
          }
        }
      }
      emit({nodeId: node.id, status: 'done'});
      continue;
    }
    if (!node.enabled) { emit({nodeId: node.id, status: 'skipped'}); continue; }
    emit({nodeId: node.id, status: 'start'});
    for (const input of files) {
      if (!ruleHolds(node.rule, input)) { emit({nodeId: node.id, fileId: input.id, status: 'skipped'}); continue; }
      emit({nodeId: node.id, fileId: input.id, status: 'start'});
      try {
        const doc = await PDFDocument.load(perFile.get(input.id)!, {ignoreEncryption: true});
        const all = doc.getPageIndices();
        await applyStep(node, doc, all);
        perFile.set(input.id, await doc.save({useObjectStreams: true}));
        emit({nodeId: node.id, fileId: input.id, status: 'done'});
      } catch (error) {
        emit({nodeId: node.id, fileId: input.id, status: 'failed', note: error instanceof Error ? error.message : 'Could not read this file'});
      }
    }
    emit({nodeId: node.id, status: 'done'});
  }

  const out = await PDFDocument.create();
  let count = 0;
  for (const input of files) {
    const bytes = perFile.get(input.id);
    if (!bytes) continue;
    try {
      const doc = await PDFDocument.load(bytes, {ignoreEncryption: true});
      const copied = await out.copyPages(doc, doc.getPageIndices());
      copied.forEach(p => out.addPage(p));
      count++;
    } catch { /* unreadable file stays out of the result */ }
  }
  if (!count) return null;
  return {name: 'universal-result.pdf', bytes: await out.save({useObjectStreams: true}), count};
}
