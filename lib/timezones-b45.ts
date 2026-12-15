/**
 * Time-zone pair converters (batch 45, 2026-12-15).
 *
 * One tested engine, one preconfigured page per direction. Every result is
 * computed on the device with the browser's own IANA zone data, so daylight
 * saving, half-hour offsets and historical rules come from the runtime rather
 * than a table that goes stale. Nothing is sent anywhere.
 */

export type Zone = {id: string; label: string; short: string; zone: string; place: string; summer?: string};

export const zonesB45: readonly Zone[] = [
  {id: 'ist', label: 'India Standard Time', short: 'IST', zone: 'Asia/Kolkata', place: 'India'},
  {id: 'pkt', label: 'Pakistan Standard Time', short: 'PKT', zone: 'Asia/Karachi', place: 'Pakistan'},
  {id: 'gst', label: 'Gulf Standard Time', short: 'GST', zone: 'Asia/Dubai', place: 'the Gulf'},
  {id: 'sgt', label: 'Singapore Time', short: 'SGT', zone: 'Asia/Singapore', place: 'Singapore'},
  {id: 'jst', label: 'Japan Standard Time', short: 'JST', zone: 'Asia/Tokyo', place: 'Japan'},
  {id: 'aest', label: 'Australian Eastern Time', short: 'AEST', zone: 'Australia/Sydney', place: 'eastern Australia', summer: 'AEDT'},
  {id: 'gmt', label: 'Greenwich Mean Time', short: 'GMT', zone: 'Europe/London', place: 'the United Kingdom', summer: 'BST'},
  {id: 'cet', label: 'Central European Time', short: 'CET', zone: 'Europe/Berlin', place: 'central Europe', summer: 'CEST'},
  {id: 'msk', label: 'Moscow Time', short: 'MSK', zone: 'Europe/Moscow', place: 'Moscow'},
  {id: 'est', label: 'US Eastern Time', short: 'EST', zone: 'America/New_York', place: 'the US east coast'},
  {id: 'cst', label: 'US Central Time', short: 'CST', zone: 'America/Chicago', place: 'the US midwest'},
  {id: 'mst', label: 'US Mountain Time', short: 'MST', zone: 'America/Denver', place: 'the US mountain states'},
  {id: 'pst', label: 'US Pacific Time', short: 'PST', zone: 'America/Los_Angeles', place: 'the US west coast'},
  {id: 'hst', label: 'Hawaii Time', short: 'HST', zone: 'Pacific/Honolulu', place: 'Hawaii'},
  {id: 'brt', label: 'Brasília Time', short: 'BRT', zone: 'America/Sao_Paulo', place: 'Brazil'},
  {id: 'sast', label: 'South Africa Standard Time', short: 'SAST', zone: 'Africa/Johannesburg', place: 'South Africa'},
  {id: 'wat', label: 'West Africa Time', short: 'WAT', zone: 'Africa/Lagos', place: 'west Africa'},
  {id: 'eat', label: 'East Africa Time', short: 'EAT', zone: 'Africa/Nairobi', place: 'east Africa'},
  {id: 'utc', label: 'Coordinated Universal Time', short: 'UTC', zone: 'UTC', place: 'UTC'},
];

const pad = (n: number) => String(n).padStart(2, '0');

function partsIn(zone: string, ts: number) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(new Date(ts));
  const pick = (type: string) => Number(parts.find(part => part.type === type)?.value ?? 'NaN');
  return {year: pick('year'), month: pick('month'), day: pick('day'), hour: pick('hour'), minute: pick('minute'), second: pick('second')};
}

/** Offset of a zone at an instant, in milliseconds east of UTC. */
export function offsetMs(zone: string, ts: number) {
  const whole = Math.floor(ts / 1000) * 1000;
  const local = partsIn(zone, whole);
  return Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute, local.second) - whole;
}

export type Wall = {year: number; month: number; day: number; hour: number; minute: number};

/** Turn a wall-clock reading in a zone into an instant, reporting DST gaps and repeats. */
export function wallToInstant(zone: string, wall: Wall) {
  const guess = Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute);
  const before = offsetMs(zone, guess - 6 * 3600000);
  const after = offsetMs(zone, guess + 6 * 3600000);
  const first = offsetMs(zone, guess - before);
  const second = offsetMs(zone, guess - after);
  // A repeated hour (autumn fall-back) has two valid instants; keep the earlier one.
  const candidates = [...new Set([first, second])].map(offset => ({offset, ts: guess - offset}))
    .filter(candidate => {
      const check = partsIn(zone, candidate.ts);
      return check.year === wall.year && check.month === wall.month && check.day === wall.day
        && check.hour === wall.hour && check.minute === wall.minute;
    })
    .sort((a, b) => a.ts - b.ts);
  if (candidates.length) return {ts: candidates[0].ts, note: candidates.length > 1 ? 'repeat' : ''};
  // A skipped hour (spring forward) does not exist; the runtime moves it to the next valid reading.
  return {ts: guess - second, note: 'gap'};
}

export function formatIn(zone: string, ts: number) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: zone, hourCycle: 'h23', weekday: 'short', day: 'numeric', month: 'short',
    year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).formatToParts(new Date(ts));
  const pick = (type: string) => parts.find(part => part.type === type)?.value ?? '';
  return `${pick('weekday')} ${pick('day')} ${pick('month')} ${pick('year')} ${pick('hour')}:${pick('minute')}`;
}

export function offsetLabel(zone: string, ts: number) {
  const minutes = offsetMs(zone, ts) / 60000;
  const sign = minutes < 0 ? '-' : '+';
  const abs = Math.abs(minutes);
  return `UTC${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
}

/** The zone's familiar name at that instant: a real abbreviation from the runtime, else the catalogue short name. */
export function zoneShortName(zone: string, ts: number) {
  const parts = new Intl.DateTimeFormat('en-US', {timeZone: zone, timeZoneName: 'short', year: 'numeric'}).formatToParts(new Date(ts));
  const runtime = parts.find(part => part.type === 'timeZoneName')?.value ?? '';
  if (/^[A-Z]{2,5}$/.test(runtime)) return runtime;
  return zone;
}

function displayName(zone: Zone, ts: number) {
  const runtime = zoneShortName(zone.zone, ts);
  if (runtime !== zone.zone) return runtime;
  const january = offsetMs(zone.zone, Date.UTC(new Date(ts).getUTCFullYear(), 0, 15));
  const july = offsetMs(zone.zone, Date.UTC(new Date(ts).getUTCFullYear(), 6, 15));
  const standard = Math.min(january, july);
  return offsetMs(zone.zone, ts) > standard ? (zone.summer ?? zone.short + ' (summer time)') : zone.short;
}

function parseWall(text: string, fallback: Wall): Wall {
  const value = text.trim();
  if (!value) throw Error('Enter a date and time, such as 2026-12-15 09:00.');
  const full = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})$/.exec(value);
  const timeOnly = /^(\d{2}):(\d{2})$/.exec(value);
  const wall = full
    ? {year: Number(full[1]), month: Number(full[2]), day: Number(full[3]), hour: Number(full[4]), minute: Number(full[5])}
    : timeOnly
      ? {...fallback, hour: Number(timeOnly[1]), minute: Number(timeOnly[2])}
      : null;
  if (!wall) throw Error('Enter a date and time as 2026-12-15 09:00, or a time as 09:00.');
  const check = new Date(Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute));
  if (wall.year < 1970 || wall.year > 2100) throw Error('Use a year between 1970 and 2100.');
  if (check.getUTCFullYear() !== wall.year || check.getUTCMonth() !== wall.month - 1 || check.getUTCDate() !== wall.day
    || wall.hour > 23 || wall.minute > 59) throw Error('That date and time does not exist. Use 2026-12-15 09:00.');
  return wall;
}

function nowWall(zone: string): Wall {
  const now = partsIn(zone, Date.now());
  return {year: now.year, month: now.month, day: now.day, hour: now.hour, minute: now.minute};
}

export function convertZone(from: Zone, to: Zone, input: string) {
  const wall = parseWall(input, nowWall(from.zone));
  const converted = wallToInstant(from.zone, wall);
  const ts = converted.ts;
  const fromName = displayName(from, ts);
  const toName = displayName(to, ts);
  const aheadMinutes = (offsetMs(from.zone, ts) - offsetMs(to.zone, ts)) / 60000;
  const relation = aheadMinutes === 0
    ? `${from.label} and ${to.label} are on the same clock at that moment`
    : `${from.label} is ${describeMinutes(aheadMinutes)} ahead of ${to.label} at that moment`;
  const warning = converted.note === 'gap'
    ? ` ${fromName} skips that clock reading when daylight saving starts, so this uses the next valid time.`
    : converted.note === 'repeat'
      ? ` That clock reading happens twice in ${from.label} when daylight saving ends; this uses the earlier one.`
      : '';
  return `${formatIn(from.zone, ts)} ${fromName} = ${formatIn(to.zone, ts)} ${toName} (${offsetLabel(to.zone, ts)}).\n${relation}.${warning}`;
}

function describeMinutes(total: number) {
  const abs = Math.abs(total);
  const hours = Math.floor(abs / 60);
  const minutes = abs % 60;
  const hourText = hours === 1 ? '1 hour' : `${hours} hours`;
  const minuteText = minutes === 0 ? '' : minutes === 1 ? ' 1 minute' : ` ${minutes} minutes`;
  return `${hourText}${minuteText}`.trim();
}

export type TimezoneTool = {
  slug: string; title: string; category: string; description: string; sample: string; label: string;
  run: (input: string) => string;
};

export const timezoneToolsB45: TimezoneTool[] = zonesB45.flatMap(from => zonesB45
  .filter(to => to.id !== from.id)
  .map(to => ({
    slug: `${from.id}-to-${to.id}`,
    title: `${from.short} to ${to.short}`,
    category: 'Dates & time',
    description: `Convert a clock time from ${from.label} to ${to.label}, with the date change and the daylight-saving offset.`,
    sample: '2026-12-15 09:00',
    label: `${from.short} date and time`,
    run: (input: string) => convertZone(from, to, input),
  })));
