import JSZip from 'jszip';
import {PDFDocument,StandardFonts,rgb} from 'pdf-lib';
import {readConventionalDocx} from './docx-page-setup.ts';
import {readOfficeB35OpenDocument,readOfficeB35Handout} from './office-local-inspections.ts';

const od='urn:oasis:names:tc:opendocument:xmlns:office:1.0';
const textNs='urn:oasis:names:tc:opendocument:xmlns:text:1.0';
const w='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const children=(node:Element,ns:string,tag:string)=>Array.from(node.children).filter(e=>e.namespaceURI===ns&&e.localName===tag);
function one(node:Element,ns:string,tag:string){
 const result=children(node,ns,tag);
 if(result.length>1)throw Error('The document repeats a required structural element.');
 return result[0] as Element|undefined;
}
const escaped=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]??c));
const xmlText=(s:string)=>!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ud800-\udfff\ufffe\uffff]/u.test(s);
const compact=(s:string)=>s.replace(/[\t\n\r ]+/g,' ').trim();

export async function odtTextToPdf(input:Uint8Array,paper:string,orientation:string,margin:number,listMode:string){
 if(!['A4','Letter'].includes(paper)||!['Portrait','Landscape'].includes(orientation)||
 !Number.isInteger(margin)||margin<24||margin>96||!['Bullets','Numbers'].includes(listMode))
  throw Error('Choose A4 or Letter, a valid orientation, margins from 24 to 96 points and a list style.');
 const root=await readOfficeB35OpenDocument(input);
 const body=one(root,od,'body'),story=body&&one(body,od,'text');
 if(!story)throw Error('No OpenDocument text body was found.');
 const blocks:{text:string;level:number;indent:number}[]=[];
 let count=0;
 function inline(node:Element,depth=0):string{
  if(depth>12)throw Error('The text markup is nested too deeply.');
  let result='';
  for(const child of Array.from(node.childNodes)){
   if(child.nodeType===3||child.nodeType===4){result+=child.nodeValue??'';continue;}
   if(child.nodeType===8)continue;
   if(child.nodeType!==1)throw Error('Unsupported inline ODT content.');
   const el=child as Element;
   if(el.namespaceURI!==textNs)throw Error('Pictures and embedded content cannot be converted.');
   if(el.localName==='span')result+=inline(el,depth+1);
   else if(['s','tab','line-break'].includes(el.localName)&&!el.childNodes.length)result+=' ';
   else if(!['bookmark','bookmark-start','bookmark-end'].includes(el.localName)||el.childNodes.length)throw Error('Links, fields and non-text ODT content are not supported.');
  }
  return result;
 }
 function block(el:Element,indent=0,prefix=''){
  if(el.namespaceURI!==textNs||!['p','h'].includes(el.localName))throw Error('Use a simple ODT with only paragraphs, headings and lists.');
  const value=compact(inline(el));
  const level=el.localName==='p'?0:Number(el.getAttributeNS(textNs,'outline-level')||'1');
  if(!Number.isInteger(level)||level<0||level>6||(!level&&el.localName==='h'))throw Error('Use heading levels 1 through 6.');
  count+=value.length;
  if(count>50000||blocks.length>=500)throw Error('Use up to 500 paragraphs and 50,000 characters.');
  blocks.push({text:prefix+value,level,indent});
 }
 function list(node:Element,depth:number){
  if(depth>=3)throw Error('List nesting is limited to three levels.');
  const items=Array.from(node.children);
  if(!items.length||items.some(el=>el.namespaceURI!==textNs||el.localName!=='list-item'||el.hasAttributeNS(textNs,'start-value'))||
   node.hasAttributeNS(textNs,'continue-list')||node.hasAttributeNS(textNs,'continue-numbering'))
   throw Error('Restarted/continued lists and list headings are not supported.');
  for(const [i,item] of items.entries()){
   let started=false;
   for(const el of Array.from(item.children)){
    if(el.namespaceURI===textNs&&el.localName==='list'&&started)list(el,depth+1);
    else{
     block(el,depth+1,started?'':listMode==='Numbers'?(i+1)+'. ':'• ');
     started=true;
    }
   }
   if(!started)throw Error('A list item is missing a paragraph.');
  }
 }
 for(const el of Array.from(story.children)){
  if(el.namespaceURI===textNs&&['sequence-decls','variable-decls','user-field-decls'].includes(el.localName)){
   const childName=el.localName.slice(0,-1);
   if(Array.from(el.children).some(child=>child.namespaceURI!==textNs||child.localName!==childName||child.children.length||child.textContent?.trim()))
    throw Error('Nonstandard ODT field declarations are not supported.');
   continue; // Writer metadata only. Field uses in document text are still rejected.
  }
  if(el.namespaceURI===textNs&&el.localName==='list')list(el,0);else block(el);
 }
 if(!blocks.some(b=>b.text.trim()))throw Error('No selectable text was found.');
 const pdf=await PDFDocument.create();
 const normal=await pdf.embedFont(StandardFonts.Helvetica),bold=await pdf.embedFont(StandardFonts.HelveticaBold);
 const dims:[number,number]=paper==='A4'?[595.27559,841.88976]:[612,792];
 if(orientation==='Landscape')dims.reverse();
 const [width,height]=dims;
 let page=pdf.addPage(dims),y=height-margin;
 for(const {text,level,indent} of blocks){
  const font=level?bold:normal,size=level===1?21:level?15:11,lead=size*1.32,available=width-2*margin-18*indent-4;
  const lines:string[]=[];
  let line='';
  const measure=(v:string)=>{
   try{return font.widthOfTextAtSize(v,size);}
   catch{throw Error('This PDF font supports Western European text only. Use Writer’s PDF export for other writing systems.');}
  };
  for(const word of text.split(' ')){
   const combined=line?line+' '+word:word;
   if(measure(combined)<=available){line=combined;continue;}
   if(line){lines.push(line);line='';}
   for(const ch of word){
    if(measure(line+ch)>available){lines.push(line);line=ch;}else line+=ch;
   }
  }
  lines.push(line);
  for(const row of lines){
   if(y-lead<margin){
    if(pdf.getPageCount()>=100)throw Error('The text needs more than 100 PDF pages.');
    page=pdf.addPage(dims);y=height-margin;
   }
   if(row)page.drawText(row,{x:margin+18*indent,y:y-size,font,size,color:rgb(.1,.12,.16)});
   y-=lead;
  }
  y-=level?8:5;
 }
 return {bytes:new Uint8Array(await pdf.save()),summary:pdf.getPageCount()+' selectable PDF pages · '+blocks.length+' text blocks · '+paper+' '+orientation+'. Original layout and styles are not copied.'};
}

export async function docxChaptersToEpub(input:Uint8Array,titleValue:string,languageValue:string){
 const title=titleValue.trim(),lang=languageValue.trim();
 if(!title||title.length>120||!xmlText(title)||/[\t\r\n]/.test(title)||!/^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8}){0,3}$/.test(lang))
  throw Error('Enter a book title of up to 120 characters and a language such as en or te-IN.');
 const {zip,body,readPart}=await readConventionalDocx(input);
 if(zip.file(/(?:^|\/)(?:vbaProject\.bin|activeX\/|embeddings\/)/i).length)throw Error('Macros and embedded objects cannot be exported.');
 if(zip.file('word/_rels/document.xml.rels')){
  const rel=await readPart('word/_rels/document.xml.rels');
  if(Array.from(rel.children).some(e=>(e.getAttribute('TargetMode')??'Internal')!=='Internal'||
   (e.getAttribute('Type')??'').endsWith('/styles')&&!['styles.xml','/word/styles.xml'].includes(e.getAttribute('Target')??'')))
    throw Error('External relationships and nonstandard style paths are not supported.');
 }
 if(zip.file('word/styles.xml')){
  const styles=await readPart('word/styles.xml');
  if(['vanish','webHidden','specVanish','rPrChange'].some(k=>styles.getElementsByTagNameNS(w,k).length))throw Error('Hidden or revised Word styles are not supported.');
 }
 function only(node:Element|undefined,allow:string[]){
  if(node&&Array.from(node.children).some(e=>e.namespaceURI!==w||!allow.includes(e.localName)))
   throw Error('Use a simple Word copy without links, lists, images, fields, tables or revisions.');
 }
 function flag(prop:Element|undefined,name:string){
  const e=prop&&one(prop,w,name);
  if(!e)return false;
  const value=e.getAttributeNS(w,'val')||'1';
  if(['1','on','true'].includes(value))return true;
  if(['0','off','false'].includes(value))return false;
  throw Error('The Word document has an invalid formatting flag.');
 }
 only(body,['p','sectPr']);
 if(body.children.length>601)throw Error('Use up to 600 Word paragraphs.');
 only(one(body,w,'sectPr'),['type','pgSz','pgMar','cols','docGrid','pgNumType']);
 let chars=0,runs=0;
 type Chapter={title:string;blocks:string[]};
 const chapters:Chapter[]=[];
 let current:Chapter|undefined;
 for(const paragraph of children(body,w,'p')){
  only(paragraph,['pPr','r','bookmarkStart','bookmarkEnd']);
  const props=one(paragraph,w,'pPr');
  only(props,['pStyle','jc','keepNext','keepLines','spacing','widowControl','contextualSpacing','pageBreakBefore','outlineLvl','ind','rPr']);
  only(props&&one(props,w,'rPr'),['b','bCs','i','iCs','rFonts','color','sz','szCs','lang','noProof','u','strike']);
  const style=(props&&one(props,w,'pStyle')?.getAttributeNS(w,'val'))||'Normal';
  if(!['Normal','BodyText','NoSpacing','Heading1','Heading2'].includes(style))throw Error('Use built-in Heading 1, Heading 2 and normal body paragraphs.');
  const rendered=children(paragraph,w,'r').map(run=>{
   if(++runs>6000)throw Error('Use up to 6,000 Word text runs.');
   only(run,['rPr','t','br','cr','tab','lastRenderedPageBreak']);
   const formatting=one(run,w,'rPr');
   only(formatting,['b','bCs','i','iCs','rFonts','color','sz','szCs','lang','noProof','u','strike']);
   let raw='';
   for(const piece of Array.from(run.children)){
    if(piece.localName==='t'){
     if(piece.children.length)throw Error('Nested text content is not supported.');
     raw+=piece.textContent??'';
    }else if(piece.localName==='br'||piece.localName==='cr'||piece.localName==='tab')raw+=' ';
   }
   chars+=raw.length;
   if(!xmlText(raw)||chars>85000)throw Error('Use valid XML text and no more than 85,000 characters.');
   let html=escaped(raw);
   if(html.trim()){
    if(flag(formatting,'i')||flag(formatting,'iCs'))html='<em>'+html+'</em>';
    if(flag(formatting,'b')||flag(formatting,'bCs'))html='<strong>'+html+'</strong>';
   }
   return {raw,html};
  });
  const plain=compact(rendered.map(r=>r.raw).join(''));
  if(!plain)continue;
  const html=rendered.map(r=>r.html).join('');
  if(style==='Heading1'){
   if(chapters.length>=30||plain.length>200)throw Error('Use up to 30 chapters, with headings up to 200 characters.');
   current={title:plain,blocks:['<h1>'+html+'</h1>']};chapters.push(current);
  }else{
   if(!current)throw Error('Start the body with a built-in Heading 1 before any text.');
   const tag=style==='Heading2'?'h2':'p';
   current.blocks.push('<'+tag+'>'+html+'</'+tag+'>');
  }
 }
 if(!chapters.length)throw Error('At least one Heading 1 chapter is required.');
 const book=new JSZip(),getPath=(i:number)=>'chapter-'+(i+1)+'.xhtml';
 const date=new Date('2026-01-01T00:00:00.000Z');
 const put=(path:string,s:string,compression:'STORE'|'DEFLATE'='DEFLATE')=>book.file(path,s,{compression,date,createFolders:false});
 const xhtml=(sectionTitle:string,markup:string)=>'<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="'+lang+'" xml:lang="'+lang+'"><head><title>'+escaped(sectionTitle)+'</title></head><body>'+markup+'</body></html>';
 put('mimetype','application/epub+zip','STORE');
 put('META-INF/container.xml','<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="EPUB/book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');
 const id='urn:uuid:'+crypto.randomUUID(),changed=new Date().toISOString().replace(/\.\d+Z$/,'Z');
 put('EPUB/book.opf','<?xml version="1.0" encoding="UTF-8"?><package xmlns="http://www.idpf.org/2007/opf" unique-identifier="bookid" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="bookid">'+id+'</dc:identifier><dc:title>'+escaped(title)+'</dc:title><dc:language>'+lang+'</dc:language><meta property="dcterms:modified">'+changed+'</meta></metadata><manifest><item id="toc" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>'+chapters.map((_,i)=>'<item id="c'+i+'" href="'+getPath(i)+'" media-type="application/xhtml+xml"/>').join('')+'</manifest><spine>'+chapters.map((_,i)=>'<itemref idref="c'+i+'"/>').join('')+'</spine></package>');
 put('EPUB/nav.xhtml',xhtml(title,'<nav epub:type="toc"><h1>'+escaped(title)+'</h1><ol>'+chapters.map((chapter,i)=>'<li><a href="'+getPath(i)+'">'+escaped(chapter.title)+'</a></li>').join('')+'</ol></nav>'));
 chapters.forEach((chapter,i)=>put('EPUB/'+getPath(i),xhtml(chapter.title,chapter.blocks.join(''))));
 return {bytes:new Uint8Array(await book.generateAsync({type:'uint8array'})),summary:chapters.length+' EPUB chapters with a table of contents. Word pages, fonts and decorations are not copied.'};
}

export async function powerpointToWordHandout(input:Uint8Array,mode:string){
 if(!['Audience handout','Include speaker notes'].includes(mode))throw Error('Choose whether to include private speaker notes.');
 const includeNotes=mode==='Include speaker notes';
 const slides=await readOfficeB35Handout(input,includeNotes);
 const {Document,Packer,Paragraph,HeadingLevel}=await import('docx');
 const paras:InstanceType<typeof Paragraph>[]=[];
 for(const slide of slides){
  const title=slide.titles.join(' / ');
  paras.push(new Paragraph({text:'Slide '+slide.number+(title?': '+title:''),heading:HeadingLevel.HEADING_1}));
  for(const text of slide.body)paras.push(new Paragraph(text));
  if(slide.notes.length){
   paras.push(new Paragraph({text:'Speaker notes',heading:HeadingLevel.HEADING_2}));
   for(const text of slide.notes)paras.push(new Paragraph(text));
  }
 }
 const doc=new Document({title:'PowerPoint text handout',sections:[{children:paras}]});
 return {bytes:new Uint8Array(await Packer.toArrayBuffer(doc)),summary:slides.length+' visible slides in editable Word text. '+(includeNotes?'Includes matched speaker notes; review before sharing.':'Speaker notes omitted.')+' Artwork, slide design and hidden slides are not exported.'};
}
