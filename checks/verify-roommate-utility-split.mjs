import assert from 'node:assert/strict';
import {splitRoommateUtilities as run, roommateSplitExamples as examples, roommateSplitCsv as csv} from '../lib/roommate-utility-split.ts';
const [move,equal]=examples.map(x=>x.input);
assert.deepEqual(run(move).rows.map(p=>[p.days,p.fixed,p.usage,p.total]),[[30,3000,12000,15000],[15,3000,6000,9000]]);
assert.deepEqual(run(equal).rows.map(p=>[p.days,p.fixed,p.usage,p.total]),[[5,334,1668,2002],[3,334,1667,2001],[2,333,1667,2000]]);
assert.equal(run(move).total,24000);
assert.equal(run(equal).total,6003);
assert.equal(run({...move,start:'2028-02-28',end:'2028-03-01',people:move.people.map(p=>({...p,from:''}))}).billDays,3);
assert.throws(()=>run({...move,fixed:'1.001'}),/decimal point/);
assert.throws(()=>run({...move,start:'2026-02-30'}),/valid dates/);
assert.throws(()=>run({...move,start:'2026-07-01'}),/billing period/);
assert.throws(()=>run({...move,people:[move.people[0],{name:'Later',from:'2026-07-01',to:'2026-07-20'}]}),/no days/);
assert.throws(()=>run({...move,people:[move.people[0],{name:'Reverse',from:'2026-06-21',to:'2026-06-20'}]}),/last day/);
assert.throws(()=>run({...move,people:[move.people[0]]}),/2 to 12/);
assert.throws(()=>run({...move,fixed:'',usage:''}),/above zero/);
const spoof={...move,people:[{name:'=1+1',from:'2026-04-01',to:''},move.people[1]]};
assert.equal(run(spoof).rows[0].days,30);
assert.match(csv(run(spoof),'INR'),/"'=1\+1",INR,30,30\.00,120\.00,150\.00/);
for(let n=2;n<=12;n++)for(let m=1;m<40;m++){
 const p=run({...move,fixed:String(m),usage:String(m+1)+'.01',people:Array.from({length:n},(_,i)=>({name:'',from:'2026-06-'+String(i+1).padStart(2,'0'),to:''}))});
 assert.equal(p.rows.reduce((sum,row)=>sum+row.total,0),p.total);
 assert.equal(p.rows.reduce((sum,row)=>sum+row.fixed,0),m*100);
 assert.equal(p.rows.reduce((sum,row)=>sum+row.usage,0),(m+1)*100+1);
}
console.log('PASS: both worked guides, leap day, exact component totals and 429 allocation scenarios, invalid/empty period, money limits, CSV formula neutralization');
