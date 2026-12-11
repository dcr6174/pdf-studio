import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runFileTool,getFileTool} from '../lib/file-tools.ts';
import {compareSrtCoverage} from '../lib/srt-track-comparison.ts';
import {srtTrackGuides} from '../lib/srt-track-guides.ts';

const fixture=async p=>new File([await readFile(new URL('../public'+p,import.meta.url))],p.split('/').at(-1));
const coverage='srt-track-coverage',merge='srt-merge-repeated';
const read=async r=>JSON.parse(await r.download.text());
for(const [i,g] of srtTrackGuides.entries()){
 const files=await Promise.all([g.sampleAsset,...(g.sampleAsset2?[g.sampleAsset2]:[])].map(fixture));
 const result=await runFileTool(g.tool,files,i===3?{gap:'100'}:{});
 assert.ok(result.summary.startsWith(g.expected),result.summary);
 const raw=await result.download.text();
 if(g.tool===coverage){
  assert.doesNotMatch(raw,/\.srt|original line|తెలుగు|పంక్తి/u);
  const report=JSON.parse(raw);
  assert.equal(report.bothMs,i===0?3000:2000);
  assert.deepEqual(report.firstOnly,i===0?[{start:4000,end:5000}]:[]);
  assert.deepEqual(report.secondOnly,i===0?[{start:6000,end:7000}]:[]);
  const reverse=await read(await runFileTool(coverage,[...files].reverse()));
  assert.deepEqual(reverse.firstOnly,report.secondOnly);
 }else{
  assert.equal(raw,i===2?'1\n00:00:01,000 --> 00:00:03,000\n<i>Hold this shot.</i>\n\n2\n00:00:03,000 --> 00:00:04,000\nNext shot.\n':'1\n00:00:00,000 --> 00:00:01,600\nWait here.\n\n2\n00:00:01,900 --> 00:00:02,500\nWait here.\n');
  if(i===3)assert.match((await runFileTool(merge,files)).summary,/Kept 3 of 3/);
 }
}
const valid=getFileTool(merge).sample()[0];
await assert.rejects(runFileTool(coverage,[new File(['private-note'], 'secret.srt'),valid]),/^Error: First track must be a valid numbered UTF-8 SRT file/);
await assert.rejects(runFileTool(coverage,[valid,new File([new Uint8Array(2097153)],'large.srt')]),/2 MiB/);
await assert.rejects(runFileTool(merge,[valid],{gap:'1001'}),/0 to 1000/);
await assert.rejects(runFileTool(merge,[new File(['1\n00:00:01,000 --> 00:00:03,000\nSame\n\n2\n00:00:02,000 --> 00:00:04,000\nSame\n'],'overlap.srt')]),/without overlaps/);
const multilingual='1\r\n00:00:00,000 --> 00:00:00,500\r\n <b>తెలుగు</b> \r\n\r\n2\r\n00:00:00,500 --> 00:00:01,000\r\n<b>తెలుగు</b>\r\n';
assert.match((await runFileTool(merge,[new File([multilingual],'formatted.srt')])).summary,/Kept 2 of 2/);
let seed=12345;
function rng(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;}
for(let trial=0;trial<1000;trial++){
 function gen(){return Array.from({length:rng(16)},()=>{const start=rng(25);return {start,end:start+1+rng(20)};});}
 const a=gen(),b=gen(),result=compareSrtCoverage(a,b),totals=[0,0,0,0];
 const firstOnly=[],secondOnly=[];
 for(let at=0;at<45;at++){
  const state=+a.some(r=>r.start<=at&&at<r.end)+2*+b.some(r=>r.start<=at&&at<r.end);
  totals[state]++;
  if(state===1||state===2){
   const list=state===1?firstOnly:secondOnly;
   if(list.at(-1)?.end===at)list.at(-1).end=at+1;
   else list.push({start:at,end:at+1});
  }
 }
 assert.deepEqual([result.firstOnlyMs,result.secondOnlyMs,result.bothMs],totals.slice(1));
 assert.deepEqual(result.firstOnly,firstOnly);
 assert.deepEqual(result.secondOnly,secondOnly);
}
console.log('PASS: both SRT tools; four worked fixtures, 1,000 independent coverage oracles, malformed and bounded input, exact SRT/JSON outputs.');
