import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {inflateSync} from 'node:zlib';
import {readAtlas,setPngResolution} from '../lib/png-production-tools.ts';
const load=(name)=>readFile(new URL('../public/samples/'+name,import.meta.url));
const nameA='print-margin-art-v1.png',nameB='print-margin-shadow-v1.png';
function chunks(data){
 const result=[];
 for(let at=8;at<data.length;){
  const size=data.readUInt32BE(at),type=data.toString('ascii',at+4,at+8),next=at+size+12;
  result.push({type,payload:data.subarray(at+8,at+8+size),whole:data.subarray(at,next)});
  at=next;
 }
 return result;
}
for(const [name,ppi,ppm,verb] of [[nameA,300,11811,'Added'],[nameB,150,5906,'Replaced']]){
 const sample=await load(name),result=await setPngResolution(new File([sample],name),ppi);
 assert.ok(result.summary.startsWith(verb+' pixel density'));
 const actual=chunks(Buffer.from(await result.download.arrayBuffer())),before=chunks(sample);
 assert.deepEqual(actual.filter(c=>c.type!=='pHYs'),before.filter(c=>c.type!=='pHYs'));
 const density=actual.filter(c=>c.type==='pHYs');assert.equal(density.length,1);
 assert.deepEqual([density[0].payload.readUInt32BE(0),density[0].payload.readUInt32BE(4),density[0].payload[8]],[ppm,ppm,1]);
 assert.ok(actual.indexOf(density[0])<actual.findIndex(c=>c.type==='IDAT'));
 assert.ok(inflateSync(Buffer.concat(actual.filter(c=>c.type==='IDAT').map(c=>c.payload))).length>12);
 await setPngResolution(new File([result.download],name),ppi); // Also checks newly emitted CRC.
}
const first=await load(nameA),f=new File([first],nameA);
await assert.rejects(()=>setPngResolution(f,0),/whole print resolution/);
const damaged=Buffer.from(first);damaged[16]^=1;
await assert.rejects(()=>setPngResolution(new File([damaged],'broken.png'),2400),/checksum/);
await assert.rejects(()=>setPngResolution(new File([first,Buffer.from([0])],'trailing.png'),300),/after its end/);
const native=await load('atlas-native-frames-v1.json'),hash=await load('atlas-texturepacker-frames-v1.json');
assert.deepEqual(readAtlas(native.toString(),16,12),[{name:'01-badge.png',x:2,y:3,w:10,h:7},{name:'02-gutter.png',x:0,y:0,w:2,h:3}]);
assert.deepEqual(readAtlas(hash.toString(),18,12).map(f=>[f.name,f.w,f.h]),[['01-blue.png',10,8],['02-shadow.png',2,2]]);
assert.throws(()=>readAtlas(native.toString(),15,12),/dimensions/);
assert.throws(()=>readAtlas(hash.toString().replace('"trimmed": false','"trimmed": true'),18,12),/trimmed/);
assert.throws(()=>readAtlas(hash.toString().replace('"x": 4','"x": 12'),18,12),/rectangle/);
const custom=JSON.stringify({frames:{'../untrusted/frame.png':{frame:{x:0,y:0,w:1,h:1}}}});
assert.equal(readAtlas(custom,16,12)[0].name,'01-untrusted-frame.png');
assert.throws(()=>readAtlas(JSON.stringify({width:4096,height:1024,frames:[{key:'a',x:0,y:0,width:4096,height:1024},{key:'b',x:0,y:0,width:4096,height:1024}]}),4096,1024),/total pixels/);
console.log('PASS: PNG metadata insertion/replacement, independent IDAT/chunk integrity and bounded atlas rectangles.');
