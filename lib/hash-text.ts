/** Hash generator: the small decisions that sit around the browser's own
 * digest, kept here so they can be checked without a browser. */

export type Algorithm = 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512';

export const ALGORITHMS: Algorithm[] = ['SHA-256', 'SHA-512', 'SHA-384', 'SHA-1'];

/** Lower-case hex, two characters per byte, which is how a digest is compared. */
export function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** A file size a person can read, in the same units a file manager shows. */
export function fileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes < 1024) return bytes + ' B';
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return (value >= 10 ? Math.round(value) : Math.round(value * 10) / 10) + ' ' + units[unit];
}

/** The name a digest file gets: the source name, the algorithm and the site. */
export function digestFileName(sourceName: string, algorithm: Algorithm): string {
  const last = sourceName.split(/[\\/]/).pop() ?? '';
  const stem = last.replace(/\.[^.]+$/, '').replace(/[<>:"|?*\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').replace(/^[. ]+|[. ]+$/g, '').trim();
  return (stem || 'hash') + ' - ' + algorithm + ' - pdf-studio.in.txt';
}

/** What a copied digest looks like: the hex and the file it belongs to, which is
 * what someone pasting into a download page or a ticket needs. */
export function digestText(algorithm: Algorithm, hex: string, name?: string): string {
  return (name ? name + '  ' : '') + hex + '  (' + algorithm + ')';
}
