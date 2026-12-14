import assert from 'node:assert/strict';
import {
  BUSY_SAMPLES,CALENDAR_BYTES_LIMIT,CALENDAR_EVENTS_LIMIT,calendarExample,readBusyCalendar,takeBusySnapshot,busyText,
} from '../lib/calendar-busy-snapshot.ts';
const encode=(v)=>new TextEncoder().encode(v);
const open=(v)=>readBusyCalendar(encode(v));
const stamp=(m)=>Date.UTC(2026,11,15,0,m);
const work=BUSY_SAMPLES[0].body,night=BUSY_SAMPLES[1].body;
const workText=calendarExample('Share a workday');
const nightText=calendarExample('Clip an overnight booking');
assert.equal(workText,'Busy times (UTC)\nDate range: 2026-12-14 through 2026-12-14\n2026-12-14 09:00:00 to 2026-12-14 10:30:00\n2026-12-14 15:00:00 to 2026-12-14 15:30:00\n');
assert.equal(nightText,'Busy times (UTC)\nDate range: 2026-12-15 through 2026-12-15\n2026-12-15 00:00:00 to 2026-12-15 00:45:00\n');
assert.doesNotMatch(workText+nightText,/private|secret|invalid|ATTENDEE|SUMMARY|mailto|UID|DESCRIPTION|Confidential/i);
assert.equal(open(work).events,5);
assert.equal(open(work).notBlocking,2);
assert.deepEqual(open(work.replace(/\r\n/g,'\n')),open(work));
assert.deepEqual(takeBusySnapshot(open(night),'2026-12-15','2026-12-15'),[{start:stamp(0),end:stamp(45)}]);
assert.equal(takeBusySnapshot(open(night),'2026-12-17','2026-12-17').length,0);
assert.match(busyText([],'2026-12-17','2026-12-17'),/No busy times in this file/);
assert.throws(()=>takeBusySnapshot(open(night),'2026-12-17','2026-12-16'),/cannot/);
assert.throws(()=>takeBusySnapshot(open(night),'2026-12-01','2027-01-01'),/31 calendar days/);
assert.throws(()=>takeBusySnapshot(open(night),'2026-02-29','2026-12-01'),/invalid/);
assert.throws(()=>open(work.replace('SUMMARY:Private review','RRULE:FREQ=DAILY')),/Repeating/);
assert.throws(()=>open(work.replace('DTSTART:20261214T090000Z','DTSTART;TZID=Asia/Kolkata:20261214T090000')),/named time zones/);
assert.throws(()=>open(work.replace('DTSTART:20261214T090000Z','DTSTART;VALUE=DATE:20261214')),/All-day/);
assert.throws(()=>open(work.replace('DTEND:20261214T100000Z','DURATION:PT1H')),/inferred ends/);
assert.throws(()=>open(work.replace('DTSTART:20261214T090000Z','DTSTART:20261214T090000')),/floating time/);
assert.throws(()=>open(work.replace('DTEND:20261214T100000Z','DTEND:20261214T080000Z')),/ends before/);
assert.throws(()=>open(work.replace('UID:private-work-2','UID:private-work-1')),/same UID/);
assert.throws(()=>open(work.replace('VERSION:2.0','VERSION:2.0\r\nMETHOD:CANCEL')),/invitation/);
assert.throws(()=>open(work.replace('TRANSP:TRANSPARENT','TRANSP:UNKNOWN')),/unsupported transparency/);
assert.throws(()=>open(work.replace('END:VALARM','END:VCALENDAR')),/components/);
assert.throws(()=>readBusyCalendar(Uint8Array.from([0xff,0x00])),/valid UTF-8/);
assert.throws(()=>readBusyCalendar(new Uint8Array(CALENDAR_BYTES_LIMIT+1)),/512 KiB/);
const unicode=encode(work.replace('SUMMARY:Private review','SUMMARY:నమస్కారం'));
const offset=unicode.findIndex(x=>x>=128)+1;
const folded=new Uint8Array(unicode.length+3);
folded.set(unicode.subarray(0,offset));folded.set([13,10,32],offset);folded.set(unicode.subarray(offset),offset+3);
assert.deepEqual(readBusyCalendar(folded),open(work));
const tinyEvent=(i)=>'BEGIN:VEVENT\nUID:a'+i+'\nDTSTART:20261214T090000Z\nDTEND:20261214T100000Z\nEND:VEVENT\n';
const many=(n)=>'BEGIN:VCALENDAR\nVERSION:2.0\n'+Array.from({length:n},(_,i)=>tinyEvent(i)).join('')+'END:VCALENDAR\n';
assert.equal(open(many(CALENDAR_EVENTS_LIMIT)).events,4000);
assert.throws(()=>open(many(CALENDAR_EVENTS_LIMIT+1)),/4,000/);
for(let seed=0;seed<30;seed++){
 const source=Array.from({length:50},(_,i)=>{const a=(i*83+seed*57)%1510-45;return {start:stamp(a),end:stamp(a+1+(i*11+seed*19)%80)}});
 const merged=takeBusySnapshot({intervals:source,events:50,notBlocking:0},'2026-12-15','2026-12-15');
 for(let minute=0;minute<1440;minute++){
  const t=stamp(minute);
  assert.equal(source.some(x=>x.start<=t&&x.end>t),merged.some(x=>x.start<=t&&x.end>t));
 }
}
console.log('Calendar busy snapshot: two guide outputs, no metadata, fold/clip/merge, UTC and recurrence checks passed.');
