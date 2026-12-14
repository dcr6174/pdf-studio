// Run under Node 22.18+ or 24. The candidate matrix never enters a client bundle.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  sources,
  destinations,
  matches,
  hint,
  formats,
  limits,
  routeCount,
  explanation,
} from '../lib/convert/formats.ts';

const table = await readFile(new URL('../docs/convert/candidates.tsv', import.meta.url), 'utf8');
const candidates = new Map();
for (const line of table.trim().split('\n').slice(1)) {
  const [family, page, block, count, inputs, outputs] = line.split('\t');
  const from = inputs.split(',');
  const to = outputs.split(',');
  assert.equal(from.length * to.length, Number(count));
  for (const source of from)
    for (const target of to) {
      assert.match(source, /^[a-z0-9-]+$/);
      assert.match(target, /^[a-z0-9-]+$/);
      assert.notEqual(source, target);
      const id = source + '->' + target;
      assert(!candidates.has(id), id);
      candidates.set(id, { family, page, block, source, target });
    }
}
assert.equal(candidates.size, 10000);
const enabled = new Set();
for (const source of sources) {
  assert(limits[source] > 0 && limits[source] <= 64);
  if (matches(source,source)) assert(['Video','Audio'].includes(formats[source][0]));
  for (const target of destinations(source)) {
    const id = source + '->' + target;
    assert(!enabled.has(id), id);
    assert(formats[target][2].includes('/'));
    assert(explanation(source, target).trim().length);
    assert(matches(source, target));
    if(source!==target) enabled.add(id);
  }
}
assert.equal(hint({ name: 'PHOTO.JPEG', type: '' }), 'jpg');
assert.equal(matches('jpeg', 'png'), false);
const home = ['pdf', 'docx', 'txt', 'png', 'jpg', 'webp', 'csv', 'xlsx', 'json', 'mp4', 'webm', 'mp3', 'wav'];
for (const id of sources) {
  const file = { name: 'sample.' + id, type: formats[id][2] };
  assert.equal(hint(file), home.includes(id) ? id : undefined, 'Homepage suggestion drift for ' + id);
  assert.equal(hint(file, 'converter'), id);
}
assert.equal(hint({ name: 'test.tif', type: '' }, 'converter'), 'tiff');
assert.equal(enabled.size, routeCount);
const extras = [...enabled].filter((id) => !candidates.has(id));
if (process.argv.includes('--csv')) {
  console.log('from,to,family,page,block,in_registry,evidence_status');
  for (const [id, { source, target, family, page, block }] of candidates) {
    console.log([source, target, family, page, block, enabled.has(id), 'unreviewed'].join(','));
  }
} else {
  console.log(candidates.size, 'distinct planned pairs');
  console.log(enabled.size, 'registered pairs, of which', enabled.size - extras.length, 'match the matrix');
  console.log('Existing routes outside the matrix', extras);
}
