import assert from 'node:assert/strict';
import {fixedInstant,eventDistance,clocksAt,viewportPixels,runPracticalB28} from '../lib/practical-b28.ts';
import {practicalB28Guides} from '../lib/practical-b28-guides.ts';
const now=Date.parse('2026-12-12T12:00:00Z');
assert.equal(eventDistance(now,now-2000).display,'0d 00:00:02');
assert.equal(eventDistance(now,now).direction,'Event time');
assert.equal(eventDistance(now,now+5000).direction,'Since the event');
assert.equal(eventDistance(now,now+5000).display,'0d 00:00:05');
assert.equal(eventDistance(fixedInstant('2026-12-10T09:00','+05:30'),fixedInstant('2026-12-12T04:30','Z')).display,'2d 01:00:00');
assert.equal(fixedInstant('2026-02-28T23:25','-10:00'),Date.parse('2026-03-01T09:25:00Z'));
for(const [local,offset] of [['2026-02-29T12:00','Z'],['2026-06-01T24:00','Z'],['2026-01-01T00:00','+14:01'],['2026-01-01T00:00','-00:00'],['2026-01-01T00:00','foo'],['2100-01-01T00:00','Z'],['','Z']])assert.throws(()=>fixedInstant(local,offset));
const clocks=(zones,t)=>clocksAt(zones,Date.parse(t)).map(row=>[row.date,row.clock]);
assert.deepEqual(clocks(['Asia/Kolkata','Asia/Kathmandu'],'2026-01-15T18:45:00Z'),[['2026-01-16','00:15:00'],['2026-01-16','00:30:00']]);
for(const [date,ny,london] of [['2026-01-15','08:00:00','13:00:00'],['2026-07-15','09:00:00','14:00:00']])
 assert.deepEqual(clocks(['America/New_York','Europe/London'],date+'T13:00:00Z'),[[date,ny],[date,london]]);
assert.deepEqual(clocks(['America/New_York'],'2026-03-08T06:59:59Z'),[['2026-03-08','01:59:59']]);
assert.deepEqual(clocks(['America/New_York'],'2026-03-08T07:00:00Z'),[['2026-03-08','03:00:00']]);
assert.throws(()=>clocksAt(['UTC','UTC'],now));
assert.throws(()=>clocksAt(['Not/AZone'],now));
assert.throws(()=>clocksAt([],now));
assert.deepEqual(viewportPixels('390','844','80','vw'),{basis:390,pixels:312});
assert.deepEqual(viewportPixels('390','960','80','vw'),{basis:390,pixels:312});
for(const [w,h] of [['390','844'],['844','390']]){
 assert.deepEqual(viewportPixels(w,h,'40','vmin'),{basis:390,pixels:156});
 assert.deepEqual(viewportPixels(w,h,'40','vmax'),{basis:844,pixels:337.6});
}
assert.equal(viewportPixels('1','1','0.0001','vh').pixels,0.000001);
assert.equal(viewportPixels('390','844','1','vh').pixels,8.44);
for(const args of [['0','844','1','vw'],['390','16385','1','vw'],['390','844','1.00001','vw'],['390','844','1001','vw'],['390','844','1','svw'],['390','844','1e2','vw']])assert.throws(()=>viewportPixels(...args));
for(const [tool,sample,expected] of [
 ['event-countdown','2026-12-12T12:00 Z 2026-12-12T11:58','0d 00:02:00'],
 ['world-clock','2026-01-15T18:45 Asia/Kolkata Asia/Kathmandu','00:30:00'],
 ['css-viewport-unit-calculator','390 844 80 vw','312'],
]) assert.ok(runPracticalB28(tool,sample).includes(expected));
assert.equal(practicalB28Guides.length,6);
assert.equal(new Set(practicalB28Guides.map(g=>g.slug)).size,6);
console.log('Practical B28 guide vectors, DST transition, range bounds and samples passed.');
