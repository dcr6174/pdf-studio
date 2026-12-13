import runtime from './vendor/regenerator/runtime.js';
const textRuntime=globalThis as typeof globalThis&{regeneratorRuntime?:unknown};textRuntime.regeneratorRuntime??=runtime;
export function decodeTextFile(bytes:Uint8Array){
 let encoding='utf-8';if(bytes[0]===0xff&&bytes[1]===0xfe)encoding='utf-16le';else if(bytes[0]===0xfe&&bytes[1]===0xff)encoding='utf-16be';
 try{const text=new TextDecoder(encoding,{fatal:true}).decode(bytes);if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text))throw new Error('Binary content');return text;}catch{throw new Error('This text file is not supported Unicode text. Save it as UTF-8, or UTF-16 with a byte-order mark, then try again. Your current workspace is retained.');}
}
export async function textToPDF(text:string,fontBytes:Uint8Array,options:{size?:number;paper?:string;signal?:AbortSignal;stationery?:{ink:string;logo?:string;summary?:string}}={}){
 options.signal?.throwIfAborted();if(text.length>5000000)throw new Error('This text is too large for browser conversion. Use fewer than 5 million characters or split it into smaller documents.');
 if(!text.trim())throw new Error('Type some text or open a text file before creating your PDF.');
 if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text))throw new Error('Remove unsupported control characters from the text.');
 const size=options.size??11;if(!Number.isFinite(size)||size<6||size>36)throw new Error('Choose a font size from 6 to 36 points.');
 const {PDFDocument,rgb}=await import('pdf-lib');const {default:fontkit}=await import('@pdf-lib/fontkit');const doc=await PDFDocument.create();doc.registerFontkit(fontkit);const font=await doc.embedFont(fontBytes,{subset:true});const fonts=[font],coverage=[new Set(font.getCharacterSet())];
 const ignored=(c:string)=>/[\n\r\t\u200c\u200d\ufe0e\ufe0f]/u.test(c);
 const characters=coverage[0];
 const missing=[...new Set([...text].filter(c=>!ignored(c)&&!characters.has(c.codePointAt(0)!)))];if(missing.length){const {resolveEditingFonts}=await import('./text-fonts');const fallbacks=await resolveEditingFonts(text,{id:'sans',name:'Document font',bytes:fontBytes});options.signal?.throwIfAborted();for(const fallback of fallbacks){if(fallback.id==='sans')continue;const embedded=await doc.embedFont(fallback.bytes,{subset:fallback.subset??true});fonts.push(embedded);coverage.push(new Set(embedded.getCharacterSet()));}}
 const segmenter=new Intl.Segmenter('und',{granularity:'grapheme'}),clusters=(value:string)=>Array.from(segmenter.segment(value),v=>v.segment);
 const runs=(value:string)=>{const result:{text:string;font:typeof font}[]=[];for(const cluster of clusters(value)){const index=coverage.findIndex(set=>[...cluster].every(c=>ignored(c)||set.has(c.codePointAt(0)!)));if(index<0)throw new Error('No available font supports these characters: '+cluster);const chosen=fonts[index],last=result[result.length-1];if(last?.font===chosen)last.text+=cluster;else result.push({text:cluster,font:chosen});}return result;};
 const widthOf=(value:string)=>runs(value).reduce((width,run)=>width+run.font.widthOfTextAtSize(run.text,size),0);
 const [width,height]=options.paper==='letter'?[612,792]:[595.28,841.89],margin=50,lineHeight=size*1.4,maxWidth=width-2*margin;let page=doc.addPage([width,height]),y=height-margin-size;
 // Business exports share the same Unicode wrapping as plain documents.
 const stationery=options.stationery;
 if(stationery){
  const {ink,logo,summary}=stationery;
  const accent=rgb(parseInt(ink.slice(1,3),16)/255,parseInt(ink.slice(3,5),16)/255,parseInt(ink.slice(5,7),16)/255);
  const [heading,...body]=text.split('\n');
  text=body.join('\n');
  doc.setTitle(heading);
  page.drawRectangle({x:0,y:height-9,width,height:9,color:accent});
  if(logo){
   const image=await doc.embedPng(logo),dims=image.scaleToFit(102,44);
   page.drawImage(image,{x:width-margin-dims.width,y:height-margin-40,...dims});
  }
  page.drawText(heading,{font,x:margin,y:height-margin-24,size:21,color:accent});
  y=height-margin-67;
  if(summary){
   page.drawRectangle({x:margin,y:y-9,width:maxWidth,height:32,color:accent});
   page.drawText(summary,{font,x:margin+12,y:y+1,size:12,color:rgb(1,1,1)});
   y-=35;
  }
 }
 const draw=(line:string)=>{if(y<margin){if(doc.getPageCount()>=5000)throw new Error('This text produces more than 5000 pages. Shorten it or split it into smaller documents.');page=doc.addPage([width,height]);y=height-margin-size;}if(line){let x=margin;for(const run of runs(line)){page.drawText(run.text,{x,y,size,font:run.font,color:rgb(.12,.12,.16)});x+=run.font.widthOfTextAtSize(run.text,size);}}y-=lineHeight;};
 let work=0;const cooperate=async()=>{options.signal?.throwIfAborted();await new Promise<void>(resolve=>setTimeout(resolve,0));options.signal?.throwIfAborted();};let paragraphs=0;for(const paragraph of text.replace(/\r\n?/g,'\n').replace(/\t/g,'    ').split('\n')){options.signal?.throwIfAborted();if(++paragraphs%32===0)await new Promise<void>(resolve=>setTimeout(resolve,0));let line='';for(const token of paragraph.split(/(\s+)/)){if(++work%256===0)await cooperate();if(widthOf(line+token)<=maxWidth){line+=token;continue;}if(line){draw(line.trimEnd());line='';}if(/^\s+$/.test(token))continue;for(const char of clusters(token)){if(++work%256===0)await cooperate();if(widthOf(line+char)>maxWidth){draw(line);line='';}line+=char;}}draw(line.trimEnd());}
 if(stationery){
  const pages=doc.getPages();
  for(const [i,sheet] of pages.entries()){
   const color=rgb(.31,.36,.45);
   sheet.drawLine({start:{x:margin,y:35},end:{x:width-margin,y:35},thickness:.5,color});
   sheet.drawText('Page '+(i+1)+' / '+pages.length,{x:margin,y:18,size:9,font,color});
  }
 }
 return doc.save();
}
