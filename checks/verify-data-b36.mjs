import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {calendarFromCsv,shareVcards,readDataB36} from '../lib/data-b36.ts';

const read=async name=>readFile(new URL('../public/samples/data-b36/'+name,import.meta.url),'utf8');
const instant=new Date('2026-01-01T03:04:05Z');
const unfold=text=>text.replace(/\r\n[ \t]/g,'').split('\r\n');
const verifyLines=text=>{
 assert.equal(text.match(/(?<!\r)\n/g),null);
 assert.ok(text.endsWith('\r\n'));
 assert.ok(text.split('\r\n').every(line=>Buffer.byteLength(line)<=75));
};

const workshop=await calendarFromCsv(await read('utc-workshop.csv'),instant);
verifyLines(workshop.output);
assert.equal(workshop.count,2);
const calendar=unfold(workshop.output);
for(const x of ['VERSION:2.0','DTSTAMP:20260101T030405Z','DTSTART:20260615T090000Z','DTEND:20260615T093000Z','DTSTART:20260615T100000Z','DTEND:20260615T110000Z','SUMMARY:Volunteer briefing\\, room A','LOCATION:Hall\\; floor 2','SUMMARY:'+'తెలుగు పఠనం '.repeat(8)])assert.ok(calendar.includes(x),x);
const ids=calendar.filter(x=>x.startsWith('UID:'));
assert.equal(new Set(ids).size,2);
assert.deepEqual(unfold((await calendarFromCsv(await read('utc-workshop.csv'),new Date())).output).filter(x=>x.startsWith('UID:')),ids);
const closure=await calendarFromCsv(await read('room-closure.csv'),instant);
assert.ok(unfold(closure.output).includes('DTSTART;VALUE=DATE:20280228'));
assert.ok(unfold(closure.output).includes('DTEND;VALUE=DATE:20280301'));
assert.equal(closure.count,1);
for(const s of [
 'title,start,end\nBad,2026-02-29,2026-03-01',
 'title,start,end\nBad,2028-02-29,2028-02-29',
 'title,start,end\nBad,2028-02-29,2028-03-01T12:00:00Z',
 'title,start,end\nBad,2028-02-29T12:00:00+05:30,2028-03-01T12:00:00+05:30',
 'title,start,end\nA,2028-02-29,2028-03-01\nA,2028-02-29,2028-03-01',
]) await assert.rejects(calendarFromCsv(s,instant));
const escaped=await calendarFromCsv('title,start,end\n"Safety\nATTENDEE:ignored",2028-02-29,2028-03-01',instant);
assert.ok(unfold(escaped.output).includes('SUMMARY:Safety\\nATTENDEE:ignored'));
assert.ok(!unfold(escaped.output).some(x=>x.startsWith('ATTENDEE:')));

const roster=shareVcards(await read('private-roster.vcf'),'Names only');
assert.equal(roster.output,'BEGIN:VCARD\r\nVERSION:4.0\r\nFN:River Park\\, volunteer\r\nEND:VCARD\r\n');
const handoff=await read('contact-handoff.vcf');
const both=shareVcards(handoff,'Names, email and phone');
verifyLines(both.output);
assert.equal(both.count,2);
assert.deepEqual(unfold(both.output),[
 'BEGIN:VCARD','VERSION:4.0','FN:మీనా','EMAIL:team@example.test','TEL;VALUE=text:+1-555-0101','END:VCARD',
 'BEGIN:VCARD','VERSION:4.0','FN:Jordan Example','EMAIL:alternate@example.test','TEL;VALUE=text:555 0102','END:VCARD','',
]);
assert.ok(!shareVcards(handoff,'Names and email').output.includes('TEL'));
assert.ok(!shareVcards(handoff,'Names and phone').output.includes('EMAIL'));
const legacy=String.raw`FN:First\\Last\, Junior`;
const prep=(f,extra='')=>'BEGIN:VCARD\nVERSION:4.0\n'+f+'\n'+extra+'END:VCARD';
const slashes=prep(legacy);
assert.ok(unfold(shareVcards(prep('FN:Name','TEL;TYPE=cell:+1 555 0102\n'),'Names and phone').output).includes('TEL;VALUE=text:+1 555 0102'));
assert.ok(unfold(shareVcards(prep('FN:Name','TEL:tel:+1-555-0102\n'),'Names and phone').output).includes('TEL;VALUE=text:+1-555-0102'));
assert.ok(unfold(shareVcards(slashes,'Names only').output).includes(legacy));
for(const s of ['not a contact',prep('FN:one','FN:two\n'),prep('FN;ENCODING=b:Zm9v'),prep('FN:Name','EMAIL:x\n'),prep('FN:Name','TEL;VALUE=uri:https://example.test\n')])assert.throws(()=>shareVcards(s,'Names, email and phone'));
assert.ok(!shareVcards(prep('FN:Name','TEL;VALUE=uri:https://example.test\n'),'Names only').output.includes('https'));
await assert.rejects(readDataB36(new File([new Uint8Array([0xc3,0x28])],'invalid.csv'),100),/UTF-8/);
await assert.rejects(readDataB36(new File(['123456'],'oversized.csv'),5),/size limit/);
console.log('PASS: exact calendar/vCard outputs, RFC content-line folding, no property injection, dates/duplicates, channel privacy, wrong encoding and file bounds.');
