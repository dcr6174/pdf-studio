import assert from 'node:assert/strict';
import {fitBatchCropRatio} from '../lib/batch-crop-ratio.ts';
const wide={x:0,y:0,width:200,height:200};
const tall={x:0,y:0,width:100,height:400};
assert.deepEqual(fitBatchCropRatio(wide,1),wide);
assert.deepEqual(fitBatchCropRatio(tall,1),{x:0,y:150,width:100,height:100});
assert.deepEqual(fitBatchCropRatio(tall,0),tall);
for(const [w,h] of [[4,3],[16,9],[3,4],[4,5]]) {
  const input={x:47,y:12,width:131,height:177};
  const output=fitBatchCropRatio(input,w/h);
  assert.equal(output.width*h,output.height*w);
  assert.ok(output.x>=input.x&&output.y>=input.y&&output.x+output.width<=input.x+input.width&&output.y+output.height<=input.y+input.height);
  assert.ok(output.width+w>input.width||output.height+h>input.height);
}
assert.throws(()=>fitBatchCropRatio({x:0,y:0,width:3,height:2},16/9),/too small/);
console.log('PASS: square and fractional aspect ratios fit mixed images, keep framing, and never upscale or change free crops.');
