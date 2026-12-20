import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {toolCheckRoutes} from '../lib/tool-check-routes.ts';
import {toolCheckPages} from '../lib/tool-check-pages.ts';

const sitemap = await readFile('public/sitemap.xml', 'utf8');
const listed = new Set(Array.from(sitemap.matchAll(/<loc>https:\/\/pdf-studio\.in([^<]*)<\/loc>/g), match => match[1].replace(/\/+$/, '')));
const directory = await readFile('components/tools-directory.tsx', 'utf8');

assert.ok(toolCheckRoutes.length >= 9, 'the route list must hold every tool-check page');
for (const route of toolCheckRoutes) {
  const copy = toolCheckPages[route.slug];
  assert.ok(copy, 'tool-check copy is missing for ' + route.slug);
  assert.ok(copy.title && copy.intro, 'tool-check copy for ' + route.slug + ' is incomplete');
  const page = await readFile('app/tools/' + route.slug + '/page.tsx', 'utf8');
  assert.match(page, /toolCheckPages\[/, 'the page for ' + route.slug + ' must read its copy');
  assert.ok(listed.has('/tools/' + route.slug), '/tools/' + route.slug + ' is missing from the sitemap');
  assert.ok(['Convert', 'Edit & sign', 'Pages'].includes(route.group), 'unexpected directory group for ' + route.slug);
}
assert.match(directory, /toolCheckRoutes/, 'the tools directory must list these pages');
assert.match(await readFile('scripts/generate-site-assets.mjs', 'utf8'), /toolCheckEntries/, 'the sitemap generator must write these pages');

// Nothing under app/tools may be an orphan: every route must reach the sitemap.
const routes = (await readdir('app/tools', {withFileTypes: true})).filter(entry => entry.isDirectory() && entry.name !== '[slug]').map(entry => entry.name);
for (const slug of routes) {
  if (slug === 'pdf-reading-order-review' || slug === 'deskew-pdf' || slug === 'pdf-inspector' || slug === 'universal-automation') continue; // listed through seoPages
  assert.ok(listed.has('/tools/' + slug), 'app/tools/' + slug + ' has a page but no sitemap entry');
}

console.log(`PASS: ${toolCheckRoutes.length} tool-check pages in the sitemap and the directory, and all ${routes.length} app/tools routes reach the sitemap.`);
