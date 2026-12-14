import { PDFDocument, type PDFFont, type PDFPage, rgb, StandardFonts } from 'pdf-lib';
import { readConventionalDocx } from './docx-page-setup';

const NS='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
type Run={text:string;bold:boolean;italic:boolean};
type Paragraph={kind:'paragraph';runs:Run[];size:number;align:'left'|'right'|'center';pageBefore:boolean};
type Table={kind:'table';rows:{cells:Paragraph[][];header:boolean}[]};
type Block=Paragraph|Table|{kind:'page'};
const kids=(el:Element|undefined,name?:string)=>Array.from(el?.children??[]).filter(e=>e.namespaceURI===NS&&(!name||e.localName===name));
const attr=(el:Element|undefined,key='val')=>el?.getAttributeNS(NS,key)??undefined;
function one(el:Element|undefined,name:string){
 const list=kids(el,name);
 if(list.length>1)throw Error('The document repeats a layout setting.');
 return list[0];
}
function check(el:Element|undefined,names:string[],what:string){
 if(el&&Array.from(el.children).some(child=>child.namespaceURI!==NS||!names.includes(child.localName)))
  throw Error('This document uses unsupported '+what+'. Make a simple Word copy, or export from Word for the original layout.');
}
function on(el:Element|undefined){
 if(!el)return false;
 const val=attr(el);
 if(!val||['1','true','on'].includes(val))return true;
 if(['0','false','off'].includes(val))return false;
 throw Error('A Word formatting setting is invalid.');
}
function dimensions(sect:Element|undefined,paper:string){
 check(sect,['pgSz','pgMar','cols','docGrid','type'],'section features, such as headers or footers');
 const cols=one(sect,'cols');
 if(kids(cols,'col').length||Number(attr(cols,'num')??1)!==1)throw Error('Only single-column documents are supported.');
 const pg=one(sect,'pgSz'),mar=one(sect,'pgMar');
 function measure(el:Element|undefined,key:string,fallback:number,min:number,max:number){
  const v=attr(el,key);
  if(v===undefined)return fallback;
  if(!/^\d{1,6}$/.test(v)||Number(v)/20<min||Number(v)/20>max)throw Error('Word page size or margins are outside the supported range.');
  return Number(v)/20;
 }
 let w=measure(pg,'w',612,360,1224),h=measure(pg,'h',792,360,1224);
 if(paper!=='Follow document'&&paper!=='A4'&&paper!=='US Letter')throw Error('Choose a supported paper size.');
 if(paper!=='Follow document'){
  const size=paper==='A4'?[595.28,841.89]:[612,792];
  [w,h]=w>h?size.slice().reverse():size;
 }
 if(measure(mar,'gutter',0,0,0)!==0)throw Error('Binding gutters are not supported.');
 const top=measure(mar,'top',54,0,144),bottom=measure(mar,'bottom',54,0,144);
 const left=measure(mar,'left',54,0,144),right=measure(mar,'right',54,0,144);
 if(w-left-right<220||h-top-bottom<180)throw Error('Margins leave too little room to lay out a PDF.');
 return {w,h,top:Math.max(18,top),bottom:Math.max(18,bottom),left:Math.max(18,left),right:Math.max(18,right)};
}
const headings:Record<string,number>={Title:23,Heading1:19,Heading2:16,Heading3:14};
const heading=(style:string)=>Object.hasOwn(headings,style)?headings[style]:undefined;
const empty=()=>({kind:'paragraph',runs:[],size:11,align:'left',pageBefore:false} as Paragraph);

export async function renderStructuredDocx(input:Uint8Array,paper='Follow document',signal?:AbortSignal){
 signal?.throwIfAborted();
 const {zip,body,readPart}=await readConventionalDocx(input);
 signal?.throwIfAborted();
 let work=0;
 function pause(){
  if(!signal)return;
  if(++work%24===0)return new Promise<void>(resolve=>setTimeout(resolve,0));
  signal.throwIfAborted();
 }
 if(zip.file('word/_rels/document.xml.rels')){
  const rels=await readPart('word/_rels/document.xml.rels');
  for(const rel of Array.from(rels.children)){
   const type=rel.getAttribute('Type')??'',target=rel.getAttribute('Target');
   if(rel.getAttribute('TargetMode')==='External')throw Error('External links and linked templates are not followed; remove them from a local review copy.');
   if(type.endsWith('/styles')&&!['styles.xml','/word/styles.xml'].includes(target??''))throw Error('Custom paths for Word styles are not supported.');
  }
 }
 if(zip.file('word/styles.xml')){
  const styles=await readPart('word/styles.xml');
  const invisibles=['vanish','webHidden','specVanish','rPrChange'];
  if(invisibles.some(name=>styles.getElementsByTagNameNS(NS,name).length))throw Error('Documents with hidden or revised styles are not supported.');
 }
 if(zip.file(/(?:^|\/)(?:vbaProject\.bin|activeX\/|embeddings\/)/i).length)throw Error('Documents with embedded objects or macros are not supported.');
 check(body,['p','tbl','sectPr'],'document content');
 const pageGeometry=dimensions(one(body,'sectPr'),paper);
 const blocks:Block[]=[];
 let chars=0,runCount=0,rowCount=0;
 function paragraph(el:Element,inTable=false):Block[]{
  check(el,['pPr','r','bookmarkStart','bookmarkEnd'],'paragraph content, such as links, fields, or revisions');
  const pPr=one(el,'pPr');
  check(pPr,['pStyle','jc','pageBreakBefore','keepNext','keepLines','spacing','widowControl','contextualSpacing'],'paragraph layout, such as lists, indentation, or section changes');
  const style=attr(one(pPr,'pStyle'))??'Normal';
  if(!['Normal','BodyText','TableNormal','NoSpacing'].includes(style)&&!heading(style))throw Error('Use Normal or built-in Title and Heading 1–3 styles in this simple printout.');
  const jc=attr(one(pPr,'jc'))??'left';
  if(!['left','right','center','start','end'].includes(jc))throw Error('Only left, center and right paragraph alignment is supported.');
  const align=jc==='start'?'left':jc==='end'?'right':jc as Paragraph['align'];
  const pageBefore=on(one(pPr,'pageBreakBefore'));
  if(inTable&&pageBefore)throw Error('Page breaks inside table cells are not supported.');
  const result:Block[]=[];
  let p:Paragraph={kind:'paragraph',runs:[],size:heading(style)??11,align,pageBefore};
  for(const r of kids(el,'r')){
   if(++runCount>6000)throw Error('Choose a document with no more than 6,000 text runs.');
   check(r,['rPr','t','br','cr','lastRenderedPageBreak'],'run content, such as links, pictures, equations, fields, or tabs');
   const formatting=one(r,'rPr');
   check(formatting,['b','bCs','i','iCs','rFonts','color','sz','szCs','lang','noProof'],'text formatting, such as hidden text, superscripts, or tracked changes');
   const bold=one(formatting,'b')?on(one(formatting,'b')):!!heading(style);
   const italic=on(one(formatting,'i'));
   for(const node of kids(r)){
    if(node.localName==='rPr'||node.localName==='lastRenderedPageBreak')continue;
    const b=node.localName==='br'?attr(node,'type'):undefined;
    if(node.localName==='br'&&b==='page'){
     if(inTable)throw Error('Page breaks inside table cells are not supported.');
     if(p.runs.length||p.pageBefore)result.push(p);
     result.push({kind:'page'});p={...p,runs:[],pageBefore:false};
     continue;
    }
    if(b&&b!=='textWrapping')throw Error('Only line breaks and page breaks are supported.');
    if(node.children.length)throw Error('A text run contains unsupported markup.');
    const value=(node.localName==='t'?node.textContent??'':'\n').replaceAll('\u00a0',' ');
    chars+=value.length;
    if(chars>80000)throw Error('Choose a document with at most 80,000 text characters.');
    p.runs.push({text:value,bold,italic});
   }
  }
  if(p.runs.length||p.pageBefore||!result.length)result.push(p);
  return result;
 }
 for(const el of kids(body)){
  const turn=pause();if(turn){await turn;signal?.throwIfAborted();}
  if(blocks.length>600)throw Error('Choose a document with at most 600 content blocks.');
  if(el.localName==='p')blocks.push(...paragraph(el));
  if(el.localName!=='tbl')continue;
  check(el,['tblPr','tblGrid','tr'],'table content');
  const props=one(el,'tblPr');
  check(props,['tblStyle','tblW','tblLayout','tblBorders','tblLook','tblCellMar','jc','tblInd'],'floating, nested or custom tables');
  const rows=kids(el,'tr'),cols=kids(one(el,'tblGrid'),'gridCol').length;
  if(!rows.length||cols<1||cols>6||rows.length+rowCount>240)throw Error('Use unmerged tables with 1–6 columns and at most 240 rows total.');
  rowCount+=rows.length;
  const grid:Table={kind:'table',rows:[]};
  for(const row of rows){
   const turn=pause();if(turn){await turn;signal?.throwIfAborted();}
   check(row,['trPr','tc'],'table row contents');
   const props=one(row,'trPr');
   check(props,['tblHeader','cantSplit','trHeight'],'table row layout, such as skipped columns');
   const cells=kids(row,'tc');
   if(cells.length!==cols)throw Error('Uneven or merged table rows are not supported.');
   grid.rows.push({header:on(one(props,'tblHeader')),cells:cells.map(cell=>{
    check(cell,['tcPr','p'],'table cells, such as nested tables');
    check(one(cell,'tcPr'),['tcW','shd','tcBorders','tcMar','vAlign'],'table cell layout, such as merged cells');
    return kids(cell,'p').flatMap(p=>paragraph(p,true) as Paragraph[]);
   })});
  }
  blocks.push(grid);
 }
 if(blocks.length>600)throw Error('Choose a document with at most 600 content blocks.');
 if(!blocks.some(b=>b.kind==='paragraph'?b.runs.some(r=>r.text.trim()):b.kind==='table'&&b.rows.some(r=>r.cells.some(c=>c.some(p=>p.runs.some(r=>r.text.trim()))))))throw Error('No supported document text was found.');
 const pdf=await PDFDocument.create();
 pdf.setTitle('Structured Word printout');pdf.setCreator('PDF Studio');pdf.setProducer('PDF Studio');
 const fonts=await Promise.all([StandardFonts.Helvetica,StandardFonts.HelveticaBold,StandardFonts.HelveticaOblique,StandardFonts.HelveticaBoldOblique].map(name=>pdf.embedFont(name)));
 type Piece={text:string;w:number;font:PDFFont};
 type Line={pieces:Piece[];w:number};
 const metricCache=new Map<string,number>();
 function wrap(p:Paragraph,width:number):Line[]{
  const lines:Line[]=[];let line:Line={pieces:[],w:0};
  const end=()=>{lines.push(line);line={pieces:[],w:0};};
  const metric=(s:string,idx:number)=>{
   const key=p.size+'|'+idx+'|'+s;
   let w=metricCache.get(key);
   if(w===undefined){
    try{w=fonts[idx].widthOfTextAtSize(s,p.size);}catch{throw Error('The text includes characters outside the supported Western European font. Use Word’s own PDF export for other writing systems.');}
    if(metricCache.size<5000)metricCache.set(key,w);
   }
   return w;
  };
  function piece(s:string,i:number,w:number){line.pieces.push({text:s,w,font:fonts[i]});line.w+=w;}
  for(const r of p.runs){
   const idx=Number(r.bold)+2*Number(r.italic);
   for(const token of r.text.match(/\n|[^\S\n]+|\S+/gu)??[]){
    if(token==='\n'){end();continue;}
    const whitespace=/^\s/u.test(token),s=whitespace?' ':token;
    if(whitespace&&!line.pieces.length)continue;
    const w=metric(s,idx);
    if(line.w+w>width&&line.pieces.length)end();
    if(whitespace&&!line.pieces.length)continue;
    if(w<=width){piece(s,idx,w);continue;}
    for(const char of s){
     const cw=metric(char,idx);if(line.w+cw>width)end();piece(char,idx,cw);
    }
   }
  }
  end();
  return lines;
 }
 const {w,h,top,bottom,left,right}=pageGeometry;
 const width=w-left-right;
 let page:PDFPage|undefined,y=0;
 function newPage(){
  if(pdf.getPageCount()>=60)throw Error('This printout would exceed 60 pages. Split the DOCX first.');
  page=pdf.addPage([w,h]);y=h-top;
 }
 function lineDraw(l:Line,p:Paragraph,x:number,y:number,width:number,hdr=false){
  x+=p.align==='center'?(width-l.w)/2:p.align==='right'?width-l.w:0;
  for(const piece of l.pieces){
   page!.drawText(piece.text,{x,y:y-p.size,font:piece.font,size:p.size,color:hdr?rgb(.07,.16,.27):rgb(.1,.13,.19)});
   x+=piece.w;
  }
 }
 for(const block of blocks){
  const turn=pause();if(turn){await turn;signal?.throwIfAborted();}
  if(block.kind==='page'){if(!page)newPage();newPage();continue;}
  if(!page)newPage();
  if(block.kind==='paragraph'){
   if(block.pageBefore&&y<h-top)newPage();
   const lineHeight=block.size*1.28;
   for(const l of wrap(block,width)){
    if(y-lineHeight<bottom)newPage();
    lineDraw(l,block,left,y,width);y-=lineHeight;
   }
   y-=block.size>11?8:5;continue;
  }
  const colW=width/block.rows[0].cells.length,padding=5,inner=colW-padding*2;
  for(const row of block.rows){
   const turn=pause();if(turn){await turn;signal?.throwIfAborted();}
   const cells=row.cells.map(ps=>(ps.length?ps:[empty()]).flatMap(p=>wrap(p,inner).map(line=>({p,line}))));
   const rowHeight=Math.max(...cells.map(cell=>cell.reduce((total,{p})=>total+p.size*1.26,0)))+padding*2;
   if(rowHeight>h-top-bottom)throw Error('A table row is too tall to fit on one page.');
   if(y-rowHeight<bottom)newPage();
   for(const [i,lines] of cells.entries()){
    const x=left+i*colW;
    page!.drawRectangle({x,y:y-rowHeight,width:colW,height:rowHeight,color:row.header?rgb(.87,.92,.97):rgb(1,1,1),borderColor:rgb(.55,.62,.71),borderWidth:.55});
    let ty=y-padding;
    for(const {p,line} of lines){lineDraw(line,p,x+padding,ty,inner,row.header);ty-=p.size*1.26;}
   }
   y-=rowHeight;
  }
  y-=10;
 }
 signal?.throwIfAborted();
 const output=await pdf.save();
 signal?.throwIfAborted();
 return {pdf:output,pages:pdf.getPageCount(),tables:blocks.filter(b=>b.kind==='table').length};
}
