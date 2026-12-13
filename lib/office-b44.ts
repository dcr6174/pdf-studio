import JSZip from 'jszip';
import {readConventionalDocx} from './docx-page-setup.ts';
import {readOfficeB35Handout,readOfficeB44LiteralWorkbook} from './office-local-inspections.ts';

const ns={
 office:'urn:oasis:names:tc:opendocument:xmlns:office:1.0',text:'urn:oasis:names:tc:opendocument:xmlns:text:1.0',
 style:'urn:oasis:names:tc:opendocument:xmlns:style:1.0',table:'urn:oasis:names:tc:opendocument:xmlns:table:1.0',
 draw:'urn:oasis:names:tc:opendocument:xmlns:drawing:1.0',presentation:'urn:oasis:names:tc:opendocument:xmlns:presentation:1.0',
 fo:'urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0',svg:'urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0',
 manifest:'urn:oasis:names:tc:opendocument:xmlns:manifest:1.0',
};
const w='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const child=(el:Element|undefined,tag:string)=>el?Array.from(el.children).filter(e=>e.namespaceURI===w&&e.localName===tag):[];
function one(el:Element|undefined,tag:string){
 const found=child(el,tag);if(found.length>1)throw Error('Repeated Word '+tag+' is not supported.');return found[0] as Element|undefined;
}
const attr=(el:Element|undefined,key='val')=>el?.getAttributeNS(w,key)??'';
const declaration='<?xml version="1.0" encoding="UTF-8"?>';
const scope=Object.entries(ns).map(([prefix,url])=>'xmlns:'+prefix+'="'+url+'"').join(' ');
function esc(str:string){
 if(/[\x00-\x08\x0b\x0c\x0e-\x1f\ud800-\udfff\ufffe\uffff]/u.test(str))throw Error('Text contains characters that cannot be represented in OpenDocument XML.');
 return str.replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[ch]??ch));
}
const inline=(s:string)=>esc(s).replace(/\r\n?|\n|\t| +/g,ch=>ch==='\t'?'<text:tab/>':ch[0]==='\n'||ch[0]==='\r'?'<text:line-break/>':'<text:s text:c="'+ch.length+'"/>');
export const b44Mime=(kind:'text'|'spreadsheet'|'presentation')=>'application/vnd.oasis.opendocument.'+kind;
async function pack(kind:'text'|'spreadsheet'|'presentation',content:string,automatic='',styles=''){
 const mime=b44Mime(kind),zip=new JSZip();
 const put=(name:string,v:string)=>zip.file(name,v,{date:new Date('2000-01-01T00:00:00Z'),createFolders:false});
 put('mimetype',mime);
 put('content.xml',declaration+'<office:document-content '+scope+' office:version="1.3"><office:automatic-styles>'+automatic+'</office:automatic-styles><office:body><office:'+kind+'>'+content+'</office:'+kind+'></office:body></office:document-content>');
 if(styles)put('styles.xml',declaration+'<office:document-styles '+scope+' office:version="1.3">'+styles+'</office:document-styles>');
 put('META-INF/manifest.xml',declaration+'<manifest:manifest xmlns:manifest="'+ns.manifest+'" manifest:version="1.3"><manifest:file-entry manifest:full-path="/" manifest:media-type="'+mime+'" manifest:version="1.3"/><manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>'+(styles?'<manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>':'')+'</manifest:manifest>');
 return (await zip.generateAsync({type:'uint8array',compression:'STORE',streamFiles:false})).slice();
}

const numberToken=/^(?:0|[1-9][0-9]{0,7})$/;
function wordInline(para:Element){
 let value='';
 const markers=new Set(['bookmarkStart','bookmarkEnd','proofErr','commentRangeStart','commentRangeEnd']);
 function consume(node:Element,insideLink=false){
  if(node.namespaceURI!==w)throw Error('Alternate or non-Word paragraph content is not supported.');
  if(node.localName==='pPr'||markers.has(node.localName))return;
  if(node.localName==='hyperlink'&&!insideLink){for(const e of Array.from(node.children))consume(e,true);return;}
  if(node.localName!=='r')throw Error('Only ordinary Word text runs are supported. Remove fields, tracked changes or embedded content.');
  const rp=one(node,'rPr');
  if((rp&&hidden(rp))||child(rp,'rPrChange').length)
   throw Error('Remove directly hidden text or tracked formatting before exporting.');
  for(const e of Array.from(node.children)){
   if(e.namespaceURI!==w)throw Error('Unsupported Word run markup.');
   if(['rPr','commentReference','lastRenderedPageBreak'].includes(e.localName))continue;
   if(e.localName==='t'&&!e.children.length)value+=e.textContent??'';
   else if(e.localName==='tab')value+='\t';
   else if(e.localName==='cr'||(e.localName==='br'&&['','textWrapping'].includes(attr(e,'type'))))value+='\n';
   else throw Error('Remove fields, explicit page breaks, drawings or other complex Word runs before exporting.');
  }
 }
 for(const el of Array.from(para.children))consume(el);
 return value;
}

const officeRels='http://schemas.openxmlformats.org/package/2006/relationships';
const styleLink='http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles';
const hidden=(node:Element)=>['vanish','webHidden','specVanish'].some(tag=>
 (node.namespaceURI===w&&node.localName===tag&&!['0','false','off'].includes(attr(node)))||
 Array.from(node.getElementsByTagNameNS(w,tag)).some(n=>!['0','false','off'].includes(attr(n))));
async function guardInheritedWordVisibility({zip,body,readPart}:Awaited<ReturnType<typeof readConventionalDocx>>){
 const relsPath='word/_rels/document.xml.rels';
 if(zip.file(relsPath)){
  const links=await readPart(relsPath);
  if(links.namespaceURI!==officeRels||links.localName!=='Relationships')throw Error('Invalid Word relationships.');
  const styles=Array.from(links.children).filter(n=>n.namespaceURI===officeRels&&n.localName==='Relationship'&&n.getAttribute('Type')===styleLink);
  if(styles.length>1||styles.some(n=>!['styles.xml','/word/styles.xml'].includes(n.getAttribute('Target')??'')||!['','Internal'].includes(n.getAttribute('TargetMode')??'')))
   throw Error('Nonstandard Word style links cannot be checked for hidden text.');
  if(styles.length&&!zip.file('word/styles.xml'))throw Error('The linked Word style file is missing.');
 }
 if(!zip.file('word/styles.xml'))return;
 const document=await readPart('word/styles.xml');
 if(document.namespaceURI!==w||document.localName!=='styles')throw Error('Invalid Word style definitions.');
 const defaults=child(document,'docDefaults');
 if(defaults.length>1||defaults.some(hidden))throw Error('Remove hidden text settings in the Word document defaults.');
 const map=new Map<string,Element>(),used=new Set<string>();
 for(const style of child(document,'style')){
  const id=attr(style,'styleId');
  if(!id||map.has(id)||map.size>=1200)throw Error('Unsupported or repeated Word style IDs.');
  map.set(id,style);
  if(['1','true','on'].includes(attr(style,'default'))&&['paragraph','character'].includes(attr(style,'type')))used.add(id);
 }
 for(const type of ['pStyle','rStyle'])for(const marker of Array.from(body.getElementsByTagNameNS(w,type))){
  const id=attr(marker);if(id)used.add(id);
 }
 const completed=new Set<string>();
 for(const initial of used){
  const group=new Set<string>();
  let id=initial;
  while(id&&!completed.has(id)){
   if(group.size>=50||group.has(id))throw Error('A Word style inheritance chain is invalid or too deep.');
   const style=map.get(id);
   if(!style)break;
   group.add(id);
   if(hidden(style))throw Error('Remove inherited hidden text in an applied Word style before exporting.');
   id=attr(one(style,'basedOn'));
  }
  for(const name of group)completed.add(name);
 }
}

export async function wordToEditableOdt(input:Uint8Array){
 if(input.length>8*1024*1024)throw Error('Choose a Word document up to 8 MiB.');
 const source=await readConventionalDocx(input),{body,readPart}=source;
 await guardInheritedWordVisibility(source);
 const paras=child(body,'p');
 if(!paras.length||paras.length>500||Array.from(body.children).some(e=>e.namespaceURI!==w||!['p','sectPr'].includes(e.localName)))
  throw Error('Use a simple Word body with up to 500 directly stored paragraphs; tables and other blocks are not supported.');
 const content:string[]=[],styles:string[]=[];
 const closed=new Set<string>();
 let current='',total=0,headings=0,items=0;
 let numbering:Element|undefined;
 for(const p of paras){
  const properties=one(p,'pPr');
  if(one(properties,'pPrChange'))throw Error('Accept tracked paragraph changes before exporting.');
  const text=wordInline(p);total+=text.length;
  if(total>65000)throw Error('Use up to 65,000 Word text characters.');
  const listed=one(properties,'numPr'),id=attr(one(listed,'numId'));
  if(listed&&id!=='0'){
   if(!numberToken.test(id)||attr(one(listed,'ilvl'))!=='0')throw Error('Use explicit, flat list items; nested or inherited lists are not supported.');
   if(current!==id){
    if(current){content.push('</text:list>');closed.add(current);}
    if(closed.has(id))throw Error('Noncontiguous use of the same list is not supported.');
    current=id;
    numbering??=await readPart('word/numbering.xml');
    if(numbering.namespaceURI!==w||numbering.localName!=='numbering')throw Error('Invalid Word numbering definitions.');
    const actual=child(numbering,'num').filter(x=>attr(x,'numId')===id);
    if(actual.length!==1||child(actual[0],'lvlOverride').length)throw Error('List overrides and restarts are not supported.');
    const definition=child(numbering,'abstractNum').filter(x=>attr(x,'abstractNumId')===attr(one(actual[0],'abstractNumId')));
    const level=definition.length===1?child(definition[0],'lvl').find(x=>attr(x,'ilvl')==='0'):undefined;
    const f=attr(one(level,'numFmt')),start=attr(one(level,'start')),label=attr(one(level,'lvlText'));
    if(!['bullet','decimal'].includes(f)||(f==='decimal'&&(start!=='1'||!['%1.','%1)'].includes(label))))
     throw Error('Only bullet or decimal lists starting at one are supported.');
    const style='List'+(styles.length+1);
    styles.push('<text:list-style style:name="'+style+'">'+(f==='bullet'?'<text:list-level-style-bullet text:level="1" text:bullet-char="•"/>':'<text:list-level-style-number text:level="1" style:num-format="1" style:num-suffix="'+(label.endsWith(')')?')':'.')+'"/>')+'</text:list-style>');
    content.push('<text:list text:style-name="'+style+'">');
   }
   content.push('<text:list-item><text:p>'+inline(text)+'</text:p></text:list-item>');items++;
   continue;
  }
  if(current){content.push('</text:list>');closed.add(current);current='';}
  const outline=attr(one(properties,'outlineLvl')),styled=/^Heading([1-6])$/i.exec(attr(one(properties,'pStyle')));
  const h=outline!==''?(/^[0-5]$/.test(outline)?Number(outline)+1:0):Number(styled?.[1]??0);
  if(h){headings++;content.push('<text:h text:outline-level="'+h+'">'+inline(text)+'</text:h>');}
  else content.push('<text:p>'+inline(text)+'</text:p>');
 }
 if(current)content.push('</text:list>');
 if(!total)throw Error('No supported Word body text was found.');
 return {bytes:await pack('text',content.join(''),styles.join('')),summary:paras.length+' editable paragraphs, '+headings+' headings and '+items+' direct list items. Fonts, links and page layout are not copied.'};
}

export async function excelToEditableOds(input:Uint8Array){
 const {sheets,totalCells,skipped}=await readOfficeB44LiteralWorkbook(input);
 const repeat=(tag:string,n:number,parent:'row'|'column')=>n>0?'<table:'+tag+' table:number-'+parent+'s-repeated="'+n+'"/>':'';
 const content=sheets.map(({name,cells})=>{
  let r=0,c=0,open=false,s='<table:table table:name="'+esc(name)+'">'+repeat('table-column',Math.max(1,...cells.map(cell=>cell.column)),'column');
  for(const cell of cells){
   if(cell.row!==r){
    if(open)s+='</table:table-row>';
    if(cell.row>r+1)s+='<table:table-row table:number-rows-repeated="'+(cell.row-r-1)+'"><table:table-cell/></table:table-row>';
    s+='<table:table-row>';r=cell.row;c=0;open=true;
   }
   s+=repeat('table-cell',cell.column-c-1,'column');c=cell.column;
   const {kind,value}=cell;
   s+=kind==='text'?'<table:table-cell office:value-type="string"><text:p>'+inline(value)+'</text:p></table:table-cell>':
    '<table:table-cell office:value-type="'+(kind==='number'?'float':'boolean')+'" office:'+(kind==='number'?'value':'boolean-value')+'="'+value+'"><text:p>'+value+'</text:p></table:table-cell>';
  }
  return s+(open?'</table:table-row>':'<table:table-row><table:table-cell/></table:table-row>')+'</table:table>';
 }).join('');
 return {bytes:await pack('spreadsheet',content),summary:sheets.length+' editable visible worksheets, '+totalCells+' stored cells. '+skipped+' hidden worksheets omitted. Styles and date display are not copied; date serials remain numbers.'};
}

const presentationAuto='<style:style style:name="FitText" style:family="graphic"><style:graphic-properties style:shrink-to-fit="true" draw:auto-grow-height="false" draw:auto-grow-width="false"/></style:style>';
const presentationStyles='<office:styles><style:style style:name="Title" style:family="paragraph"><style:text-properties fo:font-size="28pt" fo:font-weight="bold"/></style:style><style:style style:name="Body" style:family="paragraph"><style:text-properties fo:font-size="18pt"/></style:style></office:styles><office:automatic-styles><style:page-layout style:name="Layout"><style:page-layout-properties fo:page-width="28cm" fo:page-height="15.75cm" style:print-orientation="landscape"/></style:page-layout></office:automatic-styles><office:master-styles><style:master-page style:name="Plain" style:page-layout-name="Layout"/></office:master-styles>';
export async function powerPointToEditableOdp(input:Uint8Array){
 const slides=await readOfficeB35Handout(input,false,true);
 if(slides.length>40)throw Error('Use up to 40 visible slides.');
 const content=slides.map(({number,titles,body})=>{
  if(titles.length>2||body.length>10||titles.some(s=>s.length>64)||body.some(s=>s.length>120))
   throw Error('Slide '+number+' exceeds the text layout limit: two title lines of up to 64 characters and ten body lines of up to 120 characters.');
  const frame=(name:string,y:string,h:string,lines:string[],style:string)=>lines.length?'<draw:frame draw:style-name="FitText" draw:name="'+name+'" svg:x="1cm" svg:y="'+y+'cm" svg:width="26cm" svg:height="'+h+'cm"><draw:text-box>'+lines.map(s=>'<text:p text:style-name="'+style+'">'+inline(s)+'</text:p>').join('')+'</draw:text-box></draw:frame>':'';
  return '<draw:page draw:name="Slide '+number+'" draw:master-page-name="Plain">'+frame('Title','0.7','3.1',titles,'Title')+frame('Body','4','11',body,'Body')+'</draw:page>';
 }).join('');
 return {bytes:await pack('presentation',content,presentationAuto,presentationStyles),summary:slides.length+' editable visible slides in source order. Notes, hidden slides, artwork and original layouts are not copied.'};
}
