import assert from 'node:assert/strict';
import {batch17DataGuides as guides} from '../lib/batch17-data-guides.ts';
import {runEverydayTool as run} from '../lib/everyday-tools.ts';
assert.equal(guides.length,6);
for(const g of guides){
 if(g.tool==='csv-inspector'){
  assert.deepEqual(JSON.parse(await run(g.tool,g.input)).normalizedHeaderReview,JSON.parse(g.expected),g.slug);
  assert.equal(await run('csv-normalized-header-collisions',g.input),g.expected,g.slug);
 }else assert.equal(await run(g.tool,g.input),g.expected,g.slug);
}
const audit='csv-normalized-header-collisions', ranges='csv-group-decimal-extrema', bytes='ndjson-record-byte-budget';
assert.deepEqual(JSON.parse(await run(audit,'"a,b"," A,b "\r\nx,y')), {columns:2,blankColumns:[],collisionColumns:[[1,2]]});
await assert.rejects(()=>run(audit,'a,b\n1,2,3'));
await assert.rejects(()=>run(ranges,'id\namount\nid,amount\n1,1.0e5'),/CSV record 2/);
await assert.rejects(()=>run(ranges,'id\namount\nid,amount\n1, '),/nonblank decimal/);
await assert.rejects(()=>run(bytes,'8\n{"x":0,"x":1}'),/Line 1/);
await assert.rejects(()=>run(bytes,'0\n{"x":1}'),/byte limit/);
await assert.rejects(()=>run(bytes,'20\n{"x":1}\n\n{"x":3}'),/Line 2/);
assert.deepEqual(JSON.parse(await run(bytes,'10\n{"x":1}\r\n{"x":"\\u00e9"}\r\n')),
 {limit:10,records:2,largestBytes:14,oversized:[{line:2,bytes:14}]});
console.log('Six exact batch17 data guide cases and malformed-input checks passed.');
