import './vendor/regenerator/runtime.js';
import fontkit from '@pdf-lib/fontkit';
import {rgb,PDFDocument,PDFName,PDFString,PDFHexString,PDFOperator,beginText,endText,setFontAndSize,setTextMatrix,showText,setFillingRgbColor,pushGraphicsState,popGraphicsState,type PDFFont,type PDFPage} from 'pdf-lib';
import {OnlineTextDocument,textEngine,type TextObject} from './online-text-engine';
import {planTextFrame,offsetForAlignment,type FrameOptions} from './text-frame';
import {textSelection,selectionText} from './text-selection';
import {fontCovers,loadEditingFont,resolveEditingFonts,validateEditingFont,type EditingFont} from './text-fonts';
import {getEmbeddingLevels,getReorderedIndices,getMirroredCharactersMap} from './vendor/bidi/src/index.js';
export type TextEditOptions=FrameOptions & {fit:boolean;autoWrap?:boolean;size?:number;color?:string;font?:EditingFont;fontId?:string;paragraph?:boolean;multiline?:boolean;direction?:'auto'|'ltr'|'rtl';spacing?:number;lineHeight?:number};
export type TextEditResult={bytes:Uint8Array;fontStatus:string};
const complex=/[\u0300-\u036f\u0590-\u0fff\u1780-\u17ff\u200c\u200d]/u;
type Shape={text:string;font:EditingFont;run:ReturnType<ReturnType<typeof fontkit.create>['layout']>;x:number;level:number};
const parsed=new WeakMap<EditingFont,ReturnType<typeof fontkit.create>>();
function parse(font:EditingFont){let f=parsed.get(font);if(!f){f=fontkit.create(font.bytes);parsed.set(font,f);}return f;}
/** Shape logical script runs first; reorder runs, never the letters inside a joining script. */
export function shapeLine(text:string,fonts:EditingFont[],direction:'auto'|'ltr'|'rtl'='auto',spacing=0){
 const bidi=getEmbeddingLevels(text,direction),visual=getReorderedIndices(text,bidi),mirrors=getMirroredCharactersMap(text,bidi.levels),segments=[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text)];
 const logical:{text:string;font:EditingFont;level:number;start:number;end:number}[]=[];
 for(const part of segments){const level=bidi.levels[part.index],preferred=fonts.find(f=>fontCovers(f,part.segment));if(!preferred)throw new Error(`A font is missing characters in ${part.segment}. Upload a suitable font.`);const previous=logical.at(-1);const content=[...part.segment].map((c,n)=>mirrors.get(part.index+n)??c).join('');if(previous&&previous.font===preferred&&previous.level===level){previous.text+=content;previous.end=part.index+part.segment.length-1;}else logical.push({text:content,font:preferred,level,start:part.index,end:part.index+part.segment.length-1});}
 const order=logical.map((run,index)=>({run,index,position:Math.min(...visual.map((char,pos)=>char>=run.start&&char<=run.end?pos:Infinity))})).sort((a,b)=>a.position-b.position);
 let x=0;const shaped:Shape[]=order.map(({run})=>{const font=parse(run.font),layout=(font.layout as unknown as (text:string,features:undefined,script:undefined,language:undefined,direction:string)=>ReturnType<typeof font.layout>)(run.text,undefined,undefined,undefined,run.level%2?'rtl':'ltr');if(layout.glyphs.some(g=>!g.id&&!g.codePoints.every(cp=>cp===0x200c||cp===0x200d||cp===0xfe0f)))throw new Error('This font cannot shape the selected text. Upload another font.');if(layout.glyphs.some(g=>g.codePoints.some(cp=>!/[\s\u200c\u200d\ufe0e\ufe0f]/u.test(String.fromCodePoint(cp)))&&g.bbox.width===0&&g.bbox.height===0))throw new Error('This font has no usable outline for a character. Choose an outline font; bitmap-only colour fonts cannot be embedded by this editor.');const item={text:run.text,font:run.font,run:layout,x,level:run.level};x+=layout.positions.reduce((sum,p)=>sum+p.xAdvance/font.unitsPerEm,0)+Math.max(0,layout.glyphs.length-1)*spacing;return item;});return{runs:shaped,width:x};
}
function lineWidth(text:string,fonts:EditingFont[],size:number,direction:TextEditOptions['direction'],spacing:number){return shapeLine(text,fonts,direction,spacing/size).width*size;}
/** Greedy word wrapping with grapheme-safe splitting for CJK and long words. */
function wrap(text:string,width:number,fonts:EditingFont[],size:number,options:TextEditOptions){const lines:string[]=[];for(const paragraph of text.replace(/\r\n?/g,'\n').split('\n')){let line='';for(const {segment}of new Intl.Segmenter(undefined,{granularity:'word'}).segment(paragraph)){if(lineWidth(line+segment,fonts,size,options.direction,options.spacing??0)<=width+.1){line+=segment;continue;}if(line.trim()){lines.push(line.trimEnd());line='';}for(const {segment:grapheme}of new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(segment)){if(line&&lineWidth(line+grapheme,fonts,size,options.direction,options.spacing??0)>width+.1){lines.push(line.trimEnd());line='';}if(lineWidth(grapheme,fonts,size,options.direction,options.spacing??0)>width+.1)throw new Error('A character cannot fit in the selected area.');line+=grapheme;}}lines.push(line.trimEnd());}if(lines.length>400)throw new Error('Edit a smaller paragraph.');return lines;}
function actualText(page:PDFPage,text:string,id:string,underline=false){page.pushOperators(PDFOperator.of('BDC' as never,[PDFName.of('Span'),page.doc.context.obj({...(complex.test(text)?{ActualText:PDFHexString.fromText(text)}:{}),...(underline?{PDFStudioDecoration:PDFString.of(id)}:{}),PDFStudioText:PDFString.of(Array.from({length:text.length},(_,i)=>text.charCodeAt(i).toString(16).padStart(4,'0')).join('')),PDFStudioGroup:PDFString.of(id)}) as never]));}
/** pdf-lib 1.17 encoder lays out text again without the requested direction.
 * Register the exact glyph run in its subset so positioning and glyph IDs agree. */
function encodeShapedGlyphs(font:PDFFont,item:Shape){
 font.encodeText(item.text); // marks the embedded font dirty for serialization
 const embedder=(font as unknown as {embedder:{subset?:{includeGlyph:(glyph:Shape['run']['glyphs'][number])=>number};glyphs:Shape['run']['glyphs'];glyphIdMap:Map<number,number>;glyphCache:{invalidate:()=>void}}}).embedder;
 if(!embedder.subset)return item.run.glyphs.map(g=>g.id.toString(16).padStart(4,'0'));
 const encoded=item.run.glyphs.map(g=>{const id=embedder.subset!.includeGlyph(g);embedder.glyphs[id-1]=g;embedder.glyphIdMap.set(g.id,id);return id.toString(16).padStart(4,'0');});embedder.glyphCache.invalidate();return encoded;
}
export async function drawShapedLine(pdf:PDFDocument,page:PDFPage,text:string,fonts:EditingFont[],matrix:number[],size:number,color:string,options:TextEditOptions,embedded=new Map<EditingFont,PDFFont>()){
 const shaped=shapeLine(text,fonts,options.direction,(options.spacing??0)/size);const id=crypto.randomUUID();actualText(page,text,id,options.underline);page.pushOperators(pushGraphicsState(),setFillingRgbColor(parseInt(color.slice(1,3),16)/255,parseInt(color.slice(3,5),16)/255,parseInt(color.slice(5,7),16)/255));
 for(const item of shaped.runs){let font=embedded.get(item.font);if(!font){font=await pdf.embedFont(item.font.bytes,{subset:item.font.subset!==false});embedded.set(item.font,font);}const key=page.node.newFontDictionary(font.name,font.ref),encoded=encodeShapedGlyphs(font,item),units=parse(item.font).unitsPerEm;let x=item.x*size,y=0;
  for(let i=0;i<item.run.glyphs.length;i++){const pos=item.run.positions[i],dx=x+pos.xOffset/units*size,dy=y+pos.yOffset/units*size;page.pushOperators(beginText(),setFontAndSize(key,size),setTextMatrix(matrix[0],matrix[1],matrix[2],matrix[3],matrix[4]+matrix[0]*dx+matrix[2]*dy,matrix[5]+matrix[1]*dx+matrix[3]*dy),showText(PDFHexString.of(encoded[i])),endText());x+=pos.xAdvance/units*size+(options.spacing??0);y+=pos.yAdvance/units*size;}
 }
 page.pushOperators(popGraphicsState(),PDFOperator.of('EMC' as never));
 if(options.underline){
  page.pushOperators(PDFOperator.of('BDC' as never,[PDFName.of('Span'),page.doc.context.obj({PDFStudioRule:PDFString.of(id)}) as never]));
  page.drawLine({start:{x:matrix[4],y:matrix[5]-.12*size*matrix[3]},end:{x:matrix[4]+matrix[0]*shaped.width*size,y:matrix[5]-.12*size*matrix[3]},thickness:Math.max(.4,size*.055),color:rgb(parseInt(color.slice(1,3),16)/255,parseInt(color.slice(3,5),16)/255,parseInt(color.slice(5,7),16)/255)});
  page.pushOperators(PDFOperator.of('EMC' as never));
 }
}
export function validateSavedPDF(bytes:Uint8Array,expectedPages:number){return(async()=>{const doc=new OnlineTextDocument(await textEngine(),bytes);try{if(doc.pageCount!==expectedPages)throw new Error('Export changed the page count. The previous PDF is retained.');for(let i=0;i<doc.pageCount;i++)doc.objects(i);return true;}finally{doc.close();}})();}
export async function validateWrittenText(bytes:Uint8Array,page:number,value:string,regions:TextObject[]=[]){const document=new OnlineTextDocument(await textEngine(),bytes);try{const normalize=(text:string)=>text.normalize('NFC').replace(/\s+/gu,' ').trim();const expected=normalize(value),actual=document.objects(page).filter(o=>!regions.length||regions.some(r=>o.left+o.width>=r.left-.001&&o.left<=r.left+r.width+.001&&o.top+o.height>=r.top-.01&&o.top<=r.top+r.height+.01)).sort((a,b)=>(b.layout?.baseline??-b.top)-(a.layout?.baseline??-a.top)||(a.layout?.left??a.left)-(b.layout?.left??b.left)).map(o=>normalize(o.text));const retained=actual.some((_,start)=>{let joined='';for(let end=start;end<actual.length;end++){joined=normalize(joined+' '+actual[end]);if(joined===expected)return true;if(joined.length>expected.length)return false;}return false;});if(expected&&!retained)throw new Error('The saved PDF did not retain the replacement text. The previous PDF is retained.');}finally{document.close();}}
export async function verifyEditedRegion(before:Uint8Array,after:Uint8Array,page:number,regions:TextObject[]){const engine=await textEngine(),a=new OnlineTextDocument(engine,before),b=new OnlineTextDocument(engine,after);try{if(a.pageCount!==b.pageCount)throw new Error('The edited PDF changed its page count.');const old=a.inspect(page,1),next=b.inspect(page,1);if(old.width!==next.width||old.height!==next.height)throw new Error('The edited page changed dimensions.');let outside=0;for(let y=0;y<old.height;y++)for(let x=0;x<old.width;x++){if(regions.some(r=>x>=r.left*old.width-7&&x<=(r.left+r.width)*old.width+7&&y>=r.top*old.height-7&&y<=(r.top+r.height)*old.height+7))continue;const at=(y*old.width+x)*4;if(Math.max(...[0,1,2].map(c=>Math.abs(old.rgba[at+c]-next.rgba[at+c])))>20)outside++;}if(outside>40)throw new Error('This edit changed content outside the selected area. The previous PDF is retained.');}finally{a.close();b.close();}}
export async function editText(bytes:Uint8Array,pageIndex:number,indices:number[],value:string,options:TextEditOptions):Promise<TextEditResult>{
 // Keep short edits on the precise, single-line path. Only expand when the
 // actual font metrics demand it. Batch edits and fixed boxes remain opt-in.
 if(!options.autoWrap || options.fit || options.paragraph || !value.trim())
   return writeText(bytes,pageIndex,indices,value,{...options,autoWrap:false});
 const spaceError=(error:unknown)=>error instanceof Error &&
   /exceeds the available space|exceeds the selected area|overlaps nearby content|overlaps the next row|exceeds the original text area|paragraph needs more lines|cannot fit in(side)? (the selected area|this paragraph)|bottom of this page/i.test(error.message);
 if(!/[\r\n]/.test(value)){
  try{return await writeText(bytes,pageIndex,indices,value,{...options,autoWrap:false});}
  catch(error){if(!spaceError(error))throw error;}
 }
 try{return await writeText(bytes,pageIndex,indices,value,options);}
 catch(error){if(!spaceError(error))throw error;}

 // A line in a paragraph can run into the next baseline. Recompose only
 // that compatible paragraph, preserving line breaks and neighbouring styles.
 const pdf=new OnlineTextDocument(await textEngine(),bytes);
 let list:TextObject[];
 try{list=pdf.objects(pageIndex);}finally{pdf.close();}
 const group=textSelection(list,indices[0],'paragraph');
 const line=textSelection(list,indices[0],'line');
 const main=line[0];
 if(main?.layout && group.length>line.length && line.length===indices.length &&
    line.every(o=>indices.includes(o.index)&&group.includes(o)) &&
    !options.font&&!options.fontId&&!options.spacing&&!options.width&&!options.dx&&!options.dy&&
    (!options.align||options.align==='left')&&(!options.direction||options.direction==='auto')&&
    (!options.color||options.color===main.color)&&(!options.size||options.size===main.size)&&
    !options.underline&&group.every(o=>!o.underline&&!o.clipped&&!o.members&&o.color===main.color&&o.size===main.size)){
   const before=group.slice(0,group.indexOf(main)),after=group.slice(group.indexOf(main)+line.length);
   const text=[...(before.length?[selectionText(before,'paragraph')]:[]),value,...(after.length?[selectionText(after,'paragraph')]:[])].join('\n');
   if(!complex.test(text)){
    try{return await writeText(bytes,pageIndex,group.map(o=>o.index),text,{...options,paragraph:true,autoWrap:false});}
    catch(error){if(!spaceError(error))throw error;}
   }
 }
 throw new Error('There is no clear space for another line here. Shorten the text or move it to an open area. Your edit is still here.');
}
async function writeText(bytes:Uint8Array,pageIndex:number,indices:number[],value:string,options:TextEditOptions):Promise<TextEditResult>{
 if(value.length>20000)throw new Error('Edit a smaller section of text.');if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(value))throw new Error('Remove unsupported control characters.');if(!options.paragraph&&!options.multiline&&/[\r\n]/.test(value))throw new Error('Choose Paragraph to edit multiple lines.');if(options.size!==undefined&&(!Number.isFinite(options.size)||options.size<4||options.size>144))throw new Error('Choose a font size between 4 and 144 pt.');if(options.color&&!/^#[a-f\d]{6}$/iu.test(options.color))throw new Error('Choose a valid text colour.');if(!Number.isFinite(options.spacing??0)||Math.abs(options.spacing??0)>10)throw new Error('Use character spacing between −10 and 10 pt.');
 const engine=await textEngine(),doc=new OnlineTextDocument(engine,bytes);try{if(indices.some(i=>i<0)){const remapped=doc.flattenForEdit(pageIndex,indices),flat=doc.save();await verifyEditedRegion(bytes,flat,pageIndex,[]);return await writeText(flat,pageIndex,remapped,value,options);}const objects=doc.objects(pageIndex),rows=indices.map(i=>objects.find(o=>o.index===i));if(!rows.length||rows.some(r=>!r))throw new Error('Select existing text first.');const selected=rows as TextObject[],main=selected.reduce((a,b)=>a.width>=b.width?a:b),missing=doc.missingCharacters(pageIndex,main.index,value.replace(/[\r\n\t]/gu,' ')),compatible=selected.every(o=>o.layout&&o.layout.key===main.layout?.key),simple=!options.font&&!options.fontId&&(!options.direction||options.direction==='auto')&&!complex.test(value)&&!(options.spacing??0);
  if(selected.length>1){const expected=textSelection(objects,selected[0].index,options.paragraph?'paragraph':'line');if(!compatible||expected.length!==selected.length||expected.some(o=>!indices.includes(o.index)))throw new Error('Choose one compatible line or paragraph. Mixed styles are edited as separate text objects.');}
  const multiline=!!options.multiline&&/[\r\n]/.test(value);
  const areaLeft=Math.min(...selected.map(o=>o.left)),areaTop=Math.min(...selected.map(o=>o.top)),areaRight=Math.max(...selected.map(o=>o.left+o.width)),areaBottom=Math.max(...selected.map(o=>o.top+o.height)),editRegions=selected.length>1?[{...main,left:areaLeft,top:areaTop,width:areaRight-areaLeft,height:areaBottom-areaTop}]:selected;
  if(!value.trim()){doc.removeObjects(pageIndex,indices);const output=doc.save();await verifyEditedRegion(bytes,output,pageIndex,editRegions);return{bytes:output,fontStatus:'Selected text removed'};}
  const wrapLines=!!options.paragraph||multiline||!!options.autoWrap;
  if(wrapLines&&!compatible)throw new Error('Line breaks require horizontal text. Select an unrotated text area.');
  const frame=compatible?planTextFrame(doc.inspect(pageIndex,1.5),selected,options,wrapLines,options.autoWrap):undefined;
  if(options.autoWrap&&!frame)throw new Error('This text has a fixed position. Use a shorter line or a smaller type size.');
  if(!frame&&(options.dx||options.dy||options.width||options.underline||options.align&&options.align!=='left'))
    throw new Error('This page supports fixed-position edits only. Reset the box and try again.');
  if(frame)editRegions.push(frame.region);
  const requested=options.size??main.size??12;
  const status=(font:string,actual:number)=>font+' · '+Number(actual.toFixed(2))+' pt'+(Math.abs(actual-requested)>.01?' (fit from '+Number(requested.toFixed(2))+' pt)':'');
  const columnWidth=compatible?Math.max(...selected.map(o=>o.layout!.right))-Math.min(...selected.map(o=>o.layout!.left)):0;
  const steps=[...new Set(selected.map(o=>o.layout?.baseline??0))].sort((a,b)=>b-a);
  const leading=options.lineHeight??(steps.length>1?Math.max(.9,Math.min(3,(steps[0]-steps[1])/(main.size??12)/(main.matrix?.[3]??1))):1.25);
  if(!Number.isFinite(leading)||leading<.9||leading>3)throw new Error('Choose line spacing between 0.9 and 3.');
  if(simple&&!missing.length&&!selected.some(o=>o.members)&&(!wrapLines||frame)){
   let actual=requested;
   if(compatible){
    actual=doc.replaceFlow(pageIndex,indices,value,{...options,width:frame?.width??columnWidth,height:wrapLines?frame?.height:undefined,singleLine:!wrapLines,leading});
   }else if(selected.length===1)doc.replace(pageIndex,main.index,value,options.fit);
   else throw new Error('Select one text object to preserve this mixed style.');
   const output=doc.save();
   await validateWrittenText(output,pageIndex,value,editRegions);
   await verifyEditedRegion(bytes,output,pageIndex,editRegions);
   return{bytes:output,fontStatus:status('Original font preserved',actual)};
  }
  if(selected.some(o=>o.clipped))throw new Error('This text is clipped by graphics. Keep its original font for a fixed edit.');
  let preferred=options.font??(options.fontId?await loadEditingFont(options.fontId):undefined);if(!preferred&&!missing.length){const data=doc.fontBytes(pageIndex,main.index);if(data)try{preferred=validateEditingFont(data,main.font,main.fontEmbedded?'original':'substitute');}catch{/* Use explicit, embeddable fallback. */}}
  const fonts=await resolveEditingFonts(value,preferred),fontStatus=preferred?.id==='original'?'Original font shaped':`Replacement font: ${[...new Set(value.split(/\r?\n/u).flatMap(line=>shapeLine(line,fonts,options.direction).runs.map(run=>run.font.name)))].join(', ')}`;
  const source=await PDFDocument.load(bytes),sourcePage=source.getPage(pageIndex),matrix=main.matrix??[1,0,0,1,main.layout?.left??0,main.layout?.baseline??0],sx=Math.hypot(matrix[0],matrix[1]),sy=Math.hypot(matrix[2],matrix[3]);if(sx<.00001||sy<.00001)throw new Error('This text has an invalid transform.');
  let size=options.size??main.size??12;const width=frame?.width??(compatible?columnWidth:main.width*(sourcePage.getRotation().angle%180?sourcePage.getHeight():sourcePage.getWidth())),height=(frame?(wrapLines?frame.height:Math.max(frame.height,size*sy*1.12)):undefined)??(compatible?Math.max(...selected.map(o=>o.layout!.top))-Math.min(...selected.map(o=>o.layout!.bottom)):main.height*(sourcePage.getRotation().angle%180?sourcePage.getWidth():sourcePage.getHeight())),localWidth=width/sx;const lineFactor=leading;if(!Number.isFinite(lineFactor)||lineFactor<.9||lineFactor>3)throw new Error('Choose line spacing between 0.9 and 3.');
  function layout(testSize:number){const lines=wrapLines?wrap(value,localWidth,fonts,testSize,options):[value];let minY=Infinity,maxY=-Infinity,maxX=0,minX=0;for(let line=0;line<lines.length;line++){const shape=shapeLine(lines[line],fonts,options.direction,(options.spacing??0)/testSize);for(const run of shape.runs){const units=parse(run.font).unitsPerEm;let x=run.x*testSize,y=-line*testSize*lineFactor;for(let i=0;i<run.run.glyphs.length;i++){const box=run.run.glyphs[i].bbox,pos=run.run.positions[i],dx=x+pos.xOffset/units*testSize,dy=y+pos.yOffset/units*testSize;minY=Math.min(minY,dy+box.minY/units*testSize);maxY=Math.max(maxY,dy+box.maxY/units*testSize);minX=Math.min(minX,dx+box.minX/units*testSize);maxX=Math.max(maxX,dx+box.maxX/units*testSize);x+=pos.xAdvance/units*testSize+(options.spacing??0);y+=pos.yAdvance/units*testSize;}}}return{lines,minY,maxY,minX,maxX,height:maxY-minY,width:maxX-minX};}
  let plan=layout(size);const minimum=size*.5;while((plan.width*sx>width+.5||plan.height*sy>height+.5)&&options.fit&&size>minimum+.01){size=Math.max(minimum,size*.95);plan=layout(size);}if(plan.width*sx>width+.5||plan.height*sy>height+.5)throw new Error(options.fit?'This replacement would be too small. Shorten it or select a larger paragraph.':'The replacement exceeds the selected area. Enable Fit text.');
  doc.removeObjects(pageIndex,indices);const pdf=await PDFDocument.load(doc.save());pdf.registerFontkit(fontkit);const page=pdf.getPage(pageIndex),base=[...matrix];if(compatible){base[4]=Math.min(...selected.map(o=>o.layout!.left));const top=Math.max(...selected.map(o=>o.layout!.top));base[5]=top-plan.maxY*sy-(options.dy??0);base[4]+=options.dx??0;}else{const adjust=-plan.minX;base[4]+=matrix[0]*adjust;base[5]+=matrix[1]*adjust;}
  const embedded=new Map<EditingFont,PDFFont>();for(let i=0;i<plan.lines.length;i++){if(!plan.lines[i])continue;const position=[...base];
   if(frame)position[4]+=offsetForAlignment(options.align,width-lineWidth(plan.lines[i],fonts,size,options.direction,options.spacing??0)*sx);
   position[4]-=base[2]*i*size*lineFactor;position[5]-=base[3]*i*size*lineFactor;await drawShapedLine(pdf,page,plan.lines[i],fonts,position,size,options.color??main.color??'#000000',options,embedded);}const output=await pdf.save();await validateWrittenText(output,pageIndex,value,editRegions);await verifyEditedRegion(bytes,output,pageIndex,editRegions);return{bytes:output,fontStatus:status(fontStatus,size)};
 }finally{doc.close();}
}
