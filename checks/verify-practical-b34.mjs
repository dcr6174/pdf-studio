import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {embedSnippet,prompterOffset,prompterPlan,staffPlan} from '../lib/practical-b34.ts';
const base=new URL('../public/samples/practical-b34/',import.meta.url);
for(const [name,wpm,words,seconds,travel] of [['opening','120',120,60,240],['mirror','180',90,30,360]]){
 const txt=await readFile(new URL(name+'.txt',base),'utf8');
 assert.deepEqual(prompterPlan(txt,wpm),{words,seconds});
 assert.equal(prompterOffset(seconds/2,seconds,travel),travel/2);
}
assert.equal(prompterPlan('ఆహ్వానం నమస్కారం','120').words,2);
assert.throws(()=>prompterPlan('x '.repeat(5001),'120'),/5,000/);
assert.throws(()=>prompterPlan('x'.repeat(65537),'120'),/64 KiB/);
assert.throws(()=>prompterPlan('text','39'),/whole number/);
assert.throws(()=>prompterPlan('...','88'),/words/);
const a=staffPlan('A4','staff','8','2','1'),b=staffPlan('Letter','tab','6','2.5','2');
assert.equal(a.lineCount*a.anchors.length,40);assert.ok(Math.abs(a.width-595.27559055)<1e-8);assert.equal(a.pageCount,1);
assert.equal(b.lineCount*b.anchors.length,36);assert.equal(b.width,612);assert.equal(b.pageCount,2);
assert.throws(()=>staffPlan('A4','tab','12','4','1'),/too close/);
assert.throws(()=>staffPlan('Letter','staff','8','2','21'),/Pages/);
assert.ok(embedSnippet('https://www.youtube.com/watch?v=AbCdEF_12-X','Training section','560','315','90','120',false).includes('/embed/AbCdEF_12-X?start=90&amp;end=120"'));
const loop=embedSnippet('https://youtu.be/xyZ-012_AbC','Demo loop & controls','560','315','','',true);
assert.ok(loop.includes('?loop=1&amp;playlist=xyZ-012_AbC"')&&loop.includes('title="Demo loop &amp; controls"'));
assert.ok(embedSnippet('https://www.youtube.com/shorts/xyZ-012_AbC','"><tag>','560','315','','',false).includes('title="&quot;&gt;&lt;tag&gt;"'));
for(const url of ['https://www.youtube.com.evil.example/watch?v=AbCdEF_12-X','https://www.youtube.com:443/watch?v=AbCdEF_12-X','https://youtu.be@bad.example/AbCdEF_12-X','https://www.youtube.com/watch?v=AbCdEF_12-X&v=AbCdEF_12-X','http://youtu.be/AbCdEF_12-X'])assert.throws(()=>embedSnippet(url,'Video','560','315','','',false));
assert.throws(()=>embedSnippet('https://youtu.be/xyZ-012_AbC','Title','560','315','91','90',false),/after start/);
console.log('Six practical B34 worked expectations and bounds passed.');
