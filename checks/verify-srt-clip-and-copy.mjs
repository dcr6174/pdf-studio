import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {srtClipCopyGuides} from '../lib/srt-clip-and-copy-guides.ts';
import {runFileTool} from '../lib/file-tools.ts';
import {clipSrt,replaceSrtText} from '../lib/srt-clip-and-copy.ts';
const fixture=async path=>new File([await readFile(new URL('../public'+path,import.meta.url))],path.split('/').at(-1));
const clipOptions=[{start:'2000',end:'5000'},{start:'10000',end:'14000'}];
for(const [i,g] of srtClipCopyGuides.entries()){
 const files=[await fixture(g.sampleAsset)];
 if(g.sampleAsset2)files.push(await fixture(g.sampleAsset2));
 const result=await runFileTool(g.tool,files,clipOptions[i]);
 const [summary,...parts]=g.expected.split('\n\n');
 assert.equal(result.summary.split('\n')[0],summary,g.slug);
 assert.equal(await result.download.text(),parts.join('\n\n')+'\n',g.slug);
}
const base='1\n00:01:00,000 --> 00:01:01,500 X1:1\nOld.\n\n2\n00:01:01,600 --> 00:01:02,100\nOld again.\n';
const newText='Cue 2\nSecond.\n\nCue 1\nFirst.\n';
assert.equal(replaceSrtText('\uFEFF'+base.replace(/\n/g,'\r\n'),newText.replace(/\n/g,'\r\n')).text,'1\n00:01:00,000 --> 00:01:01,500 X1:1\nFirst.\n\n2\n00:01:01,600 --> 00:01:02,100\nSecond.\n');
assert.throws(()=>replaceSrtText(base,newText.replace('Cue 2','Cue 3')),/every original cue number/);
assert.throws(()=>replaceSrtText(base,newText.replace('Cue 2','Cue 1')),/more than once/);
assert.throws(()=>replaceSrtText(base,newText.replace('Second.','<i>Second.<\/i>')),/plain text/);
assert.throws(()=>replaceSrtText(base,newText.replace('Second.','00:00:01,000 --> 00:00:02,000')),/plain text/);
assert.throws(()=>replaceSrtText(base.replace('\n\n2','\n\n1'),newText),/unique/);
assert.throws(()=>replaceSrtText(base,'Cue 2\nOnly one.'),/every original cue number/);
assert.throws(()=>clipSrt(base,0,59000),/No captions overlap/);
assert.throws(()=>clipSrt(base,65000,60000),/after the start/);
assert.throws(()=>clipSrt(base,60000,36000000000),/35,999,999,999/);
assert.throws(()=>clipSrt('WEBVTT\n\n00:00:02.000 --> 00:00:03.000\nText.\n',0,3000),/numeric cue/);
assert.throws(()=>clipSrt(base.replace('X1:1','line:22%'),60000,62000),/unsupported timing settings/);
assert.throws(()=>clipSrt(base.replace('00:01:00,000','00:01:01,650').replace('00:01:01,500','00:01:02,500'),60000,63000),/Sort/);
assert.equal(clipSrt(base,61499,61500).text,'1\n00:00:00,000 --> 00:00:00,001 X1:1\nOld.\n');
for(let step=1;step<=12;step++){
 const fmt=n=>'00:00:00,'+String(n).padStart(3,'0');
 const ranges=Array.from({length:15},(_,i)=>[i*3,i*3+1+(i+step)%11]);
 const input=ranges.map(([a,b],i)=>(i+1)+'\n'+fmt(a)+' --> '+fmt(b)+'\nExample').join('\n\n');
 for(let x=0;x<35;x++)for(let y=x+1;y<49;y++){
  const newRanges=ranges.map(([a,b])=>[Math.max(a,x),Math.min(b,y)]).filter(([a,b])=>a<b);
  if(!newRanges.length){assert.throws(()=>clipSrt(input,x,y),/No captions overlap/);continue;}
  const clip=clipSrt(input,x,y);
  assert.equal(clip.kept,newRanges.length);
  assert.deepEqual([...clip.text.matchAll(/00:00:00,(\d{3}) --> 00:00:00,(\d{3})/g)].map(m=>[Number(m[1]),Number(m[2])]),newRanges.map(([a,b])=>[a-x,b-x]));
 }
}
await assert.rejects(()=>runFileTool('srt-clip-excerpt',[new File([Uint8Array.of(255)],'bad.srt')]),/UTF-8/);
await assert.rejects(()=>runFileTool('srt-clip-excerpt',[new File([' '.repeat(2*1024*1024+1)],'big.srt')]),/2 MiB/);
console.log('PASS: four clip/copy guide files, exact SRT downloads, thousands of overlap windows, millisecond edges, keyed corrections, malformed input and bounds.');
