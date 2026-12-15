import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { build } from 'vite';
import { readWorkflowRecipe } from '../lib/workflow-recipes.ts';

const folder = await mkdtemp(join(process.cwd(), '.nup-16-'));
const temporary = await mkdtemp(join(tmpdir(), 'nup-output-'));
try {
  await build({ configFile: false, logLevel: 'error', build: {
    ssr: 'lib/pdf-engine.ts', outDir: folder, emptyOutDir: true,
    rollupOptions: { output: { entryFileNames: 'engine.mjs' } },
  }});
  const { processPDF, previewPDF } = await import(pathToFileURL(join(folder, 'engine.mjs')));
  const doc = await PDFDocument.create(), font = await doc.embedFont(StandardFonts.Helvetica);
  const names = Array.from({ length: 17 }, (_, n) => 'Dense-' + String(n + 1).padStart(2, '0'));
  for (const label of names) {
    doc.addPage([612, 792]).drawText(label, { x: 180, y: 400, font, size: 28 });
  }
  const bytes = await doc.save();
  const file = { id: 'dense', name: 'dense.pdf', bytes, size: bytes.length, pages: names.length, doc };
  const pages = names.map((_, index) => ({ id: 'page' + index, fileId: file.id, index, rotation: 0 }));
  const options = { range: '', text: '', title: '', author: '', subject: '', password: '', quality: 'compact', angle: '90', margin: '20', start: '1', columns: '2', fields: {} };
  const run = (extra = {}) => processPDF('nup', [file], pages, [], { ...options, ...extra }, () => {});
  const read = async output => {
    const data = await output.blob.arrayBuffer();
    const pathname = join(temporary, 'output.pdf');
    await writeFile(pathname, Buffer.from(data));
    return {
      pdf: await PDFDocument.load(data, { updateMetadata: false }),
      textByPage: execFileSync('pdftotext', ['-raw', pathname, '-']).toString().trimEnd().split('\f').map(s => s.match(/Dense-\d{2}/g) ?? []),
    };
  };

  for (const [columns, count] of [[undefined, 2], ['4', 4], ['6', 6], ['9', 9], ['16', 16]]) {
    for (const [orientation, width, height] of [['portrait', 595.28, 841.89], ['landscape', 841.89, 595.28]]) {
      const output = await run({ ...(columns ? { columns } : {}), resizeOrientation: orientation });
      assert.equal(output.name, 'dense - pdf-studio.in - Pages per sheet.pdf');
      const { pdf, textByPage } = await read(output);
      assert.equal(pdf.getPageCount(), Math.ceil(names.length / count));
      assert.deepEqual(pdf.getPage(0).getSize(), { width, height });
      const expected = [];
      for (let i = 0; i < names.length; i += count) expected.push(names.slice(i, i + count));
      assert.deepEqual(textByPage, expected, 'Text stays in source order with no omitted or duplicate pages');
    }
  }
  const recipe = readWorkflowRecipe({
    version: 1, name: 'Sixteen-up then remove first sheet', steps: ['nup', 'remove'],
    settings: [{ columns: '16' }, { range: '1' }], disabled: [],
  });
  const workflow = await processPDF('workflow', [file], pages, [], {
    ...options, recipe: 'custom', workflowSteps: recipe.steps, workflowSettings: recipe.settings, workflowDisabled: recipe.disabled,
  }, () => {});
  assert.deepEqual((await read(workflow)).textByPage, [['Dense-17']], 'A later workflow step uses the two-sheet output');
  const preview = await previewPDF('nup', [file], pages.slice(0, 16), { ...options, columns: '16' }, 0, pages.length);
  assert.deepEqual((await read(preview)).textByPage, [names.slice(0, 16)]);
  await assert.rejects(() => previewPDF('nup', [file], pages, { ...options, columns: '16' }, 0, pages.length), /Preview page limit/);
  await assert.rejects(() => run({ columns: '12' }), /Choose 2, 4, 6, 9 or 16/);
  console.log('PASS: Reopened legacy and 16-up sheet counts, portrait/landscape, exact text order, preview and invalid choice.');
} finally {
  await rm(folder, { recursive: true, force: true });
  await rm(temporary, { recursive: true, force: true });
}
