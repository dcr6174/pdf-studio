import assert from 'node:assert/strict';
import {dataPointerRangeGuides} from '../lib/data-pointer-range-guides.ts';
import {runEverydayTool as run} from '../lib/everyday-tools.ts';
const counts=new Map();
for(const guide of dataPointerRangeGuides){
 counts.set(guide.tool,(counts.get(guide.tool)??0)+1);
 assert.equal(await run(guide.tool,guide.input),guide.expected,guide.slug);
}
assert.deepEqual([...counts.values()],[2,2,2]);
const unflatten=s=>run('json-pointer-unflatten',s);
const extract=s=>run('json-pointer-extract',s);
const flatten=s=>run('json-pointer-flatten',s);
const overlap=s=>run('csv-range-overlap-audit',s).then(JSON.parse);
const sources=['9007199254740993','true','null','"a\\rb"','-0','1.0','1e+1000',
 '{"":["ð",0,false,null],"/":{"~01":7},"constructor":{"__proto__":1}}'];
for(const source of sources)assert.equal(await flatten(await unflatten(await flatten(source))),await flatten(source));
assert.equal(await extract('/\n{"":0,"0":"numeric key"}'),'0');
assert.equal(await extract('/~01\n{"~1":"literal"}'),'"literal"');
assert.equal(await extract('ROOT\n-0'),'-0');
await assert.rejects(()=>extract('/~2\n{}'),/escaping/);
await assert.rejects(()=>extract('/2\n[0]'),/No value/);
await assert.rejects(()=>extract('/01\n[0]'),/without leading zeros/);
await assert.rejects(()=>extract('/a\n{"a":1,"a":2}'),/ambiguous/);
await assert.rejects(()=>unflatten('[{"path":"","kind":"array"},{"path":"/1","kind":"null","value":null}]'),/contiguous/);
await assert.rejects(()=>unflatten('[{"path":"","kind":"array"},{"path":"/1","kind":"null","value":null},{"path":"/1","kind":"object"}]'),/repeats/);
await assert.rejects(()=>unflatten('[{"path":"","kind":"object"},{"path":"/x/y","kind":"array"}]'),/existing object/);
await assert.rejects(()=>unflatten('[{"path":"","kind":"number","value":"1e–2"}]'),/invalid/);
await assert.rejects(()=>unflatten('[{"path":"","kind":"number","value":"2.2,"}]'),/invalid/);
await assert.rejects(()=>unflatten('[{"path":"/x","kind":"object"}]'),/root entry/);
const prefix='r\ns\ne\nr,s,e\n';
for(let variant=0;variant<100;variant++){
 const rows=Array.from({length:20},(_,i)=>{
  const a=(i*i+variant*3+i*variant)%17-8;
  return {resource:'secret-B10-'+((variant*variant+i)%3),start:a,end:a+1+(i*7+variant)%11,record:i+1};
 });
 const result=await overlap(prefix+rows.map(row=>[row.resource,row.start,row.end].join(',')).join('\n'));
 const allConflicts=new Map();
 for(const row of rows){
  const intersecting=rows.filter(other=>other.resource===row.resource&&(other.start<row.start||(other.start===row.start&&other.record<row.record))&&other.end>row.start);
  if(intersecting.length)allConflicts.set(row.record,intersecting.map(other=>other.record));
 }
 assert.equal(result.flaggedRecords,allConflicts.size);
 assert.equal(result.resourcesWithOverlaps,new Set(rows.filter(r=>allConflicts.has(r.record)).map(r=>r.resource)).size);
 assert.doesNotMatch(JSON.stringify(result),/secret-B10/);
 for(const f of result.findings){
  assert.ok(allConflicts.get(f.record).includes(f.conflictsWith));
  const a=rows[f.record-1],b=rows[f.conflictsWith-1];
  assert.equal(f.overlapLength,Math.min(a.end,b.end)-Math.max(a.start,b.start));
 }
}
const crowded=await overlap(prefix+Array(111).fill('A,0,1').join('\n'));
assert.equal(crowded.flaggedRecords,110);
assert.equal(crowded.omitted,10);
await assert.rejects(()=>overlap(prefix+'A,3,3'),/ascending/);
await assert.rejects(()=>overlap(prefix+',0,3'),/resource label/);
await assert.rejects(()=>overlap('r\nr\ne\nr,s,e\nA,1,4'),/three different/);
console.log('JSON/CSV review: six worked guides, precise number round trips, escaped pointers, malformed indices, 100 independently enumerated interval comparisons and output limits passed.');
