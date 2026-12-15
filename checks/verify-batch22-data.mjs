import assert from 'node:assert/strict';
import {batch22DataGuides as guides} from '../lib/batch22-data-guides.ts';
import {getEverydayTool,quarantineCsvWidthMismatches,runEverydayTool as run} from '../lib/everyday-tools.ts';
const q='csv-width-mismatch-quarantine', d='csv-date-column-to-iso', j='json-selected-path-masker';
assert.equal(guides.length,6);
for(const tool of [q,d,j]){
 assert.equal(guides.filter(g=>g.tool===(tool===q?'csv-inspector':tool)).length,2);
 const {sample}=getEverydayTool(tool);
 assert.ok(await run(tool,sample));
 await assert.rejects(()=>run(tool,''));
 await assert.rejects(()=>run(tool,'x'.repeat(200001)),/200,000/);
}
for(const g of guides){
 if(g.tool==='csv-inspector'){
  assert.equal(quarantineCsvWidthMismatches(g.input),g.expected,g.slug);
  const normal=JSON.parse(await run(g.tool,g.input));
  assert.deepEqual(normal.structure.ragged.map(row=>row.record),JSON.parse(g.expected).mismatches.map(row=>row.record));
  assert.ok(!Object.hasOwn(normal,'mismatches'),'default inspection does not return raw cells');
  assert.equal(await run('csv-width-mismatch-quarantine',g.input),g.expected,g.slug);
 }else assert.equal(await run(g.tool,g.input),g.expected,g.slug);
}
assert.deepEqual(JSON.parse(await run(q,'\uFEFFid,tag\r\n"001",""\r\n002\r\n003,"ok",')),{
 expectedFields:2,rowsScanned:3,mismatches:[{record:3,fields:['002']},{record:4,fields:['003','ok','']}],
});
assert.deepEqual(JSON.parse(await run(q,'id,tag\n001,yes')).mismatches,[]);
await assert.rejects(()=>run(q,'id,id\n001\n002,3'),/distinct/);
await assert.rejects(()=>run(q,'id,note\n001,"unterminated'),/close the quoted field/);
await assert.rejects(()=>run(q,'id,note\n'+'a\n'.repeat(5001)),/5,001 records/);
await assert.rejects(()=>run(q,Array.from({length:100},(_,i)=>'h'+i).join(',')+'\n'+(','.repeat(33)+'\n').repeat(4990)),/quarantine is too large/);
assert.equal(await run(d,'s\nDay first\ns\n1/1/0001\n31/12/9999'),'s\r\n0001-01-01\r\n9999-12-31');
assert.equal(await run(d,'s\nMonth first\ns\n""\n2/29/2000'),'s\r\n""\r\n2000-02-29');
await assert.rejects(()=>run(d,'s\nGuess\ns\n01/02/2000'),/choose day first/i);
for(const s of ['29/2/2100','1/1/0000','01/2-2028',' 29/2/2028','2028-02-29','29/02/2028 11:00']){
 await assert.rejects(()=>run(d,'s\nDay first\ns\n'+s),/Data record 1/);
}
assert.deepEqual(JSON.parse(await run(j,'["/0/","/1/0","/2/__proto__"]\n[{"":42},[1,2],{"__proto__":"a"}]')),
 [{'':'[MASKED]'},['[MASKED]',2],JSON.parse('{"__proto__":"[MASKED]"}')]);
await assert.rejects(()=>run(j,'["/p","/p/child"]\n{"p":{"child":1}}'),/overlapping/);
await assert.rejects(()=>run(j,'["/alpha","/alpha"]\n{"alpha":1}'),/only once/);
await assert.rejects(()=>run(j,'["/alpha","/missing"]\n{"alpha":1}'),/Pointer 2 does not exist/);
await assert.rejects(()=>run(j,'["/p~2h"]\n{"p~2h":1}'),/escaping/);
await assert.rejects(()=>run(j,'["/01"]\n[1,2]'),/does not exist/);
await assert.rejects(()=>run(j,'["/a"]\n{"a":1,"a":2}'),/Repeated/);
await assert.rejects(()=>run(j,'["/0"]\n['+'0,'.repeat(4000)+'0]'),/4,000 nodes/);
console.log('Six exact Batch 22 data guides; bounds, leap-date, round-trip record text and exact path tests passed.');
