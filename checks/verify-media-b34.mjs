import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {rippleSrt,mp4SyncFile,tonesWav,pairDifference,tonesSettings} from '../lib/media-b34.ts';
const assets=new URL('../public/samples/media-b34/',import.meta.url);
const file=name=>readFileSync(new URL(name,assets));
const timeline=text=>[...text.matchAll(/^([\d:,]+) --> ([\d:,]+)$/gm)].map(v=>v[1]+' '+v[2]);
const r=rippleSrt(file('edit-down.srt').toString(),'1000-2000; 4800-5500');
assert.deepEqual([r.kept,r.dropped,r.shortened,r.removedMs],[5,1,2,1700]);
assert.deepEqual(timeline(r.srt),['00:00:00,100 00:00:00,800','00:00:00,950 00:00:01,000','00:00:01,000 00:00:01,500','00:00:03,700 00:00:03,900','00:00:04,300 00:00:04,400']);
assert(!r.srt.includes('Discard this take'));
const bilingual=rippleSrt(file('bilingual-title.srt').toString().replaceAll('\n','\r\n'),'1500-2000; 2500-4000; 8000-9000');
assert.deepEqual([bilingual.kept,bilingual.dropped,bilingual.shortened,bilingual.removedMs],[3,1,1,3000]);
assert.deepEqual(timeline(bilingual.srt),['00:00:00,500 00:00:04,300','00:00:04,300 00:00:05,800','00:00:05,800 00:00:06,000']);
assert.equal(bilingual.srt.split('ఒకటి\nDeux').length,2);
assert.throws(()=>rippleSrt(file('edit-down.srt').toString(),'1000-3000; 2000-4000'),/nonoverlapping/);
assert.throws(()=>rippleSrt('1\n00:00:00,100 --> 00:00:00,800 X1:5\nText','100-400'),/plain timing/);
assert.throws(()=>rippleSrt('1\n00:60:00,100 --> 00:60:00,800\nText','100-400'),/minutes/);
assert.equal(rippleSrt(file('edit-down.srt').toString(),'0-9999').srt,'');
for(const [name,rate,counts,expected] of [
 ['fixed-gop.mp4',16384,[3,12],[[1,0,0],[5,16384,16384],[9,32768,32768]]],
 ['reordered-gop.mp4',12288,[4,18],[[1,0,4096],[6,10240,14336],[12,22528,26624],[15,28672,32768]]],
]){
 const result=await mp4SyncFile(new Blob([file(name)]));
 assert.deepEqual([result.count,result.sampleCount],counts);
 assert.equal(result.timescale,rate);
 assert.deepEqual(result.csv.trim().split('\n').slice(1).map(line=>line.split(',').slice(0,4).map(Number).filter((_,i)=>i!==1)),expected);
}
await assert.rejects(()=>mp4SyncFile(new Blob([file('fixed-gop.mp4').subarray(0,1800)])),/invalid/);
const replaceFourCc=(from,to)=>{
 const sample=Buffer.from(file('fixed-gop.mp4')),at=sample.indexOf(from);assert(at>0);sample.write(to,at);return new Blob([sample]);
};
await assert.rejects(()=>mp4SyncFile(replaceFourCc('stss','free')),/explicit sync-sample/);
await assert.rejects(()=>mp4SyncFile(replaceFourCc('mdat','moof')),/nonfragmented/);
await assert.rejects(()=>mp4SyncFile(replaceFourCc('tkhd','edts')),/edit list/);
for(const [l,r,s,diff] of [[220,224,2,4],[400,407,1,7]]){
 const v=new DataView(tonesWav(String(l),String(r),String(s))),hz=16000;
 assert.equal(pairDifference(tonesSettings(String(l),String(r),String(s))),diff);
 assert.equal(v.getUint32(24,true),hz);assert.equal(v.getUint16(22,true),2);assert.equal(v.getUint16(34,true),16);
 assert.equal(v.getUint32(40,true),s*hz*4);assert.equal(v.byteLength,44+s*hz*4);
 for(const [channel,freq,opposite] of [[0,l,r],[1,r,l]]){
  const sample=i=>v.getInt16(44+i*4+channel*2,true);
  assert.equal(sample(0),0);assert.equal(sample(s*hz-1),0);
  function amplitude(f){let a=0,b=0;for(let i=400;i<s*hz-400;i++){a+=sample(i)*Math.sin(2*Math.PI*i*f/hz);b+=sample(i)*Math.cos(2*Math.PI*i*f/hz);}return Math.hypot(a,b);}
  assert(amplitude(freq)>amplitude(opposite)*10);
  assert(Math.abs(sample(hz/2+1))<4000);
 }
}
assert.throws(()=>tonesWav('39','200','1'),/frequency/);
assert.throws(()=>tonesWav('220','224','30.01'),/seconds/);
console.log('PASS six B34 media fixture outputs, separate sample timing/ripple/channel oracles and unsupported cases.');
