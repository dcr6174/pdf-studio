import assert from 'node:assert/strict';
import {PDFDocument} from 'pdf-lib';
import {blankPetSheet,petSheetExample,verifyPetSheet} from '../lib/pet-sitter-sheet.ts';
import {petSitterPdf} from '../lib/pet-sitter-pdf.ts';
import {petSitterGuides} from '../lib/pet-sitter-guides.ts';
const meals=petSheetExample('meals');
const backup=petSheetExample('contact');
assert.deepEqual(verifyPetSheet(meals).pets.map(p=>[p.name,p.amount,p.unit]),[['Milo','1/2','cup'],['Bean','1/4','cup']]);
assert.deepEqual(verifyPetSheet(backup).contacts.map(c=>c.label),['Backup']);
assert.throws(()=>verifyPetSheet(blankPetSheet()),/Pet 1/);
for(const amount of ['0','2/0','NaN','-1','abc','1/2/3'])assert.throws(()=>verifyPetSheet({...meals,pets:[{...meals.pets[0],amount}]}),/positive amount/);
assert.throws(()=>verifyPetSheet({...meals,pets:[meals.pets[0],{...meals.pets[1],name:'milo'}]}),/distinct/);
assert.throws(()=>verifyPetSheet({...backup,backup:{name:'',reach:'',included:true}}),/backup/);
assert.throws(()=>verifyPetSheet({...meals,next:'x'.repeat(131)}),/too long/);
await assert.rejects(()=>petSitterPdf({...meals,pets:[{...meals.pets[0],name:'మీలో'}]}),/PDF font/);
const first=await PDFDocument.load(await petSitterPdf(meals));
const second=await PDFDocument.load(await petSitterPdf(backup));
for(const [pdf,w,h] of [[first,595.28,841.89],[second,612,792]]){
 assert.equal(pdf.getPageCount(),1);assert.equal(pdf.getPages()[0].getWidth(),w);assert.equal(pdf.getPages()[0].getHeight(),h);
}
assert.equal(petSitterGuides.length,2);
console.log('Pet Sitter Handoff Sheet: meal and contact guides, validation, privacy selection and both PDF sizes passed.');
