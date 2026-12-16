import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {CAPTION_BAND,captionFit,escapeXml,barcodePairSvg} from '../lib/barcode-pair.ts';
import {HEIGHT,MODULES,formats,makeBarcode} from '../lib/linear-barcode.ts';
import {barcodePair,barcodePairGuides} from '../lib/barcode-pair-info.ts';

const svg = barcodePairSvg('ean13', '400638133393', 'Shelf label', 60);
assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
assert.match(svg, new RegExp('width="60\\.00mm"'), 'the printed width is the width asked for');
assert.match(svg, new RegExp('height="' + ((60 * (HEIGHT + CAPTION_BAND)) / MODULES).toFixed(2) + 'mm"'), 'the height keeps the bars in proportion');
assert.match(svg, /<text[^>]*>Shelf label<\/text>/, 'the caption is drawn under the bars');
assert.match(svg, /viewBox="0 0 113 99"/, 'the caption band adds height to the viewBox');
assert.equal(svg.includes('<script'), false);

const bare = barcodePairSvg('upca', '036000291452', '');
assert.equal(bare.includes('font-family="system-ui'), false, 'an empty caption adds no text and no band');
assert.match(bare, /viewBox="0 0 113 81"/);

const risky = barcodePairSvg('ean13', '400638133393', 'A & B <tag> "quoted"', 60);
assert.match(risky, /A &amp; B &lt;tag&gt; &quot;quoted&quot;/, 'caption characters are escaped');
assert.equal(risky.includes('<tag>'), false, 'a caption cannot inject markup');
assert.equal(escapeXml(`&<>"'`), '&amp;&lt;&gt;&quot;&apos;');

assert.throws(() => barcodePairSvg('ean13', '4006381333939', 'x'), /check digit should be/, 'a wrong check digit is refused');
const completed = makeBarcode('ean13', '400638133393');
assert.equal(completed.autoCompleted, true, 'the check digit is calculated when it is left off');
assert.throws(() => barcodePairSvg('ean13', '12', 'x'), /12 or 13 digits/);
assert.equal(barcodePairSvg('ean13', '400638133393', 'x', 10).includes('width="30.00mm"'), true, 'width is clamped to a scannable minimum');
assert.equal(barcodePairSvg('ean13', '400638133393', 'x', 400).includes('width="200.00mm"'), true, 'width is clamped to a sane maximum');
assert.equal(barcodePairSvg('ean13', '400638133393', 'x'.repeat(80), 60).includes('x'.repeat(61)), false, 'the caption is capped at 60 characters');
assert.deepEqual(captionFit('Shelf label'), {text: 'Shelf label', fontSize: 11}, 'a short caption keeps the base size');
const long = captionFit('Amber glass bottle 250 ml');
assert.ok(long.fontSize < 11 && long.fontSize >= 6, 'a long caption shrinks the type instead of running off the artwork');
assert.equal(long.text, 'Amber glass bottle 250 ml', 'a long caption that still fits after shrinking is kept whole');
const huge = captionFit('x'.repeat(60));
assert.equal(huge.fontSize, 6, 'the type never goes below the readable floor');
assert.ok(huge.text.endsWith('\u2026') && huge.text.length < 60, 'what will not fit at the floor is shortened with an ellipsis');
assert.deepEqual(captionFit('   '), {text: '', fontSize: 0}, 'a blank caption lays out nothing');
const fittedSvg = barcodePairSvg('ean13', '5901234123457', 'Amber glass bottle 250 ml', 60);
assert.match(fittedSvg, /font-size="7\.78"/, 'the artwork uses the fitted size, which is the bug the live screenshot caught');

assert.equal(barcodePair.slug, 'barcode-with-text');
assert.equal(formats[barcodePairGuides.length ? 'ean13' : 'ean13'].name, 'EAN-13');
assert.equal(barcodePairGuides.length, 3);
for (const guide of barcodePairGuides) assert.ok(guide.title && guide.intro && guide.check && guide.steps.length >= 3, 'guide ' + guide.slug + ' is incomplete');
assert.match(await readFile('app/utilities/barcode-with-text/page.tsx', 'utf8'), /BarcodePairWorkspace/);
assert.match(await readFile('app/utilities/qr-guides/[slug]/page.tsx', 'utf8'), /barcodePairGuides/, 'the guide route must serve the barcode pair guides');
assert.match(await readFile('lib/utility-groups.ts', 'utf8'), /'barcode-with-text': \[\]/, 'the tool needs a utility page registration');
assert.match(await readFile('lib/utility-catalog.ts', 'utf8'), /barcodePair/, 'site search must list the tool');
assert.match(await readFile('lib/utility-examples.ts', 'utf8'), /barcode-with-text/, 'the sitemap must map the guides to their page');
assert.match(await readFile('scripts/generate-site-assets.mjs', 'utf8'), /barcodePair/, 'the sitemap must list the tool');
assert.match(await readFile('components/linear-barcode-workspace.tsx', 'utf8'), /\/utilities\/barcode-with-text/, 'the barcode generator must link to it');

console.log('PASS: barcode plus caption artwork (width, proportional height, caption band, escaping, clamping), the check-digit rules it inherits, and every registration and link.');
