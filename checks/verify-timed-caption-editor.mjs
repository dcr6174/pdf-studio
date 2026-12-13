import assert from 'node:assert/strict';
import {captionPreview,captionWarnings,editCaption,makeCaptionSrt,readCaptionProject} from '../lib/timed-caption-editor.ts';

const srt='\uFEFF9\r\n00:00:03,000 --> 00:00:04,000 X1:120 Y1:5\r\n<i>స్వాగతం</i>\r\nWelcome\r\n\r\n2\r\n00:00:00,000 --> 00:00:03,000\r\nFirst card\r\n';
const first=readCaptionProject(srt);
assert.deepEqual(captionPreview(first,3000),['స్వాగతం\nWelcome']);
assert.deepEqual(captionWarnings(first),[]);
const replacement=editCaption(1,{start:'00:00:02.500',end:'00:00:04,000',body:'<img src=bad>\nRevised'},first[0].positioning);
assert.deepEqual(captionPreview([replacement,first[1]],2600),['First card','<img src=bad>\nRevised']);
assert.deepEqual(captionWarnings([replacement,first[1]],3500),[{id:1,kind:'beyond video'},{id:2,kind:'overlap'},{id:1,kind:'overlap'}]);
const exported=makeCaptionSrt([replacement,first[1]]);
assert.match(exported,/^1\r\n00:00:00,000 --> 00:00:03,000\r\nFirst card/);
assert.match(exported,/2\r\n00:00:02,500 --> 00:00:04,000 X1:120 Y1:5/);
assert.equal(readCaptionProject(exported)[1].body,'<img src=bad>\nRevised');
assert.equal(readCaptionProject(makeCaptionSrt(first))[1].body,'<i>స్వాగతం</i>\nWelcome');
assert.throws(()=>readCaptionProject('1\n00:00:00,000 --> 00:00:00,000\nEmpty interval'),/End time/);
assert.throws(()=>readCaptionProject('WEBVTT'),/Caption 1/);
assert.throws(()=>editCaption(3,{start:'00:00:00,000',end:'00:00:01,000',body:'First\n\nSecond'}),/blank line/);
assert.throws(()=>makeCaptionSrt([]),/Add 1–800/);
console.log('Caption draft: UTF-8, CRLF, ordering, cue boundaries, overlap, beyond-video warning and export round-trip passed.');

const {goBackCaptionEdit,goForwardCaptionEdit,newCaptionHistory,recordCaptionEdit}=await import('../lib/timed-caption-editor.ts');
let state=newCaptionHistory(first);
state=recordCaptionEdit(state,[replacement,first[1]]);
assert.equal(goBackCaptionEdit(state).current,first);
assert.equal(goForwardCaptionEdit(goBackCaptionEdit(state)).current,state.current);
assert.equal(recordCaptionEdit(goBackCaptionEdit(state),[first[1]]).future.length,0);
for(let i=0;i<40;i++)state=recordCaptionEdit(state,[{...replacement,id:i+20}]);
assert.equal(state.past.length,30);
assert.equal(readCaptionProject(srt+'   ')[1].body,'First card');
assert.equal(readCaptionProject(srt.replace('First card','First card   '))[1].body,'First card   ');
console.log('Undo/redo, bounded history, new edits clearing redo and caption whitespace passed.');

const {localPreviewType}=await import('../lib/timed-caption-editor.ts');
const {readFile}=await import('node:fs/promises');
if(process.argv[2]){
  const webm=await readFile(process.argv[2]);
  assert.equal(localPreviewType(webm.subarray(0,4096)),'video/webm');
}
assert.equal(localPreviewType(Uint8Array.from([0,0,0,20,...new TextEncoder().encode('ftypisom0000mp41')])),'video/mp4');
assert.equal(localPreviewType(new TextEncoder().encode('#EXTM3U\nhttps://example.invalid/movie')) ,null);
const examples=await import('../lib/timed-caption-examples.ts');
const sample=readCaptionProject(examples.timedCaptionExamples['subtitle-proof'].source);
assert.deepEqual(captionPreview(sample,400),['స్వాగతం\nWelcome']);
const repaired=editCaption(sample[1].id,{start:'00:00:02,000',end:'00:00:03,200',body:'Please check the sign downstairs.'});
assert.deepEqual(readCaptionProject(makeCaptionSrt([sample[0],repaired])).map(x=>[x.body,x.end]),[['స్వాగతం\nWelcome',1400],['Please check the sign downstairs.',3200]]);
const videoSample=readCaptionProject(examples.timedCaptionExamples['video-cue'].source);
const added=editCaption(2,{start:'00:00:01,400',end:'00:00:02,600',body:'Colors move across the screen.'});
assert.deepEqual(captionPreview([...videoSample,added],2000),['Colors move across the screen.']);
assert.deepEqual(captionWarnings([...videoSample,added],3000),[]);
console.log('The two designed example outcomes and media header checks passed.');
