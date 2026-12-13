import assert from 'node:assert/strict';
import {prepareSalarySlip,salarySample} from '../lib/salary-slip.ts';
const first=prepareSalarySlip(salarySample);
assert.deepEqual([first.gross,first.deducted,first.net],[10660000,1725000,8935000]);
assert.match(JSON.stringify(first.doc),/₹89,350.00/);
assert.match(JSON.stringify(first.doc),/Rupees Eighty-Nine Thousand Three Hundred Fifty only/);
assert.match(JSON.stringify(first.doc),/"label":"Days paid","name":"30 \/ 30"/);
const second=prepareSalarySlip({...salarySample,currency:'USD',earnings:'Hourly pay | 240.10\nExtra shift | 59.90',deductions:''});
assert.equal(second.net,30000);
assert.match(JSON.stringify(second.doc),/Total deductions/);
assert.match(JSON.stringify(second.doc),/USD 300.00/);
const pennies=prepareSalarySlip({...salarySample,earnings:'Alpha | 0.10\nBeta | 0.20',deductions:'Tax | 0.01'});
assert.equal(pennies.net,29);
assert.throws(()=>prepareSalarySlip({...salarySample,deductions:'Mismatch | 999999'}),/exceed earnings/);
for(const [change,error] of [
 [{month:'2026-13'},/valid pay month/],[{earnings:'Base 100'},/Label/],[{earnings:'Base | 0'},/zero/],
 [{earnings:'Pay | 1.002'},/two decimals/],[{earnings:'Pay | 1\nPAY | 2'},/Duplicate label/],[{employee:'Fake\u0000name'},/control/],
 [{currency:'ZZZ'},/supported currency/],
])assert.throws(()=>prepareSalarySlip({...salarySample,...change}),error);
console.log('PASS: payslip gross/deductions/net, words line, employee facts and malformed input.');
