import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runFileTool} from '../lib/file-tools.ts';
import {decodeWav} from '../lib/wav-audio.ts';
import {mediaWorkflowB26Guides} from '../lib/media-workflow-b26-guides.ts';
import {pomodoroConfig,pomodoroPause,pomodoroReset,pomodoroStart,pomodoroTick,pomodoroTime} from '../lib/pomodoro-b26.ts';

const load=async name=>new File([await readFile(new URL('../public/samples/media-b26/'+name,import.meta.url))],name);
const cases=JSON.parse(await readFile(new URL('./media-workflow-b26-cases.json',import.meta.url),'utf8'));
assert.equal(cases.length,6);
assert.equal(mediaWorkflowB26Guides.length,6);
for(const c of cases){
 assert(mediaWorkflowB26Guides.some(g=>g.tool===c.tool&&g.slug===c.slug));
 if(c.tool==='wav-shorten-pauses'){
  const [threshold,minimum,keep]=c.settings.map(String);
  const [f]=await Promise.all(c.assets.map(load));
  const result=await runFileTool(c.tool,[f],{threshold,minimum,keep});
  const decoded=decodeWav(await result.download.arrayBuffer());
  assert.equal(decoded.rate,8000);
  assert.equal(decoded.channels,c.outputRuns[0][1].length);
  assert.deepEqual([...decoded.samples],c.outputRuns.flatMap(([n,frame])=>Array.from({length:n},()=>frame).flat()));
  assert.match(result.summary,new RegExp(String(c.removed)+' frames removed'));
  await assert.rejects(runFileTool(c.tool,[f],{minimum:'10',keep:'10'}),/shorter/);
 }else if(c.tool==='srt-stack-bilingual'){
  const files=await Promise.all(c.assets.map(load));
  const r=await runFileTool(c.tool,files);
  assert.equal(await r.download.text(),c.output);
  const mismatch=new File([(await files[1].text()).replace(/,\d{3}/,',999')],'changed.srt');
  await assert.rejects(runFileTool(c.tool,[files[0],mismatch]),/same start and end|valid numbered/);
  const styled=new File([(await files[1].text()).replace(/\n([^\n]+)\n+$/,'\n<b>$1</b>\n')],'styled.srt');
  await assert.rejects(runFileTool(c.tool,[files[0],styled]),/without inline styles/);
 }else{
  const [focus,short,long,rounds]=c.settings.map(String);
  const cfg=pomodoroConfig({focus,short,long,rounds});
  let s=pomodoroReset(cfg),now=0;
  assert.equal(pomodoroTime(s.remaining),c.start);
  if(c.pause){
   s=pomodoroPause(pomodoroStart(s,now),cfg,c.pause*60000);
   assert.equal(pomodoroTime(s.remaining),c.remaining);
   assert.equal(pomodoroTick(s,cfg,90000000),s);
   now=90000000;
   s=pomodoroStart(s,now);
   s=pomodoroTick(s,cfg,now+s.remaining);
  }else{
   for(let i=0;i<4;i++){
    s=pomodoroStart(s,now);
    now+=s.remaining;
    s=pomodoroTick(s,cfg,now);
    assert.equal(s.completed,i+1);
    if(i<3){
     assert.equal(pomodoroTime(s.remaining),c.short);
     s=pomodoroStart(s,now);
     now+=s.remaining;
     s=pomodoroTick(s,cfg,now);
    }
   }
  }
  assert.equal(pomodoroTime(s.remaining),c.next);
  assert.equal(s.deadline,null);
 }
}
assert.throws(()=>pomodoroConfig({focus:'0',short:'5',long:'5',rounds:'4'}),/Focus minutes/);
console.log('PASS: six B26 media/timer guide cases, exact PCM bytes, two-language SRT and timer transitions.');
