import assert from 'node:assert/strict';
import {batch19DataGuides as guides} from '../lib/batch19-data-guides.ts';
import {runEverydayTool as run} from '../lib/everyday-tools.ts';
import {assertJsonFileGuide} from './json-file-check-guide.mjs';
for(const guide of guides){
 if(guide.tool==='json-file-check'){
  await assertJsonFileGuide(guide,'key-whitespace-positions');
  assert.equal(await run('json-key-whitespace-audit',guide.input),guide.expected,guide.slug);
 }else assert.equal(await run(guide.tool,guide.input),guide.expected,guide.slug);
}
const rank='csv-decimal-rank-column', runs='csv-consecutive-run-summary', audit='json-key-whitespace-audit';
assert.equal(await run(rank,'v\nLowest first\nv\n-0\n+0\n-1\n-1.00\n2'), 'v,dense_rank\r\n-0,2\r\n+0,2\r\n-1,1\r\n-1.00,1\r\n2,3');
await assert.rejects(()=>run(rank,'x\nwrong\nx,y\n1,2'),/Highest first/);
await assert.rejects(()=>run(rank,'x\nHighest first\nx,dense_rank\n1,2'),/dense_rank/);
await assert.rejects(()=>run(rank,'x\nHighest first\nx,y\n1e1,a'),/plain decimal/);
assert.deepEqual(JSON.parse(await run(runs,'s\ns,n\nA,1\nA,2\na,3\nA,4')).runs,[{start:1,end:2,records:2},{start:3,end:3,records:1},{start:4,end:4,records:1}]);
await assert.rejects(()=>run(runs,'s\ns,n\n1'));
assert.deepEqual(JSON.parse(await run(audit,'{"0":{},"2":{}," __proto__":true}')), {objects:3,keys:3,issues:[{object:1,key:3,side:'start'}]});
await assert.rejects(()=>run(audit,'42'),/object or array/);
await assert.rejects(()=>run(audit,'{"m":1,"m":2}'),/Repeated/);
console.log('Six exact batch19 data guide cases and malformed-input checks passed.');
