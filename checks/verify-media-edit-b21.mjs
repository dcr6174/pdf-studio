import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runFileTool} from '../lib/file-tools.ts';
import {decodeWav} from '../lib/wav-audio.ts';
const cases=JSON.parse(readFileSync(new URL('./media-edit-b21-cases.json',import.meta.url),'utf8'));
const file=c=>new File([readFileSync(new URL('../public'+c.sampleAsset,import.meta.url))],'private-b21-media.bin');
for(const c of cases){
 const r=await runFileTool(c.tool,[file(c)],c.settings);
 assert.equal(r.filename,'pdf-studio-'+c.tool+(Array.isArray(c.report)?'.wav':'.srt'));
 if(Array.isArray(c.report)){
  const a=decodeWav(await r.download.arrayBuffer());
  assert.deepEqual([a.channels,a.rate,...a.samples],[c.channels,c.rate,...c.report]);
 }else assert.equal(await r.download.text(),c.report);
}
for(const i of [0,2,4])await assert.rejects(runFileTool(cases[i].tool,[new File(['broken'],'bad')],cases[i].settings));
await assert.rejects(runFileTool(cases[0].tool,[file(cases[2])],{}),/stereo/);
await assert.rejects(runFileTool(cases[2].tool,[file(cases[2])],{target:'Left only'}),/mono/);
await assert.rejects(runFileTool(cases[4].tool,[new File(['1\n00:00:00,010 --> 00:00:00,900\n<i></i>\n'],'styled.srt')],{}),/blank/);
console.log('PASS batch21 media: six exact PCM/SRT examples, invalid source, mono guard and blank cues.');
