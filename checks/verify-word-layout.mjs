import assert from 'node:assert/strict';
import {PDFDocument,rgb,degrees,PDFName,PDFString} from 'pdf-lib';
import {createCanvas,DOMMatrix,ImageData,Path2D} from '@napi-rs/canvas';
import JSZip from 'jszip';
import {build} from 'vite';
import fontkit from '@pdf-lib/fontkit';
import {readFileSync} from 'node:fs';
Object.assign(globalThis,{DOMMatrix,ImageData,Path2D});globalThis.pdfjsWorker=await import('pdfjs-dist/build/pdf.worker.mjs');
globalThis.document={createElement(name){assert.equal(name,'canvas');const c=createCanvas(1,1);c.toBlob=cb=>cb(new Blob([c.toBuffer('image/png')],{type:'image/png'}));return c;}};
await build({configFile:false,logLevel:'error',build:{ssr:'lib/word-conversion.ts',outDir:'.word-layout-check',emptyOutDir:true,rollupOptions:{output:{entryFileNames:'word.mjs'}}}});
await build({configFile:false,logLevel:'error',build:{ssr:'lib/word-layout.ts',outDir:'.word-layout-check',emptyOutDir:false,rollupOptions:{output:{entryFileNames:'layout.mjs'}}}});
const {convertWord}=await import('../.word-layout-check/word.mjs'),{taggedTables,ruledTables}=await import('../.word-layout-check/layout.mjs');
const pdf=await PDFDocument.create();pdf.registerFontkit(fontkit);const font=await pdf.embedFont(readFileSync(new URL('../standard_fonts/LiberationSans-Regular.ttf',import.meta.resolve('pdfjs-dist/build/pdf.mjs')))),p=pdf.addPage([612,792]);p.drawText('Mixed content fixture',{x:40,y:750,font,size:18});
for(const x of [40,160,280,400])p.drawLine({start:{x,y:600},end:{x,y:680},thickness:1});
for(const y of [600,640,680])p.drawLine({start:{x:40,y},end:{x:400,y},thickness:1});
for(let row=0;row<2;row++)for(let col=0;col<3;col++)p.drawText(`Cell ${row}-${col}`,{x:48+120*col,y:654-40*row,font,size:12});
const raster=createCanvas(400,200),ctx=raster.getContext('2d');ctx.fillStyle='#fa4365';ctx.fillRect(0,0,400,200);ctx.fillStyle='#135ee0';ctx.fillRect(200,0,200,200);const image=await pdf.embedPng(raster.toBuffer('image/png'));p.drawImage(image,{x:40,y:470,width:100,height:50});
p.drawRectangle({x:220,y:440,width:160,height:100,color:rgb(.9,.8,1),borderColor:rgb(.3,.1,.6),borderWidth:2});p.drawText('Diagram label',{x:235,y:480,font,size:12});
p.drawText('Website link',{x:40,y:400,font,size:12});const annotation=pdf.context.register(pdf.context.obj({Type:'Annot',Subtype:'Link',Rect:[40,396,130,414],A:{Type:'Action',S:'URI',URI:PDFString.of('https://pdf-studio.in/')}}));p.node.set(PDFName.of('Annots'),pdf.context.obj([annotation]));
const rotated=pdf.addPage([612,792]);rotated.drawText('Rotated picture',{x:40,y:750,font,size:18});rotated.drawImage(image,{x:250,y:350,width:100,height:50,rotate:degrees(90)});
const drawing=pdf.addPage([612,792]);drawing.drawCircle({x:250,y:400,size:70,color:rgb(1,.2,.2)});pdf.addPage([612,792]);
const bytes=await pdf.save();
// Separate PDF.js operator and display requests can resolve original pixels in either order.
const {OPS,getDocument}=await import('pdfjs-dist'),probe=await getDocument({data:bytes.slice()}).promise;
const probePage=await probe.getPage(1),proto=Object.getPrototypeOf(probePage.objs);
const opList=await probePage.getOperatorList(),imageId=opList.argsArray[opList.fnArray.indexOf(OPS.paintImageXObject)]?.[0];
assert.equal(typeof imageId,'string','Mixed fixture exposes a source-image reference');
await probe.destroy();
const originalGet=proto.get,originalResolve=proto.resolve,pendingImages=new Map();let delayedImageReads=0;
// Register the callback and the decoded pixels independently. PDF.js can deliver
// either first. Release the real pixels asynchronously only once both are ready.
function delayImage(store, event) {
 const entry={...pendingImages.get(store),...event};
 if(!entry.requested||!entry.image){pendingImages.set(store,entry);return;}
 pendingImages.delete(store);
 delayedImageReads++;
 queueMicrotask(()=>originalResolve.call(store,imageId,entry.image));
}
proto.resolve=function(id,value){
 if(id===imageId&&value?.width===400){delayImage(this,{image:value});return;}
 return originalResolve.call(this,id,value);
};
proto.get=function(id,callback){
 const result=originalGet.call(this,id,callback);
 if(id===imageId&&callback)delayImage(this,{requested:true});
 return result;
};
let out;
try{out=await convertWord(bytes,'mixed',{wordOCR:'off'},()=>{},undefined,4);}
finally{proto.get=originalGet;proto.resolve=originalResolve;pendingImages.clear();}
assert.equal(delayedImageReads,1,'The delayed source image was awaited');
const zip=await JSZip.loadAsync(await out.blob.arrayBuffer()),xml=await zip.file('word/document.xml').async('string');
assert.equal((xml.match(/<w:sectPr>/g)||[]).length,4);assert.equal((xml.match(/<w:tbl>/g)||[]).length,1);assert.equal((xml.match(/<w:tc>/g)||[]).length,6);
for(let r=0;r<2;r++)for(let c=0;c<3;c++)assert.equal(xml.split(`Cell ${r}-${c}</w:t>`).length-1,1);
assert(xml.includes('Mixed content fixture'));assert(!xml.includes('Diagram label</w:t>'));assert(xml.includes('<w:hyperlink '));
assert((await zip.file('word/_rels/document.xml.rels').async('string')).includes('https://pdf-studio.in/'));
const media=await Promise.all(Object.keys(zip.files).filter(n=>/word\/media\/.*\.png$/.test(n)).map(n=>zip.file(n).async('uint8array')));assert(media.length>=4);assert(media.some(data=>new DataView(data.buffer,data.byteOffset).getUint32(16)===400&&new DataView(data.buffer,data.byteOffset).getUint32(20)===200),'Original source pixel dimensions retained');assert(out.report.includes('1 tagged or ruled tables'));assert(out.report.includes('1 images from source pixels'));assert(out.report.includes('1 blank pages'));
const run=(text,x,y,id)=>({text,x,y,width:30,size:12,font:'Arial',bold:false,italic:false,rtl:false,marked:[id]});
const tagged=[run('A',40,50,'a'),run('B',160,50,'b'),run('C',40,90,'c'),run('D',160,90,'d')],tree={role:'Table',children:[{role:'TR',children:[{role:'TH',children:[{id:'a'}]},{role:'TH',children:[{id:'b'}]}]},{role:'TR',children:[{role:'TD',children:[{id:'c'}]},{role:'TD',children:[{id:'d'}]}]}]};assert.equal(taggedTables(tree,tagged).length,1);assert.deepEqual(taggedTables(tree,tagged)[0].cells.map(row=>row.map(c=>c[0].text)),[['A','B'],['C','D']]);
assert.equal(ruledTables([{x1:40,y1:50,x2:400,y2:50}],tagged).length,0,'A divider must not become a table');
const ac=new AbortController();ac.abort();await assert.rejects(()=>convertWord(bytes,'cancelled',{},()=>{},ac.signal,4));
await assert.rejects(()=>convertWord(bytes,'wrong-count',{},()=>{},undefined,5),/expected 5 pages/);
console.log('PASS mixed-content conversion: editable ruled/tagged tables, unique cell text, original image pixels, rotated image/labelled vector/artwork-only fallback, hyperlinks, blank retention, cancellation and page-count guard');
// Cleanup guards: ambiguous structure must not duplicate or discard text.
const boundary=[run('On boundary',145,68,'edge')];boundary[0].width=30;const seg=[];for(const x of [40,160,280])seg.push({x1:x,y1:40,x2:x,y2:120});for(const y of [40,80,120])seg.push({x1:40,y1:y,x2:280,y2:y});const boundaryRuns=[...boundary,run('L',50,68,'l'),run('R',170,68,'r'),run('B',50,108,'bottom'),run('BR',170,108,'bottom-right')];const boundaryTable=ruledTables(seg,boundaryRuns);assert.equal(boundaryTable.length,1);assert.equal(boundaryTable[0].cells.flat(2).filter(r=>r===boundary[0]).length,1,'Boundary words assigned to one cell');
const ambiguous=structuredClone(tree);ambiguous.children[0].children[1].children=[{id:'a'}];assert.equal(taggedTables(ambiguous,tagged).length,0,'Ambiguous marked-content IDs use fallback');
const {preserveRegionContent,wordGeometry}=await import('../.word-layout-check/layout.mjs');const crossing=run('Complete crossing word',90,110,'crossing');crossing.width=80;const expanded=preserveRegionContent([{x:100,y:90,width:40,height:35}],[crossing],[],612,792);assert(expanded[0].x<=crossing.x&&expanded[0].x+expanded[0].width>=crossing.x+crossing.width,'Graphic crops retain complete crossing words');
const repeated=wordGeometry({fnArray:[OPS.paintImageXObjectRepeat],argsArray:[['repeat',100,50,[40,100]]]},OPS,[1,0,0,-1,0,792],612,792);assert(repeated.hasRaster,'Repeated images are not misclassified as vector-only pages');
const {packWordPages}=await import('../.word-layout-check/word.mjs');const tinyZIP=await JSZip.loadAsync(await(await packWordPages([{width:40,height:50,runs:[],graphics:[{box:{x:0,y:0,width:40,height:50},data:media[0]}]}])).arrayBuffer()),tinyXML=await tinyZIP.file('word/document.xml').async('string');assert(!/cx="-\d|cy="-\d/.test(tinyXML),'Small pages have positive graphic extents');
const unmatched=run('Keep untagged text',70,65,'extra'),tableZIP=await JSZip.loadAsync(await(await packWordPages([{width:612,height:792,runs:[...tagged,unmatched],tables:taggedTables(tree,tagged)}])).arrayBuffer()),tableXML=await tableZIP.file('word/document.xml').async('string');assert(tableXML.includes('Keep untagged text'),'Text inside a table box but outside tagged cells must survive');
console.log('PASS cleanup guards: unique cell boundaries, ambiguous tags, complete crop labels, repeated raster classification, small-page sizing and unmatched table text');
