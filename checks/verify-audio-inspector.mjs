import assert from 'node:assert/strict';
import {inspectAudio,audioInspectorLimit} from '../lib/audio-inspector.ts';
import {audioInspectorGuides} from '../lib/audio-inspector-guides.ts';
const riffBlock=(name,value)=>{
  const out=Buffer.alloc(8+value.length+value.length%2);out.write(name);out.writeUInt32LE(value.length,4);value.copy(out,8);return out;
};
const fmt=Buffer.alloc(16);fmt.writeUInt16LE(1,0);fmt.writeUInt16LE(2,2);fmt.writeUInt32LE(48000,4);fmt.writeUInt32LE(288000,8);fmt.writeUInt16LE(6,12);fmt.writeUInt16LE(24,14);
const wave=Buffer.concat([Buffer.from('RIFF0000WAVE'),riffBlock('fmt ',fmt),riffBlock('LIST',Buffer.concat([Buffer.from('INFO'),riffBlock('INAM',Buffer.from('Take 3\0'))])),riffBlock('data',Buffer.alloc(288000))]);
wave.writeUInt32LE(wave.length-8,4);
assert.deepEqual(inspectAudio(wave),{format:'WAV',codec:'Linear PCM',bytes:wave.length,duration:1,channels:2,sampleRate:48000,bitDepth:24,bitrate:2304000,frames:48000,tags:{Title:'Take 3'},warnings:[]});
const info=Buffer.from([0,84,101,115,116]);const tagFrame=Buffer.alloc(10);tagFrame.write('TIT2');tagFrame.writeUInt32BE(info.length,4);
const id3=Buffer.from([73,68,51,3,0,0,0,0,0,15]);
const frame=Buffer.alloc(417);Buffer.from([255,251,144,0]).copy(frame);
const mp3=Buffer.concat([id3,tagFrame,info,frame,frame,frame]);
const report=inspectAudio(mp3);
assert.equal(report.tags.Title,'Test');assert.equal(report.codec,'MPEG 1 Layer III');assert.equal(report.sampleRate,44100);assert.equal(report.channels,2);
assert.equal(report.frames,3);assert.equal(report.duration,3456/44100);assert(Math.abs(report.bitrate-128000)<350);
assert.match(inspectAudio(Buffer.concat([mp3,Buffer.from('JUNK')])).warnings[0],/recognized frame sequence/);
assert.throws(()=>inspectAudio(wave.subarray(0,-1)),/incomplete/);
assert.throws(()=>inspectAudio(Buffer.alloc(audioInspectorLimit+1)),/32 MiB/);
assert.throws(()=>inspectAudio(Buffer.from('fake.wav no data')),/No supported WAV or MPEG/);
for(const guide of audioInspectorGuides){const body=[guide.intro,...guide.steps,guide.note].join(' ');assert(body.trim().split(/\s+/u).length>=270,guide.slug);}
console.log('PASS: Audio Inspector WAV/MP3 structure, text tags, durations, bounds and two worked guides');
