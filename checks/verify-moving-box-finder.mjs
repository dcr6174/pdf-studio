import assert from 'node:assert/strict';
import {
  findMovingBoxes,loadMovingBackup,MAX_BOXES,MAX_MOVE_BACKUP_BYTES,MOVING_SAMPLE,
  movingLabelsHtml,saveMovingBackup,summarizeMovingSample,validateMovingBox,validateMovingInventory,
} from '../lib/moving-box-finder.ts';
const bytes=(x)=>new TextEncoder().encode(x).buffer;
const filter={query:'',room:'',stage:'',onlyFirst:false};
assert.equal(summarizeMovingSample('kettle'),'["KIT-01"]');
assert.deepEqual(findMovingBoxes(MOVING_SAMPLE,{...filter,room:'Kitchen',onlyFirst:true}).map(b=>b.code),['KIT-01']);
const one={...MOVING_SAMPLE[0],code:'  sto-07 ',room:'Store <img src=nope>',contents:'Winter scarves\r\nఅనూ: private note',openFirst:false,stage:'packed'};
const normalized={...one,code:'STO-07',contents:'Winter scarves\nఅనూ: private note'};
assert.deepEqual(validateMovingBox(one),normalized);
assert.deepEqual(loadMovingBackup(bytes(saveMovingBackup([one]))),[normalized]);
assert.equal(findMovingBoxes([normalized],{...filter,query:'SCARVES winter'}).length,1);
assert.equal(findMovingBoxes([normalized],{...filter,query:'అనూ'}).length,1);
const html=movingLabelsHtml([normalized]);
assert.match(html,/STO-07.*Store &lt;img src=nope&gt;/s);
assert.doesNotMatch(html,/<img|<script|private note|Winter scarves/);
assert.throws(()=>validateMovingInventory([one,normalized]),/used twice/);
assert.throws(()=>validateMovingBox({...one,code:' bad code '}),/letters, numbers/);
assert.throws(()=>validateMovingBox({...one,room:'A\nB'}),/control character/);
assert.throws(()=>validateMovingBox({...one,contents:'A\u202eB'}),/control character/);
assert.throws(()=>validateMovingBox({...one,stage:'not-real'}),/priority or status/);
assert.throws(()=>validateMovingBox({...one,contents:'x'.repeat(401)}),/too long/);
assert.throws(()=>loadMovingBackup(bytes('{!')),/not a readable/);
assert.throws(()=>loadMovingBackup(Uint8Array.of(0xff,0x00,0x00).buffer),/not a readable/);
assert.throws(()=>loadMovingBackup(bytes('{"format":"pdf-studio-moving-boxes","version":2,"boxes":[]}')),/not a supported/);
assert.throws(()=>loadMovingBackup(new ArrayBuffer(MAX_MOVE_BACKUP_BYTES+1)),/768 KiB/);
assert.throws(()=>movingLabelsHtml([]),/Add a box/);
const nearCap=Array.from({length:MAX_BOXES},(_,i)=>({...normalized,code:'BOX-'+i,room:'庫房',contents:'項'.repeat(400)}));
assert.deepEqual(loadMovingBackup(bytes(saveMovingBackup(nearCap))),nearCap);
assert.throws(()=>saveMovingBackup([...nearCap,one]),/up to 250/);
console.log('Moving Box Finder guide outputs, Unicode round trip, private labels, bounds and invalid backups passed.');
