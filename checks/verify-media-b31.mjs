import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getFileTool} from '../lib/file-tools.ts';
import {decodeWav} from '../lib/wav-audio.ts';
const cases=JSON.parse(readFileSync(new URL('media-b31-cases.json',import.meta.url)));
const BAD=new File(['privatecaption31 invalid'],'private-b31-media.invalid');
for(const c of cases){
 const tool=getFileTool(c.tool);
 assert(tool);
 const key=c.tool==='wav-crossfade-loop'?'ms':'speaker';
 const sample=new File([readFileSync(new URL('../public/samples/media-b31/'+c.asset,import.meta.url))],c.asset);
 const result=await tool.run([sample],{[key]:c.value??''});
 assert(result.download);
 if(c.rate){
  const a=decodeWav(await result.download.arrayBuffer());
  assert.deepEqual([a.rate,a.channels,...a.samples],[c.rate,c.channels,...c.expected]);
 }else assert.equal(await result.download.text(),c.expected);
 await assert.rejects(tool.run([BAD],{[key]:c.value??''}));
 const built=await tool.run(tool.sample(),Object.fromEntries((tool.fields??[]).map(f=>[f.id,f.initial])));
 assert(built.download?.size);
 if(c.value)await assert.rejects(tool.run([sample],{[key]:key==='ms'?'1000':'Ghost'}));
}
const labels=getFileTool('srt-to-audacity-labels');
for(const cue of ['<b>Markup</b>','Position']){
 const f=new File(['1\n00:00:00,000 --> 00:00:01,000'+(cue==='Position'?' X1:0':'')+'\n'+cue+'\n'],'bad.srt');
 await assert.rejects(labels.run([f],{}),/without markup or position/u);
}
console.log('Six B31 media guide outputs and malformed/unsupported cases passed.');
