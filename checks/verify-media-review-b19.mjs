import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runFileTool} from '../lib/file-tools.ts';
import {auditSampleJumps} from '../lib/media-review-b19.ts';
const cases=JSON.parse(readFileSync(new URL('./media-review-b19-cases.json',import.meta.url),'utf8'));
const file=c=>new File([readFileSync(new URL('../public'+c.sampleAsset,import.meta.url))],'private-b19-media.bin');
for(const c of cases){
 const result=await runFileTool(c.tool,[file(c)],c.settings),raw=await result.download.text();
 assert.ok(raw.endsWith('\n'));
 if(typeof c.report==='string')assert.equal(raw,c.report);
 else {
  assert.ok(!/private-b19-media|PRIVATE_STYLES/.test(raw));
  assert.deepEqual(JSON.parse(raw),c.report);
 if(c.tool==='srt-inline-style-audit'){
  const bundled=await runFileTool('srt-file-check',[file(c)]);
  assert.deepEqual(JSON.parse(await bundled.download.text()).checks.find(x=>x.key==='inline-styles')?.report,c.report);
 }
 }
}
for(const i of [0,2,4]) await assert.rejects(runFileTool(cases[i].tool,[new File(['broken'],'bad')],cases[i].settings));
await assert.rejects(runFileTool(cases[2].tool,[file(cases[2])],{first:'2',offset:'-1200'}),/preceding/);
await assert.rejects(runFileTool(cases[2].tool,[file(cases[2])],{first:'1',offset:'-1200'}),/timeline/);
const extreme=auditSampleJumps({rate:8000,channels:1,samples:Int16Array.from({length:2111},(_,i)=>i%2?32767:-32768)},65535);
assert.equal(extreme.matches,2110);
assert.equal(extreme.rows.length,2000);
assert.equal(extreme.omitted,110);
assert.equal(extreme.rows[1999].frame,2000);
console.log('PASS batch 19 media: six exact guide fixtures plus shift boundaries, malformed inputs and count caps');
