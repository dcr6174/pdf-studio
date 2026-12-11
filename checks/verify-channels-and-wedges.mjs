import assert from 'node:assert/strict';
import {cssConicWedgePattern} from '../lib/everyday-tools.ts';
import {channelsAndWedgesGuides} from '../lib/channels-and-wedges-guides.ts';
for(const guide of channelsAndWedgesGuides.filter(g=>g.tool==='css-conic-wedge-pattern')){
 assert.equal(cssConicWedgePattern(guide.input),guide.expected);
}
for(const invalid of ['5 2 #000000 #ffffff','4 361 #000000 #ffffff','8 1 #0000ff url(evil)',''])assert.throws(()=>cssConicWedgePattern(invalid));
console.log('PASS both conic CSS guides, closed grammar and input limits.');
