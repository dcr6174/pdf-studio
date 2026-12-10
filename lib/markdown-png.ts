export const pngThemes = {
 paper: { background:'#fffaf0', text:'#222126', accent:'#17665e', code:'#eee7d9' },
 ink: { background:'#152139', text:'#eef4ff', accent:'#9ee7d6', code:'#273753' },
 orchid: { background:'#faf3ff', text:'#28183a', accent:'#773bb2', code:'#eee2f9' },
} as const;
export const pngFonts = { sans:'system-ui, sans-serif', serif:'Georgia, serif', mono:'monospace' } as const;
export type PngOptions = { width:number; theme:keyof typeof pngThemes; font:keyof typeof pngFonts };
type Block = { kind:'body'|'code'|'quote'|'list'|'heading'|'space'; text:string; level?:number };
export const maxMarkdownLength = 12000;
const maxLines = 250;
const maxHeight = 4000;

function parse(source:string):Block[] {
 if (!source.trim()) throw new Error('Enter Markdown to make an image.');
 if(source.length > maxMarkdownLength) throw new Error('Use 12,000 characters or fewer.');
 const lines=source.trimEnd().replace(/\r\n?/g,'\n').split('\n');
 if(lines.length > maxLines) throw new Error('Use 250 lines or fewer.');
 const blocks:Block[]=[];
 let fence:string|undefined, code:string[]=[];
 for(const line of lines) {
  if(fence) {
   const close=line.match(/^ {0,3}(`{3,}|~{3,})\s*$/)?.[1];
   if(close?.[0]===fence[0] && close.length>=fence.length) { blocks.push({kind:'code',text:code.join('\n')}); code=[]; fence=undefined; }
   else code.push(line.replace(/\t/g,'    '));
   continue;
  }
  const opener=line.match(/^ {0,3}(`{3,}|~{3,})\s*[\w+-]*\s*$/)?.[1];
  if(opener){ fence=opener; continue; }
  const heading=line.match(/^ {0,3}(#{1,6})\s+(.+)$/);
  const list=line.match(/^ {0,3}([-+*]|\d{1,9}[.)])\s+(.*)$/);
  const quote=line.match(/^ {0,3}>\s?(.*)$/);
  if(!line.trim()){ if(blocks.at(-1)?.kind!=='space') blocks.push({kind:'space',text:''}); }
  else if(heading) blocks.push({kind:'heading',text:heading[2],level:heading[1].length});
  else if(list) blocks.push({kind:'list',text:(list[1].length===1?'•':list[1])+'  '+list[2]});
  else if(quote) blocks.push({kind:'quote',text:quote[1]});
  else blocks.push({kind:'body',text:line});
 }
 if(fence) throw new Error('Close the fenced code block before making your image.');
 if(!blocks.some(block=>block.kind!=='space')) throw new Error('Enter Markdown to make an image.');
 return blocks;
}

function wrap(ctx:CanvasRenderingContext2D, text:string, limit:number, code:boolean) {
 const rows:string[]=[];
 for (const line of text.split('\n')) {
  let row='';
  for (const token of line.match(/\S+|\s+/gu) ?? []) {
   if(ctx.measureText(row+token).width<=limit){ row+=token; continue; }
   if(row.trim() || code){ rows.push(code?row:row.trimEnd()); row=''; }
   if(!code && !token.trim()) continue;
   if(ctx.measureText(token).width<=limit){ row=token; continue; }
   const graphemes=new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(token);
   for(const {segment} of graphemes){
    if(row && ctx.measureText(row+segment).width>limit){ rows.push(row); row=''; }
    row+=segment;
   }
  }
  rows.push(code?row:row.trimEnd());
 }
 return rows;
}

export function renderMarkdownPng(canvas:HTMLCanvasElement,source:string,opts:PngOptions){
 const {width,theme,font}=opts;
 if(![640,960,1280].includes(width) || !Object.hasOwn(pngThemes,theme) || !Object.hasOwn(pngFonts,font)) throw new Error('Choose a supported image width, color theme and font.');
 const blocks=parse(source);
 const ctx=canvas.getContext('2d');
 if(!ctx) throw new Error('This browser couldn’t prepare the image. Close other tabs or try another browser.');
 const pad=32;
 let top=pad;
 const layout=[];
 for(const block of blocks){
  const {kind}=block;
  if(kind==='space'){ top+=13; continue; }
  const code=kind==='code', quote=kind==='quote', heading=kind==='heading';
  const inset=code?14:quote?16:kind==='list'?8:0;
  const size=heading?Math.max(21,37-3*(block.level??1)):code?17:20;
  const cssFont=(heading?'700 ':'400 ')+size+'px '+(code?pngFonts.mono:pngFonts[font]);
  ctx.font=cssFont;
  const rows=wrap(ctx,block.text,width-2*pad-2*inset,code);
  const step=Math.ceil(size*1.45), height=rows.length*step+(code?22:0);
  layout.push({kind,top,rows,step,height,inset,cssFont});
  top+=height+(heading?9:5);
  if(top+pad>maxHeight) throw new Error('This image would exceed 4,000 pixels in height. Use a wider image or split the note.');
 }
 const height=top+pad, colors=pngThemes[theme];
 try {
  canvas.width=width; canvas.height=height;
  ctx.fillStyle=colors.background; ctx.fillRect(0,0,width,height);
  ctx.textBaseline='middle';
  for(const row of layout){
   ctx.font=row.cssFont;
   if(row.kind==='code'){ctx.fillStyle=colors.code;ctx.fillRect(pad,row.top,width-2*pad,row.height);}
   if(row.kind==='quote'){ctx.fillStyle=colors.accent;ctx.fillRect(pad,row.top,4,row.height);}
   ctx.fillStyle=row.kind==='heading'?colors.accent:colors.text;
   row.rows.forEach((line,index)=>ctx.fillText(line,pad+row.inset,row.top+(row.kind==='code'?11:0)+row.step*(index+0.5),width-2*pad-2*row.inset));
  }
 } catch { throw new Error('The browser couldn’t draw the image. Try 640 pixels wide or split the note.'); }
 return {width,height};
}

export function encodeMarkdownPng(canvas:HTMLCanvasElement){
 return new Promise<Blob>((resolve,reject)=>{
  const fail=()=>reject(new Error('The browser couldn’t save this image. Try 640 pixels wide or split the note.'));
  try { canvas.toBlob(blob=>{ if(blob?.type==='image/png'&&blob.size) resolve(blob); else fail(); },'image/png'); }
  catch {fail();}
 });
}
