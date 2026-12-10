import assert from 'node:assert/strict';
import {blankExpense,expenseLimit,expenseReportSample,prepareExpenseReport} from '../lib/expense-report.ts';
const sample=expenseReportSample(),prepare=patch=>prepareExpenseReport({...sample,...patch});
const first=prepare({});
assert.deepEqual(first.totals,{awaiting:80000,reimbursed:0,company:240050});
assert.equal(first.total,320050);
assert.match(first.text,/Total recorded: INR 3,200\.50/);
const lines=[
 {...blankExpense(1),date:'2026-05-06',description:'Printing supplies',category:'Materials',amount:'28.30',status:'reimbursed'},
 {...blankExpense(2),date:'2026-05-07',description:'Venue supplies',category:'Materials',amount:'19.70',status:'awaiting'},
];
const second=prepare({currency:'USD',lines});
assert.deepEqual(second.totals,{awaiting:1970,reimbursed:2830,company:0});
assert.equal(second.total,4800);
assert.match(second.text,/Total recorded: USD 48\.00/);
const exact=prepare({lines:lines.map((line,i)=>({...line,amount:['0.10','0.20'][i],status:'awaiting'}))});
assert.equal(exact.totals.awaiting,30);
assert.equal(prepare({lines:Array.from({length:expenseLimit},(_,i)=>({...lines[0],description:'Repeat cost '+i,amount:'1000000.00'}))}).total,2000000000);
for(const [patch,message] of [
 [{lines:[]},/between 1 and 20/],[{lines:Array(21).fill(lines[0])},/between 1 and 20/],[{reference:''},/report reference/],
 [{date:'2026-02-29'},/report date/],[{currency:'ZZZ'},/supported report currency/],[{preparedBy:'Name\u202Eexample'},/control/],
])assert.throws(()=>prepare(patch),message);
for(const [patch,message] of [
 [{amount:'1.005'},/two decimal/],[{amount:'1,000'},/without commas/],[{amount:'-1.00'},/positive/],[{amount:'0'},/between 0.01/],
 [{amount:'1000000.01'},/between 0.01/],[{description:'alpha\nbeta'},/description/],[{category:''},/category/],
 [{status:'unknown'},/payment status/],[{date:'2026-04-31'},/expense 1 date/],
])assert.throws(()=>prepare({lines:[{...lines[0],...patch}]}),message);
console.log('PASS: both guide totals, exact minor units, max 20 rows, invalid dates, text, amount and status.');
