import assert from 'node:assert/strict';
import {planVideoTransform,paintVideoTransform} from '../lib/video-transform.ts';

const crop=(left,top,right,bottom)=>({left,top,right,bottom});
assert.deepEqual(planVideoTransform('video-rotate',160,96,{'clockwise rotation':'90'}),{x:0,y:0,sourceWidth:160,sourceHeight:96,width:96,height:160,rotation:90});
assert.deepEqual(planVideoTransform('video-rotate',96,160,{'clockwise rotation':'180'}),{x:0,y:0,sourceWidth:96,sourceHeight:160,width:96,height:160,rotation:180});
assert.deepEqual(planVideoTransform('video-crop',160,96,crop('16','0','16','0')),{x:16,y:0,sourceWidth:128,sourceHeight:96,width:128,height:96,rotation:0});
assert.deepEqual(planVideoTransform('video-crop',96,160,crop('48','0','0','80')),{x:48,y:0,sourceWidth:48,sourceHeight:80,width:48,height:80,rotation:0});
assert.deepEqual(planVideoTransform('video-resize',160,96,{'longest edge':'100'}),{x:0,y:0,sourceWidth:160,sourceHeight:96,width:100,height:60,rotation:0});
assert.deepEqual(planVideoTransform('video-resize',96,160,{'longest edge':'80'}),{x:0,y:0,sourceWidth:96,sourceHeight:160,width:48,height:80,rotation:0});
assert.equal(planVideoTransform('video-resize',160,96,{'longest edge':'320'}).width,160);
for(const bad of ['','NaN','45','91','90.5','Infinity'])assert.throws(()=>planVideoTransform('video-rotate',160,96,{'clockwise rotation':bad}));
for(const bad of [crop('-1','2','3','4'),crop('100','0','100','0'),crop('0','0','0','96'),crop('0','88','0','12'),crop('1.5','0','0','0')])assert.throws(()=>planVideoTransform('video-crop',160,96,bad));
assert.throws(()=>planVideoTransform('video-resize',160,96,{'longest edge':'31'}));
assert.throws(()=>planVideoTransform('video-resize',160,96,{'longest edge':'1281'}));
const big=planVideoTransform('video-rotate',4096,2160,{'clockwise rotation':'270'});
assert(big.width*big.height<=921600&&big.width%2===0&&big.height%2===0&&big.height>big.width);
const calls=[],source={};
const ctx={
 save:()=>calls.push('save'),restore:()=>calls.push('restore'),
 setTransform:(...args)=>calls.push(args),drawImage:(...args)=>calls.push(args),
};
paintVideoTransform(ctx,source,planVideoTransform('video-rotate',160,96,{'clockwise rotation':'270'}));
assert.deepEqual(calls,['save',[0,-1,1,0,0,160],[source,0,0,160,96,0,0,160,96],'restore']);
console.log('PASS: exact guide dimensions, orientation matrix, cropping, no upscale, bounds and malformed settings.');
