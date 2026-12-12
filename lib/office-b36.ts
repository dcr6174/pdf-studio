import {readOfficeB36OpenDocument} from './office-local-inspections.ts';

const office='urn:oasis:names:tc:opendocument:xmlns:office:1.0';
const text='urn:oasis:names:tc:opendocument:xmlns:text:1.0';
const table='urn:oasis:names:tc:opendocument:xmlns:table:1.0';
const styles='urn:oasis:names:tc:opendocument:xmlns:style:1.0';
const draw='urn:oasis:names:tc:opendocument:xmlns:drawing:1.0';
const presentation='urn:oasis:names:tc:opendocument:xmlns:presentation:1.0';
const attr=(e:Element,ns:string,k:string)=>e.getAttributeNS(ns,k);
function one(e:Element,ns:string,k:string){
 const found=Array.from(e.children).filter(n=>n.namespaceURI===ns&&n.localName===k);
 if(found.length!==1)throw Error('The OpenDocument package is missing a required body element.');
 return found[0];
}
function allowed(e:Element,ns:string,keys:readonly string[]){
 return e.namespaceURI===ns&&keys.includes(e.localName);
}
function boundInt(value:string|null,fallback:number,max:number){
 if(value===null||value==='')return fallback;
 if(!/^[1-9][0-9]{0,7}$/.test(value)||Number(value)>max)throw Error('An OpenDocument count exceeds its supported range.');
 return Number(value);
}
type Piece={value:string;kind:'text'|'break'|'tab'};
function pieces(node:Element,depth=0):Piece[]{
 if(depth>12)throw Error('The text markup is nested too deeply.');
 const out:Piece[]=[];
 for(const child of Array.from(node.childNodes)){
  if(child.nodeType===3||child.nodeType===4){out.push({value:(child.nodeValue??'').replace(/[\r\n\t]+/g,' '),kind:'text'});continue;}
  if(child.nodeType===8)continue;
  if(child.nodeType!==1)throw Error('Unsupported OpenDocument text content.');
  const el=child as Element;
  if(el.namespaceURI!==text)throw Error('Pictures, comments and embedded objects are not copied.');
  if(el.localName==='span')out.push(...pieces(el,depth+1));
  else if(el.localName==='s'&&!el.childNodes.length)out.push({value:' '.repeat(boundInt(attr(el,text,'c'),1,128)),kind:'text'});
  else if(el.localName==='tab'&&!el.childNodes.length)out.push({value:'\t',kind:'tab'});
  else if(el.localName==='line-break'&&!el.childNodes.length)out.push({value:'\n',kind:'break'});
  else if(!['bookmark','bookmark-start','bookmark-end','soft-page-break'].includes(el.localName)||el.childNodes.length)throw Error('Fields, links and other non-text content are not supported.');
  if(out.length>4096)throw Error('A single text block has too many runs.');
 }
 return out;
}
const plain=(node:Element)=>pieces(node).map(p=>p.value).join('');
function charge(state:{characters:number;blocks:number},value:string,max=85_000){
 state.characters+=value.length;state.blocks++;
 if(state.characters>max||state.blocks>600)throw Error('Use up to 600 text blocks and the documented size limit.');
}
const ignoredDeclarations=['sequence-decls','variable-decls','user-field-decls'];
type CellValue=string|boolean|number|null;
function simpleCell(el:Element):CellValue{
 if(!allowed(el,table,['table-cell'])||['formula','number-columns-spanned','number-rows-spanned','number-matrix-columns-spanned','number-matrix-rows-spanned'].some(k=>el.hasAttributeNS(table,k)))throw Error('Formulas, merged areas and matrix cells are not supported.');
 if(Array.from(el.children).some(c=>!allowed(c,text,['p','h'])))throw Error('Comments, embedded objects and unusual cell content are not supported.');
 const content=Array.from(el.children).map(plain).join('\n'),type=attr(el,office,'value-type')||'';
 if(content.length>32767)throw Error('A cell exceeds the Excel limit of 32,767 characters.');
 if(!type){if(content)throw Error('A populated ODS cell has no supported stored type.');return null;}
 if(type==='string'){
  const value=attr(el,office,'string-value')??content;
  if(value.length>32767)throw Error('A cell exceeds the Excel limit of 32,767 characters.');
  return value;
 }
 if(type==='boolean'){
  const v=attr(el,office,'boolean-value');
  if(v!=='true'&&v!=='false')throw Error('An ODS boolean value is malformed.');
  return v==='true';
 }
 if(type==='float'||type==='percentage'||type==='currency'){
  const raw=attr(el,office,'value')??'';
  if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][+-]?\d+)?$/.test(raw)||!Number.isFinite(Number(raw))||raw.length>80)throw Error('An ODS number is malformed or exceeds the supported range.');
  if(raw.split(/[eE]/)[0].replace(/[+\-.]/g,'').replace(/^0+/,'').replace(/0+$/,'').length>15||Math.abs(Number(raw))>9.99999999999999e307||(Number(raw)!==0&&Math.abs(Number(raw))<2.2250738585072014e-308)||(!Number(raw)&&/[1-9]/.test(raw.split(/[eE]/)[0])))throw Error('An ODS number exceeds Excel’s supported precision or range.');
  return Number(raw);
 }
 if(type==='date'||type==='time'){
  const literal=attr(el,office,type+'-value');
  if(!literal||literal.length>80)throw Error('An ODS time or date value is missing.');
  return literal;
 }
 throw Error('This stored ODS cell type is not supported.');
}
export async function odsToTypedXlsx(input:Uint8Array){
 const root=await readOfficeB36OpenDocument(input,'spreadsheet'),body=one(one(root,office,'body'),office,'spreadsheet');
 if(Array.from(root.getElementsByTagNameNS(styles,'table-properties')).some(e=>['false','0'].includes(attr(e,table,'display')??'')))throw Error('Hidden ODS sheets are not supported. Unhide or remove them in Calc before sharing.');
 const xlsx=await import('xlsx'),book=xlsx.utils.book_new(),seen=new Set<string>();
 let populated=0,sheets=0,chars=0;
 for(const sheet of Array.from(body.children)){
  if(allowed(sheet,table,['calculation-settings','named-expressions','database-ranges']))continue;
  if(!allowed(sheet,table,['table'])||++sheets>12)throw Error('Use an ODS workbook with up to 12 plain sheets.');
  if(['false','0'].includes(attr(sheet,table,'display')??'')||['true','1'].includes(attr(sheet,table,'protected')??'')||sheet.hasAttributeNS(table,'protection-key'))throw Error('Protected sheets are not supported.');
  const name=attr(sheet,table,'name')??'';
  if(!name.trim()||name.length>31||/[\\/:?*\[\]\r\n\t]/.test(name)||/^'|'$/.test(name)||seen.has(name.toLowerCase())||name.toLowerCase()==='history')throw Error('Sheet names must be unique and valid in Excel.');
  seen.add(name.toLowerCase());
  const matrix:CellValue[][]=[];
  let y=0;
  function rows(block:Element,depth=0){
   if(depth>3)throw Error('The ODS row groups are too deeply nested.');
   for(const line of Array.from(block.children)){
    if(allowed(line,table,['table-column','table-header-columns','table-columns'])){
     if(attr(line,table,'visibility')==='collapse'||Array.from(line.getElementsByTagNameNS(table,'table-column')).some(c=>attr(c,table,'visibility')==='collapse'))throw Error('Hidden columns are not supported.');
     continue;
    }
    if(allowed(line,table,['table-header-rows','table-rows'])){rows(line,depth+1);continue;}
    if(!allowed(line,table,['table-row'])||(!['','visible'].includes(attr(line,table,'visibility')??'')))throw Error('Hidden, grouped, filtered or unusual rows are not supported.');
    const copies=boundInt(attr(line,table,'number-rows-repeated'),1,1_048_576),row:CellValue[]=[];
    let col=0,nonEmpty=0;
    for(const el of Array.from(line.children)){
     const repeat=boundInt(attr(el,table,'number-columns-repeated'),1,16_384),value=simpleCell(el);
     if(col+repeat>16_384)throw Error('A sheet exceeds Excel’s supported width.');
     if(value!==null){
      if(col+repeat>128)throw Error('Keep stored cells within the first 128 columns.');
      if(row.length<col)row.push(...Array<CellValue>(col-row.length).fill(null));
      row.push(...Array<CellValue>(repeat).fill(value));nonEmpty+=repeat;
      if(typeof value==='string')chars+=value.length*repeat*copies;
     }
     col+=repeat;
    }
    if(y+copies>1_048_576)throw Error('An ODS sheet exceeds Excel’s supported height.');
    if(nonEmpty){
     populated+=nonEmpty*copies;
     if(y+copies>2_000||populated>20_000||chars>250_000)throw Error('Keep stored cells within 2,000 rows, 20,000 values and 250,000 text characters.');
     if(matrix.length<y)matrix.push(...Array.from({length:y-matrix.length},()=>[]));
     for(let i=0;i<copies;i++)matrix.push(row);
    }
    y+=copies;
   }
  }
  rows(sheet);
  xlsx.utils.book_append_sheet(book,xlsx.utils.aoa_to_sheet(matrix),name);
 }
 if(!sheets||!populated)throw Error('At least one stored cell value is required.');
 const bytes=new Uint8Array(xlsx.write(book,{type:'array',bookType:'xlsx',compression:true}) as ArrayBuffer);
 return {bytes,summary:sheets+' editable worksheets · '+populated+' stored cells. Dates and times are text; percentage and currency values are plain numbers. ODS formatting is not copied.'};
}

export async function odpTextToPptx(input:Uint8Array){
 const root=await readOfficeB36OpenDocument(input,'presentation'),body=one(one(root,office,'body'),office,'presentation');
 const {default:Pptx}=await import('pptxgenjs'),deck=new Pptx(); deck.layout='LAYOUT_WIDE';
 const state={characters:0,blocks:0};
 let output=0,skipped=0,seen=0;
 for(const page of Array.from(body.children)){
  if(allowed(page,presentation,['settings','header-decl','footer-decl','date-time-decl']))continue;
  if(!allowed(page,draw,['page'])||++seen>60)throw Error('Use an ODP presentation with up to 60 simple slides.');
  const visibility=attr(page,presentation,'visibility');
  if(visibility==='hidden'){skipped++;continue;}
  if(visibility&&visibility!=='visible')throw Error('A slide has an unsupported visibility declaration.');
  let title='';
  const bodyText:string[]=[];
  for(const frame of Array.from(page.children)){
   if(allowed(frame,presentation,['notes']))continue;
   if(!allowed(frame,draw,['frame']))throw Error('Groups, drawings, animation and non-text slide objects are not supported.');
   const role=attr(frame,presentation,'class')??'';
   if(role==='page-number'||role==='date-time'||role==='footer'||role==='header')continue;
   if(!['','title','subtitle','outline','text'].includes(role)||frame.children.length!==1)throw Error('Use simple title, subtitle or body text boxes only.');
   const box=one(frame,draw,'text-box');
   function paragraphs(block:Element,depth=0):string[]{
    if(depth>4)throw Error('The slide text list is nested too deeply.');
    const lines:string[]=[];
    for(const child of Array.from(block.children)){
     if(allowed(child,text,['p','h'])){const value=plain(child);charge(state,value,35_000);if(value.trim())lines.push(value);}
     else if(allowed(child,text,['list','list-item']))lines.push(...paragraphs(child,depth+1));
     else throw Error('Only slide paragraphs and simple list text are supported.');
    }
    return lines;
   }
   const values=paragraphs(box);
   if(role==='title'&&values.length){
    if(title)throw Error('A slide repeats its title box.');
    title=values.join('\n');
   }else bodyText.push(...values);
  }
  const fallback=attr(page,draw,'name')||'Slide '+seen;
  const finalTitle=title||fallback,bodyLabel=bodyText.join('\n'),visualLines=bodyLabel.split('\n');
  if(finalTitle.length>140||finalTitle.split('\n').length>2||bodyLabel.length>950||visualLines.length>12||visualLines.some(l=>Array.from(l).length>130))throw Error('Keep each slide title short and use no more than 12 concise body lines.');
  const slide=deck.addSlide();
  slide.addText(finalTitle,{x:.75,y:.55,w:11.83,h:1.05,fontSize:26,bold:true,valign:'top',fit:'shrink',margin:0});
  if(bodyLabel)slide.addText(bodyLabel,{x:.75,y:1.85,w:11.83,h:4.95,fontSize:19,valign:'top',fit:'shrink',margin:0,breakLine:false});
  output++;
 }
 if(!output)throw Error('No visible supported slides were found.');
 const bytes=new Uint8Array(await deck.write({outputType:'arraybuffer',compression:true}) as ArrayBuffer);
 return {bytes,summary:output+' editable text slides · '+skipped+' hidden slides skipped. Notes, artwork and original styles are not copied.'};
}

export async function odtToEditableWord(input:Uint8Array){
 const root=await readOfficeB36OpenDocument(input,'text'),body=one(one(root,office,'body'),office,'text');
 const {Document,Packer,Paragraph,TextRun,HeadingLevel,Tab}=await import('docx');
 const headings=[HeadingLevel.HEADING_1,HeadingLevel.HEADING_2,HeadingLevel.HEADING_3,HeadingLevel.HEADING_4,HeadingLevel.HEADING_5,HeadingLevel.HEADING_6];
 const output:InstanceType<typeof Paragraph>[]=[];
 const state={characters:0,blocks:0};
 function paragraph(node:Element,depth=-1,bullet=false){
  if(!allowed(node,text,['p','h']))throw Error('Use simple Writer paragraphs, headings and lists without tables or images.');
  const tokens=pieces(node);
  charge(state,tokens.map(x=>x.value).join(''));
  const children=tokens.map(p=>p.kind==='break'?new TextRun({break:1}):p.kind==='tab'?new TextRun({children:[new Tab()]}):new TextRun(p.value));
  const heading=node.localName==='h'?headings[boundInt(attr(node,text,'outline-level'),1,6)-1]:undefined;
  if(heading&&depth>=0)throw Error('Headings inside list items are not supported.');
  output.push(new Paragraph({children,...(heading?{heading}:{}),...(bullet?{bullet:{level:depth}}:{})}));
 }
 function list(node:Element,depth:number){
  if(depth>2||node.hasAttributeNS(text,'continue-list')||node.hasAttributeNS(text,'continue-numbering'))throw Error('List nesting is limited to three levels; restarted and continued numbering are not copied.');
  const items=Array.from(node.children);
  if(!items.length||items.some(e=>!allowed(e,text,['list-item'])||e.hasAttributeNS(text,'start-value')))throw Error('Use ordinary list items without manual numbering.');
  for(const item of items){
   let started=false;
   for(const c of Array.from(item.children)){
    if(allowed(c,text,['list'])&&started){list(c,depth+1);continue;}
    paragraph(c,depth,!started);started=true;
   }
   if(!started)throw Error('A Writer list item has no paragraph.');
  }
 }
 for(const node of Array.from(body.children)){
  if(allowed(node,text,ignoredDeclarations))continue;
  if(allowed(node,text,['list']))list(node,0);else paragraph(node);
 }
 if(!state.characters)throw Error('No editable Writer text was found.');
 const file=new Document({creator:'PDF Studio',title:'Editable Writer copy',sections:[{children:output}]});
 const blob:Blob=await Packer.toBlob(file);
 const bytes=new Uint8Array(await blob.arrayBuffer());
 return {bytes,summary:state.blocks+' editable Word paragraphs. Heading hierarchy and list levels are retained; all list markers are bullets and original styles are not copied.'};
}
