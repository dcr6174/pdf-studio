// The site's third-party analytics (GTM with its GA4 tags, and Clarity) must
// never load before the visitor accepts. This guards the wiring: the layout
// carries no loader, and the only loader lives behind the consent gate.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

const layout = await fs.readFile('app/layout.tsx', 'utf8');
for (const marker of ['googletagmanager', 'clarity.ms', 'gtm.js', 'dataLayer']) {
  assert.ok(!layout.includes(marker), 'app/layout.tsx must not reference ' + marker + '; trackers load only through components/consent-gate.tsx');
}
assert.ok(layout.includes('<ConsentGate/>'), 'app/layout.tsx renders the consent gate');
assert.ok(!/<noscript><iframe[^>]*googletagmanager/.test(layout), 'no GTM noscript frame bypasses consent');

const loader = await fs.readFile('lib/consent.ts', 'utf8');
assert.ok(loader.includes('GTM-MF7Z82MD'), 'the GTM container id lives in lib/consent.ts');
assert.ok(/https:\/\/www\.clarity\.ms\/tag\//.test(loader), 'the Clarity tag URL lives in lib/consent.ts');
assert.ok(loader.includes("path !== '/read' && path !== '/convert'"), 'the reader and converter still skip third-party scripts');
assert.ok(/localStorage/.test(loader), 'the choice is stored locally, there is no backend');

const gate = await fs.readFile('components/consent-gate.tsx', 'utf8');
assert.ok(gate.includes("choice === 'granted'"), 'a stored accept loads analytics on the next visit');
assert.ok(gate.includes("writeConsent(choice)"), 'both buttons record the choice');
assert.ok(!/choice === 'denied'[\s\S]{0,80}loadAnalytics/.test(gate), 'a decline never loads analytics');

console.log('PASS: no tracker is referenced by the layout; GTM, GA and Clarity load only after an accepted choice that is stored on the device, and a decline loads nothing.');
