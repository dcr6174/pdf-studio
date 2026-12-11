import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {PDFDocument} from 'pdf-lib';
import {arithmeticProblems,buildClassroom,classroomDefaults,exportClassroom} from '../lib/classroom-sheets.ts';
import {classroomSheets} from '../lib/classroom-sheet-info.ts';

const output=async (kind,opts,role='primary')=>{
 const sheet=buildClassroom(kind,opts), bytes=await exportClassroom(sheet,role);
 const pdf=await PDFDocument.load(bytes);
 assert.equal(pdf.getPageCount(),sheet[role].length);
 for(const p of pdf.getPages()){
  assert.equal(p.getWidth(),sheet.paper.width);
  assert.equal(p.getHeight(),sheet.paper.height);
 }
 const read=spawnSync('pdftotext',['-layout','-','-'],{input:bytes,encoding:'utf8'});
 assert.equal(read.status,0,read.stderr);
 return read.stdout;
};
const a=classroomDefaults('arithmetic'),r=classroomDefaults('rubric'),s=classroomDefaults('dictation');
assert.deepEqual(arithmeticProblems({...a,count:'2'}).map(o=>[o.a,o.b,o.answer]),[[3,4,7],[3,0,3]]);
assert.deepEqual(arithmeticProblems({...a,operation:'division',level:'practice',count:'2'}).map(o=>[o.a,o.b,o.answer]),[[64,2,32],[183,3,61]]);
assert.match(await output('arithmetic',{...a,count:'2'}),/3 \+ 4 =\s*2\.\s+3 \+ 0 =/);
assert.match(await output('arithmetic',{...a,count:'2'},'key'),/3 \+ 4 = 7\s*2\.\s+3 \+ 0 = 3/);
assert.match(await output('arithmetic',{...a,count:'2',operation:'division',level:'practice',paper:'letter'},'key'),/64 ÷ 2 = 32\s*2\.\s+183 ÷ 3 = 61/);
for(const level of ['starter','practice','challenge']){
 const generated=arithmeticProblems({...a,count:'120',operation:'mixed',level,seed:'4294967295'});
 assert.equal(generated.length,120);
 assert.equal(generated.filter(o=>o.op==='÷').length,30);
 for(const {a:left,b,op,answer} of generated){
  const expected=op==='+'?left+b:op==='−'?left-b:op==='×'?left*b:left/b;
  assert.equal(expected,answer);
  assert.equal(Number.isInteger(answer),true);
  if(level==='starter'&&op==='+')assert.ok(answer<=9);
 }
}
assert.match(await output('arithmetic',{...a,count:'120',paper:'letter'}),/Questions 97–120/);
assert.match(await output('rubric',r),/Evidence\s+Score: ____ \/ 6/);
assert.match(await output('rubric',r),/Total score: ____ \/ 10/);
const lab={...r,content:'Setup | 3 | Labels all equipment\nMethod | 5 | Describes each step in order\nResult | 2 | States one observed result',paper:'letter'};
const labText=await output('rubric',lab);
assert.match(labText,/Method\s+Score: ____ \/ 5/);
assert.match(labText,/Total score: ____ \/ 10/);
assert.match(await output('rubric',{...r,content:Array.from({length:30},(_,i)=>'Criterion '+(i+1)+' | 100 | Uses examples').join('\n')}),/Total score: ____ \/ 3000/);
const sampleStudent=await output('dictation',s);
const sampleTeacher=await output('dictation',s,'key');
assert.doesNotMatch(sampleStudent,/bright|quiet|careful/i);
assert.match(sampleTeacher,/bright[\s\S]*quiet[\s\S]*careful/);
const pair={...s,content:'pair | I have a pair of gloves.\npear | The pear is ripe.',paper:'letter'};
assert.doesNotMatch(await output('dictation',pair),/pair|pear/i);
assert.match(await output('dictation',pair,'key'),/1\.\s+pair[\s\S]*2\.\s+pear/);
const many={...s,content:Array.from({length:72},(_,i)=>'item '+(i+1)).join('\n')};
assert.equal(buildClassroom('dictation',many).key.length,6);
assert.match(await output('dictation',many,'key'),/Items 61–72/);
assert.throws(()=>buildClassroom('rubric',{...r,content:'Result | 0 | Enough'}),/1 to 100/);
assert.throws(()=>buildClassroom('dictation',{...s,content:'too | many | fields'}),/Row 1/);
assert.throws(()=>arithmeticProblems({...a,count:'121'}),/1 to 120/);
assert.throws(()=>arithmeticProblems({...a,seed:'4294967296'}),/4294967295/);
for(const meta of classroomSheets){assert.equal(meta.guides.length,2);assert.notEqual(meta.guides[0].slug,meta.guides[1].slug);}
console.log('PASS: three classroom workflows, six guide fixtures, real PDF exports, paper sizes, private student copy, numeric bounds and exact answer key.');
