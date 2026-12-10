import assert from 'node:assert/strict';
import {prepareSalarySlip,salarySample} from '../lib/salary-slip.ts';
const first=prepareSalarySlip(salarySample);
assert.deepEqual([first.gross,first.deducted,first.net],[3775025,174975,3600050]);
assert.match(first.text,/Net pay: INR 36,000.50/);
const second=prepareSalarySlip({...salarySample,currency:'USD',earnings:'Hourly pay | 240.10\nExtra shift | 59.90',deductions:''});
assert.equal(second.net,30000);
assert.match(second.text,/Total deductions: USD 0.00/);
assert.match(second.text,/Net pay: USD 300.00/);
const pennies=prepareSalarySlip({...salarySample,earnings:'Alpha | 0.10\nBeta | 0.20',deductions:'Tax | 0.01'});
assert.equal(pennies.net,29);
assert.throws(()=>prepareSalarySlip({...salarySample,deductions:'Mismatch | 99999'}),/exceed earnings/);
for(const [change,error] of [
 [{month:'2026-13'},/valid pay month/],[{earnings:'Base 100'},/Label/],[{earnings:'Base | 0'},/zero/],
 [{earnings:'Pay | 1.002'},/two decimals/],[{earnings:'Pay | 1\nPAY | 2'},/Duplicate label/],[{employee:'Fake\u0000name'},/control/],
 [{currency:'ZZZ'},/supported currency/],
])assert.throws(()=>prepareSalarySlip({...salarySample,...change}),error);
console.log('PASS: exact two-decimal fixtures, both guides, malformed line/month, duplicate label and negative-net validation.');
