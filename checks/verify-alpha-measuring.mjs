import assert from 'node:assert/strict';
import {fillEnclosedAlpha,pngAlphaCounts} from '../lib/raster-workflows.ts';
import {getEverydayTool,runEverydayTool} from '../lib/everyday-tools.ts';
import {alphaMeasuringGuides} from '../lib/alpha-measuring-guides.ts';
const rgba=(a)=>new Uint8ClampedArray(a.flatMap(x=>[0,0,0,x]));
for(const a of [[0,255,255,255,0,255,255,255,255],[255,255,255,255,0,255,255,255,255]]){
 const d=rgba(a);
 assert.equal(fillEnclosedAlpha(d,3,3,'#ffff00'),1);
 assert.deepEqual([...d.slice(16,20)],[255,255,0,255]);
 assert.equal(d[3],a[0]);
}
const open=rgba([255,0,255,255,0,255,255,255,255]);
assert.equal(fillEnclosedAlpha(open,3,3,'#ff5500'),0);
assert.equal(fillEnclosedAlpha(rgba([0,128,0]),1,3,'#ffffff'),0);
assert.throws(()=>fillEnclosedAlpha(rgba([0]),2,2,'#ffffff'),/pixels/);
assert.throws(()=>fillEnclosedAlpha(rgba([0]),1,1,'blue'),/HEX/);
assert.deepEqual(pngAlphaCounts(rgba([0,64,128,255,0,0,128,255])),{
 total:8,transparent:3,partlyTransparent:3,opaque:2,bins:[{alpha:0,pixels:3},{alpha:64,pixels:1},{alpha:128,pixels:2},{alpha:255,pixels:2}]
});
assert.deepEqual(pngAlphaCounts(rgba([255,255,255,255])).bins,[{alpha:255,pixels:4}]);
assert.throws(()=>pngAlphaCounts(new Uint8ClampedArray()),/pixels/);
assert.ok(getEverydayTool('css-measuring-grid'));
for(const g of alphaMeasuringGuides.filter(g=>g.tool==='css-measuring-grid'))assert.equal(await runEverydayTool(g.tool,g.input),g.expected);
await assert.rejects(()=>runEverydayTool('css-measuring-grid','2 12 2 #112233'),/pitches/);
await assert.rejects(()=>runEverydayTool('css-measuring-grid','2 12 1 url(x)'),/HEX/);
console.log('Exact enclosed fill, alpha bins, CSS guide declarations and rejected settings verified.');
