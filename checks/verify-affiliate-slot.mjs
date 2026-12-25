// The placement is a paid sponsor panel: Awin's click URL for Wondershare
// PDFelement, the reader coupon Awin issued, a sponsored rel, a Sponsored label
// and a commission disclosure. It sits under the SpeakFlew panel on the homepage
// and under the tool on the three approved tool pages, and it is styled as a
// sibling of the SpeakFlew card. This asserts that shape, that it stays off the
// pages it does not belong on, that an empty tracking URL turns it off, and that
// the homepage's SpeakFlew panel is untouched.
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {affiliateSlot} from '../lib/affiliate.ts';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

// Read the shipped config as text: advertising.ts imports the image-tool list,
// which Node cannot resolve without the bundler.
const config = read('lib/advertising.ts');
const readValue = (name) => (config.match(new RegExp('export const ' + name + " = '([^']*)'")) || [])[1];
const AFFILIATE_URL = readValue('AFFILIATE_URL');
const AFFILIATE_COUPON = readValue('AFFILIATE_COUPON');
const AFFILIATE_COUPON_NOTE = readValue('AFFILIATE_COUPON_NOTE');
const AFFILIATE_TOOL_SLUGS = (config.match(/AFFILIATE_TOOL_SLUGS: string\[\] = \[([^\]]*)\]/) || [])[1]
  .split(',')
  .map((id) => id.trim().replace(/^'|'$/g, ''))
  .filter(Boolean);
assert.deepEqual(AFFILIATE_TOOL_SLUGS, ['merge-pdf', 'compress-pdf', 'add-text-and-images'], 'the placement belongs on the merge, compress and edit pages only');

// Empty URL: no panel at all, which is what makes the config the switch.
assert.equal(affiliateSlot('', ''), null, 'an empty tracking URL must produce no panel');
assert.equal(affiliateSlot('   ', 'SAFPDFSTUDIO'), null, 'a whitespace-only tracking URL must produce no panel');

// The panel: the Awin click URL, the issued coupon, a commission disclosure.
assert.ok(AFFILIATE_URL, 'the tracking URL must be set for the panel to appear');
const tracked = new URL(AFFILIATE_URL);
assert.equal(tracked.protocol, 'https:', 'the tracking URL must be https');
assert.equal(tracked.hostname, 'www.awin1.com', 'the tracking URL must be Awin\'s click-through');
assert.equal(tracked.pathname, '/cread.php', 'the tracking URL must be the Awin click-through script');
assert.equal(tracked.searchParams.get('awinmid'), '88453', 'the click-through must name the Wondershare merchant');
assert.equal(tracked.searchParams.get('awinaffid'), '3189931', 'the click-through must name our publisher account');
const destination = new URL(tracked.searchParams.get('ued') || '');
assert.equal(destination.protocol, 'https:', 'the wrapped destination must be https');
assert.equal(destination.hostname, 'pdf.wondershare.com', 'the wrapped destination must be the PDFelement store page');
assert.equal(destination.pathname, '/store/windows-individuals.html', 'the wrapped destination must be the store page path');
assert.equal(destination.searchParams.get('utm_campaign'), 'PDFStudio_sale', 'the wrapped destination must keep its campaign parameters');
assert.ok(destination.searchParams.get('utm_content'), 'the wrapped destination must keep its link id');
assert.equal(AFFILIATE_COUPON, 'SAFPDFSTUDIO', 'the coupon shown is the one Awin issued');
assert.match(AFFILIATE_COUPON_NOTE, /10% off/, 'the coupon line must state the discount');
assert.match(AFFILIATE_COUPON_NOTE, /18 March 2027/, 'the coupon line must state the expiry');
const paid = affiliateSlot(AFFILIATE_URL, AFFILIATE_COUPON);
assert.equal(paid.href, AFFILIATE_URL, 'the tracking URL must be used verbatim');
assert.match(paid.name, /PDFelement/, 'the panel must name the product');
assert.equal(paid.coupon, 'SAFPDFSTUDIO', 'the panel must carry the coupon');
assert.match(paid.disclosure, /commission/i, 'the panel must disclose the commission');

// The panel component: sponsored rel, new tab, logo, button, coupon, disclosure.
const panel = read('components/tool-sponsor-panel.tsx');
assert.match(panel, /affiliateSlot\(AFFILIATE_URL, AFFILIATE_COUPON\)/, 'the panel must read the config values');
assert.match(panel, /if \(!paid\) return null;/, 'the panel must render nothing without a tracking URL');
assert.match(panel, /rel="sponsored noopener noreferrer"/, 'the link must be marked sponsored');
assert.match(panel, /target="_blank"/, 'the link must open in a new tab');
assert.match(panel, /data-sponsor-slot="affiliate"/, 'the link must identify its slot');
assert.match(panel, /aria-label="Sponsored"/, 'the panel must label itself sponsored');
assert.match(panel, /sponsor-stripe sponsor-stripe--wondershare/, 'the panel must render the shared sponsor stripe');
assert.match(panel, /\/brand\/wondershare-mark-v1\.svg/, 'the stripe must show Wondershare\'s own mark');
assert.match(panel, /sponsor-stripe-arrow/, 'the stripe must carry the arrow');
assert.match(panel, /sponsor-stripe-copy/, 'the tagline and the coupon sit in one trailing block');
assert.match(panel, /paid\.coupon/, 'the stripe shows the coupon beside the link, because the code only works with the tracked link');
assert.equal(/wondershare-coupon|AFFILIATE_COUPON_NOTE|paid\.disclosure|sponsor-stripe-line|sponsor-stripe-label/.test(panel), false, 'the stripe carries no separate coupon chip, expiry line, label or commission sentence');
assert.match(panel, /import '\.\/sponsor-panel\.css'/, 'the panel must ship its own stylesheet');
assert.equal(/^'use client'/.test(panel), false, 'the panel must stay a server component');
assert.equal(/awin1|awinaffid|awinmid|wondershare\.com\/store/.test(panel), false, 'the component must not hardcode the click URL');
assert.equal(existsSync(new URL('../public/brand/pdfelement-mark-v1.svg', import.meta.url)), true, 'the logo asset must exist');

// The stylesheet mirrors the SpeakFlew card, including its phone grid.
const css = read('components/sponsor-panel.css');
assert.match(css, /\.sponsor-stripe \{/, 'both sponsors must share one stripe class');
assert.match(css, /min-height:58px/, 'the stripes must share one desktop height in the 55 to 65px range');
assert.match(css, /display:flex;align-items:center/, 'the stripe must be a single row');
assert.match(css, /\.sponsor-stripe--speakflew/, 'the SpeakFlew stripe must be tinted');
assert.equal(/\.sponsor-stripe-(label|line|cta)/.test(css), false, 'the stripe stylesheet has no label, copy line or button');
assert.match(css, /\.sponsor-stripe-art \{[^}]*height:40px/, 'the illustration is a 40px cut-out');
assert.match(css, /speakflew-banner-v1\.webp/, 'the illustration uses the existing SpeakFlew art');
assert.match(css, /\.sponsor-stripe--wondershare/, 'the Wondershare stripe must be tinted');
assert.match(css, /\.home-promotion \.tool-sponsor-panel/, 'the homepage copy must drop the tool-page width cap');

// Placement: under the tool on the three approved pages, under SpeakFlew on the homepage.
const toolPage = read('app/tools/[slug]/page.tsx');
assert.match(toolPage, /AFFILIATE_TOOL_SLUGS\.includes\(t\.slug\)&&<ToolSponsorPanel\/>/, 'tool pages must gate the panel on the approved slugs');
const home = read('components/home-explorer.tsx');
assert.match(home, /<HomePromotion\/>/, 'the homepage must keep rendering the sponsor panel');
assert.equal(/<ToolSponsorPanel\/>/.test(home), false, 'the homepage places the panel inside HomePromotion, not directly');
const sponsors = read('components/sponsor-slots.tsx');
assert.match(sponsors, /<ToolSponsorPanel\/>\s*\n\s*\{affiliate && <a className="sponsor-affiliate"/, 'the Wondershare panel must sit directly under the SpeakFlew card');
assert.match(sponsors, /sponsor-stripe sponsor-stripe--speakflew/, 'the SpeakFlew block must be the same stripe as the Wondershare one');
assert.match(sponsors, /sponsor-stripe-tag/, 'the SpeakFlew stripe keeps its tagline');
assert.match(sponsors, /sponsor-stripe-art/, 'the SpeakFlew stripe keeps its illustration');
assert.match(sponsors, /sponsor-stripe-tail/, 'the SpeakFlew line and illustration share one trailing block');
assert.match(panel, /sponsor-stripe-tag/, 'the Wondershare stripe carries its tagline');
assert.equal(/sponsor-stripe-art/.test(panel), false, 'the Wondershare stripe carries no illustration');
assert.match(panel, /wondershare-mark-v1\.svg/, 'the Wondershare stripe shows Wondershare\'s own mark');
assert.equal(existsSync(new URL('../public/brand/wondershare-mark-v1.svg', import.meta.url)), true, 'the Wondershare mark asset must exist');
assert.match(sponsors, /Reach 300K\+ PDF Studio users\./, 'the sponsor invite wording must not change');
assert.match(sponsors, /homeAffiliateSlot\(AFFILIATE_URL, AFFILIATE_COUPON, AFFILIATE_HOME_ROW\)/, 'the old homepage affiliate row still reads the config values');
assert.match(config, /export const AFFILIATE_HOME_ROW = false;/, 'the old homepage affiliate row ships switched off');

// No commission sentence anywhere: not on the stripe, not in the footer, not in the policy.
const commission = /earn a commission|affiliate links/i;
assert.equal(commission.test(panel), false, 'the panel carries no commission sentence');
assert.equal(commission.test(read('components/site-header.tsx')), false, 'the footer carries no commission sentence');
assert.equal(commission.test(read('app/privacy/page.tsx')), false, 'the privacy page carries no commission sentence');

console.log('PASS: SpeakFlew and the paid Wondershare stripe share one stripe shape on the homepage, the Wondershare stripe also renders on ' + AFFILIATE_TOOL_SLUGS.join(', ') + ', both are marked Sponsored, and an empty tracking URL turns the paid one off.');
