/** Timestamp converter: turn an epoch or a written date into the same instant,
 * shown in UTC, India time and the reader's own zone. */

export type Reading = {epochMs: number; utc: string; ist: string; iso: string};

/** Ten digits or fewer is a count of seconds, more is a count of milliseconds.
 * Both are what people paste from logs and APIs. */
export function parseStamp(input: string): number {
  const text = input.trim();
  if (!text) throw new Error('Enter a timestamp or a date.');
  if (/^-?\d+(\.\d+)?$/.test(text)) {
    const value = Number(text);
    if (!Number.isFinite(value)) throw new Error('That is not a number.');
    const ms = Math.abs(value) < 1e11 ? value * 1000 : value;
    if (!Number.isFinite(ms) || Math.abs(ms) > 8.64e15) throw new Error('That timestamp is outside the range a date can hold.');
    return Math.round(ms);
  }
  const parsed = Date.parse(text);
  if (Number.isNaN(parsed)) throw new Error('That is not a date this browser can read. Try 2026-12-26 or 26 Dec 2026.');
  return parsed;
}

const formatter = (timeZone: string) => new Intl.DateTimeFormat('en-GB', {
  timeZone, year: 'numeric', month: 'short', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
});

/** The same instant in UTC and in India time, plus the ISO form a log or an API
 * will accept. */
export function read(epochMs: number): Reading {
  if (!Number.isFinite(epochMs)) throw new Error('That is not a time.');
  return {
    epochMs,
    utc: formatter('UTC').format(new Date(epochMs)) + ' UTC',
    ist: formatter('Asia/Kolkata').format(new Date(epochMs)) + ' IST',
    iso: new Date(epochMs).toISOString()
  };
}

/** Seconds and milliseconds, because the two are what people need to paste back. */
export function epochs(epochMs: number): {seconds: number; milliseconds: number} {
  return {seconds: Math.floor(epochMs / 1000), milliseconds: epochMs};
}

/** A short "how long ago" for a past instant, and the same for a future one. */
export function relative(epochMs: number, nowMs: number): string {
  const diff = epochMs - nowMs;
  const past = diff <= 0;
  const seconds = Math.abs(Math.round(diff / 1000));
  const units: [number, string][] = [[60, 'second'], [60, 'minute'], [24, 'hour'], [30, 'day'], [12, 'month'], [Number.POSITIVE_INFINITY, 'year']];
  let value = seconds;
  let name = 'second';
  for (const [size, unit] of units) {
    if (value < size) { name = unit; break; }
    if (size !== Number.POSITIVE_INFINITY) value = Math.floor(value / size);
  }
  const rounded = Math.round(value);
  const shown = rounded === 1 ? '1 ' + name : rounded + ' ' + name + 's';
  return shown + (past ? ' ago' : ' from now');
}
