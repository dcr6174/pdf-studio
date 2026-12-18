import {children, integer, oid, oidName, raw, readTlv, text, time, value, type Tlv} from './der.ts';

export type NamePart = {key: string; value: string};

export type Certificate = {
  der: Uint8Array;
  serial: string;
  subject: NamePart[];
  issuer: NamePart[];
  notBefore: string;
  notAfter: string;
  spki: Uint8Array;
  signatureAlgorithm: string;
  issuerDer: Uint8Array;
  subjectDer: Uint8Array;
};

function readName(bytes: Uint8Array, name: Tlv): NamePart[] {
  const out: NamePart[] = [];
  for (const rdn of children(bytes, name)) {
    for (const atv of children(bytes, rdn)) {
      const [type, val] = children(bytes, atv);
      if (!type || !val) continue;
      out.push({key: oidName(oid(bytes, type)), value: text(bytes, val)});
    }
  }
  return out;
}

export function formatName(parts: NamePart[]) {
  return parts.map((p) => `${p.key}=${p.value}`).join(', ');
}

export function parseCertificate(der: Uint8Array): Certificate {
  const root = readTlv(der, 0);
  const [tbs, sigAlg] = children(der, root);
  if (!tbs) throw new Error('Certificate has no body.');
  const fields = children(der, tbs);
  let i = 0;
  if (fields[i]?.tag === 0xa0) i++; // version
  const serialTlv = fields[i++];
  i++; // signature algorithm
  const issuerTlv = fields[i++];
  const validityTlv = fields[i++];
  const subjectTlv = fields[i++];
  const spkiTlv = fields[i++];
  const [notBefore, notAfter] = validityTlv ? children(der, validityTlv) : [];
  return {
    der: raw(der, root),
    serial: serialTlv ? integer(der, serialTlv).toString(16) : '',
    subject: subjectTlv ? readName(der, subjectTlv) : [],
    issuer: issuerTlv ? readName(der, issuerTlv) : [],
    notBefore: notBefore ? time(der, notBefore) : '',
    notAfter: notAfter ? time(der, notAfter) : '',
    spki: spkiTlv ? raw(der, spkiTlv) : new Uint8Array(),
    signatureAlgorithm: sigAlg ? oidName(oid(der, children(der, sigAlg)[0])) : '',
    issuerDer: issuerTlv ? raw(der, issuerTlv) : new Uint8Array(),
    subjectDer: subjectTlv ? raw(der, subjectTlv) : new Uint8Array(),
  };
}

export function sameBytes(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

export function certExpiry(cert: Certificate, at: Date) {
  const from = cert.notBefore ? Date.parse(cert.notBefore) : NaN;
  const to = cert.notAfter ? Date.parse(cert.notAfter) : NaN;
  const t = at.getTime();
  if (!Number.isFinite(from) || !Number.isFinite(to)) return 'unknown' as const;
  if (t < from) return 'not-yet' as const;
  if (t > to) return 'expired' as const;
  return 'valid' as const;
}

export {value};
