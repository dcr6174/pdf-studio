import {digest, findCertificate, parseCms, signingTime, verifySignature, type SignerInfo} from './cms.ts';
import {certExpiry, formatName, sameBytes, type Certificate} from './x509.ts';

export type Verdict = 'unsigned' | 'valid' | 'appended' | 'changed' | 'invalid' | 'unreadable';

export type SignatureReport = {
  fieldName: string;
  subFilter: string;
  coversWholeFile: boolean;
  bytesAfterSignature: number;
  /** Bytes between the two signed ranges that are not the signature placeholder. */
  uncoveredInside: number;
  digestAlgorithm: string;
  signatureValid: boolean;
  documentMatches: boolean | null;
  signingTime: string;
  signerName: string;
  issuerName: string;
  notBefore: string;
  notAfter: string;
  certificateState: 'valid' | 'expired' | 'not-yet' | 'unknown';
  selfSigned: boolean;
  problems: string[];
};

export type PdfSignatureReport = {
  verdict: Verdict;
  signatures: SignatureReport[];
  note: string;
};

/** Formats this checker reads: both carry a CMS SignedData block over the byte range. */
const SUPPORTED_SUBFILTERS = new Set(['adbe.pkcs7.detached', 'ETSI.CAdES.detached', 'adbe.pkcs7.sha1', '']);

const TEXT = new TextEncoder();
const LOWER = {slashByteRange: TEXT.encode('/ByteRange'), slashContents: TEXT.encode('/Contents'), slashTypeSig: TEXT.encode('/Type/Sig'), slashTypeSigSpaced: TEXT.encode('/Type /Sig'), slashSubFilter: TEXT.encode('/SubFilter'), slashT: TEXT.encode('/T')};

function indexOfBytes(haystack: Uint8Array, needle: Uint8Array, from = 0) {
  outer: for (let i = from; i + needle.length <= haystack.length; i++) {
    for (let j = 0; j < needle.length; j++) if (haystack[i + j] !== needle[j]) continue outer;
    return i;
  }
  return -1;
}

const MAX_ARRAY_SCAN = 512;
const MAX_CONTENTS_HEX = 2 * 1024 * 1024;
const MAX_SIGNATURES = 20;

function readArray(bytes: Uint8Array, at: number) {
  let p = at;
  const limit = Math.min(bytes.length, at + MAX_ARRAY_SCAN);
  while (p < limit && bytes[p] !== 0x5b) p++; // '['
  if (p >= limit) return null;
  const numbers: number[] = [];
  let current = '';
  for (p++; p < bytes.length; p++) {
    const c = bytes[p];
    if (c >= 0x30 && c <= 0x39) current += String.fromCharCode(c);
    else if (c === 0x5d) {
      if (current) numbers.push(Number(current));
      return numbers.length === 4 ? numbers : null;
    } else if (c === 0x20 || c === 0x0a || c === 0x0d || c === 0x09) {
      if (current) numbers.push(Number(current));
      current = '';
    } else if (c === 0x2d || c === 0x2b) {
      return null;
    } else {
      return null;
    }
  }
  return null;
}

function readHexContents(bytes: Uint8Array, at: number) {
  let p = at;
  const limit = Math.min(bytes.length, at + 64);
  while (p < limit && bytes[p] !== 0x3c) p++; // '<'
  if (p >= limit) return null;
  const start = p + 1;
  let end = start;
  const hexLimit = Math.min(bytes.length, start + MAX_CONTENTS_HEX);
  while (end < hexLimit && bytes[end] !== 0x3e) end++;
  if (end >= hexLimit) return null;
  const hex = new TextDecoder('latin1').decode(bytes.subarray(start, end)).replace(/\s+/g, '');
  if (!/^[0-9a-fA-F]*$/.test(hex) || hex.length < 64) return null;
  const trimmed = hex.replace(/(00)+$/, '');
  const clean = trimmed.length % 2 ? trimmed.slice(0, -1) : trimmed;
  const out = new Uint8Array(clean.length / 2);
  const span = {start: p, end: end + 1};
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.substr(i * 2, 2), 16);
  return {bytes: out, span};
}

function nearest(bytes: Uint8Array, needle: Uint8Array, at: number, window = 8192) {
  let best = -1;
  let bestDistance = Infinity;
  for (let from = Math.max(0, at - window); ; ) {
    const found = indexOfBytes(bytes, needle, from);
    if (found < 0 || found > at + window) break;
    const distance = Math.abs(found - at);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = found;
    }
    from = found + 1;
  }
  return best;
}

function readNameToken(bytes: Uint8Array, at: number, key: string) {
  let p = at;
  const needle = TEXT.encode(key);
  if (indexOfBytes(bytes, needle, at) !== at) return '';
  p = at + needle.length;
  while (p < bytes.length && (bytes[p] === 0x20 || bytes[p] === 0x0a || bytes[p] === 0x0d || bytes[p] === 0x09)) p++;
  if (bytes[p] === 0x2f) {
    let s = '';
    for (p++; p < bytes.length; p++) {
      const c = bytes[p];
      if (c <= 0x20 || c === 0x2f || c === 0x3e || c === 0x5b || c === 0x5d || c === 0x3c || c === 0x28) break;
      s += String.fromCharCode(c);
    }
    return s;
  }
  if (bytes[p] === 0x28) {
    let s = '';
    for (p++; p < bytes.length && bytes[p] !== 0x29; p++) s += String.fromCharCode(bytes[p]);
    return s;
  }
  return '';
}

type RawSignature = {byteRange: number[]; contents: Uint8Array; contentsSpan: {start: number; end: number}; subFilter: string; fieldName: string};

export function readSignatures(bytes: Uint8Array): RawSignature[] {
  const found: RawSignature[] = [];
  const seen = new Set<number>();
  let from = 0;
  for (;;) {
    const at = indexOfBytes(bytes, LOWER.slashByteRange, from);
    if (at < 0) break;
    from = at + 1;
    const range = readArray(bytes, at);
    if (!range) continue;
    const [zero, first, second, third] = range;
    if (zero !== 0 || second < first || third < 1) continue;
    if (second + third > bytes.length || first > bytes.length) continue;
    const contentsAt = nearest(bytes, LOWER.slashContents, at);
    if (contentsAt < 0) continue;
    const read = readHexContents(bytes, contentsAt);
    if (!read || !read.bytes.length) continue;
    const contents = read.bytes;
    if (seen.has(contentsAt)) continue;
    seen.add(contentsAt);
    const typeAt = nearest(bytes, LOWER.slashTypeSig, at) >= 0 ? nearest(bytes, LOWER.slashTypeSig, at) : nearest(bytes, LOWER.slashTypeSigSpaced, at);
    if (typeAt < 0 && contents.length < 128) continue;
    const subAt = nearest(bytes, LOWER.slashSubFilter, at);
    const subFilter = subAt >= 0 ? readNameToken(bytes, subAt, '/SubFilter') : '';
    const nameAt = nearest(bytes, LOWER.slashT, at);
    const fieldName = nameAt >= 0 ? readNameToken(bytes, nameAt, '/T') : '';
    found.push({byteRange: range, contents, contentsSpan: read.span, subFilter, fieldName});
    if (found.length >= MAX_SIGNATURES) break;
  }
  return found;
}

function coveredDigest(bytes: Uint8Array, range: number[], algorithm: string) {
  const [zero, first, second, third] = range;
  const part = new Uint8Array(first + third);
  part.set(bytes.subarray(zero, zero + first), 0);
  part.set(bytes.subarray(second, second + third), first);
  return digest(algorithm, part);
}

export async function verifyPdfSignatures(bytes: Uint8Array, at = new Date()): Promise<PdfSignatureReport> {
  let raw: RawSignature[];
  try {
    raw = readSignatures(bytes);
  } catch {
    return {verdict: 'unreadable', signatures: [], note: 'This file could not be read as a PDF.'};
  }
  if (!raw.length) {
    return {
      verdict: 'unsigned',
      signatures: [],
      note: 'No signature was found in this PDF. Anyone can still change the file.',
    };
  }
  const signatures: SignatureReport[] = [];
  for (const item of raw) {
    const [, , second, third] = item.byteRange;
    const coversWholeFile = second + third === bytes.length;
    const bytesAfterSignature = Math.max(0, bytes.length - (second + third));
    const hole = Math.max(0, second - item.contentsSpan.start);
    const uncoveredInside = Math.max(0, hole - (item.contentsSpan.end - item.contentsSpan.start));
    const report: SignatureReport = {
      fieldName: item.fieldName || 'Signature',
      subFilter: item.subFilter || 'unknown',
      coversWholeFile,
      bytesAfterSignature,
      uncoveredInside,
      digestAlgorithm: '',
      signatureValid: false,
      documentMatches: null,
      signingTime: '',
      signerName: '',
      issuerName: '',
      notBefore: '',
      notAfter: '',
      certificateState: 'unknown',
      selfSigned: false,
      problems: [],
    };
    try {
      if (item.subFilter && !SUPPORTED_SUBFILTERS.has(item.subFilter)) {
        report.problems.push(`This signature uses the ${item.subFilter} format, which this checker does not read.`);
        signatures.push(report);
        continue;
      }
      const cms = parseCms(item.contents);
      const signer: SignerInfo | undefined = cms.signers[0];
      if (!signer) {
        report.problems.push('The signature block lists no signer.');
        signatures.push(report);
        continue;
      }
      report.digestAlgorithm = signer.digestAlgorithm || cms.digestAlgorithm;
      const contentDigest = await coveredDigest(bytes, item.byteRange, report.digestAlgorithm);
      const cert: Certificate | null = findCertificate(cms, signer);
      if (!cert) {
        report.problems.push('The signer certificate is missing from the file.');
        signatures.push(report);
        continue;
      }
      report.signerName = formatName(cert.subject);
      report.issuerName = formatName(cert.issuer);
      report.notBefore = cert.notBefore;
      report.notAfter = cert.notAfter;
      report.certificateState = certExpiry(cert, at);
      report.selfSigned = cert.issuerDer.length > 0 && sameBytes(cert.issuerDer, cert.subjectDer);
      if (signer.signedAttributes) report.signingTime = signingTime(signer.signedAttributes);
      const result = await verifySignature(signer, cert, contentDigest);
      report.signatureValid = result.ok;
      report.documentMatches = result.digestMatches;
      if (!result.ok) report.problems.push('The signature does not verify against the signer certificate.');
      if (result.digestMatches === false) report.problems.push('The document no longer matches the signed digest, so it was changed after signing.');
      if (uncoveredInside > 0) report.problems.push(`${uncoveredInside} byte${uncoveredInside === 1 ? '' : 's'} inside the file are not covered by the signature.`);
      if (!coversWholeFile && bytesAfterSignature > 0) report.problems.push(`${bytesAfterSignature} byte${bytesAfterSignature === 1 ? '' : 's'} were added after the signed range.`);
      if (report.certificateState === 'expired') report.problems.push('The signing certificate has expired.');
      if (report.certificateState === 'not-yet') report.problems.push('The signing certificate was not valid yet at this date.');
    } catch (error) {
      report.problems.push(error instanceof Error ? error.message : 'The signature block could not be read.');
    }
    signatures.push(report);
  }
  const anyValid = signatures.some((s) => s.signatureValid && s.documentMatches !== false);
  const anyChanged = signatures.some((s) => s.signatureValid && s.documentMatches === false);
  const appended = signatures.some((s) => s.signatureValid && s.documentMatches !== false && !s.coversWholeFile);
  let verdict: Verdict;
  if (anyChanged) verdict = 'changed';
  else if (!anyValid) verdict = 'invalid';
  else if (appended) verdict = 'appended';
  else verdict = 'valid';
  return {verdict, signatures, note: noteFor(verdict, signatures)};
}

function noteFor(verdict: Verdict, signatures: SignatureReport[]) {
  switch (verdict) {
    case 'valid':
      return 'The signature covers the whole file and the file still matches what was signed.';
    case 'appended':
      return 'The signature is valid for the pages it covers, but bytes were added to the file after signing. Check what was added before you trust the whole document.';
    case 'changed':
      return 'The file was changed after it was signed. The signature no longer matches the document.';
    case 'invalid':
      return 'A signature is present but it does not verify. Treat the file as unsigned.';
    default:
      return signatures.length ? 'The signature could not be read.' : 'No signature was found.';
  }
}
