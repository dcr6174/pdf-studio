import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {deflateSync,crc32} from 'node:zlib';
import JSZip from 'jszip';
import {apngFrames,encodeRgba,extractThumbnail,parseApng,mergeLayers} from '../lib/b35-raster-archive.ts';
import {makeFrameZip,writeOpenRaster,parsePositions} from '../lib/raster-b35.ts';
import {getFileTool} from '../lib/file-tools.ts';

const read=(file)=>readFileSync(new URL('../public/samples/raster-b35/'+file,import.meta.url));
const R=[255,0,0,255],G=[0,255,0,255],B=[0,0,255,255],T=[0,0,0,0];
const rgba=(...pixels)=>Uint8Array.from(pixels.flat());
for(const [name,plays,timing,expected] of [
 ['indicator.apng',2,[100,250],[rgba(R,R),rgba(R,B)]],
 ['sticker.apng',0,[40,80],[rgba(G,T),rgba(T,B)]],
]){
 const bytes=read(name), result=await apngFrames(bytes);
 assert.equal(result.plays,plays);
 assert.deepEqual(result.frames.map(f=>f.image),expected);
 const out=await makeFrameZip(new File([bytes],name));
 const zip=await JSZip.loadAsync(await out.download.arrayBuffer(),{checkCRC32:true});
 assert.deepEqual(Object.keys(zip.files),['frame-01.png','frame-02.png','timing.json']);
 assert.deepEqual(JSON.parse(await zip.file('timing.json').async('string')).frames.map(f=>f.delayMilliseconds),timing);
 assert.deepEqual(new Uint8Array(await zip.file('frame-02.png').async('uint8array')),await encodeRgba(2,1,expected[1]));
}
const pngChunk=(name,data)=>{
 const n=Buffer.alloc(4),kind=Buffer.from(name),crc=Buffer.alloc(4);
 n.writeUInt32BE(data.length);
 crc.writeUInt32BE(crc32(Buffer.concat([kind,data])));
 return Buffer.concat([n,kind,data,crc]);
};
const ints=(...v)=>Buffer.concat(v.map(x=>{const a=Buffer.alloc(4);a.writeUInt32BE(x);return a;}));
const fc=(seq,w,x,dispose,blend)=>pngChunk('fcTL',Buffer.concat([ints(seq,w,1,x,0),Buffer.from([0,1,0,10,dispose,blend])]));
const scan=(...px)=>deflateSync(Buffer.concat([Buffer.from([0]),rgba(...px)]));
const fdata=(seq,...px)=>pngChunk('fdAT',Buffer.concat([ints(seq),scan(...px)]));
const ihdr=pngChunk('IHDR',Buffer.concat([ints(2,1),Buffer.from([8,6,0,0,0])]));
const sig=read('indicator.apng').subarray(0,8), end=pngChunk('IEND',Buffer.alloc(0));
const start=Buffer.concat([sig,ihdr,pngChunk('acTL',ints(4,1)),fc(0,2,0,0,0)]);
const over=rgba([127,0,128,255],R);
const composed=await apngFrames(Buffer.concat([start,pngChunk('IDAT',scan(R,R)),fc(1,1,0,2,1),fdata(2,[0,0,255,128]),fc(3,1,1,1,0),fdata(4,G),fc(5,1,0,0,0),fdata(6,B),end]));
assert.deepEqual(composed.frames.map(f=>f.image),[rgba(R,R),over,rgba(R,G),rgba(B,T)]);
assert.throws(()=>parseApng(Buffer.concat([start,pngChunk('IDAT',scan(R,R)),fc(9,1,1,1,0),end])),/sequence/);
assert.throws(()=>parseApng(Buffer.concat([start,pngChunk('IDAT',scan(R,R)),fc(1,2,1,1,0),end])),/rectangle/);
const corrupt=Buffer.from(read('indicator.apng'));corrupt[29]^=1;
assert.throws(()=>parseApng(corrupt),/checksum/);
const overrun=Buffer.concat([sig,ihdr,pngChunk('acTL',ints(1,1)),fc(0,2,0,0,0),pngChunk('IDAT',scan(R,R,R)),end]);
await assert.rejects(()=>apngFrames(overrun),/exceeds/);

for(const [name,expectedW,expectedH,little] of [
 ['camera-preview.jpg',3,2,true],['contact-strip-preview.jpg',4,1,false],
]){
 const jpeg=Buffer.from(read(name)), {pixels,width,height}=extractThumbnail(jpeg);
 assert.deepEqual([width,height],[expectedW,expectedH]);
 assert.deepEqual(Buffer.from(pixels),jpeg.subarray(68,4+jpeg.readUInt16BE(4)));
 const missing=Buffer.concat([jpeg.subarray(0,2),jpeg.subarray(4+jpeg.readUInt16BE(4))]);
 assert.throws(()=>extractThumbnail(missing),/one EXIF block/);
 const view=new DataView(jpeg.buffer,jpeg.byteOffset,jpeg.byteLength);
 view.setUint32(48,65534,little);
 assert.throws(()=>extractThumbnail(jpeg),/declared range/);
}
const layer=(width,...pixels)=>({width,height:1,data:rgba(...pixels),x:0,y:0,name:'Base'});
for(const [layers,out,dims,top] of [
 [[layer(2,R,R),{...layer(2,T,B),name:'Label & proof'}],rgba(R,B),2,'Label &amp; proof'],
 [[layer(3,G,G,G),{...layer(1,B),x:1,name:'Badge Ω'}],rgba(G,B,G),3,'Badge Ω'],
]){
 assert.deepEqual(mergeLayers(layers).data,out);
 const archive=await (await writeOpenRaster(layers)).arrayBuffer();
 const v=new DataView(archive);
 assert.equal(v.getUint32(0,true),0x04034b50);
 assert.equal(v.getUint16(8,true),0);
 assert.equal(v.getUint16(28,true),0);
 assert.equal(new TextDecoder().decode(new Uint8Array(archive,30,8)),'mimetype');
 const zip=await JSZip.loadAsync(archive,{checkCRC32:true});
 assert.equal(await zip.file('mimetype').async('string'),'image/openraster');
 assert.ok((await zip.file('stack.xml').async('string')).includes('<layer name="'+top+'" src="data/layer-2.png" x="'+layers[1].x+'"'));
 assert.deepEqual(await zip.file('mergedimage.png').async('uint8array'),await encodeRgba(dims,1,out));
 assert.deepEqual(await zip.file('Thumbnails/thumbnail.png').async('uint8array'),await encodeRgba(dims,1,out));
}
assert.deepEqual(mergeLayers([layer(1,R),layer(1,[0,0,255,128])]).data,rgba([127,0,128,255]));
assert.throws(()=>mergeLayers([layer(1,R),{...layer(1,B),x:1}]),/must fit/);
assert.throws(()=>parsePositions('2,-4',1),/nonnegative/);
assert.throws(()=>parsePositions('1,2; 2,3',1),/one x,y pair/);
for(const [slug,exts] of [
 ['apng-frames-to-png-zip',['apng']],['jpeg-extract-exif-thumbnail',['jpg']],['png-layer-stack-to-openraster',['png','png']],
]){
 const t=getFileTool(slug);
 assert.ok(t?.browserOnly);
 assert.deepEqual(t.sample().map(f=>f.name.split('.').at(-1)),exts);
}
console.log('PASS B35 raster: APNG sequence/blend/disposal/inflate, exact EXIF bytes in both byte orders, and native OpenRaster ZIP/alpha/layer bounds');
