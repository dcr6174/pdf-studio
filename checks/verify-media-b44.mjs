import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {getFileTool,runFileTool} from '../lib/file-tools.ts';
import {removeVttNotes,auditExactPcmBlocks} from '../lib/media-b44.ts';
import {appendSrtSegment} from '../lib/srt-clip-and-copy.ts';
import {encodeWav} from '../lib/wav-audio.ts';
const load=name=>readFileSync(new URL('../public/samples/media-b44/'+name,import.meta.url));
const input=name=>new File([load(name)],name);
const six=[
 ['webvtt-remove-notes',['review.vtt'],{},'pdf-studio-vtt-without-notes.vtt'],
 ['webvtt-remove-notes',['styled.vtt'],{},'pdf-studio-vtt-without-notes.vtt'],
 ['srt-append-segments',['intro-a.srt','intro-b.srt'],{placement:'2500'},'pdf-studio-appended-segments.srt'],
 ['srt-append-segments',['lesson-a.srt','lesson-b.srt'],{placement:'4250'},'pdf-studio-appended-segments.srt'],
 ['wav-exact-repeat-blocks-audit',['loop.wav'],{},'pdf-studio-wav-exact-repeats.json'],
 ['wav-exact-repeat-blocks-audit',['stereo.wav'],{},'pdf-studio-wav-exact-repeats.json'],
];
function ffmpeg(args,buffer){
 const r=spawnSync('ffmpeg',['-hide_banner','-loglevel','error',...args],{input:buffer});
 assert.ifError(r.error);assert.equal(r.status,0,r.stderr?.toString());return r.stdout;
}
const expectedVtt=[
 'WEBVTT Review export\n\nintro\n00:00.000 --> 00:01.000 align:start\nStart the walkthrough.\n\n00:02.000 --> 00:03.000\nNext topic.\n',
 'WEBVTT\n\nSTYLE\n::cue { color: white; }\n\nwelcome\n00:00:00.000 --> 00:00:01.000\nNOTE: స్వాగతం\n',
];
const expectedSrt=[
 '1\n00:00:00,500 --> 00:00:01,800\nWelcome.\n\n2\n00:00:02,500 --> 00:00:03,000\nOpen the form.\n\n3\n00:00:03,250 --> 00:00:03,750\nChoose a name.\n',
 '1\n00:00:01,000 --> 00:00:04,250 X1:10\nమొదటి భాగం\n\n2\n00:00:04,250 --> 00:00:05,250\nరెండవ భాగం\n',
];
for(let i=0;i<six.length;i++){
 const [id,names,settings,filename]=six[i],result=await runFileTool(id,names.map(input),settings),body=await result.download.text();
 assert.equal(result.filename,filename);
 if(i<4){
  assert.equal(body,i<2?expectedVtt[i]:expectedSrt[i-2]);
  const mime=i<2?'webvtt':'srt';
  const ff=ffmpeg(['-f',mime,'-i','pipe:0','-f','srt','pipe:1'],Buffer.from(body)).toString();
  assert.equal((ff.match(/ --> /g)||[]).length,[2,1,3,2][i]);
 }else{
  const p=JSON.parse(body),raw=ffmpeg(['-f','wav','-i','pipe:0','-f','s16le','pipe:1'],load(names[0]));
  const step=16*p.channels,blocks=Array.from({length:Math.floor(raw.length/step)},(_,j)=>raw.subarray(step*j,step*(j+1)));
  assert.equal(p.frames,i===4?28:24);assert.equal(p.channels,i===4?1:2);assert.equal(p.rate,8000);
  assert.equal(p.completeBlocks,3);assert.equal(p.silentBlocks,i===4?1:0);assert.equal(p.ignoredTailFrames,i===4?4:0);
  assert.deepEqual(p.repeats,[{firstFrame:0,repeatFrame:16}]);assert.ok(blocks[0].equals(blocks[2]));assert.ok(!blocks[0].equals(blocks[1]));
 }
 const tool=getFileTool(id);assert.ok((await runFileTool(id,await tool.sampleAsync())).download);
}
const cue='00:00.000 --> 00:02.000\nDialogue\nNOTE text on another visible line';
assert.equal(removeVttNotes('WEBVTT\n\n'+cue+'\n\nNOTE\ndrop').text,'WEBVTT\n\n'+cue+'\n');
assert.equal(removeVttNotes('WEBVTT\r\n\r\nNOTE private only\r\n').text,'WEBVTT\n\n');
assert.match(removeVttNotes('WEBVTT\n\nREGION\nid:right\n\n'+cue).text,/REGION\nid:right/);
assert.throws(()=>removeVttNotes('WEBVTT\n\ninvalid cue'),/valid start\/end/);
assert.throws(()=>removeVttNotes('WEBVTT\nNOTE without header separator\n\n'+cue),/one-line WebVTT header/);
assert.throws(()=>removeVttNotes('\nWEBVTT\n\n'+cue),/start with/);
assert.throws(()=>removeVttNotes('WEBVTT\n\n'+'x'.repeat(512*1024)),/512 KiB/);
assert.throws(()=>appendSrtSegment(load('intro-a.srt').toString(),load('intro-b.srt').toString(),1799),/after the first segment ends/);
assert.throws(()=>appendSrtSegment(load('intro-a.srt').toString(),load('intro-b.srt').toString(),35999999999),/exceed/);
const tooMany=encodeWav({channels:1,rate:8000,samples:new Int16Array(8193*8)});
assert.throws(()=>auditExactPcmBlocks(tooMany,8),/8,192/);
const silent=encodeWav({channels:1,rate:8000,samples:new Int16Array(16)});
assert.deepEqual(auditExactPcmBlocks(silent,8).repeats,[]);
assert.equal(auditExactPcmBlocks(silent,8).silentBlocks,2);
assert.throws(()=>auditExactPcmBlocks(silent,7),/8–48,000/);
console.log('B44 media: all six guide fixtures, native FFmpeg and file/type/time/block limits passed.');
