import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runFileTool} from '../lib/file-tools.ts';
import {auditWindowPolarity} from '../lib/media-local-b20.ts';
const cases=JSON.parse(readFileSync(new URL('./media-local-b20-cases.json',import.meta.url),'utf8'));
const file=c=>new File([readFileSync(new URL('../public'+c.sampleAsset,import.meta.url))],'private-b20-media.bin');
for(const c of cases){
 const r=await runFileTool(c.tool,[file(c)],c.settings),raw=await r.download.text();
 assert.ok(raw.endsWith('\n'));
 if(typeof c.report==='string')assert.equal(raw,c.report);
 else assert.deepEqual(JSON.parse(raw),c.report);
}
for(const i of [0,2,4])await assert.rejects(runFileTool(cases[i].tool,[new File(['broken'],'bad')],cases[i].settings));
const srt=(...rows)=>new File([rows.map(([i,t,b])=>i+'\n'+t+'\n'+b).join('\n\n')+'\n'],'x.srt');
await assert.rejects(runFileTool(cases[2].tool,[srt([1,'00:00:00,000 --> 00:00:01,000','[Only sound]'])],{}),/Every cue/);
await assert.rejects(runFileTool(cases[4].tool,[srt([1,'00:00:00,000 --> 00:00:00,001','One'],[2,'00:00:00,001 --> 00:00:01,000','Two'])],{}),/centisecond/);
await assert.rejects(runFileTool(cases[4].tool,[srt([1,'00:00:00,000 --> 00:00:03,000','One'],[2,'00:00:02,000 --> 00:00:04,000','Two'])],{}),/overlaps/);
await assert.rejects(runFileTool(cases[4].tool,[srt([1,'00:00:00,000 --> 00:00:01,000','<i>One</i>'])],{}),/unstyled/);
assert.throws(()=>auditWindowPolarity({rate:8000,channels:1,samples:new Int16Array(8)},2),/stereo/);
assert.throws(()=>auditWindowPolarity({rate:8000,channels:2,samples:new Int16Array(8196)},2),/2,048/);
console.log('PASS batch 20 media: six guide fixtures, bounded windows, nonempty SRT, LRC ordering, precision and markup');
