import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {utilityTools} from '../lib/utility-catalog.ts';
import {isUtilityPage,utilityGroups} from '../lib/utility-groups.ts';
import {fileTools} from '../lib/file-tools.ts';
import {fileToolDescriptors} from '../lib/file-tool-descriptors.ts';

assert.ok(utilityTools.length >= 2000, 'the utility catalogue must list every utility page, got ' + utilityTools.length);
const seen = new Set();
for (const tool of utilityTools) {
  assert.ok(tool.slug && tool.title && tool.description && tool.category, 'incomplete entry ' + JSON.stringify(tool));
  assert.ok(!seen.has(tool.slug), 'duplicate catalogue entry ' + tool.slug);
  seen.add(tool.slug);
}
for (const page of Object.keys(utilityGroups)) assert.ok(seen.has(page), 'site search is missing the utility page ' + page);
for (const slug of ['qr-generator', 'qr-scanner', 'barcode-generator', 'qr-label-sheet', 'retail-barcode-label-sheet'])
  assert.ok(seen.has(slug), 'site search is missing ' + slug);

const described = new Map(fileToolDescriptors.map(tool => [tool.slug, tool]));
assert.equal(described.size, fileToolDescriptors.length, 'duplicate file tool descriptor');
for (const tool of fileTools) {
  const entry = described.get(tool.slug);
  assert.ok(entry, 'file tool descriptor missing for ' + tool.slug);
  assert.equal(entry.title, tool.title, 'title drift for ' + tool.slug);
  assert.equal(entry.description, tool.description, 'description drift for ' + tool.slug);
  assert.equal(entry.category, tool.category, 'category drift for ' + tool.slug);
}
assert.equal(fileTools.length, fileToolDescriptors.length, 'file tool descriptor list is out of step with lib/file-tools.ts');

const dialog = await readFile('components/tool-search-dialog.tsx', 'utf8');
assert.match(dialog, /from '@\/lib\/utility-catalog'/, 'the search dialog must read the utility catalogue');
assert.match(dialog, /const utilities:Entry\[\]=utilityTools/, 'the search dialog must build its utility entries from the catalogue');
assert.doesNotMatch(dialog, /from '@\/lib\/file-tools'/, 'the search dialog must not import file tool runners');

console.log(`PASS: ${utilityTools.length} utility entries in site search, ${fileTools.length} file tool descriptors match lib/file-tools.ts, and the search dialog reads the catalogue.`);
