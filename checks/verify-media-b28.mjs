import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runFileTool} from '../lib/file-tools.ts';
import {embedWavCueMarkers,extractMp3Cover,splitSrtLongCues} from '../lib/media-b28.ts';
import {decodeWav} from '../lib/wav-audio.ts';
const cases=JSON.parse(await readFile(new URL('./media-b28-cases.json',import.meta.url)));
const sample=async n=>new File([await readFile(new URL('../public/samples/media-b28/'+n,import.meta.url))],n);
for(const c of cases){
 const files=await Promise.all(c.assets.map(sample));
 const res=await runFileTool(c.tool, files, c.max?{maximum:String(c.max),minimum:String(c.min)}:{});
 const output=await res.download.arrayBuffer();
 if(c.markers){
  const source=await files[0].arrayBuffer();
  assert.deepEqual(decodeWav(output),decodeWav(source));
  assert.deepEqual(Buffer.from(output,8,source.byteLength-8),Buffer.from(source,8));
  assert.throws(()=>embedWavCueMarkers(output,'0\tExisting'),/already contains/u);
  for(const bad of ['3200\tToo late','1\tA\n1\tDuplicate','2\tBackward\n1\tEnd'])assert.throws(()=>embedWavCueMarkers(source,bad),/increasing, unique/u);
  assert.throws(()=>embedWavCueMarkers(source,'0\tBéatrice'),/ASCII/u);
 }else if(c.format){
  assert.equal(res.download.type,c.format==='PNG'?'image/png':'image/jpeg');
  assert.match(res.summary,new RegExp(c.count+' supported picture'));
  assert.ok(Buffer.from(await files[0].arrayBuffer()).includes(Buffer.from(output)));
 }else{
  assert.match(res.summary,new RegExp(c.kept+' long cue'));
  assert.equal(await res.download.text(),c.cues.map(([s,e,t],i)=>(i+1)+'\n'+s+' --> '+e+'\n'+t).join('\n\n')+'\n');
 }
}
const image=(await extractMp3Cover(await sample('episode-art.mp3'))).image;
function apic(bytes,mime,flags=0){
 const body=Buffer.concat([Buffer.from('\0'+mime+'\0\x03Art\0','binary'),bytes]);
 const frame=Buffer.alloc(10);frame.write('APIC');frame.writeUInt32BE(body.length,4);frame[9]=flags;
 const head=Buffer.from('ID3\x03\0\0\0\0\0\0','binary'),n=frame.length+body.length;
 head[8]=(n>>>7)&127;head[9]=n&127;
 return new Blob([head,frame,body]);
}
await assert.rejects(extractMp3Cover(apic(Buffer.from('https://never-open.invalid/secret.png'),'-->')),/never opened/u);
await assert.rejects(extractMp3Cover(apic(Buffer.from('<svg></svg>'),'image/svg+xml')),/Only embedded JPEG or PNG/u);
await assert.rejects(extractMp3Cover(apic(Buffer.from('fake bytes'),'image/png')),/incomplete JPEG or PNG/u);
await assert.rejects(extractMp3Cover(apic(image,'image/jpeg')),/disagree/u);
await assert.rejects(extractMp3Cover(apic(image,'image/png',128)),/Special flags/u);
const huge=Buffer.from(image);huge.writeUInt32BE(50000,16);
await assert.rejects(extractMp3Cover(apic(huge,'image/png')),/8,192 pixels/u);
await assert.rejects(extractMp3Cover((await sample('episode-art.mp3')).slice(0,20)),/truncated/u);
assert.throws(()=>splitSrtLongCues([{start:0,end:1000,text:'First'},{start:999,end:1100,text:'Next'}],20,200),/prior cue ends/u);
assert.throws(()=>splitSrtLongCues([],0,200),/whole number/u);
const styled={start:0,end:4000,text:'<i>Leave this cue styled.</i>'};
const unicode={start:5000,end:8100,text:'తెలుగు పాఠం. ఇప్పుడు చదవండి. 🎞️ రెండో పంక్తి.'};
const longToken={start:8100,end:9300,text:'ReallyAnUnsplitCrypticSingleWord'};
const changed=splitSrtLongCues([styled,unicode,longToken],13,500),middle=changed.output.slice(1,-1);
assert.equal(changed.split,1);assert.equal(changed.keptLong,2);
assert.deepEqual(changed.output[0],styled);assert.deepEqual(changed.output.at(-1),longToken);
assert.equal(middle.map(c=>c.text).join(' '),unicode.text);
assert.equal(middle[0].start,unicode.start);assert.equal(middle.at(-1).end,unicode.end);
middle.forEach((x,i)=>{assert.ok(x.end-x.start>=500);if(i)assert.equal(x.start,middle[i-1].end);});
console.log('PASS all six B28 media outputs and independent rejection/retention vectors.');
