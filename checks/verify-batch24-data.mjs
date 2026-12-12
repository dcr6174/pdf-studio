import assert from 'node:assert/strict';
import {batch24DataGuides as guides} from '../lib/batch24-data-guides.ts';
import {getEverydayTool,runEverydayTool as run} from '../lib/everyday-tools.ts';
const c='csv-redact-rows-by-value',j='json-lines-recover-valid-records',g='csv-group-values-to-json';
assert.equal(guides.length,6);
for(const tool of [c,j,g]){
 assert.equal(guides.filter(x=>x.tool===tool).length,2);
 assert.ok(await run(tool,getEverydayTool(tool).sample));
 await assert.rejects(()=>run(tool,''));
 await assert.rejects(()=>run(tool,'x'.repeat(200001)),/200,000/);
}
for(const guide of guides)assert.equal(await run(guide.tool,guide.input),guide.expected,guide.slug);
await assert.rejects(()=>run(c,'visibility\nexternal\nnote\nvisibility,note\ninternal,secret'),/No rows match/);
await assert.rejects(()=>run(c,'visibility\nexternal\nnote\nvisibility,note\nexternal,"bad'),/quoted field/);
await assert.rejects(()=>run(c,'Visibility\nexternal\nnote\nvisibility,note\nexternal,secret'),/exactly/);
await assert.rejects(()=>run(c,'visibility\nexternal\nmissing\nvisibility,note\nexternal,secret'),/exactly/);
await assert.rejects(()=>run(c,'a\n \nb\na,b\n ,sensitive'),/nonblank/);
assert.equal(await run(c,'a\nx\na\na,b\nx,keep\nxx,stay'),'a,b\r\n[MASKED],keep\r\nxx,stay');
assert.equal(await run(j,'\uFEFFnull\r\n\uFEFF123\r   42\t\r\r"😀"\r'),'null\n   42\t\n"😀"\n');
await assert.rejects(()=>run(j,'undefined\n\t\nNOT-JSON'),/No complete/);
await assert.rejects(()=>run(j,' '.repeat(16001)+'\n0'),/16,000/);
await assert.rejects(()=>run(j,'0\n'.repeat(5001)),/5,000/);
assert.equal(await run(j,'0\n'.repeat(5000)),'0\n'.repeat(5000));
assert.deepEqual(JSON.parse(await run(g,'a\nb\na,b\n__proto__,00\nconstructor,=literal\n__proto__,後')),[
 {group:'__proto__',values:['00','後']},{group:'constructor',values:['=literal']},
]);
await assert.rejects(()=>run(g,'a\na\na,b\nfoo,bar'),/different/);
await assert.rejects(()=>run(g,'a\nb\na,b'),/at least one data/);
await assert.rejects(()=>run(g,'a\nb\na,b\na'),/expected 2/);
await assert.rejects(()=>run(g,'a\nb\na,b\n'+('a,b\n'.repeat(5001))),/5,001/);
console.log('Six exact batch 24 data guide vectors and input/output boundaries passed.');
