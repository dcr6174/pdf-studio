import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {PDFDocument} from 'pdf-lib';
import {buildOmr,exportOmrPdf,OMR_SAMPLE} from '../lib/omr-sheet.ts';

const sample=buildOmr(OMR_SAMPLE);
assert.deepEqual(sample.pages.map(({first,last})=>[first,last]),[[1,62],[63,75]]);
assert.deepEqual(sample.pages.map(page=>page.commands.filter(command=>command.kind==='bubble').length),[248,52]);
const letter=buildOmr({paper:'letter',questions:200,choices:6,title:'Full practice test'});
assert.deepEqual(letter.pages.map(({first,last})=>[first,last]),[[1,58],[59,116],[117,174],[175,200]]);
for(const sheet of [sample,letter]){
  const bytes=await exportOmrPdf(sheet);
  const pdf=await PDFDocument.load(bytes);
  assert.equal(pdf.getPageCount(),sheet.pages.length);
  const render=spawnSync('pdftoppm',['-r','72','-f','1','-l','1','-singlefile','-'],{input:bytes,maxBuffer:4*1024*1024});
  assert.equal(render.status,0,render.stderr?.toString());
  const header=/^P6\n(\d+) (\d+)\n255\n/.exec(render.stdout.subarray(0,64).toString('ascii'));
  assert.ok(header);
  const width=Number(header[1]);
  const pixel=(x,y)=>render.stdout[header[0].length+(y*width+x)*3];
  assert.equal(pixel(84,174),255,'first bubble center remains white');
  assert.ok([80,79,78].some(x=>pixel(x,174)<200),'first bubble ring rendered');
  for(const [index,page] of pdf.getPages().entries()){
    assert.equal(page.getWidth(),sheet.paper.width);
    assert.equal(page.getHeight(),sheet.paper.height);
    const model=sheet.pages[index];
    const bubbles=model.commands.filter(command=>command.kind==='bubble');
    assert.equal(bubbles.length,(model.last-model.first+1)*(sheet===sample?4:6));
    assert.ok(bubbles.every(({x,y,r})=>x-r>=36&&x+r<=sheet.paper.width-36&&y-r>160&&y+r<sheet.paper.height-44));
    const decoded=spawnSync('pdftotext',['-f',String(index+1),'-l',String(index+1),'-','-'],{input:bytes,encoding:'utf8'});
    assert.equal(decoded.status,0,decoded.stderr);
    assert.match(decoded.stdout,new RegExp('Questions '+model.first+' to '+model.last));
    assert.match(decoded.stdout,new RegExp('Page '+(index+1)+' of '+sheet.pages.length));
    assert.match(decoded.stdout,new RegExp('(?:^|\\s)'+model.first+'\\.'));
    assert.match(decoded.stdout,new RegExp('(?:^|\\s)'+model.last+'\\.'));
    assert.match(decoded.stdout,/Name or ID/);
  }
}
assert.equal(buildOmr({paper:'letter',questions:1,choices:2,title:''}).pages.length,1);
assert.throws(()=>buildOmr({...OMR_SAMPLE,questions:201}),/200/);
assert.throws(()=>buildOmr({...OMR_SAMPLE,questions:1.5}),/questions/);
assert.throws(()=>buildOmr({...OMR_SAMPLE,choices:1}),/answers/);
assert.throws(()=>buildOmr({...OMR_SAMPLE,title:'☀'}),/letters/);
console.log('PASS: actual A4/Letter PDFs, 6 output pages, 275 sequential questions, 1,500 bubbles, paper bounds and invalid settings.');
