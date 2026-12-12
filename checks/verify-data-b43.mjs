import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {intervalIntersections,dependencyWaves,unsafeIntegerLiterals,readDataB43} from '../lib/data-b43.ts';
import {dataB43Guides} from '../lib/data-b43-guides.ts';
import {dataB43Sample} from '../lib/data-b43-samples.ts';

const [INTERVAL,WAVES,INTEGER]=['csv-cross-list-interval-intersection','csv-dependency-waves','json-unsafe-integer-literal-audit'];
const options={
 'rooms.csv':['site','room','side','start','end'],
 'sensors.csv':['station','channel','list','from','to'],
 'zine.csv':['task','requires'],
 'exhibit.csv':['step','needs'],
};
const pair=(leftRecord,rightRecord,start,end)=>({leftRecord,rightRecord,start,end});
const info={
 'rooms.csv':{records:5,intersections:[pair(1,2,8,10),pair(5,3,15,18)]},
 'sensors.csv':{records:5,intersections:[pair(2,1,26,35),pair(2,5,21,23)]},
 'zine.csv':{waves:[['Edit','Art','Labels'],['Print'],['Pack']],implicitTasks:[],blocked:[]},
 'exhibit.csv':{waves:[['Measure','Signage'],['Order']],implicitTasks:['Measure'],blocked:[
  {task:'Mount',waitingFor:['Approval']},{task:'Approval',waitingFor:['Inspect']},{task:'Inspect',waitingFor:['Approval']}
 ]},
 'ids.json':{plainIntegerLiterals:3,findings:[
  {pointer:'/rows/1/id',direction:'above safe range'},{pointer:'/rows/3/id',direction:'below safe range'}
 ]},
 'counters.json':{plainIntegerLiterals:3,findings:[{pointer:'/samples/lab~1east~02/counter',direction:'above safe range'}]},
};
const engines={[INTERVAL]:intervalIntersections,[WAVES]:dependencyWaves,[INTEGER]:unsafeIntegerLiterals};
const seen=new Set();
for(const guide of dataB43Guides){
 const asset=guide.sampleAsset.split('/').at(-1);
 const bytes=await readFile(new URL('../public'+guide.sampleAsset,import.meta.url));
 const loaded=await readDataB43(new File([bytes],asset));
 const report=engines[guide.tool](loaded,...(options[asset]??[]));
 assert.deepEqual(JSON.parse(report.text),info[asset]);
 if(!seen.has(guide.tool)){
  assert.equal(await dataB43Sample(guide.tool)[0].text(),loaded);
  seen.add(guide.tool);
 }
}
assert.equal(seen.size,3);
assert.equal(dataB43Guides.length,6);
const args=['a','b','side','s','e'];
const header='a,b,side,s,e\n';
assert.throws(()=>intervalIntersections(header+'A,B,other,1,2\n',...args),/left or right/);
assert.throws(()=>intervalIntersections(header+'A,B,left,3,3\n',...args),/less than/);
assert.throws(()=>intervalIntersections(header+'A,B,left,3,1e2\n',...args),/whole-number/);
assert.throws(()=>intervalIntersections(header+('A,B,left,1,3\n').repeat(51)+('A,B,right,2,3\n').repeat(51),...args),/2,500/);
assert.throws(()=>intervalIntersections(header+('A,B,left,1,3\n').repeat(1001),...args),/1,000/);
assert.throws(()=>dependencyWaves('task,requires\n x,\n , x\n','task','requires'),/nonblank/);
assert.deepEqual(JSON.parse(dependencyWaves('task,requires\nA,A\nB,A\nC,\n','task','requires').text),{
 waves:[['C']],implicitTasks:[],blocked:[{task:'A',waitingFor:['A']},{task:'B',waitingFor:['A']}]
});
assert.deepEqual(JSON.parse(unsafeIntegerLiterals('-9007199254740992').text),{
 plainIntegerLiterals:1,findings:[{pointer:'',direction:'below safe range'}]
});
assert.throws(()=>unsafeIntegerLiterals('{"a":1,"\\u0061":2}'),/Duplicate JSON keys/);
assert.throws(()=>unsafeIntegerLiterals('{"x":'+('['.repeat(41))+'1'+(']'.repeat(41))+'}'),/nesting levels/);
assert.throws(()=>unsafeIntegerLiterals('{"'+'a'.repeat(5000)+'":1}'),/no longer than/);
assert.throws(()=>unsafeIntegerLiterals('{"a":01}'),/syntactically valid/);
await assert.rejects(readDataB43(new File([Uint8Array.of(0xc0,0xa1)],'bad.csv')),/UTF-8/);
await assert.rejects(readDataB43(new File([new Uint8Array(262145)],'too-big.json')),/256 KiB/);

// Independent discrete oracle: an integer-start intersection is the consecutive set of ticks common to two records.
let seed=2468127;const rand=max=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8)%max;
for(let trial=0;trial<180;trial++){
 const intervals=Array.from({length:16},()=>{const s=rand(12);return {a:rand(2),b:rand(2),side:rand(2)?'left':'right',s,e:s+1+rand(8)};});
 const csv=header+intervals.map(({a,b,side,s,e})=>[a,b,side,s,e].join(',')).join('\n');
 const oracle=[];
 intervals.forEach((l,i)=>intervals.forEach((r,j)=>{
  if(l.side!=='left'||r.side!=='right'||l.a!==r.a||l.b!==r.b)return;
  const ticks=Array.from({length:20},(_,t)=>t).filter(t=>l.s<=t&&t<l.e&&r.s<=t&&t<r.e);
  if(ticks.length)oracle.push(pair(i+1,j+1,ticks[0],ticks.at(-1)+1));
 }));
 assert.deepEqual(JSON.parse(intervalIntersections(csv,...args).text).intersections,oracle);
}

console.log('Batch 43 data: 6 native fixtures, limits, exact integers, and 180 independent overlap oracles passed');
