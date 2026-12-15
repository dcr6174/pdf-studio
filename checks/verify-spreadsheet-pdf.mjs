import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp,rm,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {build} from 'vite';
import * as x from 'xlsx';
import {PDFDocument} from 'pdf-lib';

await build({
 configFile:false,logLevel:'error',
 build:{ssr:'lib/spreadsheet-pdf.ts',outDir:'.spreadsheet-pdf-check',emptyOutDir:true,rollupOptions:{output:{entryFileNames:'sheet.mjs'}}},
});
const {spreadsheetPrintSheets,renderSpreadsheetPDF}=await import('../.spreadsheet-pdf-check/sheet.mjs');
const book=x.utils.book_new();
const lines=Array.from({length:75},(_,i)=>['Item '+String(i+1).padStart(3,'0'),i+1,'0017','','','',i===74?'Second band marker':'']);
const sheet=x.utils.aoa_to_sheet([['Product','Count','Code','Status','Notes','Date','Extra'],...lines]);
sheet.D2={t:'n',f:'1+2',v:3};
sheet.E2={t:'n',f:'10+4'};
sheet.B3={t:'n',v:.25,z:'0%'};
sheet.F4={t:'s',v:'Wrapped value '.repeat(20).trim()+' End marker'};
x.utils.book_append_sheet(book,sheet,'Inventory North');
x.utils.book_append_sheet(book,x.utils.aoa_to_sheet([['Keep me','Within chosen sheet']]),'Returns');
for(const bookType of ['xlsx','biff8']){
 const bytes=x.write(book,{type:'array',bookType});
 const chosen=await spreadsheetPrintSheets(new Uint8Array(bytes),['Returns']);
 assert.deepEqual(chosen.sheets[0].rows,[['Keep me','Within chosen sheet']]);
}
const bytes=new Uint8Array(x.write(book,{type:'array',bookType:'xlsx'}));
const {sheets}=await spreadsheetPrintSheets(bytes,['Inventory North']);
assert.equal(sheets[0].rows[1][2],'0017');
assert.equal(sheets[0].rows[2][1],'25%');
assert.equal(sheets[0].rows[1][3],'3');
assert.equal(sheets[0].rows[75][6],'Second band marker');
const csv=await spreadsheetPrintSheets(new TextEncoder().encode('Code,Notes\r\n0017,"a,b"\r\n'));
assert.deepEqual(csv.sheets[0].rows,[['Code','Notes'],['0017','a,b']]);
await assert.rejects(()=>spreadsheetPrintSheets(bytes,['Unknown']),/valid spreadsheet/);
await assert.rejects(()=>spreadsheetPrintSheets(new TextEncoder().encode(Array(31).fill('a').join(','))),/30 columns/);
await assert.rejects(()=>spreadsheetPrintSheets(new TextEncoder().encode('Value\n'+'c'.repeat(1201))),/1,200 characters/);
await assert.rejects(()=>spreadsheetPrintSheets(new TextEncoder().encode(Array(1201).fill('limit').join('\n'))),/1,200 rows/);
const font=new Uint8Array(await readFile('public/fonts/NotoSans-Regular.ttf'));
const pdfBytes=await renderSpreadsheetPDF(sheets,font);
const doc=await PDFDocument.load(pdfBytes);
assert.ok(doc.getPageCount()>=4,'wide multi-page sheets repeat a header on each band page');
assert.ok(doc.getPages().every(p=>p.getWidth()>p.getHeight()),'landscape printed tables');
const temp=await mkdtemp(path.join(os.tmpdir(),'pdf-studio-sheet-'));
try{
 const file=path.join(temp,'table.pdf');await writeFile(file,pdfBytes);
 const text=execFileSync('pdftotext',['-layout',file,'-'],{encoding:'utf8'});
 assert.match(text,/Inventory North[\s\S]*Columns A to F/);
 assert.match(text,/Item 001\s+1\s+0017\s+3/,'exported PDF preserves horizontal cell grouping and values');
 assert.match(text,/End marker/,'long text is wrapped, not discarded');
 assert.match(text,/Columns G to G[\s\S]*Second band marker/,'wide columns are kept in another band');
 assert.doesNotMatch(text,/Within chosen sheet/,'export selected sheets only');
 assert.ok((text.match(/\bRow\s+A/g)||[]).length>=2,'column headers repeat on pagination');
 const portrait=await renderSpreadsheetPDF(sheets,font,undefined,{paper:'letter',orientation:'portrait'});
 const portraitDoc=await PDFDocument.load(portrait);
 assert.ok(portraitDoc.getPages().every(p=>p.getWidth()===612&&p.getHeight()===792));
 const portraitFile=path.join(temp,'letter-portrait.pdf');await writeFile(portraitFile,portrait);
 const portraitText=execFileSync('pdftotext',['-layout',portraitFile,'-'],{encoding:'utf8'});
 assert.match(portraitText,/Columns A to D/);
 assert.match(portraitText,/Columns E to G[\s\S]*Second band marker/,'later columns are preserved on portrait paper');
 assert.match(portraitText,/Item 001\s+1\s+0017\s+3/);
 for(const [paper,orientation,w,h] of [['a4','portrait',595.28,841.89],['letter','landscape',792,612]]){
  const output=await renderSpreadsheetPDF(csv.sheets,font,undefined,{paper,orientation});
  const bounds=(await PDFDocument.load(output)).getPage(0).getSize();
  assert.deepEqual(bounds,{width:w,height:h});
 }
 const ac=new AbortController();ac.abort();
 await assert.rejects(()=>renderSpreadsheetPDF(sheets,font,ac.signal),/abort/i);
 console.log('PASS: Excel and CSV parsing, exact formatted values, searchable aligned PDF cells, wide and long pagination, limits and cancellation.');
}finally{await rm(temp,{recursive:true,force:true});}
