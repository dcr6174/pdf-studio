import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {stereoDelayReport,makeChapterMetadata} from '../lib/media-b39.ts';
import {mediaB39Sample} from '../lib/media-b39-samples.ts';
import {holdShortSrtCues} from '../lib/srt-clip-and-copy.ts';
import {decodeWav} from '../lib/wav-audio.ts';

const cases=['hold','tight','lessons','interview','right','left'];
const outputs=new Map();
const dir=new URL('../public/samples/media-b39/',import.meta.url);
const regenerate=process.env.B39_MEDIA_GENERATE==='1';
if(regenerate)await mkdir(dir,{recursive:true});
const text=new Map();
for(const kind of cases){
 const [f]=mediaB39Sample(kind);
 const bytes=new Uint8Array(await f.arrayBuffer()), fixture=new URL(f.name,dir);
 if(regenerate)await writeFile(fixture,bytes);
 assert.deepEqual(Buffer.from(bytes),await readFile(fixture),kind+' stable public fixture');
 if(f.name.endsWith('.wav')){
  const r=stereoDelayReport(decodeWav(await f.arrayBuffer()),100,10);
  assert.deepEqual([r.lagFrames,r.delayMs,r.laterChannel,r.polarity,r.reason],kind==='right'?[24,3,'Right','Same',null]:[-80,-5,'Left','Inverted',null]);
  assert.equal(r.correlation,kind==='right'?1:-1);
  outputs.set(kind,r);
 }else{
  text.set(kind,await f.text());
  if(f.name.endsWith('.srt')){
   const tight=kind==='tight', r=holdShortSrtCues(text.get(kind),tight?900:800,tight?200:100,tight?1400:3000);
   assert.deepEqual([r.count,r.extended,r.stillShort,r.addedMs],tight?[2,2,2,270]:[2,1,0,480]);
   assert.equal(r.text,tight?text.get(kind).replace('00:00:00,650','00:00:00,800').replace('00:00:01,280','00:00:01,400'):text.get(kind).replace('00:00:00,420','00:00:00,900'));
  }else{
   const r=makeChapterMetadata(text.get(kind)); outputs.set(kind,r);
   assert.equal(r.count,kind==='lessons'?3:2);
   assert.equal(r.lastEndMs,kind==='lessons'?45200:25999);
  }
 }
}
const intro=text.get('hold');
assert.throws(()=>holdShortSrtCues(intro,50,100,3000),/target/);
assert.throws(()=>holdShortSrtCues(intro,800,100,2500),/video length/);
assert.throws(()=>holdShortSrtCues(intro.replace('01,500','00,320'),800,100,3000),/non-overlapping/);
assert.ok(holdShortSrtCues(intro.replace(' --> ','\t-->\t'),800,100,3000).text.includes('00:00:00,100\t-->\t00:00:00,900'));
assert.equal(holdShortSrtCues(intro,800,1500,3000).extended,0);
const csv=text.get('lessons');
assert.throws(()=>makeChapterMetadata(csv.replace('12501,28000','12500,28000')),/overlap/);
assert.throws(()=>makeChapterMetadata(csv.replace('Introduction','"Try\nanother section"')),/one-line/);
assert.throws(()=>makeChapterMetadata(csv.replace('0,12501','0,86400001')),/within one day/);
assert.throws(()=>makeChapterMetadata(csv.replace('end_ms','done')),/columns/);
assert.throws(()=>makeChapterMetadata(csv+'x'.repeat(131072)),/128 KiB/);
const silent={rate:8000,channels:2,samples:new Int16Array(8000)};
assert.equal(stereoDelayReport(silent,100,10).lagFrames,null);
assert.throws(()=>stereoDelayReport(silent,1,10),/before and after/);
assert.throws(()=>stereoDelayReport({...silent,channels:1},100,10),/stereo PCM16/);
const repeated={...silent,samples:Int16Array.from({length:8000},(_,i)=>Math.round(10000*Math.cos(2*Math.PI*Math.floor(i/2)/20)))};
assert.equal(stereoDelayReport(repeated,100,10).lagFrames,null);
const [right]=mediaB39Sample('right');
assert.equal(stereoDelayReport(decodeWav(await right.arrayBuffer()),100,3).reason,'Best match at search edge');
if(process.env.B39_MEDIA_FFPROBE==='1'){
 const tmp=await mkdtemp(join(tmpdir(),'b39-chapters-'));
 try{
  for(const [kind,expected] of Object.entries({
   lessons:[[0,12501,'Introduction'],[12501,28000,'Practice'],[28000,45200,'Review']],
   interview:[[400,10000,'Q #1, setup'],[12000,25999,'తెలుగు = take; C:\\Audio']],
  })){
   const file=join(tmp,kind+'.ffmeta');await writeFile(file,outputs.get(kind).text);
   const got=spawnSync('ffprobe',['-v','error','-f','ffmetadata','-show_chapters','-of','json',file],{encoding:'utf8'});
   assert.equal(got.status,0,got.stderr);
   assert.deepEqual(JSON.parse(got.stdout).chapters.map(c=>[c.start,c.end,c.tags.title]),expected);
  }
 }finally{await rm(tmp,{recursive:true,force:true});}
}
console.log('B39 media: six guide outputs, native chapter round-trip (if enabled), boundary and rejection cases passed.');
