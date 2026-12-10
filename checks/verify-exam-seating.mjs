import assert from 'node:assert/strict';
import {SAMPLE_IDS,SAMPLE_ROOMS,buildSeatingPlan,seatingCsv} from '../lib/exam-seating.ts';

const sample=buildSeatingPlan(SAMPLE_IDS,SAMPLE_ROOMS,false);
assert.deepEqual([sample.total,sample.usable,sample.vacant,sample.reserved],[7,10,3,0]);
assert.deepEqual(sample.rooms.map(r=>r.assigned),[6,1]);
assert.deepEqual(sample.rooms[1].seats[0],{code:'R1-D1',row:1,column:1,student:'ST-027',reserved:false});
assert.deepEqual(buildSeatingPlan(SAMPLE_IDS,SAMPLE_ROOMS,false),sample);
const six='01\n02\n03\n04\n05\n06';
const spaced=buildSeatingPlan(six,'Hall C | 4 × 3',true);
assert.deepEqual([spaced.total,spaced.usable,spaced.vacant,spaced.reserved],[6,6,0,6]);
assert.ok(spaced.rooms[0].seats[1].reserved);
assert.equal(spaced.rooms[0].seats[2].student,'02');
for(const {student,row,column} of spaced.rooms[0].seats){
  if(!student)continue;
  assert.ok(spaced.rooms[0].seats.filter(v=>Math.abs(row-v.row)+Math.abs(column-v.column)===1).every(v=>v.reserved));
}
const odd=buildSeatingPlan('A\nB\nC\nD\nE','Odd | 3x3',true);
assert.equal(odd.usable,5);
assert.equal(odd.rooms[0].seats[8].student,'E');
assert.throws(()=>buildSeatingPlan(six+'\n07','Hall C | 4x3',true),/Need 1 more usable desk/);
assert.throws(()=>buildSeatingPlan('AbC\nabc','Hall | 1x2',false),/duplicates/);
assert.throws(()=>buildSeatingPlan('XYZ','Room | 1x2\nroom | 1x2',false),/duplicates/);
assert.throws(()=>buildSeatingPlan('@X','Hall | 1x2',false),/start with/);
assert.throws(()=>buildSeatingPlan('X','Hall | 21x3',false),/1–20/);
assert.throws(()=>buildSeatingPlan('X',Array.from({length:5},(_,i)=>'Hall '+i+' | 20x12').join('\n'),false),/1,000/);
const csv=seatingCsv(spaced);
assert.ok(csv.startsWith('\uFEFFRoom,Seat,Row,Desk,Student ID,Status\r\n'));
assert.ok(csv.includes('"Hall C",R1-D1,1,1,"01",Assigned'));
assert.ok(csv.includes('"Hall C",R1-D2,1,2,"",Reserved'));
const malicious=seatingCsv(buildSeatingPlan('ID','="Demo", 台北 | 1x2',false));
assert.ok(malicious.includes('"\'= ""Demo""'.replace("= ","=")));
assert.ok(malicious.includes('台北'));
assert.ok(malicious.includes('"",Vacant'));
console.log('PASS: deterministic assignments, exact room/desk/capacity fixtures, duplicate rejection, CSV quoting, preserved IDs and formula neutralization.');
