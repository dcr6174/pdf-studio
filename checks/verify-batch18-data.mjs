import assert from 'node:assert/strict';
import {batch18DataGuides as guides} from '../lib/batch18-data-guides.ts';
import {runEverydayTool as run} from '../lib/everyday-tools.ts';
assert.equal(guides.length,6);
for(const g of guides)assert.equal(await run(g.tool,g.input),g.expected,g.slug);
const dates='csv-date-order-audit', coalesce='csv-coalesce-columns', rename='json-key-rename';
assert.deepEqual(JSON.parse(await run(dates,'"date,UTC"\n"date,UTC",notes\n1900-02-29,"two\nlines"\n2000-02-29,x\n0000-01-01,y')),
 {records:3,validDates:1,blankRecords:[],invalidRecords:[1,3],backwardSteps:[]});
await assert.rejects(()=>run(dates,'x,y\nx,y\n1,2'),/exactly one/);
await assert.rejects(()=>run(dates,'x\nx\n'),/at least one/);
await assert.rejects(()=>run(dates,'d\nd,b\n2027-01-02'),/field|width/);
await assert.rejects(()=>run(coalesce,'a,a\nx\na,b\n1,2'),/distinct/);
await assert.rejects(()=>run(coalesce,'a,b\nb\na,b\n1,2'),/new column/);
await assert.rejects(()=>run(rename,'old\nid\n{"ok":{"old":1},"bad":{"old":2,"id":3}}'),/both keys/);
await assert.rejects(()=>run(rename,'old\nid\n{"old":1,"old":2}'),/Repeated/);
await assert.rejects(()=>run(rename,'old\nid\n{"OLD":1}'),/exact source/);
assert.equal(await run(rename,'old\n__proto__\n{"old":5}'),'{\n  "__proto__": 5\n}');
console.log('Six exact batch18 data guide cases and edge cases passed.');
