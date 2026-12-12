import assert from 'node:assert/strict';
import {redCyanComparisonPixels,alphaDifferencePixels,equalizePngSeams} from '../lib/raster-workflows.ts';
import {rasterB25Guides} from '../lib/raster-b25-guides.ts';
const g=(n,a=255)=>[n,n,n,a], px=(...p)=>Uint8ClampedArray.from(p.flat());
const proof=redCyanComparisonPixels(px(g(0),g(255),g(128)),px(g(0),g(64),g(128)),3,1);
assert.deepEqual(proof,{data:px(g(0),[255,64,64,255],g(128)),red:1,cyan:0});
assert.deepEqual(redCyanComparisonPixels(px(g(0),g(255),g(64)),px(g(255),g(0),g(64)),3,1),
 {data:px([0,255,255,255],[255,0,0,255],g(64)),red:1,cyan:1});
assert.throws(()=>redCyanComparisonPixels(px([255,10,0,255]),px(g(10)),1,1),/opaque grayscale/);
assert.throws(()=>redCyanComparisonPixels(px(g(20,128)),px(g(10)),1,1),/opaque grayscale/);
assert.deepEqual(alphaDifferencePixels(px([255,0,0,255],g(0,0),g(80,128)),px([0,0,255,255],g(30,128),g(0,0)),3,1),
 {data:px(g(0),g(128),g(128)),increased:1,decreased:1,max:128});
assert.deepEqual(alphaDifferencePixels(px(g(0),g(0,64),g(0,80)),px(g(255,128),g(255,64),g(255,100)),3,1),
 {data:px(g(127),g(0),g(20)),increased:1,decreased:1,max:127});
assert.throws(()=>alphaDifferencePixels(px(g(20)),px(g(20),g(10)),1,1),/same width and height/);
assert.deepEqual(equalizePngSeams(px(...[0,20,40,80,180,200].map(v=>g(v))),6,1,'Left and right',2),
 px(...[100,60,40,80,140,100].map(v=>g(v))));
assert.deepEqual(equalizePngSeams(px(...[0,20,40,80,20,30,50,70,40,50,70,90,80,90,100,160].map(v=>g(v))),4,4,'Both axes',1),
 px(...[80,55,70,80,45,30,50,45,65,50,70,65,80,55,70,80].map(v=>g(v))));
const red=[255,0,0,128];
const clear=[0,255,0,0];
assert.deepEqual(equalizePngSeams(px(red,clear),2,1,'Left and right',1),px([255,0,0,64],[255,0,0,64]));
assert.throws(()=>equalizePngSeams(px(g(0),g(255)),2,1,'Both axes',1),/Blend width/);
assert.throws(()=>equalizePngSeams(px(g(0)),4097,1,'Left and right',1),/4,096/);
assert.deepEqual(Object.values(Object.groupBy(rasterB25Guides,g=>g.tool)).map(group=>group.length),[2,2,2]);
console.log('PASS batch 25 exact red/cyan, alpha map and tile seam vectors, validation and six distinct guides');
