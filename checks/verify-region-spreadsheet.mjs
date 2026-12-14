import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {regionTableSpreadsheet} from '../lib/pdf-region-table-client.ts';
import {read} from 'xlsx';
const rows=[{page:2,review:false,cells:['007','=1+1']},{page:5,review:false,cells:['Cost','₹250']}];
const bytes=await regionTableSpreadsheet(rows);
const book=read(bytes,{type:'array'});
const sheet=book.Sheets['Reviewed PDF rows'];
assert.equal(sheet.A2.v,2);
assert.equal(sheet.B2.v,'007');assert.equal(sheet.B2.t,'s');
assert.equal(sheet.C2.v,'=1+1');assert.equal(sheet.C2.t,'s');assert.equal(sheet.C2.f,undefined);
assert.equal(sheet.C3.v,'₹250');
await assert.rejects(()=>regionTableSpreadsheet([]),/reviewed rows/);
await writeFile('reviewed-fixture.xlsx',bytes);
console.log('Spreadsheet archive generated and reopened with source pages, literal text and Unicode.');

const inventory=[
 {page:1,review:false,cells:['Code','Qty','Amount']},
 {page:1,review:false,cells:['007','4','-12.5']},
 {page:2,review:false,cells:['=1+1','3','']},
];
const typed=await regionTableSpreadsheet(inventory,undefined,{firstRowAsHeader:true,numericColumns:[1,2]});
const typedSheet=read(typed,{type:'array'}).Sheets['Reviewed PDF rows'];
assert.deepEqual(['A1','B1','C1','D1'].map(k=>typedSheet[k].v),['Source page','Code','Qty','Amount']);
assert.equal(typedSheet.B2.t,'s');assert.equal(typedSheet.B2.v,'007');
assert.equal(typedSheet.B3.f,undefined);assert.equal(typedSheet.B3.v,'=1+1');
assert.deepEqual([typedSheet.C2.t,typedSheet.C2.v,typedSheet.D2.t,typedSheet.D2.v],['n',4,'n',-12.5]);
assert.equal(typedSheet.C3.v,3);assert.equal(typedSheet.D3,undefined);
for(const bad of ['007','1,300','₹250','1e3','1.2345678901234','1234567890123456','=1+1','2027-01-01']){
 await assert.rejects(()=>regionTableSpreadsheet([{page:5,review:false,cells:[bad]}],undefined,{numericColumns:[0]}),/Data row 1.*PDF page 5.*column 1/);
}
await assert.rejects(()=>regionTableSpreadsheet([inventory[0]],undefined,{firstRowAsHeader:true}),/one data row/);
console.log('Named headers and explicit number columns reopen as numbers, while text IDs, formulas, blanks and precision guards are preserved.');
