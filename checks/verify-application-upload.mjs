import {PDFDocument} from 'pdf-lib';
import {inspectApplicationBytes} from '../lib/application-upload-inspection.ts';
import assert from 'node:assert/strict';
import {blankApplicationRules,applicationChecklist,applicationCheckCsv} from '../lib/application-upload-check.ts';
const drafts=blankApplicationRules();
Object.assign(drafts.photo,{width:'400',height:'500',maxBytes:'204800'});
Object.assign(drafts.signature,{formats:'PNG',width:'250',height:'100',maxBytes:'45056'});
const observations={
 photo:{format:'JPEG',width:400,height:500,bytes:200099},
 signature:{format:'PNG',width:270,height:100,bytes:44000},
 'supporting PDF':null,
};
let result=applicationChecklist(drafts, observations);
assert.deepEqual(result.map(row=>row.status),['passes entered rules','needs attention','not selected']);
assert.deepEqual(result[1].reasons,['Stored width is 270; expected 250 px.']);
Object.assign(drafts['supporting PDF'],{required:true,maxBytes:'1000',maxPages:'1'});
observations.signature.width=250;
observations['supporting PDF']={format:'PDF',bytes:1100,pages:2};
result=applicationChecklist(drafts,observations);
assert.deepEqual(result.map(row=>row.status),['passes entered rules','passes entered rules','needs attention']);
assert.deepEqual(result[2].reasons,['File has 1100 bytes; limit is 1000.','PDF has 2 pages; limit is 1.']);
const csv=applicationCheckCsv(result);
assert.match(csv,/"supporting PDF","needs attention","1100","PDF","","","2"/);
assert.doesNotMatch(csv,/filename/i);
observations['supporting PDF']={format:'PDF',bytes:1000,pages:1};
assert.equal(applicationChecklist(drafts,observations)[2].status,'passes entered rules');
observations['supporting PDF']={bytes:1000,issue:'PDF could not be read.'};
assert.match(applicationChecklist(drafts,observations)[2].reasons[0],/could not be read/);
assert.throws(()=>applicationChecklist({...drafts,photo:{...drafts.photo,maxBytes:'10 KB'}},observations),/whole number/);
console.log('Application draft core: paired role rules, exact boundaries, unreadable PDF and anonymous CSV checks passed.');

const pdf=await PDFDocument.create();pdf.addPage();pdf.addPage();
const data=new Uint8Array(await pdf.save()).buffer;
assert.deepEqual(await inspectApplicationBytes(data),{bytes:data.byteLength,format:'PDF',pages:2});
const junk=new TextEncoder().encode('%PDF-1.4 invalid').buffer;
assert.equal((await inspectApplicationBytes(junk)).format,'PDF');
assert.match((await inspectApplicationBytes(junk)).issue,/read PDF/);
const precision=Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/Zd83IgAAAABJRU5ErkJggg==','base64'));
assert.deepEqual(await inspectApplicationBytes(precision.buffer),{bytes:precision.byteLength,format:'PNG',width:1,height:1});
console.log('Real two-page PDF, malformed PDF and byte-detected PNG verified.');
