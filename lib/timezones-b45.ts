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

export type TimezoneTool = {
  slug: string; title: string; category: string; description: string; sample: string; label: string;
  run: (input: string) => Promise<string>;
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
    run: async (input: string) => (await import('./timezone-engine-b45.ts')).convertZone(from, to, input),
  })));
