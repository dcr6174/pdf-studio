// The tool placement is a plain product link now: on the maker's own site, with no
// tracking parameters, no publisher id and no commission. This asserts that shape,
// that it stays off the pages it does not belong on, and that the homepage's own
// sold placement is untouched.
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
const AFFILIATE_TOOL_SLUGS = (config.match(/AFFILIATE_TOOL_SLUGS: string\[\] = \[([^\]]*)\]/) || [])[1]
  .split(',')
  .map((id) => id.trim().replace(/^'|'$/g, ''))
  .filter(Boolean);
assert.deepEqual(AFFILIATE_TOOL_SLUGS, ['merge-pdf', 'compress-pdf', 'add-text-and-images'], 'the placement belongs on the merge, compress and edit pages only');

// The link goes to the product on the maker's own site and nowhere else.
assert.ok(PRODUCT_URL, 'the product URL must be set for the placement to appear');
const parsed = new URL(PRODUCT_URL);
assert.equal(parsed.protocol, 'https:', 'the product URL must be https');
assert.equal(parsed.hostname, 'pdf.wondershare.com', 'the product URL must be Wondershare\'s own site');
assert.equal(parsed.pathname, '/', 'the product URL must be the site root');
assert.equal(parsed.search, '', 'the product URL must carry no tracking parameters');
assert.equal(parsed.hash, '', 'the product URL must carry no fragment');
assert.equal(/awin|awinaffid|awinmid|ued=/i.test(PRODUCT_URL), false, 'the product URL must not be an affiliate click URL');

// Empty URL: no placement at all, which is what makes the component render nothing.
assert.equal(productLink(''), null, 'an empty URL must produce no link');
assert.equal(productLink('   '), null, 'a whitespace-only URL must produce no link');
const link = productLink(' https://pdf.wondershare.com/ ');
assert.equal(link.href, 'https://pdf.wondershare.com/', 'the URL must be used verbatim, trimmed');
assert.match(link.name, /PDFelement/, 'the link must name the product');
assert.equal(/commission|paid link|affiliate/i.test(link.note), false, 'a plain link must not describe itself as paid');

// The tool slot: plain rel, no sponsored marker, no disclosure line, no affiliate copy.
const toolSlot = readFileSync(new URL('../components/tool-sponsor-slot.tsx', import.meta.url), 'utf8');
assert.match(toolSlot, /productLink\(PRODUCT_URL\)/, 'the tool slot must read the config value');
assert.match(toolSlot, /if \(!link\) return null;/, 'the tool slot must render nothing without a link');
assert.match(toolSlot, /rel="noopener noreferrer"/, 'the tool link must be a plain external link');
assert.equal(/rel="sponsored/.test(toolSlot), false, 'the tool link is not a sponsored placement');
assert.equal(/Paid link|earns a commission|commission/i.test(toolSlot), false, 'the tool slot must carry no commission wording');
assert.equal(/aria-label="Sponsored"/.test(toolSlot), false, 'the tool slot must not label itself sponsored');
assert.equal(/awin1|awinaffid|awinmid/.test(toolSlot), false, 'the tool slot must not reference Awin');
assert.equal(/^'use client'/.test(toolSlot), false, 'the tool slot must stay a server component so empty means no chunk');
assert.equal(toolSlot.includes('sponsor-slots.css'), false, 'the tool slot must not pull the homepage sponsor CSS');

// The homepage keeps its own sold placement, untouched and still switched off for
// the old affiliate row.
assert.equal(AFFILIATE_URL, '', 'the old affiliate URL stays empty; nothing earns a commission');
assert.equal(AFFILIATE_COUPON, '', 'no coupon code is advertised on the plain link');
assert.match(config, /export const AFFILIATE_HOME_ROW = false;/, 'the homepage affiliate row ships switched off');
assert.equal(homeAffiliateSlot('https://example.invalid/tracking', 'SAVE20', false), null, 'the homepage row stays dark while its switch is off');
assert.match(affiliateSlot('https://example.invalid/tracking', 'SAVE20').disclosure, /commission/i, 'the old paid row still discloses a commission if anyone switches it on');
const sponsors = readFileSync(new URL('../components/sponsor-slots.tsx', import.meta.url), 'utf8');
assert.match(sponsors, /homeAffiliateSlot\(AFFILIATE_URL, AFFILIATE_COUPON, AFFILIATE_HOME_ROW\)/, 'the homepage row must read the config values');
assert.match(sponsors, /\{affiliate && <a className="sponsor-affiliate"/, 'the homepage row must be gated on a live slot');

// Placement: the approved tool pages and no other page.
const toolPage = readFileSync(new URL('../app/tools/[slug]/page.tsx', import.meta.url), 'utf8');
assert.match(toolPage, /AFFILIATE_TOOL_SLUGS\.includes\(t\.slug\)&&<ToolSponsorSlot\/>/, 'tool pages must gate the placement on the approved slugs');
const home = readFileSync(new URL('../components/home-explorer.tsx', import.meta.url), 'utf8');
assert.match(home, /<HomePromotion\/>/, 'the homepage must keep rendering the existing sponsor panel');
assert.equal(/<ToolSponsorSlot\/>/.test(home), false, 'the homepage uses the panel row, not a second slot');

console.log('PASS: the tool placement is a plain link to ' + PRODUCT_URL + ' on ' + AFFILIATE_TOOL_SLUGS.join(', ') + ' with no tracking parameters and no commission wording, and the homepage panel is unchanged.');
