// The paid placement must be invisible until the tracking URL exists, and must
// carry the link and the disclosure once it does. Both sides are asserted here so
// a half-configured slot cannot ship.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {affiliateSlot} from '../lib/affiliate.ts';

// Read the shipped config as text: advertising.ts imports the image-tool list,
// which Node cannot resolve without the bundler.
const config = readFileSync(new URL('../lib/advertising.ts', import.meta.url), 'utf8');
const readValue = (name) => (config.match(new RegExp('export const ' + name + " = '([^']*)'")) || [])[1];
const AFFILIATE_URL = readValue('AFFILIATE_URL');
const AFFILIATE_COUPON = readValue('AFFILIATE_COUPON');
const AFFILIATE_TOOL_SLUGS = (config.match(/AFFILIATE_TOOL_SLUGS: string\[\] = \[([^\]]*)\]/) || [])[1]
  .split(',')
  .map((id) => id.trim().replace(/^'|'$/g, ''))
  .filter(Boolean);
assert.deepEqual(AFFILIATE_TOOL_SLUGS, ['merge-pdf', 'compress-pdf', 'add-text-and-images'], 'the slot belongs on the merge, compress and edit pages only');

// Empty URL: no slot at all, which is what makes the component render nothing.
assert.equal(affiliateSlot('', ''), null, 'an empty URL must produce no slot');
assert.equal(affiliateSlot('   ', 'SAVE20'), null, 'a whitespace-only URL must produce no slot');

// URL set: the link, the coupon and the disclosure are all present.
const live = affiliateSlot(' https://example.invalid/tracking?ref=pdfstudio ', 'SAVE20');
assert.ok(live, 'a set URL must produce a slot');
assert.equal(live.href, 'https://example.invalid/tracking?ref=pdfstudio', 'the tracking URL must be used verbatim, trimmed');
assert.equal(live.coupon, 'SAVE20', 'the coupon must reach the slot');
assert.match(live.disclosure, /commission/i, 'the disclosure must say the link is paid');

// The shipped config is what decides the live site, so the component has to read
// it rather than take a hard-coded URL, and the empty case has to bail out early.
const component = readFileSync(new URL('../components/sponsor-link.tsx', import.meta.url), 'utf8');
assert.match(component, /affiliateSlot\(AFFILIATE_URL, AFFILIATE_COUPON\)/, 'the component must read the config values');
assert.match(component, /if \(!slot\) return null;/, 'the component must render nothing without a slot');
assert.match(component, /rel="sponsored noopener noreferrer"/, 'the paid link must be marked sponsored');
assert.match(component, /\{slot\.disclosure\}/, 'the disclosure must be visible in the slot');

// Every approved placement, and no other tool page.
const toolPage = readFileSync(new URL('../app/tools/[slug]/page.tsx', import.meta.url), 'utf8');
assert.match(toolPage, /AFFILIATE_TOOL_SLUGS\.includes\(t\.slug\)&&<SponsorLink\/>/, 'tool pages must gate the slot on the approved slugs');
const home = readFileSync(new URL('../components/home-explorer.tsx', import.meta.url), 'utf8');
assert.match(home, /<SponsorLink\/>/, 'the homepage must carry the slot');

console.log('PASS: the sponsor slot renders nothing without a tracking URL, renders the sponsored link with its coupon and disclosure once one is set, and is placed on ' + AFFILIATE_TOOL_SLUGS.join(', ') + ' plus the homepage (config now: ' + (AFFILIATE_URL ? 'set' : 'empty') + ', coupon ' + (AFFILIATE_COUPON ? 'set' : 'empty') + ').');
