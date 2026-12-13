export const APPLICATION_MAX_READ_BYTES = 16 * 1024 * 1024;
export const attachmentRoles = ['photo', 'signature', 'supporting PDF'] as const;
export type AttachmentRole = typeof attachmentRoles[number];
export type Format = 'JPEG' | 'PNG' | 'PDF';
export type RuleDraft = {required: boolean; formats: 'JPEG or PNG' | Format; maxBytes: string; width: string; height: string; maxPages: string};
export type AttachmentRule = {required: boolean; formats: readonly Format[]; maxBytes?: number; width?: number; height?: number; maxPages?: number};
export type FileObservation = {bytes: number; format?: Format; width?: number; height?: number; pages?: number; issue?: string};
export type AttachmentCheck = {role: AttachmentRole; status: 'passes entered rules' | 'needs attention' | 'not selected'; reasons: string[]; observed?: FileObservation};
type RoleMap<T> = Record<AttachmentRole, T>;

export function blankApplicationRules(): RoleMap<RuleDraft> {
  return {
    photo: {required: true, formats: 'JPEG or PNG', maxBytes: '', width: '', height: '', maxPages: ''},
    signature: {required: true, formats: 'JPEG or PNG', maxBytes: '', width: '', height: '', maxPages: ''},
    'supporting PDF': {required: false, formats: 'PDF', maxBytes: '', width: '', height: '', maxPages: ''},
  };
}

function optionalInt(value: string, max: number, hint: string) {
  const text = value.trim();
  if (!text) return undefined;
  const number = Number(text);
  if (!/^\d+$/.test(text) || !Number.isSafeInteger(number) || number < 1 || number > max) throw Error(hint + ' must be a whole number from 1 to ' + max.toLocaleString('en-IN') + '.');
  return number;
}

export function applicationRule(role: AttachmentRole, draft: RuleDraft): AttachmentRule {
  const pdf = role === 'supporting PDF';
  if (pdf ? draft.formats !== 'PDF' : draft.formats === 'PDF') throw Error('Choose a format that matches ' + role + '.');
  const formats: readonly Format[] = draft.formats === 'JPEG or PNG' ? ['JPEG', 'PNG'] : [draft.formats];
  return {
    required: draft.required, formats,
    maxBytes: optionalInt(draft.maxBytes, 1024 ** 3, 'Maximum bytes for ' + role),
    width: pdf ? undefined : optionalInt(draft.width, 100_000, 'Exact width for ' + role),
    height: pdf ? undefined : optionalInt(draft.height, 100_000, 'Exact height for ' + role),
    maxPages: pdf ? optionalInt(draft.maxPages, 100_000, 'Maximum pages') : undefined,
  };
}

export function checkApplicationAttachment(role: AttachmentRole, rule: AttachmentRule, observed: FileObservation | null): AttachmentCheck {
  if (!observed) return {
    role, status: rule.required ? 'needs attention' : 'not selected',
    reasons: [rule.required ? 'Choose the required ' + role + ' file.' : 'Optional file not selected.'],
  };
  const reasons: string[] = [];
  if (observed.issue) reasons.push(observed.issue);
  else if (!observed.format) reasons.push('The file format could not be confirmed.');
  else if (!rule.formats.includes(observed.format)) reasons.push('Use ' + rule.formats.join(' or ') + ' for this slot.');
  if (rule.maxBytes !== undefined && observed.bytes > rule.maxBytes) reasons.push('File has ' + observed.bytes + ' bytes; limit is ' + rule.maxBytes + '.');
  if (observed.format && rule.formats.includes(observed.format) && !observed.issue) {
    if (rule.width !== undefined && observed.width !== rule.width) reasons.push('Stored width is ' + (observed.width ?? 'unknown') + '; expected ' + rule.width + ' px.');
    if (rule.height !== undefined && observed.height !== rule.height) reasons.push('Stored height is ' + (observed.height ?? 'unknown') + '; expected ' + rule.height + ' px.');
    if (rule.maxPages !== undefined && observed.pages === undefined) reasons.push('The PDF page count could not be checked.');
    if (rule.maxPages !== undefined && observed.pages !== undefined && observed.pages > rule.maxPages) reasons.push('PDF has ' + observed.pages + ' pages; limit is ' + rule.maxPages + '.');
  }
  return {role, status: reasons.length ? 'needs attention' : 'passes entered rules', reasons, observed};
}

export function applicationChecklist(drafts: RoleMap<RuleDraft>, observations: RoleMap<FileObservation | null>) {
  return attachmentRoles.map(role => checkApplicationAttachment(role, applicationRule(role, drafts[role]), observations[role]));
}

const csvCell = (value: string) => '"' + value.replace(/"/g, '""') + '"';
// Export only fixed role names, measured properties and checked reasons. Never original names.
export function applicationCheckCsv(result: readonly AttachmentCheck[]) {
  return [
    ['Role', 'Result', 'Bytes', 'Measured format', 'Stored width', 'Stored height', 'PDF pages', 'Notes'],
    ...result.map(r => [r.role, r.status, String(r.observed?.bytes ?? ''), r.observed?.format ?? '', String(r.observed?.width ?? ''), String(r.observed?.height ?? ''), String(r.observed?.pages ?? ''), r.reasons.join(' | ')]),
  ].map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
