import assert from 'node:assert/strict';
import {dtmfFrequencies,dtmfSettings,dtmfWav,dtmfRate} from '../lib/dtmf-tones.ts';
import {decodeWav} from '../lib/wav-audio.ts';
const take=(digits,tone,gap)=>decodeWav(dtmfWav(dtmfSettings(digits,tone,gap)));
const magnitude=(frames,f)=>{
 let x=0,y=0;
 for(const [i,v] of frames.entries()){
  const angle=i*2*Math.PI*f/dtmfRate;x+=v*Math.cos(angle);y+=v*Math.sin(angle);
 }
 return Math.hypot(x,y)/frames.length*2;
};
const first=take('12#','120','70');
assert.equal(first.channels,1);assert.equal(first.rate,16000);assert.equal(first.samples.length,8000);
for(const [i,pair] of [[697,1209],[697,1336],[941,1477]].entries()){
 const n=i*3040;
 const run=first.samples.slice(n+100,n+1800);
 assert.ok(magnitude(run,pair[0])>3000);
 assert.ok(magnitude(run,pair[1])>3000);
 for(const f of [697,770,852,941,1209,1336,1477,1633].filter(f=>!pair.includes(f)))assert.ok(magnitude(run,f)<120);
 if(i<2)assert.ok(first.samples.slice(n+1920,n+3040).every(v=>v===0));
}
const repeated=take('55','200','100');
assert.ok(repeated.samples.slice(3200,4800).every(v=>v===0));
assert.deepEqual(repeated.samples.slice(0,3200),repeated.samples.slice(4800));
assert.deepEqual(dtmfFrequencies('D'),[941,1633]);
for(const recipe of [['','120','70'],['1'.repeat(33),'120','70'],['12!','120','70'],['1','5','70'],['1','120','0']])assert.throws(()=>dtmfSettings(...recipe));
assert.equal(take('A'.repeat(32),'500','500').samples.length,504000);
console.log('DTMF tones: both guide WAVs, isolated frequency bins, exact gaps, max duration and invalid inputs verified.');
