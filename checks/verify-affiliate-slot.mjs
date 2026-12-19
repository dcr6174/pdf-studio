// The paid placement must be invisible until the tracking URL exists, and must
// carry the link and the disclosure once it does. Both sides are asserted here so
// a half-configured slot cannot ship.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {affiliateSlot, homeAffiliateSlot} from '../lib/affiliate.ts';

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

// When a URL is configured it must be Awin's own click URL and nothing else: an
// affiliate link with an unexpected parameter is how a placement gets hijacked.
if (AFFILIATE_URL) {
  const parsed = new URL(AFFILIATE_URL);
  assert.equal(parsed.protocol, 'https:', 'the affiliate URL must be https');
  assert.equal(parsed.hostname, 'www.awin1.com', 'the affiliate URL must be Awin\'s own click host');
  assert.equal(parsed.pathname, '/cread.php', 'the affiliate URL must use Awin\'s click endpoint');
  const allowed = new Set(['awinmid', 'awinaffid', 'ued']);
  for (const key of parsed.searchParams.keys()) assert.ok(allowed.has(key), 'unexpected parameter in the affiliate URL: ' + key);
  // Pinned on purpose: 3189931 is PDF Studio's Awin publisher account and 88453 is
  // Wondershare Global Limited. A different id here is a different placement.
  assert.equal(parsed.searchParams.get('awinaffid'), '3189931', 'the publisher id must be PDF Studio\'s account');
  assert.equal(parsed.searchParams.get('awinmid'), '88453', 'the merchant id must be Wondershare Global Limited');
  const destination = parsed.searchParams.get('ued') ?? '';
  // pdfelement.wondershare.com serves an Akamai certificate that does not cover
  // that name, so browsers stop with a certificate error. pdf.wondershare.com is
  // Wondershare's PDFelement site and is the destination the link must use.
  assert.match(destination, /^https:\/\/pdf\.wondershare\.com\/?$/, 'the destination must be Wondershare\'s PDFelement site on a host its certificate covers');
}

// The homepage row is a separate switch: a live URL must not put a second paid
// row next to the sold SpeakFlew placement until that switch is turned on.
assert.equal(homeAffiliateSlot('https://example.invalid/tracking', 'SAVE20', false), null, 'the homepage row stays dark while its switch is off');
assert.ok(homeAffiliateSlot('https://example.invalid/tracking', 'SAVE20', true), 'the homepage row appears when its switch is on');
assert.match(config, /export const AFFILIATE_HOME_ROW = false;/, 'the homepage row ships switched off');

// URL set: the link, the coupon and the disclosure are all present.
const live = affiliateSlot(' https://example.invalid/tracking?ref=pdfstudio ', 'SAVE20');
assert.ok(live, 'a set URL must produce a slot');
assert.equal(live.href, 'https://example.invalid/tracking?ref=pdfstudio', 'the tracking URL must be used verbatim, trimmed');
assert.equal(live.coupon, 'SAVE20', 'the coupon must reach the slot');
assert.match(live.disclosure, /commission/i, 'the disclosure must say a commission may be earned');
assert.equal(/paid link/i.test(live.disclosure), false, 'the disclosure must not use the literal Paid link label');

// The placement lives in the sponsor module the homepage already uses, reads the
// config rather than a hard-coded URL, and bails out before rendering anything.
const sponsors = readFileSync(new URL('../components/sponsor-slots.tsx', import.meta.url), 'utf8');
assert.match(sponsors, /homeAffiliateSlot\(AFFILIATE_URL, AFFILIATE_COUPON, AFFILIATE_HOME_ROW\)/, 'the homepage row must read the config values');

assert.match(sponsors, /homeAffiliateSlot\(AFFILIATE_URL, AFFILIATE_COUPON, AFFILIATE_HOME_ROW\)/, 'the homepage row must be gated on its own switch');
assert.match(sponsors, /\{affiliate && <a className="sponsor-affiliate"/, 'the homepage row must be gated on a live slot');
const toolSlot = readFileSync(new URL('../components/tool-sponsor-slot.tsx', import.meta.url), 'utf8');
assert.match(toolSlot, /affiliateSlot\(AFFILIATE_URL, AFFILIATE_COUPON\)/, 'the tool slot must read the config values');
assert.match(toolSlot, /if \(!slot\) return null;/, 'the tool slot must render nothing without a slot');
assert.match(toolSlot, /rel="sponsored noopener noreferrer"/, 'the tool link must be marked sponsored');
assert.match(toolSlot, /\{slot\.disclosure\}/, 'the disclosure must be visible on the tool slot');
assert.equal(/^'use client'/.test(toolSlot), false, 'the tool slot must stay a server component so empty means no chunk');
assert.equal(toolSlot.includes('sponsor-slots.css'), false, 'the tool slot must not pull the homepage sponsor CSS');

assert.match(sponsors, /\{affiliate\.disclosure\}/, 'the disclosure must be visible on the homepage row');
assert.equal(readFileSync(new URL('../components/sponsor-slots.tsx', import.meta.url), 'utf8').includes('partners@'), false, 'the sponsor contact stays in lib/contact.ts');

// Every approved placement, and no other tool page.
const toolPage = readFileSync(new URL('../app/tools/[slug]/page.tsx', import.meta.url), 'utf8');
assert.match(toolPage, /AFFILIATE_TOOL_SLUGS\.includes\(t\.slug\)&&<ToolSponsorSlot\/>/, 'tool pages must gate the slot on the approved slugs');
const home = readFileSync(new URL('../components/home-explorer.tsx', import.meta.url), 'utf8');
assert.match(home, /<HomePromotion\/>/, 'the homepage must keep rendering the existing sponsor panel');
assert.equal(/<ToolSponsorSlot\/>/.test(home), false, 'the homepage uses the panel row, not a second slot');

console.log('PASS: the sponsor slot renders nothing without a tracking URL, renders the sponsored link with its coupon and disclosure once one is set, and is placed on ' + AFFILIATE_TOOL_SLUGS.join(', ') + ' plus the homepage (config now: ' + (AFFILIATE_URL ? 'set' : 'empty') + ', coupon ' + (AFFILIATE_COUPON ? 'set' : 'empty') + ').');
