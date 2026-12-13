import assert from 'node:assert/strict';
import {calculateAge,localAgeToday,readAgeDate} from '../lib/age-calendar.ts';
import {getEverydayTool,runEverydayTool} from '../lib/everyday-tools.ts';
import {ageWorkedGuides} from '../lib/age-worked-guides.ts';

const p=calculateAge('1990-08-17','2026-07-01');
assert.deepEqual(p,{years:35,months:10,days:14,totalDays:13102,birthdayToday:false,next:'2026-08-17',untilBirthday:47,nextAge:36});
const m=calculateAge('2004-02-29','2025-02-28','mar-1');
assert.deepEqual(m,{years:20,months:11,days:30,totalDays:7670,birthdayToday:false,next:'2025-03-01',untilBirthday:1,nextAge:21});
const f=calculateAge('2004-02-29','2025-02-28','feb-28');
assert.deepEqual(f,{years:21,months:0,days:0,totalDays:7670,birthdayToday:true,next:'2025-02-28',untilBirthday:0,nextAge:21});
assert.equal(calculateAge('2004-02-29','2025-03-01','mar-1').birthdayToday,true);
assert.equal(calculateAge('2004-02-29','2024-02-29','mar-1').years,20);
assert.equal(calculateAge('2026-01-31','2026-02-28').months,1); // Calendar month clamps to final day.
assert.equal(calculateAge('2026-01-31','2026-03-31').months,2);
assert.equal(calculateAge('2026-01-31','2026-03-31').days,0);
assert.equal(calculateAge('0099-12-31','0100-01-01').totalDays,1);
assert.equal(calculateAge('2026-03-07','2026-03-10').totalDays,3);
assert.equal(calculateAge('9990-03-20','9999-03-21').next,null);
assert.equal(calculateAge('2026-09-23','2026-09-23').nextAge,0);
assert.equal(localAgeToday(new Date(2026,6,1,23,59)),'2026-07-01');
for(const v of ['0000-01-01','0001-00-01','0100-02-29','1900-02-29','2100-02-29','2026-04-31','2026-1-01','2026-01-00','2026-13-01','2026-01-01T00:00Z','2026-01-01\n']){
 assert.equal(readAgeDate(v),null,v);
 assert.throws(()=>calculateAge(v,'2026-05-01'),/valid calendar dates/);
}
assert.ok(readAgeDate('2000-02-29'));
assert.throws(()=>calculateAge('2027-08-11','2026-12-01'),/on or after/);
assert.throws(()=>calculateAge('2026-08-11','2026-12-01','roll-forward'),/rule/);
assert.equal(ageWorkedGuides.length,2);
const tool=getEverydayTool('age-calculator');
assert.ok(tool&&tool.sample==='1990-08-17 2026-07-01');
assert.equal(await runEverydayTool('age-calculator',tool.sample),'35 years, 10 months, 14 days');
console.log('Age Calculator: both worked examples, native registry, both leap rules, month ends, Gregorian centuries, DST and invalid ordering passed.');
