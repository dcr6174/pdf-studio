import assert from 'node:assert/strict';
import {batch25DataGuides as g} from '../lib/batch25-data-guides.ts';
import {getEverydayTool,runEverydayTool as run} from '../lib/everyday-tools.ts';
const a='csv-group-occurrence-number',b='csv-prefix-formula-like-cells',c='reverse-json-string-map';
for(const t of [a,b,c]){
 assert.equal(g.filter(x=>x.tool===t).length,2);
 assert.ok(await run(t,getEverydayTool(t).sample));
 await assert.rejects(()=>run(t,''));
 await assert.rejects(()=>run(t,'a'.repeat(200001)),/200,000/);
}
for(const guide of g)assert.equal(await run(guide.tool,guide.input),guide.expected,guide.slug);
await assert.rejects(()=>run(a,'A\nrank\na,b\nx,y'),/exactly/);
await assert.rejects(()=>run(a,'a\nb\na,b\nx,y'),/new output/);
assert.equal(await run(a,'k\nord\nk,x\n__proto__,x\nconstructor,y\n__proto__,z'),'k,x,ord\r\n__proto__,x,1\r\nconstructor,y,1\r\n__proto__,z,2');
await assert.rejects(()=>run(b,'missing\na,b\nx,y'),/selected header/);
assert.equal(await run(b,'a\na,b\n=1,=2'),"a,b\r\n'=1,=2");
assert.equal(await run(b,"a\na,b\n'=1,=2"),"a,b\r\n'=1,=2");
await assert.rejects(()=>run(c,'{"x":"one","y":"one"}'),/same value/);
await assert.rejects(()=>run(c,'{"x":"one","x":"two"}'),/Repeated object keys/);
await assert.rejects(()=>run(c,'{"x":{"a":"b"}}'),/must be a string/);
assert.equal(await run(c,'{"":""}'),'{\n  "": ""\n}');
console.log('Six exact batch 25 data guide vectors and input/output boundaries passed.');
