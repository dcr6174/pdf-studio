import assert from 'node:assert/strict';
import {PDFDocument} from 'pdf-lib';
import {kindOf, ruleHolds, runPipeline} from '../components/universal-automation/engine.ts';
const input = (name, bytes, pages) => ({id:name, name, kind:kindOf(name), bytes:bytes.length, pages, file:new File([bytes],name)});
const step = (op, id=op, extra={}) => ({id,type:'op',op,label:op,hint:'',enabled:true,...extra});
const branch = (lanes) => ({id:'branch',type:'branch',by:'kind',lanes:lanes.map(([match,steps],i)=>({id:'lane'+i,name:'lane '+i,match:[match],steps}))});
const pdf=await PDFDocument.create();
pdf.addPage([300,400]);
const file=input('input.pdf',await pdf.save(),1);
const txt=input('note.txt',new TextEncoder().encode('synthetic workshop'),undefined);
const bad=input('bad.pdf',new TextEncoder().encode('not a pdf'),undefined);
const png=input('test.png',Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVQIHWP4DwABAQEAG7buVgAAAABJRU5ErkJggg==','base64'));
assert.equal(kindOf('private.xlsx'),undefined);
assert.equal(ruleHolds({field:'pages',cmp:'<',value:2,action:'run'},txt),false);
const events=[];
const out=await runPipeline([file,txt,bad],[
 step('rotate','outside'),
 branch([['pdf',[step('rotate','inside'),step('fit')]],['text',[step('txt-to-pdf'),step('rotate','text-turn')]],['pdf',[step('rotate','not-matched')]]]),
 step('numbers')
],e=>events.push(e));
assert.equal(out.count,2);
assert.deepEqual(out.issues.map(x=>x.name),['bad.pdf']);
assert(!events.some(e=>e.nodeId==='not-matched'));
const reopened=await PDFDocument.load(out.bytes);
assert.equal(reopened.getPageCount(),2);
assert.equal(reopened.getPage(0).getRotation().angle,180);
assert.equal(reopened.getPage(1).getRotation().angle,90);
assert.equal(Math.round(reopened.getPage(0).getWidth()),595);
const direct=await runPipeline([txt], [step('txt-to-pdf'),step('rotate')]);
const directPdf=await PDFDocument.load(direct.bytes);
assert.equal(directPdf.getPage(0).getRotation().angle,90);
const omitted=await runPipeline([txt], [step('rotate')]);
assert.equal(omitted.bytes,null);
assert.match(omitted.issues[0].reason,/conversion step/);
const mixed=await runPipeline([file,png],[step('img-to-pdf'),step('rotate')]);
assert.equal(mixed.count,2);
assert.deepEqual((await PDFDocument.load(mixed.bytes)).getPages().map(p=>p.getRotation().angle),[90,90]);
console.log('Ordered transforms, first matching lane, top-level text/image conversions, excluded files, page geometry/rotation and unknown page counts passed.');
