/** A small DER reader. PDF signatures arrive as CMS (PKCS#7) blobs, and the only
 * way to say honestly whether a file was changed after signing is to read those
 * bytes ourselves: no library here parses ASN.1, and shipping a verifier that
 * guesses would be worse than shipping none. */

export type Tlv = {
  tag: number;
  start: number;
  headerLength: number;
  length: number;
  valueStart: number;
  valueEnd: number;
};

const MAX_DEPTH = 32;

export function readTlv(bytes: Uint8Array, offset: number, end = bytes.length): Tlv {
  if (offset + 2 > end) throw new Error('Truncated DER element.');
  let p = offset;
  const tag = bytes[p++];
  if ((tag & 0x1f) === 0x1f) throw new Error('Multi-byte DER tags are not supported.');
  let length = bytes[p++];
  if (length & 0x80) {
    const count = length & 0x7f;
    if (count === 0 || count > 4) throw new Error('Unsupported DER length.');
    if (p + count > end) throw new Error('Truncated DER length.');
    length = 0;
    for (let i = 0; i < count; i++) length = length * 256 + bytes[p++];
  }
  const valueStart = p;
  const valueEnd = p + length;
  if (valueEnd > end) throw new Error('DER element runs past the end of its parent.');
  return {tag, start: offset, headerLength: p - offset, length, valueStart, valueEnd};
}

export function isConstructed(tag: number) {
  return (tag & 0x20) !== 0;
}

/** Children of a constructed element. Context-specific tags keep their own tag
 * number, which is how CMS marks signed attributes ([0]) and certificates ([0]). */
export function children(bytes: Uint8Array, tlv: Tlv): Tlv[] {
  if (!isConstructed(tlv.tag)) return [];
  const out: Tlv[] = [];
  let p = tlv.valueStart;
  while (p < tlv.valueEnd) {
    const child = readTlv(bytes, p, tlv.valueEnd);
    out.push(child);
    p = child.valueEnd;
  }
  return out;
}

export function value(bytes: Uint8Array, tlv: Tlv) {
  return bytes.subarray(tlv.valueStart, tlv.valueEnd);
}

export function raw(bytes: Uint8Array, tlv: Tlv) {
  return bytes.subarray(tlv.start, tlv.valueEnd);
}

const OID_NAMES: Record<string, string> = {
  '1.2.840.113549.1.1.1': 'RSA',
  '1.2.840.113549.1.1.5': 'sha1WithRSAEncryption',
  '1.2.840.113549.1.1.11': 'sha256WithRSAEncryption',
  '1.2.840.113549.1.1.12': 'sha384WithRSAEncryption',
  '1.2.840.113549.1.1.13': 'sha512WithRSAEncryption',
  '1.2.840.113549.1.1.10': 'rsassaPss',
  '1.2.840.10045.4.3.2': 'ecdsa-with-SHA256',
  '1.2.840.10045.4.3.3': 'ecdsa-with-SHA384',
  '1.2.840.10045.4.3.4': 'ecdsa-with-SHA512',
  '1.3.14.3.2.26': 'sha1',
  '2.16.840.1.101.3.4.2.1': 'sha256',
  '2.16.840.1.101.3.4.2.2': 'sha384',
  '2.16.840.1.101.3.4.2.3': 'sha512',
  '1.2.840.113549.1.7.2': 'signedData',
  '2.5.4.3': 'CN',
  '2.5.4.6': 'C',
  '2.5.4.7': 'L',
  '2.5.4.8': 'ST',
  '2.5.4.10': 'O',
  '2.5.4.11': 'OU',
  '1.2.840.113549.1.9.1': 'emailAddress',
};

export function oid(bytes: Uint8Array, tlv: Tlv) {
  if (tlv.tag !== 0x06) throw new Error('Expected an OID.');
  const v = value(bytes, tlv);
  const parts: number[] = [];
  let n = 0;
  for (let i = 0; i < v.length; i++) {
    n = n * 128 + (v[i] & 0x7f);
    if ((v[i] & 0x80) === 0) {
      parts.push(n);
      n = 0;
    }
  }
  const first = Math.min(2, Math.floor(parts[0] / 40));
  const head = parts.length ? [first, parts[0] - first * 40] : [];
  const rest = parts.slice(1);
  return [...head, ...rest].join('.');
}

export function oidName(id: string) {
  return OID_NAMES[id] ?? id;
}

export function integer(bytes: Uint8Array, tlv: Tlv) {
  const v = value(bytes, tlv);
  let n = BigInt(0);
  const shift = BigInt(8);
  for (const b of v) n = (n * shift) + BigInt(b);
  return n;
}

export function text(bytes: Uint8Array, tlv: Tlv) {
  const v = value(bytes, tlv);
  switch (tlv.tag) {
    case 0x0c: // UTF8String
      return new TextDecoder('utf-8').decode(v);
    case 0x13: // PrintableString
    case 0x16: // IA5String
    case 0x1a: // VisibleString
      return new TextDecoder('latin1').decode(v);
    case 0x14: // TeletexString
      return new TextDecoder('latin1').decode(v);
    case 0x1e: {
      let s = '';
      for (let i = 0; i + 1 < v.length; i += 2) s += String.fromCharCode((v[i] << 8) | v[i + 1]);
      return s;
    }
    default:
      return '';
  }
}

/** UTCTime and GeneralizedTime, returned as an ISO string in UTC. */
export function time(bytes: Uint8Array, tlv: Tlv) {
  const s = new TextDecoder('latin1').decode(value(bytes, tlv));
  const m = s.match(/^(\d{2}|\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?(?:\.\d+)?(Z|[+-]\d{4})?$/);
  if (!m) return '';
  const year = m[1].length === 2 ? (Number(m[1]) < 50 ? 2000 + Number(m[1]) : 1900 + Number(m[1])) : Number(m[1]);
  const zone = m[7] && m[7] !== 'Z' ? m[7] : '+0000';
  const sign = zone[0] === '-' ? -1 : 1;
  const offsetMinutes = sign * (Number(zone.slice(1, 3)) * 60 + Number(zone.slice(3, 5)));
  const utc = Date.UTC(year, Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6] ?? 0));
  return new Date(utc - offsetMinutes * 60_000).toISOString();
}

export const MAX_DER_DEPTH = MAX_DEPTH;
