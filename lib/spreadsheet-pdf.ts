import {PDFDocument,rgb,type PDFPage} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import {SPREADSHEET_PRINT_MAX_BYTES,spreadsheetPrintChoices} from './spreadsheet-print-sheets';

export type PrintSheet={name:string;firstRow:number;columns:string[];rows:string[][]};
const maxRows=1200,maxColumns=30,maxCells=30000,maxText=160000;
const ink=rgb(.12,.17,.24),muted=rgb(.31,.36,.44),rule=rgb(.78,.81,.87),heading=rgb(.9,.93,.98),stripe=rgb(.974,.981,.994);
const margin=34,numberWidth=33,body=9,lineHeight=12,pad=5,maxPages=180;
const paperSizes={a4:[595.28,841.89],letter:[612,792]} as const;
export type SpreadsheetPrintLayout={paper?:keyof typeof paperSizes;orientation?:'portrait'|'landscape'};

export async function spreadsheetPrintSheets(bytes:Uint8Array,selected?:string[]){
 if(bytes.length>SPREADSHEET_PRINT_MAX_BYTES)throw Error('Choose a spreadsheet no larger than 16 MiB.');
 const x=await import('xlsx');
 const workbook=x.read(bytes,{raw:true,cellText:true,sheetRows:maxRows+1});
 const names=selected??spreadsheetPrintChoices(workbook).filter(sheet=>!sheet.hidden).map(sheet=>sheet.name);
 if(!names.length||new Set(names).size!==names.length||names.some(name=>!workbook.SheetNames.includes(name)))throw Error('Choose at least one valid spreadsheet sheet.');
 if(names.length>20)throw Error('Choose at most 20 sheets at a time.');
 let requestedCells=0,textChars=0,formulasWithoutValues=0;
 const sheets:PrintSheet[]=names.map(name=>{
  const sheet=workbook.Sheets[name],ref=sheet['!fullref']??sheet['!ref'];
  if(!ref)return {name,firstRow:1,columns:[],rows:[]};
  const {s,e}=x.utils.decode_range(ref);
  const rowCount=e.r-s.r+1,colCount=e.c-s.c+1;
  requestedCells+=rowCount*colCount;
  if(e.r>=maxRows||rowCount<1||colCount<1||colCount>maxColumns||requestedCells>maxCells)throw Error('Use the first 1,200 rows, at most 30 columns per sheet, and at most 30,000 selected cells. Trim unused rows or columns and retry.');
  const columns=Array.from({length:colCount},(_,i)=>x.utils.encode_col(s.c+i));
  const rows=Array.from({length:rowCount},(_,i)=>columns.map(column=>{
   const key=column+(s.r+i+1),cell=sheet[key] as import('xlsx').CellObject|undefined;
   if(cell?.f&&cell.v==null){formulasWithoutValues++;return '[No saved result]';}
   const text=cell&&cell.v!=null?x.utils.format_cell(cell).replace(/\r\n?/g,'\n').replace(/\t/g,'    '):'';
   textChars+=text.length;
   if(text.length>1200)throw Error('Cell '+key+' has more than 1,200 characters. Shorten it before export.');
   if(textChars>maxText)throw Error('The selection contains more than 160,000 text characters. Export fewer sheets or rows.');
   if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text))throw Error('Cell '+key+' contains unsupported control characters.');
   return text;
  }));
  return {name,firstRow:s.r+1,columns,rows};
 });
 return {sheets,formulasWithoutValues};
}

export async function renderSpreadsheetPDF(sheets:PrintSheet[],fontBytes:Uint8Array,signal?:AbortSignal,layout:SpreadsheetPrintLayout={}){
 signal?.throwIfAborted();
 if(!sheets.length)throw Error('Choose at least one sheet.');
 const [short,long]=paperSizes[layout.paper==='letter'?'letter':'a4'];
 const [pw,ph]=layout.orientation==='portrait'?[short,long]:[long,short];
 // Keep the text readable rather than shrinking a wide sheet to one page.
 const bands=Math.min(6,Math.floor((pw-margin*2-numberWidth)/105));
 const doc=await PDFDocument.create();
 doc.registerFontkit(fontkit);
 const font=await doc.embedFont(fontBytes,{subset:true});
 const fonts=[font],covers=[new Set(font.getCharacterSet())];
 const invisible=(c:string)=>/[\r\n\u200c\u200d\ufe0e\ufe0f]/u.test(c);
 const all=sheets.map(s=>[s.name,...s.rows.flat()].join('\n')).join('\n');
 if([...all].some(c=>!invisible(c)&&!covers[0].has(c.codePointAt(0)!))){
  const {resolveEditingFonts}=await import('./text-fonts');
  const fallbacks=await resolveEditingFonts(all,{id:'sans',name:'Document font',bytes:fontBytes});
  for(const f of fallbacks){if(f.id==='sans')continue;signal?.throwIfAborted();const embedded=await doc.embedFont(f.bytes,{subset:f.subset??true});fonts.push(embedded);covers.push(new Set(embedded.getCharacterSet()));}
 }
 const graphemes=new Intl.Segmenter('und',{granularity:'grapheme'});
 function spans(value:string){
  const runs:{text:string;index:number}[]=[];
  for(const {segment} of graphemes.segment(value)){
   const index=covers.findIndex(set=>[...segment].every(c=>invisible(c)||set.has(c.codePointAt(0)!)));
   if(index<0)throw Error('No PDF font supports one or more characters in this sheet.');
   const last=runs.at(-1);
   if(last?.index===index)last.text+=segment;else runs.push({text:segment,index});
  }
  return runs;
 }
 const width=(t:string,size:number)=>spans(t).reduce((sum,r)=>sum+fonts[r.index].widthOfTextAtSize(r.text,size),0);
 function draw(page:PDFPage,t:string,x:number,y:number,size:number,color=ink){
  for(const r of spans(t)){const f=fonts[r.index];page.drawText(r.text,{x,y,size,font:f,color});x+=f.widthOfTextAtSize(r.text,size);}
 }
 function wrap(t:string,max:number){
  const result:string[]=[];
  for(const paragraph of t.split('\n')){
   let line='';
   for(const word of paragraph.split(/(\s+)/)){
    if(width(line+word,body)<=max){line+=word;continue;}
    if(line){result.push(line.trimEnd());line='';}
    if(/^\s+$/.test(word))continue;
    for(const {segment} of graphemes.segment(word)){
     if(line&&width(line+segment,body)>max){result.push(line);line='';}
     line+=segment;
    }
   }
   result.push(line.trimEnd());
  }
  return result;
 }
 for(const sheet of sheets){
  signal?.throwIfAborted();
  const batchCount=Math.max(1,Math.ceil(sheet.columns.length/bands));
  for(let band=0;band<batchCount;band++){
   const cols=sheet.columns.slice(band*bands,(band+1)*bands);
   const cellWidth=(pw-margin*2-numberWidth)/Math.max(1,cols.length);
   const makePage=()=>{
    if(doc.getPageCount()>=maxPages)throw Error('The print layout would exceed 180 PDF pages. Export fewer rows or sheets.');
    const page=doc.addPage([pw,ph]);
    draw(page,sheet.name,margin,ph-margin-5,17);
    draw(page,cols.length?'Columns '+cols[0]+' to '+cols.at(-1)+'   |   Column group '+(band+1)+' of '+batchCount:'This sheet is empty.',margin,ph-margin-23,10,muted);
    draw(page,'Page '+doc.getPageCount(),margin,margin-14,9,muted);
    if(cols.length){
     const top=ph-margin-37;
     page.drawRectangle({x:margin,y:top-22,width:pw-margin*2,height:22,color:heading,borderColor:rule,borderWidth:.65});
     draw(page,'Row',margin+pad,top-14,body);
     cols.forEach((c,i)=>draw(page,c,margin+numberWidth+i*cellWidth+pad,top-14,body));
    }
    return page;
   };
   let page=makePage(),top=ph-margin-59;
   for(const [i,row] of sheet.rows.entries()){
    signal?.throwIfAborted();
    if(i%25===0){await new Promise<void>(resolve=>setTimeout(resolve,0));signal?.throwIfAborted();}
    const cells=row.slice(band*bands,(band+1)*bands).map(t=>wrap(t,cellWidth-2*pad));
    const lines=Math.max(1,...cells.map(c=>c.length));
    let taken=0;
    while(taken<lines){
     const room=Math.floor((top-margin-2*pad)/lineHeight);
     if(room<1){page=makePage();top=ph-margin-59;continue;}
     const n=Math.min(room,lines-taken),height=n*lineHeight+2*pad;
     page.drawRectangle({x:margin,y:top-height,width:pw-margin*2,height,color:i%2?stripe:rgb(1,1,1),borderColor:rule,borderWidth:.55});
     if(!taken)draw(page,String(sheet.firstRow+i),margin+pad,top-pad-body,body,muted);
     cells.forEach((cell,j)=>{
      const x=margin+numberWidth+j*cellWidth;
      page.drawLine({start:{x,y:top},end:{x,y:top-height},thickness:.55,color:rule});
      cell.slice(taken,taken+n).forEach((s,k)=>draw(page,s,x+pad,top-pad-body-k*lineHeight,body));
     });
     top-=height;taken+=n;
    }
   }
  }
 }
 return doc.save();
}
