import assert from 'node:assert/strict';
import {exchangeDataGuides} from '../lib/exchange-data-guides.ts';
import {runEverydayTool as run} from '../lib/everyday-tools.ts';
const totals=new Map();
for(const guide of exchangeDataGuides){
 totals.set(guide.tool,(totals.get(guide.tool)??0)+1);
 assert.equal(await run(guide.tool,guide.input),guide.expected,guide.slug);
}
assert.deepEqual([...totals.values()],[2,2,2]);
const shape=s=>run('csv-shape-audit',s).then(JSON.parse);
const preview=JSON.parse(await run('csv-preview','Item,Count\nA,2\nB'));
assert.deepEqual(preview,{rows:3,columns:2,irregularRows:[3]},'the original quick preview keeps its output');
const headerOnly=JSON.parse(await run('csv-inspector','Item,Count\nPRIVATE-ROW-MARKER,2'));
assert.equal(headerOnly.columns[0].header,'Item');
assert.ok(!JSON.stringify(headerOnly).includes('PRIVATE-ROW-MARKER'),'the inspector displays headers, not data values');
const patch=(target,patch)=>run('json-merge-patch',JSON.stringify({target,patch})).then(JSON.parse);
const clause=s=>run('sqlite-in-clause-maker',s);
assert.equal((await shape('\uFEFFid,name\r\n001,"A, B"\r\n')).status,'valid');
assert.equal((await shape('id,note\r\n123,"Unclosed\r\nprivate-marker')).parseError,'Record 2, field 2: close the quoted field.');
assert.equal((await shape('id\n"1"x')).parseError,'Record 2, field 1: expected the delimiter or line end after the closing quote.');
assert.deepEqual((await shape('id,ID\n1,2')).duplicateHeaderColumns,[]);
const many=await shape('a,b\n'+Array(110).fill('private-record').join('\n'));
assert.equal(many.widthMismatches,110);
assert.equal(many.omitted,10);
assert.doesNotMatch(JSON.stringify(many),/private-record/);
await assert.rejects(()=>run('delimited-text-converter','Comma\nTab\na,b\nx'),/expected 2\./);
for(const [target,change,expected] of [
 [{a:'b'},{a:'c'},{a:'c'}],
 [{a:'b'},{b:'c'},{a:'b',b:'c'}],
 [{a:'b'},{a:null},{}],
 [{a:'b',b:'c'},{a:null},{b:'c'}],
 [{a:['b']},{a:'c'},{a:'c'}],
 [{a:'c'},{a:['b']},{a:['b']}],
 [{a:{b:'c'}},{a:{b:'d',c:null}},{a:{b:'d'}}],
 [{a:[{b:'c'}]},{a:[1]},{a:[1]}],
 [['a','b'],['c'],['c']],
 [{a:'b'},['c'],['c']],
 [{a:'foo'},null,null],
 [{a:'foo'},'bar','bar'],
 [{e:null},{a:1},{e:null,a:1}],
 [[1,2],{a:'b',c:null},{a:'b'}],
 [{},{a:{bb:{ccc:null}}},{a:{bb:{}}}],
])assert.deepEqual(await patch(target,change),expected);
const inert=await run('json-merge-patch','{"target":{"__proto__":{"safe":1}},"patch":{"__proto__":{"added":true}}}');
assert.equal(Object.hasOwn(JSON.parse(inert),'__proto__'),true);
assert.equal(Object.prototype.added,undefined);
await assert.rejects(()=>run('json-merge-patch','{"target":{},"patch":1,"patch":2}'),/ambiguous/);
await assert.rejects(()=>run('json-merge-patch','{"patch":null}'),/exactly two/);
assert.equal(await clause('Text\ncontains space \n中文\nback\\slash'),'IN (\'contains space \', \'中文\', \'back\\slash\')');
assert.equal(await clause('Integer\n9223372036854775807'),'IN (9223372036854775807)');
await assert.rejects(()=>clause('Integer\n-9223372036854775809'),/64-bit range/);
await assert.rejects(()=>clause('Integer\n9223372036854775808'),/64-bit range/);
await assert.rejects(()=>clause('Integer\n007'),/leading zeros/);
await assert.rejects(()=>clause('Text\nx\0y'),/controls/);
await assert.rejects(()=>clause('Text\n'+Array(501).fill('x').join('\n')),/500/);
console.log('Exchange data: six worked guides, ragged/privacy checks, all 15 RFC merge examples, prototype-like keys, SQLite integer bounds and literal checks passed.');
