import assert from 'node:assert/strict';
import {diceSettings,rollTabletop,flipTabletopCoin} from '../lib/tabletop-dice.ts';
const words=(...v)=>()=>v.shift();
assert.deepEqual(rollTabletop('2','6','0',words(2,4)),{notation:'2d6',faces:[3,5],subtotal:8,total:8,modifier:0});
assert.deepEqual(rollTabletop('1','20','4',words(16)),{notation:'1d20 + 4',faces:[17],subtotal:17,total:21,modifier:4});
assert.equal(rollTabletop('1','20','-2',words(0)).total,-1);
assert.equal(rollTabletop('1','6','0',words(0xffffffff,6)).total,1);
assert.equal(rollTabletop('20','100','99',()=>99).total,2099);
assert.equal(flipTabletopCoin(words(0)),'Heads');
assert.equal(flipTabletopCoin(words(1)),'Tails');
for(const sample of [['0','6','0'],['21','6','0'],['1','1','0'],['1','101','0'],['1','6','-100'],['1','6','100'],['','6','0'],['1.5','6','0']])assert.throws(()=>diceSettings(...sample),/whole number/);
assert.throws(()=>rollTabletop('1','20','0',()=>0xffffffff),/not finish/);
assert.throws(()=>rollTabletop('1','20','0',()=>-1),/valid roll/);
for(const sides of [2,3,4,6,12,20,100]){
 const recovered=Array.from({length:sides*4},(_,value)=>rollTabletop('1',String(sides),'0',()=>value).total);
 for(let face=1;face<=sides;face++)assert.equal(recovered.filter(x=>x===face).length,4);
}
console.log('Tabletop dice: guide values, unbiased integer mapping, coin, negative modifier and error bounds passed.');
