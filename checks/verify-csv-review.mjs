import assert from 'node:assert/strict';
import {csvReviewGuides} from '../lib/csv-review-guides.ts';
import {runEverydayTool as run} from '../lib/everyday-tools.ts';
const counts=new Map();
for(const guide of csvReviewGuides){
 counts.set(guide.tool,(counts.get(guide.tool)??0)+1);
 assert.equal(await run(guide.tool,guide.input),guide.expected,guide.slug);
}
assert.deepEqual([...counts.values()],[2,2,2]);
const gap=async s=>JSON.parse(await run('csv-sequence-gap-report',s));
const audit=async s=>JSON.parse(await run('csv-key-conflict-audit',s));
const mock=s=>run('mock-csv-generator',s);
assert.deepEqual((await gap('id\n0\n999999999999\nid\n500000000000')).gaps,[
 {from:0,through:499999999999,count:500000000000},{from:500000000001,through:999999999999,count:499999999999},
]);
const many=await gap('id\n0\n300\nid\n'+Array.from({length:150},(_,i)=>2*i+1).join('\n'));
assert.equal(many.gapCount,151);
assert.equal(many.omittedGaps,51);
for(let start=0;start<5;start++)for(let end=start;end<14;end++){
 const rows=[0,2,2,3,5,11,13,13];
 const expected=Array.from({length:end-start+1},(_,i)=>i+start).filter(x=>!rows.includes(x));
 const result=await gap('id\n'+start+'\n'+end+'\nid\n'+rows.join('\n'));
 assert.deepEqual(result.gaps.flatMap(g=>Array.from({length:g.count},(_,i)=>i+g.from)),expected);
 assert.equal(result.missing,expected.length);
}
await assert.rejects(()=>gap('id\n4\n1\nid\n4'),/ascending/);
await assert.rejects(()=>gap('id\n0\n12\nid\n3.4'),/decimal digits/);
await assert.rejects(()=>gap('id\n0\n12\nid\n'),/data record/);
await assert.rejects(()=>gap('id\n0\n12\nid\n"4"x'),/closing quote/);
assert.equal((await audit('a,b\nvalue\na,b,value\n"x,y",z,1\nx,"y,z",2')).conflictingRecords,0);
const conflict=await audit('key\nlabel\nkey,label\nsecret1,"first\nline"\nsecret1,"different\nline"');
assert.equal(conflict.conflictingRecords,1);
assert.doesNotMatch(JSON.stringify(conflict),/secret|different|first\\n/);
assert.equal((await audit('key\nv\nkey,v\nx,0\n'+Array(80).fill('x,1').join('\n'))).omitted,5);
await assert.rejects(()=>audit('key\nkey\nkey,v\nx,0'),/outside/);
assert.equal(await mock('1\n4294967295\nx\nblank'),'x\r\n""');
await assert.rejects(()=>mock('501\n0\nx\nid'),/500/);
await assert.rejects(()=>mock('1\n4294967296\nx\nid'),/seed/);
await assert.rejects(()=>mock('1\n0\n=x\nid'),/distinct names/);
await assert.rejects(()=>mock('1\n0\nx\nemail'),/type id/);
await assert.rejects(()=>mock('1\n0\nx\nid\nflag'),/two schema records/);
console.log('CSV data review: six exact guides, bounded range oracle, composite keys, no value echo, shape validation, and seeded outputs passed.');
