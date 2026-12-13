import assert from 'node:assert/strict';
import { highlights, cards, csv, tables, compareText, revision } from '../lib/reading/study.ts';
import { dayKey, streak, emptyJournal } from '../lib/reading/personal.ts';
import { capability, onDevice } from '../lib/reading/device.ts';

const pages = [
  { text: 'Alpha testing starts today.' },
  {
    text: 'Never appear here.',
    clean: 'The telescope captures distant light. The telescope captures distant light.',
  },
];
const rows = highlights(pages, 1, 1);
assert.equal(rows.length, 1);
assert.equal(rows[0].page, 1);
assert.match(rows[0].passage, /telescope/);
assert.equal(cards(rows)[0].answer, 'telescope');
assert.match(revision('Sky', rows, [{ page: 1, note: 'Explore optics' }]), /p\. 2 — Explore optics/);

// Page breaks are layout. Each side must still cite its own first page of text.
const book = (...texts) => texts.map((text) => ({ text }));
const telescope = 'The telescope captures distant light.';
const split = book('The telescope captures', 'distant light.');
const unchanged = { plus: 0, minus: 0, added: [], removed: [] };
assert.deepEqual(compareText(book(telescope), split), unchanged);
assert.deepEqual(compareText(split, book(telescope)), unchanged);
assert.deepEqual(
  compareText(book(telescope), book('The', 'telescope captures', 'distant light.')),
  unchanged,
);
assert.deepEqual(
  compareText(book(telescope), book('The telescope', '', ' \n ', 'captures distant light.')),
  unchanged,
);
assert.deepEqual(
  compareText(book(telescope), book('  The\ttelescope\n captures   distant\u00a0light.  ')),
  unchanged,
);
assert.deepEqual(compareText(book('No final punctuation'), book('No final', 'punctuation')), unchanged);
assert.deepEqual(compareText(book(telescope), book('The telescope captures distant light', '.')), unchanged);
assert.deepEqual(
  compareText(book(telescope), [
    { text: 'incorrect', clean: 'The telescope' },
    { text: 'captures distant light.' },
  ]),
  unchanged,
);
assert.deepEqual(
  compareText(book(telescope), book('The telescope captures', 'distant light. A star appears.')),
  {
    plus: 1,
    minus: 0,
    added: [{ page: 1, passage: 'A star appears.' }],
    removed: [],
  },
);
assert.deepEqual(compareText(book('A star appears. ' + telescope), split), {
  plus: 0,
  minus: 1,
  added: [],
  removed: [{ page: 0, passage: 'A star appears.' }],
});
assert.deepEqual(
  compareText(
    book('Intro.', 'The telescope', 'captures distant light. End.'),
    book('Intro.', '', 'The telescope captures', 'faint light. End.'),
  ),
  {
    plus: 1,
    minus: 1,
    added: [{ page: 2, passage: 'The telescope captures faint light.' }],
    removed: [{ page: 1, passage: telescope }],
  },
);
const diff = compareText(pages, book('The telescope captures', 'distant light. Alpha testing starts today.'));
assert.deepEqual(diff, { plus: 0, minus: 1, added: [], removed: [{ page: 1, passage: telescope }] });
const many = compareText(book('Before. '.repeat(82)), book('After. '.repeat(81)));
assert.deepEqual([many.plus, many.minus, many.added.length, many.removed.length], [81, 82, 75, 75]);
assert.throws(() => compareText(book(' '.repeat(2000000)), book(' '.repeat(2000001))), /4 million/);
console.log('PASS comparison across pages, whitespace, OCR, citations, duplicates, previews and size limit');
assert.deepEqual(tables({ text: 'a,b\n"two, fields","a""b"' }, 'CSV'), [
  ['a', 'b'],
  ['two, fields', 'a"b'],
]);
assert.deepEqual(tables({ text: 'North 21', grid: 'North\t21' }, 'PDF'), [['North', '21']]);
assert.deepEqual(tables({ text: 'A1  Town     B1  Size' }, 'XLSX'), [['Town', 'Size']]);
assert.equal(
  csv([[' =2+2', '@SUM(A1)', '-10', 'Hello, again']]),
  '"\' =2+2","\'@SUM(A1)","-10","Hello, again"',
);
const journal = emptyJournal();
const date = new Date(2026, 0, 1, 1);
assert.equal(dayKey(date, -1), '2025-12-31');
journal.days['2025-12-30'] = journal.days['2025-12-31'] = 60000;
assert.equal(streak(journal, date), 2);
journal.days['2026-01-01'] = 60000;
assert.equal(streak(journal, date), 3);
console.log('PASS grounded study, comparison, CSV protections, OCR precedence and streaks');

// Stub the browser model interface to exercise routing, download progress and teardown.
// This is not an evaluation of model quality or hardware availability.
assert.equal(await capability(), 'unavailable');
const pair = { sourceLanguage: 'en', targetLanguage: 'te' };
const ctrl = new AbortController();
let disposed = 0,
  status = '';
const device = {
  availability: async (options) => (options ? 'downloadable' : 'available'),
  create: async ({ signal, monitor }) => {
    assert.equal(signal, ctrl.signal);
    monitor({
      addEventListener(name, fn) {
        assert.equal(name, 'downloadprogress');
        fn({ loaded: 0.25 });
      },
    });
    return {
      translate: async (text) => text + ' translated',
      prompt: async (text) => text + ' explained',
      destroy: () => disposed++,
    };
  },
};
globalThis.Translator = { availability: () => new Promise(() => {}) };
assert.equal(await capability(pair, 10), 'timeout');
globalThis.Translator = globalThis.LanguageModel = device;
assert.equal(await capability(pair), 'downloadable');
assert.equal(await capability(), 'available');
assert.equal(await capability({ ...pair, sourceLanguage: 'te' }), 'unavailable');
const update = (value) => {
  status += value;
};
assert.equal(await onDevice('test', ctrl.signal, update, pair), 'test translated');
assert.equal(await onDevice('test', ctrl.signal, update), 'test explained');
assert.match(status, /25%/);
ctrl.abort();
await assert.rejects(onDevice('test', ctrl.signal, update));
assert.equal(disposed, 3);
console.log('PASS device API contracts using test doubles, cancellation and resource cleanup');
