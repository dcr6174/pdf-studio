import assert from 'node:assert/strict';
import { parse } from 'smol-toml';
import { workshopTools } from '../lib/workshop-catalog.ts';
import { transform } from '../lib/workshop.ts';

function run(slug, source, options = {}) {
  return transform({
    slug,
    source,
    pattern: '(?<letter>[ab])([0-9]+)',
    flags: 'g',
    unit: 'words',
    dialect: 'mysql',
    inserts: true,
    ...options,
  }).output;
}
const data = {
  id: 42,
  'hello world': "Hyderabad's café",
  ok: true,
  group: { items: ['no', 'yes', '00001'] },
};
const sample = JSON.stringify(data);
assert.deepEqual(JSON.parse(JSON.stringify(parse(run('json-to-toml', sample)))), data);
assert.throws(() => run('json-to-toml', '{"x":null}'), /null/);
assert.deepEqual(JSON.parse(run('yaml-to-json', run('json-to-yaml', sample))), data);
assert.throws(() => run('yaml-to-json', 'a: &x []\nb: *x'));
assert.throws(() => run('yaml-to-json', 'name: !unknown x'));
assert.throws(() => run('yaml-to-json', 'a: 1\na: 2'));
assert.throws(() => run('yaml-to-json', '[unclosed'));
const xml = run('json-to-xml', JSON.stringify({ '<key>': 'a&b', empty: null }));
const back = JSON.parse(run('xml-to-json', xml));
assert.equal(back.name, 'root');
assert.equal(back.children[1].attributes.name, '<key>');
assert.equal(back.children[1].children[0], 'a&b');
assert.throws(() => run('xml-to-json', '<!DOCTYPE data><x/>'));
assert.throws(() => run('xml-to-json', '<root><m></root>'));
assert.match(run('json-to-javascript', '{"__proto__":"</script>"}'), /\\u003c/);
assert.match(run('json-to-php', sample), /Hyderabad\\'s/);
assert.match(run('json-to-mysql', '[{"a\u0060b":"x\\u0027;DROP TABLE x;"}]'), /a\u0060\u0060b/);
assert.doesNotMatch(run('json-to-mysql', '{"name":"DROP TABLE records"}'), /DROP/);
assert.match(run('json-to-graphql', '[{"x":null},{"x":[1,"a"]}]'), /scalar JSON/);
assert.match(run('json-to-go', '[{"x":1}, {"y":[2,3]}]'), /\*int64/);
assert.match(run('json-to-mongoose', '[{"x":{"id":3}},{"x":{"id":4}}]'), /required: true/);
assert.throws(() => run('json-to-mongoose', '{"__proto__":23}'));
assert.match(
  run('html-to-jsx', '<label for="input"><input style="margin-top:3px" disabled></label>'),
  /htmlFor=.*marginTop.*disabled \/>/,
);
assert.doesNotMatch(
  run('html-to-jsx', '<script>alert(1)</script><img src="x" onerror="hack">'),
  /alert|onerror/,
);
assert.equal(JSON.parse(run('regex-tester', 'a12 b89'))[1].named.letter, 'b');
assert.throws(() => run('regex-tester', 'a', { pattern: '[' }));
assert.equal(run('lorem-ipsum', '25').split(/\s+/).length, 25);
assert.throws(() => run('lorem-ipsum', '501'));
assert.match(run('sql-formatter', 'select title from pages'), /SELECT[\s\S]*FROM/);
for (const tool of workshopTools) {
  assert.throws(() => run(tool.slug, ''));
  assert.throws(() => run(tool.slug, 'x'.repeat(120001)));
  if (tool.input === 'JSON') {
    assert.throws(() => run(tool.slug, '{"id":9007199254740993}'));
    assert.throws(() => run(tool.slug, '{"id":'));
    assert.throws(() => run(tool.slug, '['.repeat(40) + ']'.repeat(40)));
    assert.ok(run(tool.slug, sample).length);
  }
}
console.log(
  'PASS',
  workshopTools.length,
  'tools, limits, malformed data, alias rejection, round trips, field inference and escaping.',
);
