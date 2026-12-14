import type {PDFDocumentProxy,PDFPageProxy} from 'pdfjs-dist';
import {buildRegionTable,type PageTextCell,type RegionPage,type RegionRow,type TableRegion} from './pdf-region-table.ts';

export const REGION_TABLE_MAX_BYTES=16*1024*1024;
export const REGION_TABLE_MAX_DOCUMENT_PAGES=150;
type BrowserRegionDocument={doc:PDFDocumentProxy;stop:()=>Promise<void>};

export async function openRegionDocument(file:File,signal:AbortSignal):Promise<BrowserRegionDocument>{
 if(!file.size||file.size>REGION_TABLE_MAX_BYTES)throw Error('Choose a PDF up to 16 MiB.');
 if(!new TextDecoder().decode(await file.slice(0,1024).arrayBuffer()).includes('%PDF-'))throw Error('This file does not look like a PDF.');
 signal.throwIfAborted();
 const {renderer}=await import('@/lib/pdf-engine');
 signal.throwIfAborted();
 const bytes=new Uint8Array(await file.arrayBuffer());
 signal.throwIfAborted();
 let doc:PDFDocumentProxy|undefined;
 try{
  doc=await renderer(bytes);
  signal.throwIfAborted();
  if(doc.numPages>REGION_TABLE_MAX_DOCUMENT_PAGES)throw Error('Choose a PDF with 150 pages or fewer.');
  const ready=doc;
  let closing:Promise<void>|undefined;
  return {doc:ready,stop:()=>closing??=(ready.destroy().catch(()=>{}))};
 }catch(error){
  await doc?.destroy().catch(()=>{});
  signal.throwIfAborted();
  if(error instanceof Error&&error.name==='PasswordException')throw Error('Choose an unlocked copy of this PDF.');
  throw error;
 }
}

function transformText(page:PDFPageProxy,items:Awaited<ReturnType<PDFPageProxy['getTextContent']>>['items']){
 const viewport=page.getViewport({scale:1});
 const normalized:PageTextCell[]=[];
 let ignored=0;
 for(const it of items){
  if(!('str' in it)||!it.str.trim())continue;
  const [a,b,c,d,e,f]=it.transform;
  if(it.dir!=='ltr'||!Number.isFinite(a+d+e+f)||a<=0||d<=0||Math.abs(b)>.02||Math.abs(c)>.02||it.width<=0){ignored++;continue;}
  const [x,y]=viewport.convertToViewportPoint(e,f);
  const [right]=viewport.convertToViewportPoint(e+it.width,f);
  normalized.push({x0:x/viewport.width,x1:right/viewport.width,y:y/viewport.height,text:it.str});
 }
 return {normalized,ignored};
}

export async function previewRegionPage(source:BrowserRegionDocument,page:number,canvas:HTMLCanvasElement,signal:AbortSignal){
 signal.throwIfAborted();
 const p=await source.doc.getPage(page);signal.throwIfAborted();
 if(p.rotate%360!==0)throw Error('Use a PDF with upright pages and horizontal text for this preview.');
 const natural=p.getViewport({scale:1});
 const scale=Math.min(1.8,900/natural.width,1400/natural.height,Math.sqrt(1_000_000/(natural.width*natural.height)));
 const view=p.getViewport({scale});
 canvas.width=Math.ceil(view.width);canvas.height=Math.ceil(view.height);
 const c=canvas.getContext('2d');if(!c)throw Error('Could not open this preview here.');
 const task=p.render({canvasContext:c,viewport:view,background:'#ffffff'});
 const stop=()=>task.cancel();
 signal.addEventListener('abort',stop,{once:true});
 try{signal.throwIfAborted();await task.promise;signal.throwIfAborted();}
 finally{signal.removeEventListener('abort',stop);}
}

export async function readRegionTable(source:BrowserRegionDocument,pages:readonly number[],region:TableRegion,removeRepeatedHeader:boolean,signal:AbortSignal,onCurrentPage?:(page:number)=>void){
 if(!pages.length||pages.length>30||new Set(pages).size!==pages.length||
   pages.some(n=>!Number.isSafeInteger(n)||n<1||n>source.doc.numPages))throw Error('Choose 1–30 different pages in this PDF.');
 const content:RegionPage[]=[];
 const rotated:number[]=[];
 let ignoredDirection=0,runs=0;
 for(const page of pages){
  signal.throwIfAborted();onCurrentPage?.(page);
  const p=await source.doc.getPage(page);signal.throwIfAborted();
  if(p.rotate%360!==0){rotated.push(page);continue;}
  const items=await p.getTextContent();
  signal.throwIfAborted();runs+=items.items.length;
  if(runs>24_000)throw Error('This selection has too many text runs. Select fewer pages.');
  const {normalized,ignored}=transformText(p,items.items);
  content.push({page,items:normalized});ignoredDirection+=ignored;
 }
 if(!content.length)throw Error('None of the selected pages has a supported upright layout.');
 return {...buildRegionTable(content,region,removeRepeatedHeader),rotated,ignoredDirection};
}

type RegionSpreadsheetOptions={firstRowAsHeader?:boolean;numericColumns?:readonly number[]};

function spreadsheetNumber(text:string){
 const value=text.trim();
 if(!value)return null;
 // Reject ambiguous values and numbers Excel cannot preserve at its 15-digit precision.
 const digits=/^-?(?:0|[1-9][0-9]{0,14})(?:\.[0-9]{1,12})?$/.test(value)
   ?value.replace(/[-.]/g,'').replace(/^0+/,''):null;
 if(digits===null||digits.length>15)return undefined;
 return Number(value);
}
export async function regionTableSpreadsheet(rows:readonly RegionRow[],signal?:AbortSignal,options:RegionSpreadsheetOptions={}){
 if(!rows.length||rows.length>5000)throw Error('Choose 1–5,000 reviewed rows to download.');
 const {utils,write}=await import('xlsx');signal?.throwIfAborted();
 const cols=rows[0].cells.length;
 if(cols<1||cols>32||rows.some(r=>r.cells.length!==cols||!Number.isSafeInteger(r.page)||r.page<1
   ||r.cells.some(x=>typeof x!=='string'||x.length>12_000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ud800-\udfff\ufffe\uffff]/u.test(x))))throw Error('Check the number of columns and use plain text in the selected cells.');
 const numeric=new Set(options.numericColumns);
 if([...numeric].some(col=>!Number.isInteger(col)||col<0||col>=cols))throw Error('Choose number columns from the reviewed table.');
 const source=options.firstRowAsHeader?rows.slice(1):rows;
 if(!source.length)throw Error('Keep at least one data row after the column names.');
 const header=['Source page',...Array.from({length:cols},(_,i)=>(options.firstRowAsHeader?rows[0].cells[i].trim():'')||'Column '+(i+1))];
 const sheet=utils.aoa_to_sheet([header,...source.map(r=>[r.page,...r.cells])]);
 for(let row=0;row<source.length;row++)for(let col=0;col<cols;col++){
  const address=utils.encode_cell({r:row+1,c:col+1}),text=source[row].cells[col];
  if(!numeric.has(col)){sheet[address]={t:'s',v:text};continue;}
  const value=spreadsheetNumber(text);
  if(value===undefined)throw Error('Data row '+(row+1)+' (PDF page '+source[row].page+'), column '+(col+1)+' is not a safe plain number. Correct the value or leave that column as text.');
  if(value===null)delete sheet[address];
  else sheet[address]={t:'n',v:value};
 }
 const book=utils.book_new();utils.book_append_sheet(book,sheet,'Reviewed PDF rows');
 const bytes=new Uint8Array(write(book,{bookType:'xlsx',type:'array',compression:true}));
 signal?.throwIfAborted();return bytes;
}
