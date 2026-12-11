import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {inflateSync} from 'node:zlib';
import {colorHarmony,imageSwatches,paletteCss,schemes} from '../lib/color-workshop.ts';

const values=swatches=>swatches.map(s=>s.hex);
assert.deepEqual(values(colorHarmony('#336699','Analogous')),['#336699','#339999','#333399']);
assert.deepEqual(values(colorHarmony('#f00','Triadic')),['#ff0000','#00ff00','#0000ff']);
assert.deepEqual(values(colorHarmony(' F00 ','Complementary')),['#ff0000','#00ffff']);
assert.deepEqual(values(colorHarmony('#f00','Split complementary')),['#ff0000','#00ff80','#0080ff']);
assert.deepEqual(values(colorHarmony('#f00','Tetradic')),['#ff0000','#ffff00','#00ffff','#0000ff']);
for(const s of schemes)assert.equal(colorHarmony('#de1377',s)[0].hex,'#de1377');
assert.throws(()=>colorHarmony('#777','Triadic'),/no hue/);
assert.throws(()=>colorHarmony('<img>','Triadic'),/HEX/);
assert.throws(()=>colorHarmony('#f00','fake'),/listed/);
assert.equal(paletteCss(colorHarmony('#f00','Triadic')),':root {\n  --palette-1: #ff0000;\n  --palette-2: #00ff00;\n  --palette-3: #0000ff;\n}\n');
assert.throws(()=>paletteCss([{hex:'red; background:url(https://invalid)',label:'Input'}]),/valid colors/);

async function readFixture(name){
 const png=await readFile(new URL('../public/samples/'+name,import.meta.url));
 assert.equal(png.readUInt32BE(12),0x49484452);
 assert.equal(png[24],8);assert.equal(png[25],6);
 const width=png.readUInt32BE(16),height=png.readUInt32BE(20);
 assert.equal(png.readUInt32BE(37),0x49444154);
 const rows=inflateSync(png.subarray(41,41+png.readUInt32BE(33)));
 const pixels=[];
 for(let y=0;y<height;y++){
  const start=y*(width*4+1);
  assert.equal(rows[start],0);
  pixels.push(...rows.subarray(start+1,start+1+width*4));
 }
 return new Uint8ClampedArray(pixels);
}
const banner=imageSwatches(await readFixture('image-palette-banner-v1.png'),5);
assert.deepEqual(values(banner),['#154f80','#f8c452']);
assert.deepEqual(banner.map(s=>s.share),[75,25]);
const icon=imageSwatches(await readFixture('image-palette-icon-v1.png'),3);
assert.deepEqual(values(icon),['#00796b','#ff7058']);
assert.deepEqual(icon.map(s=>s.share.toFixed(1)),['66.7','33.3']);
assert.throws(()=>imageSwatches(new Uint8ClampedArray([255,255,255,127]),3),/50%/);
assert.deepEqual(values(imageSwatches(new Uint8ClampedArray([8,10,12,128,12,12,14,255]),5)),['#0a0b0d']);
assert.deepEqual(values(imageSwatches(new Uint8ClampedArray([255,0,0,255,0,0,255,255]),3)),['#0000ff','#ff0000']);
assert.throws(()=>imageSwatches(new Uint8ClampedArray(256*257*4),8),/Invalid/);
assert.throws(()=>imageSwatches(new Uint8ClampedArray([1,2,3,4]),9),/Invalid/);
console.log('PASS: five hue schemes, two independently decoded PNG fixtures, opacity threshold, safe CSS, color ties and bounds.');
