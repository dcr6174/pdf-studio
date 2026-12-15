import assert from 'node:assert/strict';
import {dataDeliveryBatch15Guides as guides} from '../lib/data-delivery-batch15-guides.ts';
import {runEverydayTool as run} from '../lib/everyday-tools.ts';
for(const g of guides){
 const output=await run(g.tool,g.input);
 if(g.tool==='csv-inspector'){
  assert.deepEqual(JSON.parse(output).formulaReview,JSON.parse(g.expected),g.slug);
  assert.equal(await run('csv-spreadsheet-formula-audit',g.input),g.expected,g.slug);
 }else assert.equal(output,g.expected,g.slug);
}
const inspect=s=>run('csv-inspector',s).then(JSON.parse);
const ragged=await inspect('id,note\n1,"=PRIVATE"\n2,normal,@EXTRA\n3,-12.5\n4,+4');
assert.deepEqual(ragged.formulaReview,{records:5,flagged:2,findings:[{record:2,column:2,reason:'possible-formula-prefix'},{record:3,column:3,reason:'possible-formula-prefix'}],omitted:0});
assert.deepEqual(ragged.columns.map(c=>c.formulaLikeCells),[0,1]);
assert.doesNotMatch(JSON.stringify(ragged),/PRIVATE|EXTRA/);
const malformed=await inspect('id,note\n1,"=PRIVATE');
assert.match(malformed.structure.parseError,/close the quoted field/);
assert.equal(malformed.formulaReview,undefined);
assert.equal(guides.length,6);
const join=(keys,source,reference)=>run('csv-lookup-enrichment',JSON.stringify({keys,source,reference}));
assert.equal(await join('"a,b"','"a,b",n,Lookup n\n1,a,b\n01,c,d','n,"a,b"\nnew,1'),'"a,b",n,Lookup n,Lookup n 2\r\n1,a,b,new\r\n01,c,d,');
await assert.rejects(()=>join('key','key,name\nx,A','value,key\n1,x\n2,x'),/record 2 repeats/);
await assert.rejects(()=>join('key','key,name\nx,A','key\nx'),/non-key lookup column/);
await assert.rejects(()=>join('key','key,name\nx,A','no,value\nx,1'),/header was not found/);
const audit=s=>run('csv-spreadsheet-formula-audit',s).then(JSON.parse);
assert.deepEqual(await audit('\uFEFFid,amount\n1,-2\n2,+3.5'),{records:3,flagged:0,findings:[],omitted:0});
const overflow=await audit('note\n'+Array.from({length:260},()=>'+demo-private-cell').join('\n'));
assert.equal(overflow.flagged,260);assert.equal(overflow.findings.length,250);assert.equal(overflow.omitted,10);
assert.deepEqual((await inspect('note\n'+Array.from({length:260},()=>'+demo-private-cell').join('\n'))).formulaReview,overflow);
assert.doesNotMatch(JSON.stringify(overflow),/demo-private-cell/);
await assert.rejects(()=>audit('"not closed'),/close the quoted field/);
const frame=s=>run('json-array-to-json-lines',s);
assert.equal(await frame('[ [0,-0,1e1000] , { "__proto__":null,"~/": "\\r" } ]'),'[0,-0,1e1000]\n{"__proto__":null,"~/":"\\r"}\n');
await assert.rejects(()=>frame('[{"x":1,"x":2}]'),/Repeated object keys/);
await assert.rejects(()=>frame('[]'),/nonempty JSON array/);
await assert.rejects(()=>frame('{}'),/nonempty JSON array/);
console.log('Six data guides, exact join keys, bounded formula audit and exact JSONL number tokens passed.');
