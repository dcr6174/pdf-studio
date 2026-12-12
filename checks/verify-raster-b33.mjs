import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import JSZip from 'jszip';
import {decodeTiff,unpackIcon,recoverMattes,makeIcoFrames,makeTiffPng} from '../lib/raster-b33.ts';
const p=n=>Uint8Array.from(readFileSync(new URL('../public/samples/png-raster-b33/'+n,import.meta.url)));
const TIFF=[['white-is-zero.tif',[255,255,255,255,191,191,191,255,63,63,63,255,0,0,0,255]],['rgb-proof.tiff',[51,102,153,255,208,128,16,255,0,250,90,255,80,40,220,255]]];
for(const [n,x] of TIFF){
 const b=p(n),r=decodeTiff(b),f=await makeTiffPng(new File([b],n));
 assert.deepEqual([r.width,r.height,...r.data],[2,2,...x]);assert.equal(f.download.type,'image/png');
 assert.throws(()=>decodeTiff(b.slice(0,-1)),/strip/);
}
const rotate=p('rgb-proof.tiff'),d=new DataView(rotate.buffer);
for(let p=10;p<10+d.getUint16(8,true)*12;p+=12){if(d.getUint16(p,true)===274){d.setUint16(p+8,6,true);break;}}
assert.throws(()=>decodeTiff(rotate),/top-left/);
const ICO=[['toolbar-color.ico',['icon-01-16x16.png','icon-02-32x32.png']],['large-alpha.ico',['icon-01-256x256.png']]];
for(const [n,names] of ICO){
 const b=p(n),out=await unpackIcon(b),zip=await JSZip.loadAsync(await (await makeIcoFrames(new File([b],n))).download.arrayBuffer());
 assert.deepEqual(Object.keys(zip.files),names);
 for(const x of out)assert.deepEqual(await zip.file(x.name).async('uint8array'),b.slice(x.start,x.end));
 await assert.rejects(()=>unpackIcon(b.slice(0,-1)),/truncated/);
}
let ico=p('toolbar-color.ico');ico[6]=32;await assert.rejects(()=>unpackIcon(ico),/dimensions/);
ico=p('toolbar-color.ico');ico[38]=40;await assert.rejects(()=>unpackIcon(ico),/bitmap/);
const r=(colors,width,height)=>({width,height,data:Uint8ClampedArray.from(colors.flatMap(c=>[...c,255]))});
const b1=r([[100,50,0],[0,0,0]],2,1),w1=r([[227,177,127],[255,255,255]],2,1);
const b2=r([[20,30,40],[0,32,64],[180,90,30],[0,0,0]],2,2),w2=r([[20,30,40],[191,223,255],[240,150,90],[255,255,255]],2,2);
assert.deepEqual([...recoverMattes(b1,w1).data],[199,100,0,128,0,0,0,0]);
assert.deepEqual([...recoverMattes(b2,w2).data],[20,30,40,255,0,128,255,64,235,118,39,195,0,0,0,0]);
assert.throws(()=>recoverMattes(w1,b1),/compositing/);assert.throws(()=>recoverMattes(b1,w2),/matching/);
const bad=r([[227,177,126],[255,255,255]],2,1);
assert.throws(()=>recoverMattes(b1,bad),/compositing/);
bad.data[3]=254;assert.throws(()=>recoverMattes(b1,bad),/opaque/);
console.log('B33 raster 6 exact values and negative cases pass');
