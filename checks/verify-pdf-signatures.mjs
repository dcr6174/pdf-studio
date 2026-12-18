// A signature checker is only worth shipping if it can be seen to say "changed"
// on a file that was changed. These fixtures are real CMS-signed PDFs made with
// openssl (scripts/make-pdf-signature-fixtures.py), including one byte flipped
// after signing and one with bytes appended after the signed range.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifyPdfSignatures} from '../lib/pdf-signature/verify.ts';

const fixture = (name) => new Uint8Array(readFileSync(new URL('./fixtures/pdf-signature/' + name, import.meta.url)));

const signed = await verifyPdfSignatures(fixture('signed.pdf'));
assert.equal(signed.verdict, 'valid', 'a correctly signed file must verify');
assert.equal(signed.signatures.length, 1);
assert.equal(signed.signatures[0].signatureValid, true);
assert.equal(signed.signatures[0].documentMatches, true);
assert.equal(signed.signatures[0].coversWholeFile, true);
assert.match(signed.signatures[0].signerName, /Chandu Test Signer/, 'the signer name must be read from the certificate');
assert.equal(signed.signatures[0].selfSigned, true, 'a self-signed certificate must be reported as self-signed');
assert.equal(signed.signatures[0].digestAlgorithm, 'sha256');

const tampered = await verifyPdfSignatures(fixture('tampered.pdf'));
assert.equal(tampered.verdict, 'changed', 'one flipped byte inside the signed range must be caught');
assert.equal(tampered.signatures[0].documentMatches, false);

const appended = await verifyPdfSignatures(fixture('appended.pdf'));
assert.equal(appended.verdict, 'appended', 'bytes added after the signed range must be reported');
assert.equal(appended.signatures[0].coversWholeFile, false);
assert.ok(appended.signatures[0].bytesAfterSignature > 0);

const unsigned = await verifyPdfSignatures(fixture('unsigned.pdf'));
assert.equal(unsigned.verdict, 'unsigned', 'a PDF with no signature must say so rather than pass');

const unsupported = await verifyPdfSignatures(fixture('unsupported-format.pdf'));
assert.equal(unsupported.verdict, 'invalid', 'a signature format this checker cannot read must not pass');
assert.match(unsupported.signatures[0].problems.join(' '), /does not read/, 'the unsupported format must be named, not guessed at');

const garbage = await verifyPdfSignatures(new Uint8Array([1, 2, 3, 4]));
assert.equal(garbage.verdict, 'unsigned');

console.log('PASS: PDF signature verdicts are correct on real CMS-signed fixtures (valid, one byte changed, bytes appended, unsigned, an unread signature format), and the signer name and self-signed flag come from the certificate.');
