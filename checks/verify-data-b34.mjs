import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calendarCap,calendarEventsCsv,opmlSubscriptionsCsv,strictDataBytes,vCardContacts} from '../lib/data-b34.ts';
const cases=JSON.parse(readFileSync(new URL('./data-b34-cases.json',import.meta.url)));
const fixture=name=>readFileSync(new URL('../public/samples/data-b34/'+name,import.meta.url),'utf8');
const input=fixture('overnight-rehearsal.ics'), card=fixture('studio-contact.vcf');
for(const c of cases){
 if(c.tool==='ics-events-to-csv'){
  const r=calendarEventsCsv(fixture(c.asset));
  assert.equal(r.count,1);
  assert.equal(r.output,'Kind,Start,End exclusive,Duration seconds,Summary\r\n'+c.expected+'\r\n');
 }else if(c.tool==='vcard-contacts-to-json'){
  const r=vCardContacts(fixture(c.asset));
  assert.deepEqual(JSON.parse(r.output),c.expected);
  assert.equal(r.count,c.expected.length);
 }
}
assert(!calendarEventsCsv(input).output.includes('PrivateB34Alarm'));
assert.equal(calendarEventsCsv(input.replace('SUMMARY:Stage\\,\r\n  sound','SUMMARY:\t=SUM(1)')).output.split('\r\n')[1].split(',').at(-1),"'\t=SUM(1)");
assert.throws(()=>calendarEventsCsv(input.replace('DTEND:20261221T004500Z','DURATION:PT75M')),/inferred ends/);
assert.throws(()=>calendarEventsCsv(input.replace('DTEND:20261221T004500Z','DTEND;TZID=America\/New_York:20261221T004500')),/Time zones/);
assert.throws(()=>calendarEventsCsv(input.replace('DTEND:20261221T004500Z','DTEND:20260230T004500Z')),/invalid/);
assert.throws(()=>calendarEventsCsv(input.replace('BEGIN:VALARM','RRULE:FREQ=WEEKLY\r\nBEGIN:VALARM')),/Recurring/);
assert.throws(()=>calendarEventsCsv(input.replace('END:VEVENT','END:VEVENT\r\nBEGIN:VEVENT\r\nUID:rehearsal@example.invalid\r\nDTSTART:20261220T000000Z\r\nDTEND:20261220T010000Z\r\nEND:VEVENT')),/unique UID/);
assert.throws(()=>vCardContacts(card.replace('VERSION:3.0','VERSION:2.1')),/vCard 3.0 or 4.0/);
assert.throws(()=>vCardContacts(card.replace('FN:','FN;ENCODING=QUOTED-PRINTABLE:')),/legacy encoding/);
assert.throws(()=>vCardContacts(card.replace('END:VCARD','FN:Duplicate\r\nEND:VCARD')),/one nonempty/);
assert.equal(JSON.parse(vCardContacts(card.replace('+1-555-0100','00015550100')).output)[0].phones[0],'00015550100');
assert(!vCardContacts(fixture('multilingual-contacts.vcf')).output.includes('PrivateB34Note'));
assert.throws(()=>strictDataBytes(Uint8Array.of(0xc0,0xae).buffer,calendarCap),/UTF-8/);
assert.throws(()=>strictDataBytes(new ArrayBuffer(calendarCap+1),calendarCap),/512 KiB/);
assert.throws(()=>opmlSubscriptionsCsv('<!DOCTYPE opml SYSTEM "https://example.invalid/blocked">'),/DTD/);
assert.throws(()=>opmlSubscriptionsCsv('<?xml-stylesheet href="https://example.invalid/blocked"?>'),/processing instruction/);
console.log('Calendar and contact fixture outputs and negative limits pass; OPML pre-parser guards pass. Native OPML via browser suite.');
