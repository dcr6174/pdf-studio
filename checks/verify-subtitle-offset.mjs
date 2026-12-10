import assert from 'node:assert/strict';
import {runFileTool} from '../lib/file-tools.ts';
import {subtitleOffsetGuides} from '../lib/subtitle-offset-guides.ts';
const run=async(source,offset)=>runFileTool('subtitle-offset',[new File([source],'cue.srt')],{offset});
for(const guide of subtitleOffsetGuides){
 const result=await run(guide.input,guide.offset);
 assert.equal(result.filename,'pdf-studio-shifted-subtitles.srt');
 assert.equal(await result.download.text(),guide.expected);
}
const raw='\uFEFF003\r\n 000:00:00,001\t-->\t00:00:00,006 X1:12  \r\n <i>తెలుగు</i>\r\n Tail  \r\n \r\n';
const binary=async(source,offset)=>new Uint8Array(await (await run(source,offset)).download.arrayBuffer());
assert.deepEqual(await binary(raw,'0'),new TextEncoder().encode(raw));
assert.deepEqual(await binary(raw,'-1'),new TextEncoder().encode(raw.replace(',001',',000').replace(',006',',005')));
await assert.rejects(run(raw,'-2'),/before 00:00:00,000/);
await assert.rejects(run(subtitleOffsetGuides[1].input,'-401'),/before 00:00:00,000/);
await assert.rejects(run('1\n9999:59:59,997 --> 9999:59:59,999\nText','1'),/9,999-hour range/);
await assert.rejects(run('WEBVTT\n\n00:00.100 --> 00:02.000\nText','0'),/numbered SRT/);
await assert.rejects(run('3\n00:00:00,000 --> 00:00:00,001','0'),/missing/);
await assert.rejects(run(Uint8Array.of(255,255),'0'),/not valid UTF-8/);
await assert.rejects(run(raw,'0.5'),/whole number/);
console.log('Verified two subtitle jobs, signed bounds, BOM, CRLF, markup, multiline/Unicode, settings, invalid and overflow');
