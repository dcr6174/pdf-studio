import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runFileTool} from '../lib/file-tools.ts';
import {pcmValueHistogram} from '../lib/media-audit-b18.ts';
const cases=JSON.parse(readFileSync(new URL('./media-audit-b18-cases.json',import.meta.url),'utf8'));
const file=c=>new File([readFileSync(new URL('../public'+c.sampleAsset,import.meta.url))],'private-audit.bin');
for(const c of cases){
 const result=await runFileTool(c.tool,[file(c)],c.settings);
 const reportText=await result.download.text();
 assert.ok(reportText.endsWith('\n')&&!/private-audit|SHORT_MARKER|CUSTOM_SECRET_SETTING|తెలుగు/.test(reportText));
 const report=JSON.parse(reportText);
 const {rateHz,channels,frames,counts}=c,bins=Number(c.settings.bins),width=65536/bins;
 const expected=c.report??{rateHz,channels,frames,binsPerChannel:bins,rows:Array.from({length:channels*bins},(_,j)=>{
  const channel=Math.floor(j/bins)+1,index=j%bins,start=-32768+index*width;
  return {channel,minimumInclusive:start,maximumInclusive:start+width-1,count:counts.find(r=>r[0]===channel&&r[1]===index)?.[2]??0};
 })};
 assert.deepEqual(report,expected);
 if(c.tool==='srt-position-settings-audit'){
  const bundled=await runFileTool('srt-file-check',[file(c)]);
  assert.deepEqual(JSON.parse(await bundled.download.text()).checks.find(x=>x.key==='positions')?.report,expected);
 }
}
for(const i of [0,2,4])await assert.rejects(runFileTool(cases[i].tool,[new File(['broken'],'bad')],cases[i].settings));
await assert.rejects(runFileTool(cases[2].tool,[file(cases[2])],{minimum:'600',maximum:'500'}),/milliseconds/);
const audio={rate:8000,channels:1,samples:Int16Array.from({length:65536},(_,i)=>i-32768)};
assert.ok(pcmValueHistogram(audio,256).rows.every(r=>r.count===256));
const duplicate=new File(['01\n00:00:00,000 --> 00:00:01,000 X1:0 X1:2 X2:10 Y1:3 Y2:4\nCaption\n'],'x.srt');
assert.equal(JSON.parse(await (await runFileTool(cases[4].tool,[duplicate],{})).download.text()).unrecognized,1);
console.log('PASS batch 18 media: six exact report guides, malformed inputs, signed-range oracle and duplicate position keys');
