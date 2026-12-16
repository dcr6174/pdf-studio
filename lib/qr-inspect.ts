// Reads a QR payload and reports what a person should notice before trusting it.
// Pure and DOM-free so checks/verify-qr-checker.mjs can test it directly.
export type QrFinding = {level: 'problem' | 'note'; label: string; detail: string};
export type QrInspection = {kind: string; payload: string; bytes: number; findings: QrFinding[]};

const control = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u;
const invisible = /[\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]/u;
const unescapeWifi = (value: string) => value.replace(/\\([\\;,:"])/g, '$1');
const fields = (payload: string) => {
  const map = new Map<string, string>();
  for (const part of payload.slice('WIFI:'.length).replace(/;;$/, ';').split(';')) {
    if (!part) continue;
    const at = part.indexOf(':');
    if (at < 1) continue;
    map.set(part.slice(0, at).toUpperCase(), part.slice(at + 1));
  }
  return map;
};

export function inspectQrPayload(raw: string): QrInspection {
  const payload = raw;
  const bytes = new TextEncoder().encode(payload).length;
  const findings: QrFinding[] = [];
  const trimmed = payload.trim();
  if (!trimmed) return {kind: 'empty', payload, bytes, findings: [{level: 'problem', label: 'Nothing to check', detail: 'Enter the text a code shows, or read a code from an image.'}]};
  if (control.test(payload)) findings.push({level: 'problem', label: 'Control characters', detail: 'The payload contains characters a person cannot see. Some scanners treat them as commands or truncate the value.'});
  if (invisible.test(payload)) findings.push({level: 'problem', label: 'Invisible characters', detail: 'Zero-width or direction-changing characters are present. They can make one value read as another.'});
  if (bytes > 2953) findings.push({level: 'problem', label: 'Too long for a QR code', detail: 'This payload is ' + bytes + ' bytes. A QR code holds at most 2953 bytes, so a code could not carry it.'});

  let kind = 'text';
  if (/^https?:\/\//i.test(trimmed)) kind = 'web address';
  else if (/^mailto:/i.test(trimmed)) kind = 'email address';
  else if (/^tel:/i.test(trimmed)) kind = 'phone number';
  else if (/^smsto:|^sms:/i.test(trimmed)) kind = 'text message';
  else if (/^WIFI:/i.test(trimmed)) kind = 'Wi-Fi network';
  else if (/^BEGIN:VCARD/i.test(trimmed)) kind = 'contact card';
  else if (/^BEGIN:VEVENT/i.test(trimmed)) kind = 'calendar event';
  else if (/^(?:www\.|)[a-z0-9-]+(?:\.[a-z0-9-]+)+\/?(?:\S*)$/i.test(trimmed) && trimmed.includes('.')) {
    kind = 'web address without a scheme';
    findings.push({level: 'note', label: 'No https:// at the start', detail: 'Many scanner apps still open this, but some show it as plain text. Encode the full address with https:// when you control the code.'});
  }

  const structured = kind === 'Wi-Fi network' || kind === 'contact card' || kind === 'calendar event';
  if (!structured && trimmed !== payload) findings.push({level: 'problem', label: 'Hidden padding', detail: 'The value starts or ends with spaces or line breaks, so it may not match the address it looks like.'});
  if (kind === 'web address') {
    let url: URL | null = null;
    try { url = new URL(trimmed); } catch { findings.push({level: 'problem', label: 'Not a complete address', detail: 'The value starts with a scheme but does not parse as a web address.'}); }
    if (url) {
      if (url.username || url.password) findings.push({level: 'problem', label: 'Sign-in details inside the link', detail: 'The address carries a user name or password before the host. Treat this as a trick unless you expected it.'});
      if (url.protocol === 'http:') findings.push({level: 'note', label: 'Not encrypted', detail: 'The link uses http://, so the page and anything typed into it travel in the clear.'});
      if (/^\[|^\d{1,3}(?:\.\d{1,3}){3}$/.test(url.hostname)) findings.push({level: 'note', label: 'Raw numeric host', detail: 'The link points at an IP address rather than a name. Named addresses are easier to check and easier to keep.'});
      if (url.hostname.split('.').some(label => /^xn--/i.test(label))) findings.push({level: 'problem', label: 'Punycode host name', detail: 'Part of the host is encoded (xn--), which usually means it contains non-Latin letters. Lookalike domains are built this way.'});
      if (/[^\x00-\x7f]/.test(url.hostname)) findings.push({level: 'problem', label: 'Non-Latin host name', detail: 'The host contains characters outside plain ASCII, which is how lookalike domains are made.'});
      if (url.port) findings.push({level: 'note', label: 'Unusual port', detail: 'The address names port ' + url.port + '. Ordinary sites do not need one.'});
      if (!/^\[|^\d{1,3}(?:\.\d{1,3}){3}$/.test(url.hostname) && url.hostname.startsWith('www.') === false && url.hostname.split('.').length > 3) findings.push({level: 'note', label: 'Deep subdomain', detail: 'The host has several labels before the domain. Read the two labels just before the first slash: ' + url.hostname + '.'});
      if (bytes > 300) findings.push({level: 'note', label: 'Long address', detail: 'Long addresses often carry tracking or a redirect. Check the start of the address, not the end.'});
    }
  } else if (kind === 'Wi-Fi network') {
    const map = fields(trimmed);
    const security = (map.get('T') ?? '').toUpperCase();
    const password = map.get('P');
    if (!map.get('S')) findings.push({level: 'problem', label: 'No network name', detail: 'A Wi-Fi payload needs an S: field with the network name.'});
    if (!['WPA', 'WPA2', 'WPA3', 'SAE', 'WEP', 'NOPASS', ''].includes(security)) findings.push({level: 'problem', label: 'Unknown security type', detail: 'T:' + security + ' is not a Wi-Fi security type scanners recognise.'});
    if (security && security !== 'NOPASS' && !password) findings.push({level: 'problem', label: 'Password missing', detail: 'The payload says the network is protected but carries no password.'});
    if (security === 'NOPASS' && password) findings.push({level: 'problem', label: 'Password on an open network', detail: 'T:nopass means the network is open, so a P: field contradicts it.'});
    if (security === 'WEP') findings.push({level: 'note', label: 'WEP is broken', detail: 'WEP encryption is easily broken. Use WPA2 or WPA3 for any network you care about.'});
    if (!/;;$/.test(trimmed)) findings.push({level: 'note', label: 'Unusual ending', detail: 'Wi-Fi payloads normally end with a double semicolon.'});
    const ssid = map.get('S') ? unescapeWifi(map.get('S')!) : '';
    if (ssid && new TextEncoder().encode(ssid).length > 32) findings.push({level: 'problem', label: 'Network name too long', detail: 'A network name is at most 32 bytes, so phones will cut this one short.'});
  } else if (kind === 'contact card' || kind === 'calendar event') {
    const end = kind === 'contact card' ? 'END:VCARD' : 'END:VEVENT';
    if (!payload.includes(end)) findings.push({level: 'problem', label: 'Incomplete ' + kind, detail: 'The payload starts a ' + kind + ' but never ends it, so contacts apps will reject it.'});
    if (kind === 'contact card' && !/VERSION:/i.test(payload)) findings.push({level: 'problem', label: 'No vCard version', detail: 'Without VERSION: the card is ambiguous and some apps refuse it.'});
    if (kind === 'contact card' && !/^N:|FN:/im.test(payload)) findings.push({level: 'note', label: 'No name', detail: 'The card has no N: or FN: field, so it will save with a blank name.'});
  } else if (kind === 'email address' || kind === 'phone number' || kind === 'text message') {
    const value = trimmed.slice(trimmed.indexOf(':') + 1).split('?')[0];
    if (!value) findings.push({level: 'problem', label: 'Nothing after the scheme', detail: 'The payload names a ' + kind + ' but carries no value.'});
    if (kind === 'email address' && value && !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(value)) findings.push({level: 'problem', label: 'Address does not parse', detail: 'The email address after mailto: is not a complete address.'});
  }
  return {kind, payload, bytes, findings};
}

export function inspectSummary(inspection: QrInspection) {
  const problems = inspection.findings.filter(finding => finding.level === 'problem').length;
  if (!inspection.payload.trim()) return 'Waiting for a value';
  if (problems) return problems + (problems === 1 ? ' problem to fix' : ' problems to fix');
  return inspection.findings.length ? 'No problem found, ' + inspection.findings.length + (inspection.findings.length === 1 ? ' thing to know' : ' things to know') : 'No problem found';
}
