import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// The localized tool pages are a second implementation of the English studio. These
// assertions guard the two ways that copy drifted into broken tools: an action button
// labelled like a file control, and option values the engine does not act on.
const ENGINE_QUALITY = ['compact', 'images', 'image-small'];
const workspace = await readFile('components/local-tools/workspace.tsx', 'utf8');
const operations = await readFile('components/local-tools/operations.ts', 'utf8');

for (const lang of ['hi', 'te']) {
  const copy = JSON.parse(await readFile('locales/' + lang + '/tools.json', 'utf8'));
  const {tools, shared} = copy;
  assert.ok(Object.keys(tools).length >= 15, lang + ' must carry every localized tool');
  for (const [id, tool] of Object.entries(tools)) {
    assert.ok(tool.action && tool.action.trim(), lang + '/' + id + ' has no action label');
    for (const control of ['add', 'choose', 'reset']) {
      assert.notEqual(tool.action.trim(), String(shared[control]).trim(), lang + '/' + id + ' action repeats the "' + control + '" control label');
    }
    assert.ok(tool.title && tool.description && tool.steps?.length, lang + '/' + id + ' copy is incomplete');
  }
  assert.ok(tools.compress, lang + ' is missing the compress copy');
  assert.ok(tools.merge, lang + ' is missing the merge copy');
}

// Compress options: the localized select must offer only values the engine acts on,
// and the default must be one of them, or the page returns the input unchanged.
const compressBlock = /id === 'compress' && \(([\s\S]*?)\)\}/.exec(workspace);
assert.ok(compressBlock, 'the localized workspace must render compress options');
const offered = [...compressBlock[1].matchAll(/\['([a-z-]+)',/g)].map(match => match[1]);
assert.ok(offered.length >= 3, 'compress must offer the three levels');
for (const value of offered) assert.ok(ENGINE_QUALITY.includes(value), 'compress offers "' + value + '", which the engine does not act on');
const fallback = /quality: id === 'jpg' \? '2' : ([^\n]+),/.exec(operations);
assert.ok(fallback, 'the localized defaults must set a quality');
const compressDefault = /id === 'compress' \? '([a-z-]+)'/.exec(operations);
assert.ok(compressDefault, 'compress must set its own default quality');
assert.ok(ENGINE_QUALITY.includes(compressDefault[1]), 'the compress default "' + compressDefault[1] + '" is not a value the engine acts on');

// The English studio is the reference for the same values.
const reference = await readFile('lib/compression-presets.ts', 'utf8').catch(() => '');
if (reference) for (const value of ENGINE_QUALITY) assert.ok(reference.includes("'" + value + "'"), 'the English presets must use ' + value);

console.log('PASS: ' + 2 + ' locales with distinct action labels and complete copy, compress offers and defaults to values the engine acts on (' + ENGINE_QUALITY.join(', ') + ').');
