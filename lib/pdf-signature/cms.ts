import {children, integer, oid, oidName, raw, readTlv, time, value, type Tlv} from './der.ts';
import {parseCertificate, sameBytes, type Certificate} from './x509.ts';

/** The CMS (PKCS#7) structure a PDF signature carries: the signer entry, which digest,
 * the signed attributes, and the signature itself. */
export type SignerInfo = {
  digestAlgorithm: string;
  signatureAlgorithm: string;
  signedAttributes: Uint8Array | null;
  signature: Uint8Array;
  issuerDer: Uint8Array | null;
  serial: string;
  subjectKeyId: Uint8Array | null;
};

export type Cms = {
  digestAlgorithm: string;
  signers: SignerInfo[];
  certificates: Certificate[];
  detached: boolean;
};

const SET_OF = 0x31;

export function parseCms(der: Uint8Array): Cms {
  const root = readTlv(der, 0);
  const [contentType, explicit] = children(der, root);
  if (!contentType || oid(der, contentType) !== '1.2.840.113549.1.7.2') throw new Error('This is not a CMS SignedData block.');
  const signedData = explicit ? children(der, explicit)[0] : undefined;
  if (!signedData) throw new Error('The signature has no SignedData body.');
  const parts = children(der, signedData);
  let i = 0;
  i++; // version
  const digestSet = parts[i++];
  const encap = parts[i++];
  const certificates: Certificate[] = [];
  let signerSet: Tlv | undefined;
  for (; i < parts.length; i++) {
    const part = parts[i];
    if (part.tag === 0xa0) {
      for (const certTlv of children(der, part)) {
        if (certTlv.tag !== 0x30) continue; // skip other certificate kinds
        try {
          certificates.push(parseCertificate(raw(der, certTlv)));
        } catch {
          // A certificate we cannot read is not fatal; the signer may still match another.
        }
      }
    } else if (part.tag === 0xa1) {
      // CRLs: not used for this verdict.
    } else if (part.tag === 0x31) {
      signerSet = part;
    }
  }
  const defaultDigest = digestSet ? children(der, digestSet)[0] : undefined;
  const digestAlgorithm = defaultDigest ? oidName(oid(der, children(der, defaultDigest)[0])) : '';
  const detached = !encap || !children(der, encap).some((c) => c.tag === 0xa0);
  const signers = (signerSet ? children(der, signerSet) : []).map((si) => readSigner(der, si));
  return {digestAlgorithm, signers, certificates, detached};
}

function readSigner(der: Uint8Array, si: Tlv): SignerInfo {
  const parts = children(der, si);
  let i = 0;
  i++; // version
  const sid = parts[i++];
  const digest = parts[i++];
  let signedAttributes: Uint8Array | null = null;
  if (parts[i]?.tag === 0xa0) {
    // Signed attributes are a SET OF, but CMS encodes them with an implicit [0]
    // tag. The signature covers the SET OF form, so restore that byte.
    const node = parts[i++];
    const copy = raw(der, node).slice();
    copy[0] = SET_OF;
    signedAttributes = copy;
  }
  const signatureAlgorithm = parts[i++];
  const signature = parts[i++];
  let issuerDer: Uint8Array | null = null;
  let serial = '';
  let subjectKeyId: Uint8Array | null = null;
  if (sid?.tag === 0x30) {
    const [issuer, serialTlv] = children(der, sid);
    if (issuer) issuerDer = raw(der, issuer);
    if (serialTlv) serial = integer(der, serialTlv).toString(16);
  } else if (sid?.tag === 0x80) {
    subjectKeyId = value(der, sid);
  }
  return {
    digestAlgorithm: digest ? oidName(oid(der, children(der, digest)[0])) : '',
    signatureAlgorithm: signatureAlgorithm ? oidName(oid(der, children(der, signatureAlgorithm)[0])) : '',
    signedAttributes,
    signature: signature ? value(der, signature) : new Uint8Array(),
    issuerDer,
    serial,
    subjectKeyId,
  };
}

export function findCertificate(cms: Cms, signer: SignerInfo) {
  if (signer.issuerDer) {
    return (
      cms.certificates.find((c) => c.serial === signer.serial && sameBytes(c.issuerDer, signer.issuerDer!)) ??
      cms.certificates.find((c) => c.serial === signer.serial) ??
      null
    );
  }
  return null;
}

const DIGESTS: Record<string, string> = {sha1: 'SHA-1', sha256: 'SHA-256', sha384: 'SHA-384', sha512: 'SHA-512'};

export function digestName(name: string) {
  return DIGESTS[name] ?? '';
}

function copy(bytes: Uint8Array) {
  const out = new Uint8Array(bytes.length);
  out.set(bytes);
  return out;
}

export async function digest(name: string, bytes: Uint8Array) {
  const alg = digestName(name);
  if (!alg) throw new Error(`Unsupported digest ${name}.`);
  return new Uint8Array(await crypto.subtle.digest(alg, copy(bytes)));
}

/** The messageDigest attribute the signer signed over. */
export function messageDigest(signedAttributes: Uint8Array) {
  const root = readTlv(signedAttributes, 0);
  for (const attr of children(signedAttributes, root)) {
    const [type, values] = children(signedAttributes, attr);
    if (!type || oid(signedAttributes, type) !== '1.2.840.113549.1.9.4') continue;
    const first = values ? children(signedAttributes, values)[0] : undefined;
    if (first) return value(signedAttributes, first);
  }
  return null;
}

/** The signing time attribute, if the signer recorded one. */
export function signingTime(signedAttributes: Uint8Array) {
  const root = readTlv(signedAttributes, 0);
  for (const attr of children(signedAttributes, root)) {
    const [type, values] = children(signedAttributes, attr);
    if (!type || oid(signedAttributes, type) !== '1.2.840.113549.1.9.5') continue;
    const first = values ? children(signedAttributes, values)[0] : undefined;
    if (!first) continue;
    const iso = time(signedAttributes, first);
    if (iso) return iso;
  }
  return '';
}

const SIGNATURE_ALGORITHMS: Record<string, {name: string; hash: string}> = {
  sha1WithRSAEncryption: {name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-1'},
  sha256WithRSAEncryption: {name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256'},
  sha384WithRSAEncryption: {name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-384'},
  sha512WithRSAEncryption: {name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-512'},
  rsassaPss: {name: 'RSA-PSS', hash: 'SHA-256'},
  'ecdsa-with-SHA256': {name: 'ECDSA', hash: 'SHA-256'},
  'ecdsa-with-SHA384': {name: 'ECDSA', hash: 'SHA-384'},
  'ecdsa-with-SHA512': {name: 'ECDSA', hash: 'SHA-512'},
};

const GENERIC_RSA = new Set(['RSA', 'rsaEncryption', '1.2.840.113549.1.1.1']);

/** Some signers name only rsaEncryption and leave the hash to digestAlgorithm. */
function resolveAlgorithm(signer: SignerInfo) {
  const named = SIGNATURE_ALGORITHMS[signer.signatureAlgorithm];
  if (named) return named;
  if (GENERIC_RSA.has(signer.signatureAlgorithm)) {
    const hash = digestName(signer.digestAlgorithm);
    if (hash) return {name: 'RSASSA-PKCS1-v1_5', hash};
  }
  throw new Error(`Unsupported signature algorithm ${signer.signatureAlgorithm}.`);
}

/** True only when the signature cryptographically verifies against the signer's
 * own certificate. It says nothing about whether that certificate is trusted. */
export async function verifySignature(signer: SignerInfo, cert: Certificate, contentDigest: Uint8Array) {
  const algorithm = resolveAlgorithm(signer);
  const attrs = signer.signedAttributes;
  const covered = attrs ?? null;
  if (!attrs) {
    // Detached CMS without signed attributes signs the content directly, which
    // this verifier does not cover: say so rather than guess.
    throw new Error('This signature has no signed attributes, a form this verifier does not read yet.');
  }
  const key = await crypto.subtle.importKey('spki', copy(cert.spki), {name: algorithm.name, hash: algorithm.hash}, false, ['verify']);
  const params = algorithm.name === 'RSA-PSS' ? {name: 'RSA-PSS', saltLength: 32} : {name: algorithm.name};
  const ok = await crypto.subtle.verify(params, key, copy(signer.signature), copy(covered!));
  if (!ok) return {ok: false, digestMatches: null as boolean | null};
  const claimed = messageDigest(attrs);
  if (!claimed) return {ok: true, digestMatches: null};
  return {ok: true, digestMatches: sameBytes(claimed, contentDigest)};
}

export {parseCertificate};
