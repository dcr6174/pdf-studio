import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {audioTempoGuides} from '../lib/audio-tempo-guides.ts';
const base='public/vendor/signalsmith-stretch-1.3.2/';
const hash=crypto.createHash('sha256').update(fs.readFileSync(base+'SignalsmithStretch.mjs')).digest('hex');
assert.equal(hash,'97530b11d5bc01015af4cde40d6aa55ff10c40aa1294ca4c8c5762027d517a46');
assert.match(fs.readFileSync(base+'LICENSE.txt','utf8'),/MIT License/);
assert.equal(new Set(audioTempoGuides.map(guide=>guide.slug)).size,2);
for(const guide of audioTempoGuides){
 assert([guide.intro,...guide.steps,guide.note].join(' ').split(/\s+/u).length>=300,guide.slug);
}
console.log('PASS: pinned audio tempo asset, MIT notice and distinct substantive guides');
