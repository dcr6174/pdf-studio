import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {inspectQrPayload,inspectSummary} from '../lib/qr-inspect.ts';
import {qrChecker,qrCheckerGuides} from '../lib/qr-checker-info.ts';

const labels = value => inspectQrPayload(value).findings.map(finding => finding.label);
const level = (value, label) => inspectQrPayload(value).findings.find(finding => finding.label === label)?.level;

assert.equal(inspectQrPayload('https://pdf-studio.in/utilities/qr-generator').kind, 'web address');
assert.deepEqual(labels('https://pdf-studio.in/utilities/qr-generator'), [], 'a clean https address reports nothing');
assert.equal(inspectSummary(inspectQrPayload('https://pdf-studio.in/')), 'No problem found');

assert.ok(labels('https://user:secret@pdf-studio.in/x').includes('Sign-in details inside the link'));
assert.equal(level('https://user:secret@pdf-studio.in/x', 'Sign-in details inside the link'), 'problem');
assert.ok(labels('https://xn--pypal-4ve.com/login').includes('Punycode host name'));
assert.equal(level('https://xn--pypal-4ve.com/login', 'Punycode host name'), 'problem');
assert.ok(labels('https://pdf-studio.in/\u200bpath').includes('Invisible characters'));
assert.equal(level('https://pdf-studio.in/\u200bpath', 'Invisible characters'), 'problem');
assert.ok(labels('https://pdf-studio.in/\u0007path').includes('Control characters'));
assert.ok(labels('  https://pdf-studio.in  ').includes('Hidden padding'));
assert.equal(level('http://pdf-studio.in/', 'Not encrypted'), 'note');
assert.equal(level('http://192.168.1.1/admin', 'Raw numeric host'), 'note');
assert.ok(!labels('http://192.168.1.1/admin').includes('Deep subdomain'), 'a numeric host is not reported as a deep subdomain');
assert.equal(inspectQrPayload('example.com/path').kind, 'web address without a scheme');
assert.equal(level('example.com/path', 'No https:// at the start'), 'note');
assert.equal(inspectQrPayload('hello world').kind, 'text');
assert.deepEqual(labels('hello world'), [], 'plain text reports nothing');

assert.equal(inspectQrPayload('WIFI:T:WPA;S:Guest;P:password123;;').kind, 'Wi-Fi network');
assert.deepEqual(labels('WIFI:T:WPA;S:Guest;P:password123;;'), []);
assert.ok(labels('WIFI:T:WPA;S:Guest;;').includes('Password missing'));
assert.ok(labels('WIFI:T:NOPASS;S:Guest;P:secret;;').includes('Password on an open network'));
assert.ok(labels('WIFI:T:WEP;S:Guest;P:secret;;').includes('WEP is broken'));
assert.ok(labels('WIFI:T:WPA;S:' + 'x'.repeat(40) + ';P:password;;').includes('Network name too long'));

assert.equal(inspectQrPayload('BEGIN:VCARD\r\nVERSION:3.0\r\nFN:A B\r\nEND:VCARD\r\n').kind, 'contact card');
assert.deepEqual(labels('BEGIN:VCARD\r\nVERSION:3.0\r\nFN:A B\r\nEND:VCARD\r\n'), [], 'a complete card reports nothing, trailing newline included');
assert.ok(labels('BEGIN:VCARD\r\nVERSION:3.0\r\nFN:A B\r\n').includes('Incomplete contact card'));
assert.ok(labels('BEGIN:VCARD\r\nFN:A B\r\nEND:VCARD\r\n').includes('No vCard version'));
assert.ok(labels('mailto:not-an-address').includes('Address does not parse'));
assert.ok(labels('https://pdf-studio.in/' + 'a'.repeat(3000)).includes('Too long for a QR code'));

assert.equal(qrChecker.slug, 'qr-code-checker');
assert.equal(qrChecker.category, 'Files');
assert.equal(qrCheckerGuides.length, 2, 'the checker ships two guides');
assert.equal(new Set(qrCheckerGuides.map(guide => guide.slug)).size, qrCheckerGuides.length);
for (const guide of qrCheckerGuides) {
  assert.ok(guide.title && guide.intro && guide.check && guide.steps.length >= 3, 'guide ' + guide.slug + ' is incomplete');
}
const guideRoute = await readFile('app/utilities/qr-guides/[slug]/page.tsx', 'utf8');
assert.match(guideRoute, /qrCheckerGuides/, 'the QR guide route must serve the checker guides');
assert.match(await readFile('scripts/generate-site-assets.mjs', 'utf8'), /qrCheckerGuides/, 'the sitemap must list the checker guides');
const page = await readFile('app/utilities/qr-code-checker/page.tsx', 'utf8');
assert.match(page, /QrCheckerWorkspace/, 'the checker page must render its workspace');
assert.match(await readFile('lib/utility-groups.ts', 'utf8'), /'qr-code-checker': \[\]/, 'the checker needs a utility page registration');
assert.match(await readFile('lib/utility-catalog.ts', 'utf8'), /qrChecker/, 'site search must list the checker');
assert.match(await readFile('components/qr-generator-workspace.tsx', 'utf8'), /\/utilities\/qr-code-checker/, 'the generator must link to the checker');
assert.match(await readFile('components/qr-scan-workspace.tsx', 'utf8'), /\/utilities\/qr-code-checker/, 'the scanner must link to the checker');

console.log('PASS: QR payload inspection (addresses, punycode, userinfo, invisible characters, Wi-Fi, vCards, capacity), ' + qrCheckerGuides.length + ' guides routed, and the checker linked from the generator and the scanner.');
