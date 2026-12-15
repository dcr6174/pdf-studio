import assert from 'node:assert/strict';
import {runFileTool} from '../lib/file-tools.ts';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {setStereoWidth,wavToRawPcm} from '../lib/media-b42.ts';
import {decodeWav,encodeWav} from '../lib/wav-audio.ts';
import {srtDirectionalControlAudit} from '../lib/srt-clip-and-copy.ts';
import {mediaB42Assets,mediaB42Sample} from '../lib/media-b42-samples.ts';
const asset=name=>readFileSync(new URL('../public/samples/media-b42/'+name,import.meta.url));
const bytes=name=>{const b=asset(name);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
for(const name of mediaB42Assets)assert.deepEqual(Buffer.from(await mediaB42Sample(name)[0].arrayBuffer()),asset(name));
for(const [n,p,want,limited] of [
 ['narrow.wav',50,[2500,1500,-250,250,2000,2000],0],
 ['wide.wav',200,[32767,-12767,-32768,32767,2000,-2000],2],
]){
 const before=decodeWav(bytes(n)),copy=setStereoWidth(bytes(n),p),after=decodeWav(copy.buffer);
 assert.deepEqual([...after.samples],want);assert.equal(copy.limited,limited);assert.equal(after.rate,before.rate);assert.equal(after.channels,2);
 for(let i=0;i<want.length;i+=2)assert.equal(want[i]+want[i+1],before.samples[i]+before.samples[i+1]);
 const ff=execFileSync('ffmpeg',['-v','error','-f','wav','-i','pipe:0','-f','s16le','pipe:1'],{input:Buffer.from(copy.buffer)});
 assert.deepEqual(want,want.map((_,i)=>ff.readInt16LE(i*2)));
}
const odd={rate:8000,channels:2,samples:new Int16Array([-5,4,8,9])};
assert.deepEqual([...decodeWav(setStereoWidth(encodeWav(odd),0).buffer).samples],[0,-1,9,8]);
assert.deepEqual([...decodeWav(setStereoWidth(encodeWav(odd),100).buffer).samples],[...odd.samples]);
assert.throws(()=>setStereoWidth(bytes('little.wav'),50),/stereo/);
assert.throws(()=>setStereoWidth(bytes('narrow.wav'),201),/200/);
for(const [n,order,fmt,hex] of [['little.wav','Little-endian','s16le','0080feff0201ff7f'],['big.wav','Big-endian','s16be','0102fffe00007fff80000001']]){
 const r=wavToRawPcm(bytes(n),order),input=asset(n);
 const expected=execFileSync('ffmpeg',['-v','error','-f','wav','-i','pipe:0','-f',fmt,'pipe:1'],{input});
 assert.deepEqual(Buffer.from(r.buffer),expected);assert.equal(expected.toString('hex'),hex);assert.equal(r.rate,8000);
}
assert.throws(()=>wavToRawPcm(bytes('little.wav'),'unspecified'),/byte order/);
assert.throws(()=>wavToRawPcm(new ArrayBuffer(8*1024*1024+1),'Little-endian'),/8 MiB/);
const a=srtDirectionalControlAudit(asset('rtl-marks.srt').toString());
assert.deepEqual(a,{cueCount:2,markCount:2,entries:[{block:1,cue:'1',line:1,column:2,codePoint:'U+200F'},{block:1,cue:'1',line:2,column:2,codePoint:'U+061C'}]});
const b=srtDirectionalControlAudit(asset('isolate-marks.srt').toString());
assert.deepEqual(b.entries.map(x=>[x.cue,x.column,x.codePoint]),[['7',2,'U+2067'],['7',9,'U+2069']]);
assert.ok(!JSON.stringify(b).includes('తెలుగు'));
for(const [name,expected] of [['rtl-marks.srt',a],['isolate-marks.srt',b]]){
 const input=new File([asset(name)],name);
 const bundled=await runFileTool('srt-file-check',[input]);
 const raw=await bundled.download.text();
 assert.ok(!raw.includes('తెలుగు'));
 assert.deepEqual(JSON.parse(raw).checks.find(c=>c.key==='direction-marks')?.report,expected);
}
assert.equal(srtDirectionalControlAudit('1\n00:00:00,000 --> 00:00:00,100\nhello').markCount,0);
assert.throws(()=>srtDirectionalControlAudit('not subtitles'),/numeric cue/);
assert.throws(()=>srtDirectionalControlAudit('1\n00:00:00,000 --> 00:00:00,100\n'+'\u200f'.repeat(2001)),/2,000/);
console.log('PASS B42: six native guide fixtures, FFmpeg WAV and raw endianness, exact stereo mono sums and private bidi positions.');
