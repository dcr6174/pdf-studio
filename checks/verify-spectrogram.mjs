import assert from 'node:assert/strict';
import {analyzeSpectrum} from '../lib/spectrogram.ts';
import {audioTools} from '../lib/audio-tools.ts';

const rows=1024,rate=8192,peak=(r,col=0)=>{
 const data=r.levels.subarray(col*r.bins+1,(col+1)*r.bins);
 let k=0;for(let i=1;i<data.length;i++)if(data[i]>data[k])k=i;
 return [k+1,data[k]];
};
const tone=(freq,i)=>Math.round(16384*Math.sin(2*Math.PI*freq*i/rate));
const samples=new Int16Array(8192*2);
for(let i=0;i<8192;i++){samples[2*i]=tone(i<4096?440:1024,i);samples[2*i+1]=tone(800,i);}
const mono={rate,channels:1,samples:Int16Array.from({length:2048},(_,i)=>tone(440,i))};
const frame=analyzeSpectrum(mono,rows,'left');
assert.equal(peak(frame)[0],55);
assert.ok(Math.abs(peak(frame)[1]+6.0206)<0.02);
assert.throws(()=>analyzeSpectrum(mono,rows,'right'),/unavailable/);
const stereo={rate,channels:2,samples};
const left=analyzeSpectrum(stereo,rows,'left');
assert.equal(peak(left)[0],55);
assert.equal(peak(left,left.columns-1)[0],128);
assert.equal(peak(analyzeSpectrum(stereo,rows,'right'))[0],100);
const silent=analyzeSpectrum({...mono,samples:new Int16Array(1)},rows,'both');
assert.equal(silent.columns,1);
assert.ok(silent.levels.every(d=>d===-120));
const long=analyzeSpectrum({...mono,samples:new Int16Array(400_000)},512,'both');
assert.equal(long.columns,720);assert.ok(long.limited);
const antiphase=analyzeSpectrum({rate,channels:2,samples:Int16Array.from({length:2048},(_,i)=>tone(440,i>>1)*(i%2?-1:1))},rows,'both');
assert.equal(peak(antiphase)[0],55);
assert.throws(()=>analyzeSpectrum(mono,513,'both'),/window/);
assert.ok(audioTools.find(t=>t.slug==='wav-spectrogram')?.analysis);
console.log('PASS WAV spectrogram tone frequency, amplitude calibration, channel selection, time ordering, anti-phase stereo, silence, window and bounded analysis');
