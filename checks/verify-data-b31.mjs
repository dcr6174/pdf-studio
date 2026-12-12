import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {csvSystematicSample,jsonlByteBatches,markdownFootnoteRenumber,readDataB31,runDataB31Registry} from '../lib/data-b31.ts';
import {dataB31Guides} from '../lib/data-b31-guides.ts';
import {dataB31Samples} from '../lib/data-b31-samples.ts';

const cases=JSON.parse(readFileSync(new URL('./data-b31-cases.json',import.meta.url),'utf8'));
for(const c of cases){
 assert(dataB31Guides.some(g=>g.tool===c.tool&&g.slug===c.guide&&g.input===c.source));
 if(c.tool==='jsonl-byte-batches'){
  const p=jsonlByteBatches(c.source,...c.options);
  assert.deepEqual(p.parts.map(x=>x.content),c.expected);
  assert.deepEqual(p.parts.map(x=>x.bytes),c.expected.map(x=>Buffer.byteLength(x)));
  assert(p.parts.every(x=>x.bytes<=Number(c.options[0])));
  assert.equal(runDataB31Registry(c.tool,JSON.stringify([c.source,...c.options])),p.output);
 }else{
  assert.equal(runDataB31Registry(c.tool,c.tool==='csv-systematic-sample'?JSON.stringify([c.source,...c.options]):c.source),c.expected);
 }
}
for(const [slug,sample] of Object.entries(dataB31Samples)){
 const input=slug==='markdown-footnote-renumber'?sample.source:JSON.stringify([sample.source,...sample.settings.slice(0,slug==='csv-systematic-sample'?3:1)]);
 assert.doesNotThrow(()=>runDataB31Registry(slug,input));
}
assert.throws(()=>csvSystematicSample('id,n\n001,02','0','1',''),/first record/);
assert.throws(()=>csvSystematicSample('id,n\n001,02','2','1',''),/outside/);
assert.throws(()=>csvSystematicSample('id,n\n001,02,03','1','1',''),/same columns/);
assert.throws(()=>jsonlByteBatches('1\n\n2','8'),/blank/);
assert.throws(()=>jsonlByteBatches('1\nno','8'),/not one valid/);
assert.throws(()=>jsonlByteBatches('"é"','4'),/needs 5 bytes/);
assert.throws(()=>jsonlByteBatches(Array(65).fill('0').join('\n'),'2'),/64 files/);
assert.throws(()=>markdownFootnoteRenumber('Text[^x]'),/no definition/);
assert.throws(()=>markdownFootnoteRenumber('Text[^x].\n[^x]: One\n[^x]: Two'),/defined twice/);
assert.throws(()=>markdownFootnoteRenumber('Text[^x].\n[^x]: One\n[^1]: Two'),/uncited/);
assert.throws(()=>markdownFootnoteRenumber('Text[^x].\n[^x]: One\n~~~'),/Close/);
assert.throws(()=>markdownFootnoteRenumber('[Text[^x]](/example)\n[^x]: One'),/plain prose/);
assert.throws(()=>markdownFootnoteRenumber('Text[^x]\n[^x]: One\n<p>oops'),/Raw HTML/);
assert.throws(()=>markdownFootnoteRenumber('> Note starts\nContinues[^x]\n\n[^x]: One'),/plain prose/);
assert.throws(()=>markdownFootnoteRenumber('---\nText[^x]\n---\n[^x]: One'),/front matter/);
assert.equal(markdownFootnoteRenumber('Two[^b] and one[^a]\r\n[^a]: A\r\n[^b]: B').output,'Two[^1] and one[^2]\r\n[^2]: A\r\n[^1]: B');
await assert.rejects(readDataB31(new File([Uint8Array.of(0xc2)], 'invalid.txt'),'markdown-footnote-renumber'),/valid UTF-8/);
console.log('Batch31 data six worked examples, registry, samples and reject paths passed.');
