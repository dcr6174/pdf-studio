// The site loads GTM (with its GA4 tags) and Clarity on every visit, with no
// prompt and no stored choice, and still skips the two pages whose strict CSP
// forbids those hosts. This guards the wiring.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

const layout = await fs.readFile('app/layout.tsx', 'utf8');
for (const marker of ['googletagmanager', 'clarity.ms', 'gtm.js', 'dataLayer']) {
  assert.ok(!layout.includes(marker), 'app/layout.tsx must not reference ' + marker + '; the tags load through components/analytics-tags.tsx');
}
assert.ok(layout.includes('<AnalyticsTags/>'), 'app/layout.tsx renders the analytics tags');
assert.ok(!/<noscript><iframe[^>]*googletagmanager/.test(layout), 'no GTM noscript frame bypasses the loader');

const loader = await fs.readFile('lib/analytics-tags.ts', 'utf8');
assert.ok(loader.includes('GTM-MF7Z82MD'), 'the GTM container id lives in lib/analytics-tags.ts');
assert.ok(/https:\/\/www\.clarity\.ms\/tag\//.test(loader), 'the Clarity tag URL lives in lib/analytics-tags.ts');
assert.ok(loader.includes("path !== '/read' && path !== '/convert'"), 'the reader and converter still skip third-party scripts');

const tags = await fs.readFile('components/analytics-tags.tsx', 'utf8');
assert.ok(/useEffect\(\(\)\s*=>\s*\{\s*loadAnalytics\(\);/.test(tags), 'the tags start on mount');

// The prompt and the choice it recorded are gone, not hidden.
for (const gone of ['components/consent-gate.tsx', 'components/consent-gate.css', 'lib/consent.ts']) {
  await fs.access(gone).then(() => assert.fail(gone + ' must be deleted'), () => {});
}
const sources = [];
async function walk(dir) {
  for (const entry of await fs.readdir(dir, {withFileTypes: true})) {
    const path = dir + '/' + entry.name;
    if (entry.isDirectory()) await walk(path);
    else if (/\.(ts|tsx|css)$/.test(entry.name)) sources.push(path);
  }
}
for (const dir of ['app', 'components', 'lib']) await walk(dir);
for (const path of sources) {
  const text = await fs.readFile(path, 'utf8');
  assert.ok(!text.includes('pdf-studio-analytics-consent'), path + ' must not read or write a stored consent choice');
  assert.ok(!text.includes('ps-consent'), path + ' must not reference the removed prompt');
}

console.log('PASS: GTM and Clarity start on every visit from components/analytics-tags.tsx, the reader and converter still skip them, and no prompt or stored consent choice remains.');
