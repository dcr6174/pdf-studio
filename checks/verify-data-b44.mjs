import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {weeklyAvailability,groupedPairChecklist,reverseLookupAudit,readDataB44} from '../lib/data-b44.ts';
import {dataB44Guides} from '../lib/data-b44-guides.ts';
import {dataB44Sample} from '../lib/data-b44-samples.ts';

const WEEK='csv-weekly-availability-intersection',PAIR='csv-grouped-pair-checklist',REVERSE='json-reverse-lookup-audit';
const span=(start,end,minutes)=>({start,end,minutes});
const week=(entries)=>({people:2,days:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(day=>({day,windows:entries[day]??[]}))});
const expected={
 'rehearsal.csv':week({Mon:[span('18:30','19:00',30),span('20:00','20:30',30)],Wed:[span('18:45','19:30',45)]}),
 'lab-night.csv':week({Fri:[span('23:30','24:00',30)],Sat:[span('00:15','00:45',30)]}),
 'stock-count.csv':{required:4,covered:3,missing:[{group:'West',item:'Tape'}],duplicates:[{group:'East',item:'Kit',records:[1,2]}],unexpected:[{group:'West',item:'Glue',records:[5]}]},
 'translations.csv':{required:4,covered:1,missing:[{group:'Intro',item:'en'},{group:'Help',item:'te'},{group:'Help',item:'en'}],duplicates:[],unexpected:[{group:'Intro',item:'hi',records:[2]}]},
 'cupboards.json':{entries:3,distinctValues:2,collisions:[{value:'North',keys:['cupboard-a','cupboard-b']}]},
 'captions.json':{entries:4,distinctValues:3,collisions:[{value:'దారి',keys:['navigation','directions']}]},
};
const params={'stock-count.csv':['depot','part','East|West','Kit|Tape'],'translations.csv':['section','locale','Intro|Help','te|en']};
function output(slug,raw,name){
 return JSON.parse((slug===WEEK?weeklyAvailability(raw):slug===PAIR?groupedPairChecklist(raw,...params[name]):reverseLookupAudit(raw)).text);
}
assert.equal(dataB44Guides.length,6);
assert.equal(new Set(dataB44Guides.map(g=>g.slug)).size,6);
for(const guid of dataB44Guides){
 const name=guid.sampleAsset.split('/').at(-1);
 const raw=readFileSync(new URL('../public'+guid.sampleAsset,import.meta.url),'utf8');
 assert.deepEqual(output(guid.tool,raw,name),expected[name],name);
}
for(const slug of [WEEK,PAIR,REVERSE]){
 const [f]=dataB44Sample(slug);
 assert.deepEqual(output(slug,await readDataB44(f),f.name),expected[f.name]);
}
const header='person,Mon,Tue,Wed,Thu,Fri,Sat,Sun\n';
const two=(a,b)=>header+'A,'+a+',,,,,,\nB,'+b+',,,,,,\n';
assert.deepEqual(JSON.parse(weeklyAvailability(two('07:30-08:00;08:00-08:45','08:00-08:30')).text),week({Mon:[span('08:00','08:30',30)]}));
assert.equal(weeklyAvailability(two('07:30-08:00','08:00-08:30')).windows,0);
assert.throws(()=>weeklyAvailability(two('23:30-00:15','08:00-08:30')),/overnight/);
assert.throws(()=>weeklyAvailability(two('23:30-24:10','08:00-08:30')),/24-hour/);
assert.throws(()=>weeklyAvailability(two('','07:30-24:01')),/24-hour/);
assert.throws(()=>weeklyAvailability(two('08:00-09:00','08:00-09:30').replace('\nB,','\nA,')),/unique person/);
assert.equal(groupedPairChecklist('a,b\n','a','b','A|B','X').missing,2);
assert.throws(()=>groupedPairChecklist('a,b\n','a','b','A|A','X'),/distinct labels/);
assert.throws(()=>groupedPairChecklist('a,b\n','a','a','A','X'),/distinct exact/);
assert.equal(groupedPairChecklist('a,b\n"a,b",c\na,"b,c"','a','b','a,b|a','c|b,c').missing,2);
assert.equal(reverseLookupAudit('{"a":"north","b":"North"}').collisions,0);
assert.throws(()=>reverseLookupAudit('{"a":"x","a":"x"}'),/Duplicate/);
assert.throws(()=>reverseLookupAudit('{"a":42}'),/Every value/);
assert.throws(()=>reverseLookupAudit('{"a":"\\ud800"}'),/control characters/);
assert.throws(()=>reverseLookupAudit('{"a":{"b":"x"}}'),/Every value/);
await assert.rejects(()=>readDataB44(new File([new Uint8Array([0xc0,0xaf])],'bad.csv')),/UTF-8/);
// Minute-grid oracle independent of the range merge/intersection, 100 fixtures.
let seed=844;
const next=(n)=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)%n;
const hm=(m)=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
for(let trial=0;trial<100;trial++){
 const people=Array.from({length:2+next(5)},()=>Array.from({length:1+next(5)},()=>{const a=next(80);return [a,a+1+next(25)];}));
 const csv=header+people.map((ranges,i)=>i+','+ranges.map(([a,b])=>hm(a)+'-'+hm(b)).join(';')+',,,,,,').join('\n');
 const observed=JSON.parse(weeklyAvailability(csv).text).days[0].windows;
 const wanted=[];let start=-1;
 for(let m=0;m<=110;m++){
  const yes=people.every(ranges=>ranges.some(([a,b])=>a<=m&&m<b));
  if(yes&&start<0)start=m;
  if(!yes&&start>=0){wanted.push(span(hm(start),hm(m),m-start)); start=-1;}
 }
 assert.deepEqual(observed,wanted,'minute oracle trial '+trial);
}
console.log('B44 data: six exact guide outputs, shipped defaults, hostile input limits, and 100 independent time-window oracles passed.');
