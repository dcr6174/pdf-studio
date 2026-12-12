import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getFileTool,runFileTool} from '../lib/file-tools.ts';
import {aiffToWav,sbvToSrt,flacTextTags} from '../lib/media-b33.ts';
const cases=JSON.parse(readFileSync(new URL('./media-b33-cases.json',import.meta.url),'utf8'));
for(const c of cases){
 const tool=getFileTool(c.tool);
 const source=readFileSync(new URL('../public/samples/media-b33/'+c.asset,import.meta.url));
 const r=await runFileTool(c.tool,[new File([source],c.asset)]);
 if(c.pcm){
  const data=new DataView(await r.download.arrayBuffer());
  assert.equal(data.getUint32(24,true),c.rate);
  assert.equal(data.getUint16(22,true),c.channels);
  assert.equal(data.getUint16(34,true),16);
  assert.equal(data.getUint32(40,true),c.pcm.length*2);
  assert.deepEqual(c.pcm.map((_,i)=>data.getInt16(44+2*i,true)),c.pcm);
 }else if(c.tags){
  const result=JSON.parse(await r.download.text());
  assert.equal(result.vendor,'PDF Studio fixture');
  assert.deepEqual(result.tags.map(x=>[x.name,x.value]),c.tags);
 }else assert.equal(await r.download.text(),c.expected);
 assert.ok((await runFileTool(c.tool,tool.sample())).download.size);
}
const source=new Uint8Array(readFileSync(new URL('../public/samples/media-b33/mono-edit.aiff',import.meta.url)));
for(const n of [5,19,26,source.length-1])assert.throws(()=>aiffToWav(source.slice(0,n).buffer));
const fractional=source.slice();fractional[37]|=1;
assert.throws(()=>aiffToWav(fractional.buffer));
assert.throws(()=>sbvToSrt('0:00:01.100,0:00:00.000\nInvalid'));
assert.throws(()=>sbvToSrt('0:83:00.100,0:00:01.000\nInvalid'));
assert.equal(sbvToSrt('0:00:00.100,0:00:01.000\n last spaces  \n').output.endsWith(' last spaces  \n'),true);
assert.throws(()=>flacTextTags(new ArrayBuffer(41)));
const bad=new Uint8Array(readFileSync(new URL('../public/samples/media-b33/credits.flac',import.meta.url)));bad[42]=4;bad[43]=255;bad[44]=255;bad[45]=255;
assert.throws(()=>flacTextTags(bad.buffer));
console.log('B33 exact six local outputs and negative cases passed');
