import assert from 'node:assert/strict';
import {makeWaveBands,MAX_WAVEFORM_FRAMES} from '../lib/audio-waveform.ts';
assert.deepEqual(makeWaveBands(new Float32Array([-.5,.25,-.75,.8]),2),[{min:-.5,max:.25},{min:-.75,max:new Float32Array([.8])[0]}]);
assert.deepEqual(makeWaveBands(new Float32Array([-2,2,NaN,Infinity,0]),2),[{min:-1,max:1},{min:0,max:0}]);
assert.deepEqual(makeWaveBands(new Float32Array([-.25]),500),[{min:-.25,max:-.25}]);
assert.throws(()=>makeWaveBands(new Float32Array()),/empty/);
assert.throws(()=>makeWaveBands(new Float32Array(2),0),/large or empty/);
assert.throws(()=>makeWaveBands(new Float32Array(MAX_WAVEFORM_FRAMES+1)),/large/);
console.log('PASS: signed waveform peaks, nonfinite data and memory limits.');
