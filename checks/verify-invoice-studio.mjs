import assert from 'node:assert/strict';
import {prepareBusinessDocument,sampleBusinessDraft} from '../lib/business-documents.ts';
const check=patch=>prepareBusinessDocument('invoice',{...sampleBusinessDraft(),...patch});
assert.equal(check({tax:'18'}).totals.balance,10620000);
const split=check({tax:'18',discount:'10',deposit:'100'}).totals;
assert.deepEqual([split.subtotal,split.discount,split.tax,split.paid,split.balance,split.amounts],[9000000,900000,1458000,10000,9548000,[4500000,3600000,900000]]);
assert.equal(check({discount:'100',tax:'12'}).totals.balance,0);
assert.equal(check({lines:[{name:'Test',quantity:'1',price:'0.01'}],discount:'50'}).totals.discount,1);
assert.throws(()=>check({due:'2026-04-01'}),/before/);
assert.throws(()=>check({due:'2026-02-29'}),/valid/);
assert.throws(()=>check({deposit:'200000.00'}),/exceed/);
assert.throws(()=>check({discount:'1e2'}),/decimal/);
assert.throws(()=>check({discount:'100.01'}),/limit/);
const full=99999999n*9999n*20n;
const adjusted=full-(full*1234n+5000n)/10000n;
assert.equal(check({lines:Array.from({length:20},()=>({name:'Work',quantity:'9999',price:'999999.99'})),discount:'12.34',tax:'18'}).totals.balance,
 Number((adjusted*118n+50n)/100n));
console.log('PASS invoice discounts, payments, dates, high values and cent rounding');
