// The English OCR studio and the localized OCR page are separate implementations.
// Both decide what to tell the user from the same per-page facts, so this check
// feeds identical fixture facts through both decisions and fails when they
// disagree. It catches the drift that made /hi/tools/ocr-pdf reject a PDF that
// already had text while /tools/ocr-pdf handed it straight back.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ocrResultPresentation, emptyOcrCoverage} from '../lib/ocr-result.ts';
import {localizedOcrOutcome} from '../lib/ocr-outcome.ts';

// Fixtures mirror real files: a 5-page document that already carries a text
// layer, a 3-page scan with no text, and mixtures of the two.
const fixtures = [
  {name: '5-page PDF that already has text', added: [], existing: [0, 1, 2, 3, 4], empty: []},
  {name: '3-page scan with no text layer', added: [0, 1, 2], existing: [], empty: []},
  {name: 'scan with one unreadable page', added: [0, 1], existing: [], empty: [2]},
  {name: 'nothing readable at all', added: [], existing: [], empty: [0, 1]},
  {name: 'scan plus pages that already had text', added: [0, 1], existing: [2, 3], empty: []},
];

for (const f of fixtures) {
  const english = ocrResultPresentation({
    ...emptyOcrCoverage(),
    added: f.added,
    existing: f.existing,
    empty: f.empty,
  }).state;
  const localized = localizedOcrOutcome({
    added: f.added.length,
    existing: f.existing.length,
    empty: f.empty.length,
  });
  assert.equal(
    localized,
    english,
    'English and localized OCR disagree for "' + f.name + '": ' + english + ' vs ' + localized,
  );
}

// The localized page must route through the shared decision and must not treat
// "the pages already have text" as the "no readable text" error.
const scan = readFileSync(new URL('../components/local-tools/scan.ts', import.meta.url), 'utf8');
assert.match(scan, /localizedOcrOutcome\(/, 'localized scan must use the shared OCR outcome');
assert.match(scan, /outcome === 'empty'/, 'localized scan must reserve the missing-text error for pages with no text');
assert.match(scan, /outcome === 'existing'/, 'localized scan must hand back the original when the pages already have text');

console.log('PASS: ' + fixtures.length + ' OCR fixtures reach the same outcome in the English studio and the localized page, and the localized page returns the original instead of the missing-text error when the file already has text.');
