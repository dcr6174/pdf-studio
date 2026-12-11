import assert from 'node:assert/strict';
import {cssScrollSnapStrip} from '../lib/everyday-tools.ts';
import {masksAndSnapGuides} from '../lib/masks-and-snap-guides.ts';
for (const g of masksAndSnapGuides.filter(g=>g.tool==='css-scroll-snap-strip'))assert.equal(cssScrollSnapStrip(g.input),g.expected);
for (const bad of ['x mandatory 12','mandatory 65 0','proximity 1 -4','proximity 1 1 extra',''])assert.throws(()=>cssScrollSnapStrip(bad));
console.log('PASS both scroll snap guide examples and settings bounds.');
