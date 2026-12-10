// Requires Poppler (pdftoppm). Tests scanning the actual PDF, not the input QR arrays.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, writeFileSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {PDFDocument} from 'pdf-lib';
import jsQR from 'jsqr';
import {build} from 'esbuild';
const {outputFiles} = await build({entryPoints:[new URL('../lib/qr-label-sheet.ts', import.meta.url).pathname],
  bundle:true,write:false,format:'esm',platform:'browser'});
const {exportQrLabelSheet, makeQrLabelSheet, mm, qrLabelPapers} = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'));

const messages = ['https://example.com/book?seat=2', 'CAM-02', 'తెలుగు 🌿'];
const input = messages.map((message, index) => 'Label ' + (index + 1) + '\t' + message).join('\r\n');
const directory = mkdtempSync(join(tmpdir(), 'qr-label-test-'));
try {
  for (const paper of ['a4', 'letter']) {
    const sheet = makeQrLabelSheet(input, {paper, layout: 'cards', copies: 3});
    assert.equal(sheet.count, 9);
    assert.deepEqual(sheet.pages.map(page => page.length), [6, 3]);
    const bytes = await exportQrLabelSheet(sheet);
    const file = join(directory, paper + '.pdf');
    writeFileSync(file, bytes);
    const pdf = await PDFDocument.load(bytes);
    assert.equal(pdf.getPageCount(), 2);
    const result = [];
    for (const [pageIndex, page] of pdf.getPages().entries()) {
      assert.ok(Math.abs(page.getWidth() - qrLabelPapers[paper].width) < 1e-7);
      assert.ok(Math.abs(page.getHeight() - qrLabelPapers[paper].height) < 1e-7);
      for (const [index] of sheet.pages[pageIndex].entries()) {
        const {x,y} = sheet.geometry.position(index);
        const target = join(directory,'crop');
        execFileSync('pdftoppm', ['-r', '144', '-x', String(Math.floor(x*2)), '-y', String(Math.floor(y*2)),
          '-W', String(Math.ceil(sheet.geometry.labelWidth*2)), '-H', String(Math.ceil(sheet.geometry.labelHeight*2)),
          '-f', String(pageIndex+1), '-l', String(pageIndex+1), '-singlefile', file, target], {stdio:'pipe'});
        const ppm = readFileSync(target + '.ppm');
        const header = /^P6\n(\d+) (\d+)\n255\n/.exec(ppm.subarray(0, 64).toString('latin1'));
        assert.ok(header);
        const w = Number(header[1]), h = Number(header[2]);
        const data = new Uint8ClampedArray(w*h*4).fill(255);
        for (let i = 0, offset = header[0].length; i < w*h; i++, offset += 3) {
          data.set(ppm.subarray(offset, offset + 3), i*4);
        }
        result.push(jsQR(data, w, h)?.data);
      }
    }
    assert.deepEqual(result, messages.flatMap(message => [message,message,message]));
    const text = execFileSync('pdftotext', [file, '-'], {encoding:'utf8', stdio:'pipe'});
    for (const label of ['Label 1','Label 2','Label 3']) assert.match(text, new RegExp(label));
  }
  const options = {paper:'a4', layout:'mini', copies:1};
  assert.throws(() => makeQrLabelSheet('', options), /at least one/);
  assert.throws(() => makeQrLabelSheet('Valid\ncaption\t', options), /Line 2: enter a nonempty/);
  assert.throws(() => makeQrLabelSheet('a'.repeat(421), options), /420/);
  assert.throws(() => makeQrLabelSheet('a'.repeat(390), options), /larger/);
  assert.throws(() => makeQrLabelSheet('a\nb\nc\nd\ne', {...options, copies:60}), /240/);
  assert.throws(() => makeQrLabelSheet('a', {...options, copies:0}), /1 to 60/);
  assert.equal(makeQrLabelSheet('a', options).geometry.position(0).x, mm(12));
  console.log('PASS: PDF page sizes, 18 scanned labels across A4 and Letter, Unicode, captions, copies, row order and input bounds.');
} finally {
  rmSync(directory, {recursive:true, force:true});
}
