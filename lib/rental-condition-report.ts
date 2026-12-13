export const RENTAL_MAX_ROWS = 8;
export const RENTAL_MAX_INPUT_BYTES = 8 * 1024 * 1024;
export const RENTAL_MAX_PIXELS = 24_000_000;
export const RENTAL_MAX_EDGE = 1_120;
export type Stage = 'before' | 'after';
export type ReportRow = {id: number; location: string; note: string; before: Blob | null; after: Blob | null};
export const emptyRentalRow = (id: number): ReportRow => ({id, location: '', note: '', before: null, after: null});
export const rentalExamples = {
  compare: {title: 'Apartment handover', rows: [{location: 'Kitchen counter', note: 'A new mark is visible near the sink.', before: 'clean', after: 'mark'}]},
  baseline: {title: 'Move-in record', rows: [
    {location: 'Entry door', note: 'Small scuff on the lower panel at move-in.', before: 'mark', after: null},
    {location: 'Living room wall', note: 'No photo yet. Photograph this wall at the next visit.', before: null, after: null},
  ]},
} as const;

export function reportRows(rows: readonly ReportRow[]) {
  return rows.filter(row => row.location.trim() || row.note.trim() || row.before || row.after);
}

export function validateRentalReport(title: string, rows: readonly ReportRow[]) {
  if (title.length > 72) throw Error('Keep the report title to 72 characters or fewer.');
  if (rows.length > RENTAL_MAX_ROWS) throw Error('Keep the report to eight locations or fewer.');
  const active = reportRows(rows);
  if (!active.length) throw Error('Add at least one location to the report.');
  for (const r of active) {
    if (!r.location.trim()) throw Error('Give each location a name before downloading.');
    if (r.note.trim().split(/\r?\n/).length > 8) throw Error('Use no more than eight lines in a condition note.');
    if (r.location.length > 64 || r.note.length > 300) throw Error('Use 64 characters for each location and 300 for its note.');
  }
  return active;
}

export function fittedRentalImage(width: number, height: number, maxWidth: number, maxHeight: number) {
  const gain = Math.min(maxWidth / width, maxHeight / height);
  return {width: width * gain, height: height * gain};
}

export function assertRentalImageBounds(bytes: number, width: number, height: number) {
  if (!Number.isSafeInteger(bytes) || bytes < 8 || bytes > RENTAL_MAX_INPUT_BYTES) throw Error('Choose a JPEG or PNG up to 8 MB.');
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1 || Math.max(width, height) > 16_000 || width * height > RENTAL_MAX_PIXELS) {
    throw Error('Choose a photo with no more than 24 megapixels.');
  }
}
