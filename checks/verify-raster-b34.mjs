import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {heightMapNormal,parseCube,applyCube,exposureOverlay,makeCubeGrade} from '../lib/raster-b34.ts';
import {getFileTool} from '../lib/file-tools.ts';

// Expected values come from independent byte arithmetic and native Pillow fixtures.
const rgba=(pixels)=>pixels.flatMap(p=>typeof p==='number'?[p,p,p,255]:[...p,255]);
const raster=(w,h,pixels)=>({width:w,height:h,data:Uint8ClampedArray.from(rgba(pixels))});
const flat=(p)=>[...p.data];
const grade=(file)=>readFileSync(new URL('../public/samples/png-raster-b34/'+file,import.meta.url),'utf8');
const normal1=heightMapNormal(raster(4,1,[0,0,255,255]),2,'Green up');
assert.deepEqual(flat(normal1),rgba([[128,128,255],[37,128,218],[37,128,218],[128,128,255]]));
const ridge=raster(1,5,[0,255,255,255,0]);
const ridgeUp=rgba([[128,218,218],[128,218,218],[128,128,255],[128,37,218],[128,37,218]]);
assert.deepEqual(flat(heightMapNormal(ridge,2,'Green up')),ridgeUp);
assert.deepEqual(flat(heightMapNormal(ridge,2,'Green down')),ridgeUp.slice().reduce((a,_,i)=>a.concat(ridgeUp[(4-Math.floor(i/4))*4+i%4]),[]));
assert.throws(()=>heightMapNormal(raster(1,1,[[1,2,3]]),2,'Green up'),/grayscale/);
assert.throws(()=>heightMapNormal(raster(1,1,[1]),9,'Green up'),/Strength/);
assert.throws(()=>heightMapNormal(raster(1025,1,[]),2,'Green up'),/1,024/);

const valid=grade('brand-channel-grade.cube');
assert.deepEqual(flat(applyCube(raster(3,1,[[255,64,16],[0,255,128],[16,32,224]]),parseCube(valid))),rgba([[16,255,64],[128,0,255],[224,16,32]]));
assert.deepEqual(flat(applyCube(raster(2,2,[[255,128,64],[128,128,32],[255,0,127],[0,255,255]]),parseCube(grade('nonlinear-grade.cube')))),rgba([[128,96,64],[64,112,32],[0,0,127],[0,0,255]]));
assert.deepEqual(parseCube(valid.replaceAll('\n','\r\n')).values,parseCube(valid).values);
for (const bad of [valid.slice(0,valid.lastIndexOf('\n',valid.length-2)),valid+'0 0 0\n',valid.replace('LUT_3D_SIZE 2','LUT_1D_SIZE 2'),valid.replace('DOMAIN_MIN 0 0 0','DOMAIN_MIN -.1 0 0'),valid.replace('DOMAIN_MAX 1 1 1','DOMAIN_MAX 1 1 .5'),valid.replace('0 0 0\n0 1 0','NaN 0 0\n0 1 0'),valid.replace('TITLE','LUT_3D_SIZE 2\nTITLE'),valid+'#'+'x'.repeat(513),valid+'\0','#'.repeat(512*1024+1)]){
 assert.throws(()=>parseCube(bad));
}
await assert.rejects(makeCubeGrade(new File([], 'input.png'),new File([new Uint8Array(512*1024+1)],'data.cube')),/512 KiB/);
await assert.rejects(makeCubeGrade(new File([], 'input.png'),new File([Uint8Array.of(0xff)],'data.cube')),/UTF-8/);

const blue=[0,96,255,176],orange=[255,64,32,176],empty=[0,0,0,0];
const first=exposureOverlay(raster(2,2,[[255,255,255],[237,238,180],[50,80,110],[0,0,0]]),10,235);
assert.deepEqual(flat(first.out),[...orange,...empty,...empty,...blue]);
assert.equal(first.shadows,1);assert.equal(first.highlights,1);
const second=exposureOverlay(raster(3,2,[[0,0,255],18,19,[255,0,0],245,244]),18,245);
assert.deepEqual(flat(second.out),[...blue,...blue,...empty,...empty,...orange,...empty]);
assert.equal(second.shadows,2);assert.equal(second.highlights,1);
assert.throws(()=>exposureOverlay(raster(1,1,[0]),10,10),/shadow below/);
assert.throws(()=>exposureOverlay({width:1,height:1,data:Uint8ClampedArray.of(5,8,10,127)},10,20),/opaque/);

for (const [slug,count] of [['png-height-map-to-normal-map',1],['png-apply-cube-lut',2],['png-exposure-warning-overlay',1]]){
 const tool=getFileTool(slug);
 assert.ok(tool?.browserOnly);
 assert.equal(tool.count,count);
 assert.equal(tool.sample().length,count);
}
console.log('PASS B34 raster: six exact output/counter cases, syntax/size/alpha and format-independent limits, registration and sample counts');
