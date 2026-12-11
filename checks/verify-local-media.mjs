import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {inspectMp4Tracks} from '../lib/mp4-track-inspector.ts';
import {adjustSrtDrift,srtCaptionFreeIntervals} from '../lib/srt-clip-and-copy.ts';
import {runFileTool,getFileTool} from '../lib/file-tools.ts';
import {localMediaGuides} from '../lib/local-media-guides.ts';

const asset=(path)=>readFile(new URL('../public'+path,import.meta.url));
const files=await Promise.all(localMediaGuides.map(g=>asset(g.sampleAsset)));
const input=(n)=>new File([files[n]],localMediaGuides[n].sampleAsset.split('/').at(-1));
const values=(times)=>Object.fromEntries(['oldFirst','oldLast','newFirst','newLast'].map((key,i)=>[key,String(times[i])]));
const anchorCases=[[1000,9000,1000,8000],[3000,7000,4000,9000]];
const expected=[
 '1\n00:00:01,000 --> 00:00:01,875\nIntro\n\n2\n00:00:04,500 --> 00:00:05,813\nA quick demonstration.\n\n3\n00:00:08,000 --> 00:00:09,313\nEnd card.\n',
 '8\n00:00:04,000 --> 00:00:05,250 X1:10 X2:90 Y1:70 Y2:90\n<i>Opening</i>\n\n12\n00:00:06,500 --> 00:00:08,375\nప్రారంభం\n\n20\n00:00:09,000 --> 00:00:10,250\nWrap up\n',
];
function intervals(durations){
 return durations.map(([startMs,endMs])=>({startMs,endMs,durationMs:endMs-startMs}));
}
for(let n=0;n<6;n++){
 const g=localMediaGuides[n];
 const settings=n<2?{}:n<4?values(anchorCases[n-2]):n===4?{end:'12000',minimum:'2000'}:{end:'7500',minimum:'1000'};
 const result=await runFileTool(g.tool,[input(n)],settings);
 assert.ok(result.filename.startsWith('pdf-studio-'));
 assert.ok(result.download instanceof Blob);
 const actual=await result.download.text();
 if(n<2){
  const info=JSON.parse(actual);
  assert.equal(info.movieSeconds,n+1);
  assert.deepEqual(info.tracks.map(t=>t.sampleEntry),n===0?['avc1']:['avc1','mp4a']);
  assert.deepEqual(info.tracks.map(t=>t.type),n===0?['video']:['video','audio']);
  assert.deepEqual([info.tracks[0].width,info.tracks[0].height],n===0?[160,90]:[90,160]);
  assert.doesNotMatch(actual,/landscape|portrait|Lavf/);
 }else if(n<4){
  assert.equal(actual,expected[n-2]);
 }else{
  const data=JSON.parse(actual);
  assert.deepEqual(data.gaps,intervals(n===4?[[0,3000],[6000,8000],[9000,12000]]:[[5000,7500]]));
  assert.equal(data.captionFreeMs,n===4?8000:3000);
  assert.doesNotMatch(actual,/Credits|Read the sign/);
 }
}
const mp4=getFileTool('mp4-track-inspector').sample()[0];
assert.deepEqual(Buffer.from(await mp4.arrayBuffer()),files[0]);
for(const data of files.slice(0,2)){
 // An instrumented File rejects any read touching the media payload; covers both faststart and moov-at-end.
 let mediaStart=-1,mediaEnd=-1;
 for(let i=0;i<data.length;i+=data.readUInt32BE(i)){
  if(data.toString('ascii',i+4,i+8)==='mdat'){mediaStart=i+8;mediaEnd=i+data.readUInt32BE(i);}
 }
 assert.ok(mediaStart>0);
 class Guarded extends Blob {
  slice(start,end){assert.ok(end<=mediaStart||start>=mediaEnd,'must not read media payload');return super.slice(start,end);}
  arrayBuffer(){assert.fail('must not read entire file');}
 }
 assert.ok((await inspectMp4Tracks(new Guarded([data]))).tracks.length>0);
}
await assert.rejects(()=>inspectMp4Tracks(new Blob([files[0].subarray(0,-1)])),/MP4 box/);
await assert.rejects(()=>inspectMp4Tracks(new Blob([files[0],Uint8Array.of(0,0,0,8,109,111,111,102)])),/Fragmented/);
await assert.rejects(()=>inspectMp4Tracks(new Blob(['not a valid MP4'.repeat(4)])),/box structure/);
const text=files[2].toString();
assert.throws(()=>adjustSrtDrift(text,0,0,0,3000),/increasing/);
assert.throws(()=>adjustSrtDrift(text,2000,3000,0,1000),/negative/);
assert.throws(()=>adjustSrtDrift(text,0,10000,0,1),/shorter/);
assert.throws(()=>srtCaptionFreeIntervals(text,10000,1),/after/);
assert.throws(()=>srtCaptionFreeIntervals('WEBVTT\n',10000,1),/numeric/);
assert.deepEqual(srtCaptionFreeIntervals(files[5].toString(),5000,5000).gaps,[]);
await assert.rejects(()=>runFileTool('srt-drift-correction',[input(2)],{...values(anchorCases[0]),newLast:''}),/whole number/);
console.log('Local media: six worked examples and format, payload, timing and invalid-input bounds verified.');
