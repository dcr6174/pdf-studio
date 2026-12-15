import assert from 'node:assert/strict';
import {batch23DataGuides as guides} from '../lib/batch23-data-guides.ts';
import {getEverydayTool,runEverydayTool as run} from '../lib/everyday-tools.ts';
const f='fixed-width-record-audit',j='json-pointer-type-audit',c='csv-cell-edge-whitespace-audit';
assert.equal(guides.length,6);
for(const tool of [f,j,c]){
 assert.equal(guides.filter(g=>g.tool===(tool===c?'csv-inspector':tool)).length,2);
 assert.ok(await run(tool,getEverydayTool(tool).sample));
 await assert.rejects(()=>run(tool,''));
 await assert.rejects(()=>run(tool,'x'.repeat(200001)),/200,000/);
}
for(const g of guides){
 if(g.tool==='csv-inspector'){
  assert.deepEqual(JSON.parse(await run(g.tool,g.input)).paddedCellReview,JSON.parse(g.expected),g.slug);
  assert.equal(await run('csv-cell-edge-whitespace-audit',g.input),g.expected,g.slug);
 }else assert.equal(await run(g.tool,g.input),g.expected,g.slug);
}
assert.deepEqual(JSON.parse(await run(f,'1\nA\r\n\r\nB\r\n')).issues,[{record:2,issue:'Short',columns:0}]);
assert.equal(JSON.parse(await run(f,'1\nxxy\n'.repeat(101))).issues.length,100);
await assert.rejects(()=>run(f,'301\nx'),/whole widths/);
await assert.rejects(()=>run(f,'1\n'+'a\n'.repeat(5001)),/5,000/);
await assert.rejects(()=>run(j,'[["/a","number"],["/a","number"]]\n{"a":1}'),/only once/);
await assert.rejects(()=>run(j,'[["/p","regex"]]\n{"p":"value"}'),/one type/);
await assert.rejects(()=>run(j,'[["/~x","number"]]\n{"a":1}'),/escaping/);
await assert.rejects(()=>run(j,'[["/x","number"]]\n{"x":1,"x":2}'),/Repeated/);
assert.equal(JSON.parse(await run(j,'[["/01","number"]]\n[1,2]')).checks[0].status,'Missing');
assert.equal(JSON.parse(await run(c,'a,b\n"","x y"')).totalIssues,0);
assert.equal(JSON.parse(await run(c,'a\n"ends with newline \n"')).totalIssues,0);
assert.equal(JSON.parse(await run(c,'a\n'+' x\n'.repeat(101))).omitted,1);
await assert.rejects(()=>run(c,'id,note\n001,"unterminated'),/close the quoted field/);
await assert.rejects(()=>run(c,'id,note\n001'),/expected 2/);
console.log('Six exact batch 23 data guide vectors and input/output boundaries passed.');
