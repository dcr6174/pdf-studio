import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {highPassWav,repairClicksWav} from '../lib/media-b41.ts';
import {maskSrtPhrase} from '../lib/srt-clip-and-copy.ts';
import {decodeWav} from '../lib/wav-audio.ts';
const asset=n=>readFileSync(new URL('../public/samples/media-b41/'+n,import.meta.url));
const wav=n=>Uint8Array.from(asset(n)).buffer;
const cases=[
 ['constant-mono.wav',highPassWav,100,[0,0,0,0,0,0],1],
 ['stereo-step.wav',highPassWav,200,[0,0,855,0,730,0,624,0,533,0,456,0],2],
 ['mono-clicks.wav',repairClicksWav,9000,[100,110,115,120,130,140,145,150,160,170],1],
 ['stereo-clicks.wav',repairClicksWav,12000,[0,500,0,510,0,515,0,520,0,525,0,530,0,535,0,540,0,550,0,560],2],
];
const ffmpeg=spawnSync('ffmpeg',['-version'],{stdio:'ignore'}).status===0;
const tmp=mkdtempSync(join(tmpdir(),'b41-media-'));
try{
 for(const [name,run,arg,want,channels] of cases){
  const r=run(wav(name),arg),a=decodeWav(r.buffer);
  assert.deepEqual([a.rate,a.channels,Array.from(a.samples)],[8000,channels,want]);
  if(run===repairClicksWav)assert.equal(r.repairs,2);
  if(ffmpeg){
   const path=join(tmp,name);writeFileSync(path,Buffer.from(r.buffer));
   const out=spawnSync('ffmpeg',['-v','error','-i',path,'-f','s16le','-'],{encoding:null});
   assert.equal(out.status,0);assert.deepEqual(Array.from({length:out.stdout.length/2},(_,i)=>out.stdout.readInt16LE(i*2)),want);
  }
 }
}finally{rmSync(tmp,{force:true,recursive:true});}
const a=maskSrtPhrase(asset('location.srt').toString(),'Hall 27');
assert.equal(a.count,2);assert.equal(a.text,'7\n00:00:00,200 --> 00:00:01,500\nMeet at █\nthen leave █.\n\n9\n00:00:02,000 --> 00:00:03,000\nHall 28 stays.\n');
const b=maskSrtPhrase(asset('telugu-name.srt').toString(),'సీత');
assert.equal(b.count,1);assert.equal(b.text,'1\n00:00:10,100 --> 00:00:11,123\nతెలుగు: పేరు █\n\n2\n00:00:11,123 --> 00:00:12,000\nపేరు రవి\n');
assert.throws(()=>highPassWav(wav('constant-mono.wav'),0),/cutoff/);
assert.throws(()=>repairClicksWav(wav('mono-clicks.wav'),0),/threshold/);
assert.throws(()=>repairClicksWav(new ArrayBuffer(0),12000),/PCM16/);
assert.throws(()=>highPassWav(new ArrayBuffer(8*1024*1024+1),100),/8 MiB/);
assert.throws(()=>maskSrtPhrase('not an srt','x'),/SRT block/);
assert.throws(()=>maskSrtPhrase('1\n00:00:00,100 --> 00:00:01,000\n<i>name</i>','name'),/styling/);
assert.equal(maskSrtPhrase(asset('location.srt').toString(),'hall 27').count,0);
assert.throws(()=>maskSrtPhrase(asset('location.srt').toString(),'\n'),/plain/);
console.log('PASS B41 media: six exact worked outcomes, bounded rejection and '+(ffmpeg?'native FFmpeg sample-by-sample decoding':'PCM readback (FFmpeg unavailable)')+'.');
