import {readConventionalDocx} from './docx-page-setup.ts';

const ns='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const items=(el:Element|undefined)=>Array.from(el?.children??[]);
const read=(el:Element|undefined,tag:string)=>items(el).filter(child=>child.namespaceURI===ns&&child.localName===tag);
function single(el:Element|undefined,tag:string){
 const children=read(el,tag);
 if(children.length>1)throw Error('The document repeats a Word setting.');
 return children[0] as Element|undefined;
}
function allow(el:Element|undefined,names:string[],context:string){
 if(items(el).some(child=>child.namespaceURI!==ns||!names.includes(child.localName)))throw Error('Unsupported '+context+'. Remove it from a separate Word copy and try again.');
}
function flag(el:Element|undefined){
 if(!el)return false;
 const value=el.getAttributeNS(ns,'val');
 if(value===null||['1','true','on'].includes(value))return true;
 if(['0','false','off'].includes(value))return false;
 throw Error('The document has an invalid on/off setting.');
}
function escapeMarkdown(text:string){
 // Preserve literal punctuation, while ensuring Word text cannot become raw HTML, image or link syntax.
 return text.replace(/[&<>:@\\`*_{}\[\]()#!|+\-.~=]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',':':'&#58;','@':'&#64;'}[c]??'\\'+c));
}
const headings:Readonly<Record<string,number>>={Title:1,Heading1:1,Heading2:2,Heading3:3,Heading4:4,Heading5:5,Heading6:6};
export async function convertDocxToMarkdown(input:Uint8Array){
 const {zip,body,readPart}=await readConventionalDocx(input);
 if(zip.file(/(?:^|\/)(?:vbaProject\.bin|activeX\/|embeddings\/)/i).length)throw Error('Macros and embedded objects are not supported.');
 if(zip.file('word/_rels/document.xml.rels')){
  const rels=await readPart('word/_rels/document.xml.rels');
  for(const r of items(rels)){
   const type=r.getAttribute('Type')??'';
   if(r.getAttribute('TargetMode')==='External')throw Error('External links and templates are not followed. Remove them from a local copy.');
   if(type.endsWith('/styles')&&!['styles.xml','/word/styles.xml'].includes(r.getAttribute('Target')??''))throw Error('Nonstandard Word style paths are not supported.');
  }
 }
 if(zip.file('word/styles.xml')){
  const styles=await readPart('word/styles.xml');
  if(['vanish','webHidden','specVanish','rPrChange'].some(key=>styles.getElementsByTagNameNS(ns,key).length))throw Error('Hidden or revised Word styles are not supported.');
 }
 allow(body,['p','tbl','sectPr'],'Word content such as pictures, fields or revisions');
 allow(single(body,'sectPr'),['type','pgSz','pgMar','cols','docGrid','pgNumType'],'section content such as headers or footers');
 if(items(body).length>600)throw Error('Use up to 600 body blocks.');
 let characters=0,runs=0,rows=0,paragraphs=0,tables=0;
 function paragraph(el:Element,inTable:boolean){
  allow(el,['pPr','r','bookmarkStart','bookmarkEnd'],'paragraph content such as links or revisions');
  const props=single(el,'pPr');
  allow(props,['pStyle','jc','keepNext','keepLines','spacing','widowControl','contextualSpacing','pageBreakBefore'],'paragraph settings such as lists or section changes');
  const style=single(props,'pStyle')?.getAttributeNS(ns,'val')??'Normal';
  const level=Object.hasOwn(headings,style)?headings[style]:0;
  if(!level&&!['Normal','BodyText','NoSpacing','TableNormal'].includes(style))throw Error('Use Normal, Body Text, Title or built-in Heading 1–6 styles.');
  if(level&&inTable)throw Error('Headings inside table cells are not supported.');
  const content=read(el,'r').map(r=>{
   if(++runs>6000)throw Error('Use up to 6,000 text runs.');
   allow(r,['rPr','t','br','cr','tab','lastRenderedPageBreak'],'Word runs such as pictures, fields or revisions');
   allow(single(r,'rPr'),['b','bCs','i','iCs','rFonts','color','sz','szCs','lang','noProof','u','strike'],'text settings such as hidden or revised content');
   return items(r).map(part=>{
    if(part.localName==='t'){
     if(part.children.length)throw Error('Unsupported nested text content.');
     return part.textContent??'';
    }
    if(part.localName==='tab'||part.localName==='cr'||part.localName==='br')return ' ';
    return '';
   }).join('');
  }).join('').replace(/\s+/gu,' ').trim();
  if(/[\p{Cc}]/u.test(content))throw Error('Unsupported control character in text.');
  characters+=content.length;if(characters>85000)throw Error('Use up to 85,000 text characters.');
  if(!content)return '';
  paragraphs++;
  return (level?'#'.repeat(level)+' ':'')+escapeMarkdown(content);
 }
 const blocks:string[]=[];
 for(const child of items(body)){
  if(child.localName==='p'){const result=paragraph(child,false);if(result)blocks.push(result);}
  if(child.localName!=='tbl')continue;
  allow(child,['tblPr','tblGrid','tr'],'table structure such as nested or revised tables');
  allow(single(child,'tblPr'),['tblStyle','tblW','tblLayout','tblBorders','tblLook','tblCellMar','jc','tblInd'],'table settings');
  const sourceRows=read(child,'tr'),columns=read(single(child,'tblGrid'),'gridCol').length;
  if(!sourceRows.length||columns<2||columns>12||rows+sourceRows.length>300)throw Error('Use unmerged tables with 2–12 columns and at most 300 total rows.');
  rows+=sourceRows.length;tables++;
  const result=sourceRows.map((row,i)=>{
   allow(row,['trPr','tc'],'table row content');
   const props=single(row,'trPr');
   allow(props,['tblHeader','cantSplit','trHeight'],'table row settings');
   if(flag(single(props,'tblHeader'))!==(i===0))throw Error('Mark only the first row of each table as the header in Word.');
   const cells=read(row,'tc');
   if(cells.length!==columns)throw Error('Merged or uneven table rows are not supported.');
   return '| '+cells.map(cell=>{
    allow(cell,['tcPr','p'],'nested or mixed table cell content');
    allow(single(cell,'tcPr'),['tcW','shd','tcBorders','tcMar','vAlign'],'merged or unusual table cells');
    return read(cell,'p').map(p=>paragraph(p,true)).filter(Boolean).join(' ');
   }).join(' | ')+' |';
  });
  result.splice(1,0,'| '+Array.from({length:columns},()=> '---').join(' | ')+' |');
  blocks.push(result.join('\n'));
 }
 if(!paragraphs)throw Error('No supported document text was found.');
 return {markdown:blocks.join('\n\n')+'\n',paragraphs,tables};
}
