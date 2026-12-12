import assert from 'node:assert/strict';
import {batch26DataGuides as g} from '../lib/batch26-data-guides.ts';
import {getEverydayTool,runEverydayTool as run} from '../lib/everyday-tools.ts';
const a='csv-values-to-cross-tab',b='csv-merge-resource-intervals',c='csv-normalize-grouped-decimals';
for(const tool of [a,b,c]){
 assert.equal(new Set(g.filter(x=>x.tool===tool).map(x=>x.input)).size,2);
 assert.ok(await run(tool,getEverydayTool(tool).sample));
 await assert.rejects(()=>run(tool,''));
 await assert.rejects(()=>run(tool,'a'.repeat(200001)),/200,000/);
}
for(const guide of g)assert.equal(await run(guide.tool,guide.input),guide.expected,guide.slug);
await assert.rejects(()=>run(a,'r\nc\nv\nr,c,v\na,b,x\na,b,y'),/repeats/);
await assert.rejects(()=>run(a,'r\nc\nv\nr,c,v\na,r,x'),/equals/);
await assert.rejects(()=>run(a,'r\nc\nv\nr,c,v\n'+Array.from({length:61},(_,i)=>'x,'+i+',z').join('\n')),/6,000/);
assert.equal(await run(a,'r\nc\nv\nr,c,v\nconstructor,__proto__,1\n__proto__,toString,2'),'r,__proto__,toString\r\nconstructor,1,\r\n__proto__,,2');
await assert.rejects(()=>run(b,'r\na\nb\nr,a,b\nx,2,2'),/increasing/);
assert.equal(await run(b,'r\na\nb\nr,a,b\nx,0,20\nx,0,5\nx,6,10'),'r,a,b\r\nx,0,20');
await assert.rejects(()=>run(c,'x\nOther\nx,z\n1,v'),/source style/);
await assert.rejects(()=>run(c,'x\nDecimal point\nx,z\n"1,00",v'),/Data record 1/);
await assert.rejects(()=>run(c,'x\nDecimal comma\nx,z\n"12\n",v'),/Data record 1/);
assert.equal(await run(c,'x\nDecimal comma\nx,z\n"+0,00",v'),'x,z\r\n+0.00,v');
console.log('Six exact batch 26 data guide vectors and boundaries passed.');
