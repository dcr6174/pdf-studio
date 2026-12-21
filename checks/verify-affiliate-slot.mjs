// The tool placement is now the paid one: Awin's click URL for Wondershare
// PDFelement, the reader coupon Awin issued, a sponsored rel and a commission
// disclosure. This asserts that shape, that it stays off the pages it does not
// belong on, that the plain-link fallback survives with no tracking URL, and that
// the homepage's own sold placement is untouched.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {productLink, affiliateSlot, homeAffiliateSlot} from '../lib/affiliate.ts';

// Read the shipped config as text: advertising.ts imports the image-tool list,
// which Node cannot resolve without the bundler.
const config = readFileSync(new URL('../lib/advertising.ts', import.meta.url), 'utf8');
const readValue = (name) => (config.match(new RegExp('export const ' + name + " = '([^']*)'")) || [])[1];
const PRODUCT_URL = readValue('PRODUCT_URL');
const AFFILIATE_URL = readValue('AFFILIATE_URL');
const AFFILIATE_COUPON = readValue('AFFILIATE_COUPON');
const AFFILIATE_COUPON_NOTE = readValue('AFFILIATE_COUPON_NOTE');
const AFFILIATE_TOOL_SLUGS = (config.match(/AFFILIATE_TOOL_SLUGS: string\[\] = \[([^\]]*)\]/) || [])[1]
  .split(',')
  .map((id) => id.trim().replace(/^'|'$/g, ''))
  .filter(Boolean);
assert.deepEqual(AFFILIATE_TOOL_SLUGS, ['merge-pdf', 'compress-pdf', 'add-text-and-images'], 'the placement belongs on the merge, compress and edit pages only');

// The plain fallback link still goes to the product on the maker's own site.
assert.ok(PRODUCT_URL, 'the fallback product URL must stay set');
const product = new URL(PRODUCT_URL);
assert.equal(product.protocol, 'https:', 'the fallback URL must be https');
assert.equal(product.hostname, 'pdf.wondershare.com', 'the fallback URL must be Wondershare\'s own site');
assert.equal(product.pathname, '/', 'the fallback URL must be the site root');
assert.equal(product.search, '', 'the fallback URL must carry no tracking parameters');
assert.equal(/awin|awinaffid|awinmid|ued=/i.test(PRODUCT_URL), false, 'the fallback URL must not be an affiliate click URL');

// Empty URL: no placement at all, which is what keeps the slot dark.
assert.equal(affiliateSlot('', ''), null, 'an empty tracking URL must produce no paid slot');
assert.equal(affiliateSlot('   ', 'SAFPDFSTUDIO'), null, 'a whitespace-only tracking URL must produce no paid slot');
assert.equal(productLink(''), null, 'an empty fallback URL must produce no link');
assert.equal(productLink('   '), null, 'a whitespace-only fallback URL must produce no link');
const plain = productLink(' https://pdf.wondershare.com/ ');
assert.equal(plain.href, 'https://pdf.wondershare.com/', 'the fallback URL must be used verbatim, trimmed');
assert.match(plain.name, /PDFelement/, 'the fallback link must name the product');
assert.equal(/commission|paid link|affiliate/i.test(plain.note), false, 'a plain link must not describe itself as paid');

// The paid slot: the Awin click URL, the issued coupon, a commission disclosure.
assert.ok(AFFILIATE_URL, 'the tracking URL must be set for the paid placement to appear');
const tracked = new URL(AFFILIATE_URL);
assert.equal(tracked.protocol, 'https:', 'the tracking URL must be https');
assert.equal(tracked.hostname, 'pdf.wondershare.com', 'the tracking URL must land on Wondershare\'s own site');
assert.equal(tracked.pathname, '/store/windows-individuals.html', 'the tracking URL must point at the PDFelement store page');
assert.equal(tracked.searchParams.get('utm_source'), 'awin', 'the tracking URL must carry the Awin source');
assert.equal(tracked.searchParams.get('utm_medium'), 'affiliate', 'the tracking URL must be marked as affiliate traffic');
assert.ok(tracked.searchParams.get('utm_content'), 'the tracking URL must carry the Awin link id');
assert.equal(AFFILIATE_COUPON, 'SAFPDFSTUDIO', 'the coupon shown is the one Awin issued');
assert.match(AFFILIATE_COUPON_NOTE, /10% off/, 'the coupon line must state the discount');
assert.match(AFFILIATE_COUPON_NOTE, /18 March 2027/, 'the coupon line must state the expiry');
const paid = affiliateSlot(AFFILIATE_URL, AFFILIATE_COUPON);
assert.equal(paid.href, AFFILIATE_URL, 'the tracking URL must be used verbatim');
assert.match(paid.name, /PDFelement/, 'the paid link must name the product');
assert.equal(paid.coupon, 'SAFPDFSTUDIO', 'the paid slot must carry the coupon');
assert.match(paid.disclosure, /commission/i, 'the paid slot must disclose the commission');

// The tool slot: sponsored rel, new tab, coupon, disclosure, server component.
const toolSlot = readFileSync(new URL('../components/tool-sponsor-slot.tsx', import.meta.url), 'utf8');
assert.match(toolSlot, /affiliateSlot\(AFFILIATE_URL, AFFILIATE_COUPON\)/, 'the tool slot must read the paid config values');
assert.match(toolSlot, /if \(paid\)/, 'the tool slot must prefer the paid placement');
assert.match(toolSlot, /rel="sponsored noopener noreferrer"/, 'the paid link must be marked sponsored');
assert.match(toolSlot, /target="_blank"/, 'the paid link must open in a new tab');
assert.match(toolSlot, /data-sponsor-slot="affiliate"/, 'the paid link must identify its slot');
assert.match(toolSlot, /aria-label="Sponsored"/, 'the paid slot must label itself sponsored');
assert.match(toolSlot, /\{paid\.coupon &&/, 'the coupon renders only when a code is set');
assert.match(toolSlot, /\{paid\.disclosure\}/, 'the disclosure line comes from the slot model');
assert.match(toolSlot, /AFFILIATE_COUPON_NOTE/, 'the coupon line states the offer and its expiry');
assert.match(toolSlot, /productLink\(PRODUCT_URL\)/, 'the plain fallback must stay for an empty tracking URL');
assert.equal(/awin1|awinaffid|awinmid|wondershare\.com\/store/.test(toolSlot), false, 'the component must not hardcode the click URL');
assert.equal(/^'use client'/.test(toolSlot), false, 'the tool slot must stay a server component so empty means no chunk');
assert.equal(toolSlot.includes('sponsor-slots.css'), false, 'the tool slot must not pull the homepage sponsor CSS');

// The homepage keeps its own sold placement, untouched and still switched off for
// the affiliate row.
assert.match(config, /export const AFFILIATE_HOME_ROW = false;/, 'the homepage affiliate row ships switched off');
assert.equal(homeAffiliateSlot('https://example.invalid/tracking', 'SAVE20', false), null, 'the homepage row stays dark while its switch is off');
const sponsors = readFileSync(new URL('../components/sponsor-slots.tsx', import.meta.url), 'utf8');
assert.match(sponsors, /homeAffiliateSlot\(AFFILIATE_URL, AFFILIATE_COUPON, AFFILIATE_HOME_ROW\)/, 'the homepage row must read the config values');
assert.match(sponsors, /\{affiliate && <a className="sponsor-affiliate"/, 'the homepage row must be gated on a live slot');

// Placement: the approved tool pages and no other page.
const toolPage = readFileSync(new URL('../app/tools/[slug]/page.tsx', import.meta.url), 'utf8');
assert.match(toolPage, /AFFILIATE_TOOL_SLUGS\.includes\(t\.slug\)&&<ToolSponsorSlot\/>/, 'tool pages must gate the placement on the approved slugs');
const home = readFileSync(new URL('../components/home-explorer.tsx', import.meta.url), 'utf8');
assert.match(home, /<HomePromotion\/>/, 'the homepage must keep rendering the existing sponsor panel');
assert.equal(/<ToolSponsorSlot\/>/.test(home), false, 'the homepage uses the panel row, not a second slot');

console.log('PASS: the paid Wondershare placement (code ' + AFFILIATE_COUPON + ') renders on ' + AFFILIATE_TOOL_SLUGS.join(', ') + ' as a sponsored new-tab link with a commission disclosure, the homepage panel is unchanged, and an empty tracking URL still renders nothing.');
