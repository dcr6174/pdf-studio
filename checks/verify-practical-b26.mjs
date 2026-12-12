import assert from 'node:assert/strict';
import {durationTotal,glassDefault,glassSettings,glassCss,noiseDefault,noiseRate,noiseSettings,noiseSamples,noiseWav} from '../lib/practical-b26.ts';
assert.deepEqual(durationTotal('1h 30m\n2:20:00'),{count:2,seconds:13800,clock:'03:50:00',iso:'PT3H50M'});
assert.deepEqual(durationTotal('24:15:00\r\nPT46M15S'),{count:2,seconds:90075,clock:'25:01:15',iso:'PT25H1M15S'});
assert.equal(durationTotal('0s').iso,'PT0S');
for(const bad of ['','PT','1:90:00','P1D','-1s','PT3H1.2S','2h 3d','1s\n'.repeat(201)])assert.throws(()=>durationTotal(bad));
assert.match(glassCss(glassDefault),/background: #f8fafc;[\s\S]+background: rgb\(255 255 255 \/ 25%\);\n    backdrop-filter: blur\(12px\)/);
assert.deepEqual(glassSettings({tint:'#202040',opacity:'55',blur:'0',radius:'10',fallback:'#222222'}),{rgba:'rgb(32 32 64 / 55%)',opacity:55,blur:0,radius:10,fallback:'#222222'});
assert.throws(()=>glassCss({...glassDefault,tint:'#fff;url(https://example.test)'}));
assert.throws(()=>glassCss({...glassDefault,blur:'33'}));
const white=noiseSamples(noiseSettings(noiseDefault)), brown=noiseSamples(noiseSettings({color:'Brown',seed:'7',seconds:'6'}));
for(const [samples,seconds] of [[white,2],[brown,6]]){
 const wav=noiseWav(samples), view=new DataView(wav.buffer);
 assert.equal(wav.length,44+2*noiseRate*seconds);assert.equal(view.getUint32(24,true),44100);
 assert.equal(view.getUint16(22,true),1);assert.equal(view.getUint16(34,true),16);assert.equal(view.getInt16(44,true),0);assert.equal(view.getInt16(wav.length-2,true),0);
 assert(samples.every(v=>Math.abs(v)<.081));
}
assert.deepEqual(noiseWav(white),noiseWav(noiseSamples(noiseSettings(noiseDefault))));
const changeRatio=(data)=>{let d=0,p=0;for(let i=1000;i<20000;i++){d+=(data[i]-data[i-1])**2;p+=data[i]**2;}return d/p;};
assert(changeRatio(white)>1.8);assert(changeRatio(brown)<.15);
for(const v of [{seconds:'16'},{seed:'0'},{seed:'4294967296'},{color:'Pink'}])assert.throws(()=>noiseSettings({...noiseDefault,...v}));
console.log('PASS B26 duration, frosted-glass and quiet noise: six guides, exact output, invalid inputs and audio bounds');
