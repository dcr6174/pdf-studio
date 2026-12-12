import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {decodeWav,encodeWav} from '../lib/wav-audio.ts';
import {mediaB37Sample} from '../lib/media-b37-samples.ts';
import {repeatRoomTone,wavCueSheet} from '../lib/media-b37.ts';
import {subtractSrtWindows} from '../lib/srt-clip-and-copy.ts';
import {sliceWavAtCues} from '../lib/media-b29.ts';

const path=name=>new URL('../public/samples/media-b37/'+name,import.meta.url);
const ab=name=>Uint8Array.from(readFileSync(path(name))).buffer;
const wav=name=>decodeWav(ab(name));
const read=name=>readFileSync(path(name),'utf8');
const artifactDir=process.argv[2];
if(artifactDir)mkdirSync(artifactDir,{recursive:true});
function save(name,bytes){if(artifactDir)writeFileSync(artifactDir+'/'+name,typeof bytes==='string'?bytes:new Uint8Array(bytes));}
const mono=wav('rehearsal-base.wav'),bed=wav('foyer-tone.wav');
let r=repeatRoomTone(mono,bed,'250','750','0');
assert.deepEqual([r.frames,r.replaced,r.repeats,r.crossfadeFrames],[8000,4000,4,0]);
assert.deepEqual(r.audio.samples.subarray(2000,2800),bed.samples);
assert.deepEqual(r.audio.samples.subarray(5200,6000),bed.samples);
assert.deepEqual(r.audio.samples.subarray(6000),mono.samples.subarray(6000));
save('room-mono.wav',encodeWav(r.audio));
const stereo=wav('stereo-base.wav'),stereoBed=wav('quiet-stereo-bed.wav');
r=repeatRoomTone(stereo,stereoBed,'100','640','10');
assert.deepEqual([r.frames,r.replaced,r.repeats,r.crossfadeFrames],[16000,8640,5,160]);
assert.deepEqual(Array.from(r.audio.samples.subarray(3040*2,3041*2)),[34,78]);
assert.deepEqual(r.audio.samples.subarray(10240*2),stereo.samples.subarray(10240*2));
assert.deepEqual(r.audio.samples.subarray(0,1600*2),stereo.samples.subarray(0,1600*2));
save('room-stereo.wav',encodeWav(r.audio));
for(const [a,b,x] of [['750','250','0'],['900','1100','0'],['300','390','0'],['100','640','50'],['10.2','640','0'],['0','640','101']])assert.throws(()=>repeatRoomTone(mono,bed,a,b,x));
assert.throws(()=>repeatRoomTone(stereo,bed,'100','640','0'),/matching/);
assert.throws(()=>repeatRoomTone(mono,{...bed,samples:new Int16Array(240001)},'250','750','0'),/30 seconds/);

const short=subtractSrtWindows(read('sponsor-cue.srt'),'800:1200');
assert.deepEqual([short.count,short.adjusted,short.split,short.dropped],[3,1,1,0]);
assert.equal(short.text,'1\n00:00:00,200 --> 00:00:00,800\n<i>Setup narration.</i>\n\n2\n00:00:01,200 --> 00:00:01,900\n<i>Setup narration.</i>\n\n3\n00:00:02,100 --> 00:00:02,600\nUnchanged ending.\n');
save('blackout-title.srt',short.text);
const position=subtractSrtWindows(read('bilingual-pause.srt').replaceAll('\n','\r\n'),'100:380;800:1400');
assert.deepEqual([position.count,position.adjusted,position.split,position.dropped],[2,3,0,1]);
assert.equal(position.text,'1\n00:00:00,380 --> 00:00:00,700 X1:20 Y1:30\nతెలుగు captions.\n\n2\n00:00:01,400 --> 00:00:02,000\nBefore and after.\n');
save('blackout-position.srt',position.text);
const overlapping='1\n00:00:00,100 --> 00:00:01,400\nA\n\n2\n00:00:00,200 --> 00:00:00,300\nB\n';
assert.match(subtractSrtWindows(overlapping,'400:500').text,/A\n\n2\n00:00:00,200 --> 00:00:00,300\nB\n\n3\n00:00:00,500/u);
assert.deepEqual(subtractSrtWindows(overlapping,'400:500;500:650'),subtractSrtWindows(overlapping,'400:650'));
for(const windows of ['','1200:800','800:1200;1000:1400','0:3000','9000:9100','1000:1e3','800:1200;',Array(41).fill('800:1200').join(';')])assert.throws(()=>subtractSrtWindows(read('sponsor-cue.srt'),windows));
assert.throws(()=>subtractSrtWindows('1\n00:00:01,000 --> 00:61:00,000\nBad\n','400:500'));

const office=await wavCueSheet(ab('foley-check.wav'),'A4'),station=await wavCueSheet(ab('station-cues.wav'),'Letter');
assert.deepEqual([office.count,office.pages,station.count,station.pages],[3,1,30,2]);
assert.equal(new TextDecoder().decode(office.bytes.slice(0,4)),'%PDF');
save('sheet-a4.pdf',office.bytes);save('sheet-letter.pdf',station.bytes);
await assert.rejects(wavCueSheet(ab('rehearsal-base.wav'),'A4'),/RIFF cue/);
await assert.rejects(wavCueSheet(ab('foley-check.wav'),'A0'),/paper/);
const malformed=ab('foley-check.wav');new DataView(malformed).setUint32(4,malformed.byteLength-2,true);
await assert.rejects(wavCueSheet(malformed,'A4'),/incomplete/);
const r2=sliceWavAtCues(ab('foley-check.wav'));
assert.deepEqual(r2.clips.map(c=>[c.start,c.end]),[[0,101],[101,3200],[3200,7200],[7200,8000]]);
for(const [id,names] of [['room',['rehearsal-base.wav','foyer-tone.wav']],['stereo',['stereo-base.wav','quiet-stereo-bed.wav']],['caption',['sponsor-cue.srt']],['position',['bilingual-pause.srt']],['sheet',['foley-check.wav']],['many',['station-cues.wav']]]){
 const files=mediaB37Sample(id);
 assert.deepEqual(files.map(f=>f.name),names);
 for(const f of files)assert.deepEqual(Buffer.from(await f.arrayBuffer()),readFileSync(path(f.name)));
}
console.log('PASS B37 room tone (mono/stereo plus format and bounds), SRT windows (coverage/settings/Unicode), RIFF cue PDF (limits and prior splitter compatibility), and all fixture pairs.');
