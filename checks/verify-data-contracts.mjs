import assert from 'node:assert/strict';
import {dataContractGuides as guides} from '../lib/data-contract-guides.ts';
import {runEverydayTool as run} from '../lib/everyday-tools.ts';
import {runFileTool} from '../lib/file-tools.ts';
import {assertJsonFileGuide} from './json-file-check-guide.mjs';
const counts=new Map();
for(const guide of guides){
 counts.set(guide.tool,(counts.get(guide.tool)??0)+1);
 if(guide.tool==='json-file-check'){
  await assertJsonFileGuide(guide,'strict-array-shape');
  assert.equal(await run('json-array-shape-profile',guide.input),guide.expected,guide.slug);
 }else assert.equal(await run(guide.tool,guide.input),guide.expected,guide.slug);
}
assert.deepEqual([...counts.values()],[2,2,2]);
const contract=s=>run('csv-header-contract-audit',s).then(JSON.parse);
assert.equal((await contract('k,É\r\nk,É\r\n1,"A\nB"')).conforms,true);
assert.equal((await contract('k,É\nk,é')).conforms,false);
assert.equal((await contract('k\nk\nprivate-text')).conforms,true);
assert.doesNotMatch(await run('csv-header-contract-audit','k\nk\nprivate-text'),/private-text/);
await assert.rejects(()=>contract('k,k\nk\np'),/distinct nonblank/);
await assert.rejects(()=>contract('a,b\na,b\n1'),/has 1 fields/);
const width=(raw,data)=>run('csv-integer-width-audit','"id"\n'+raw+'\n"""id"""\n'+data).then(JSON.parse);
assert.deepEqual((await width('Unsigned 8','+255\n-0\n256\n-1\n1e1\n0xFF')).counts,{valid:2,blank:0,notInteger:2,outOfRange:2});
assert.deepEqual((await width('Signed 32','-2147483649\n-2147483648\n2147483647\n2147483648')).counts,{valid:2,blank:0,notInteger:0,outOfRange:2});
assert.deepEqual((await width('Signed 64','-9223372036854775809\n-9223372036854775808\n9223372036854775807\n9223372036854775808')).counts,{valid:2,blank:0,notInteger:0,outOfRange:2});
assert.equal((await width('Signed 8','0'.repeat(999)+'127\n'+'9'.repeat(1300))).counts.valid,1);
assert.equal((await width('Signed 8',Array(201).fill('private').join('\n'))).omitted,1);
await assert.rejects(()=>width('Signed 7','1'),/8, 16, 32 or 64/);
const shape=s=>run('json-array-shape-profile',s).then(JSON.parse);
assert.deepEqual(await shape('[{"__proto__":false},{"__proto__":{}}]'),{records:2,fields:[{field:'__proto__',present:2,missing:0,types:{boolean:1,object:1}}]});
assert.deepEqual(await shape('[{},{}]'),{records:2,fields:[]});
assert.doesNotMatch(await run('json-array-shape-profile','[{"k":"private","nested":{"private":true}}]'),/private/);
await assert.rejects(()=>shape('[{"k":0,"k":1}]'),/ambiguous/);
await assert.rejects(()=>shape('[{},[]]'),/Record 2|record 2/);
await assert.rejects(()=>shape('[]'),/nonempty/);
await assert.rejects(()=>shape(JSON.stringify([Object.fromEntries(Array.from({length:151},(_,i)=>[String(i),i]))])),/150/);
console.log('Data contracts: six guide examples, Unicode and multiline CSV, signed and unsigned boundaries with exact digits, non-object and duplicate-key rejection, and bounded privacy-preserving output.');

const jsonFile=async (bytes,name='bom.jsonl')=>{
 const result=await runFileTool('json-file-check',[new File([bytes],name)]);
 return JSON.parse(await result.download.text()).checks;
};
const bom=await jsonFile('\uFEFF{" id":"do-not-echo-test"}');
assert.match(bom.find(check=>check.key==='lines')?.error,/byte order mark/);
assert.deepEqual(bom.find(check=>check.key==='key-whitespace-positions')?.report.issues,[{object:1,key:1,side:'start'}]);
assert.doesNotMatch(JSON.stringify(bom),/do-not-echo-test/);
await assert.rejects(()=>jsonFile(new Uint8Array([0xc0,0xaf])),/UTF-8/);
