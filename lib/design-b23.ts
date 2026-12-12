export const designB23Slugs=['css-bento-grid','css-type-scale','code-to-image'] as const;
export type DesignB23Slug=typeof designB23Slugs[number];
export function isDesignB23(slug:string):slug is DesignB23Slug{return designB23Slugs.some(x=>x===slug);}
export type Tile={label:string;col:number;row:number;wide:number;tall:number;tablet:number;mobile:number};
export type Bento={columns:number;tablet:number;mobile:number;gap:number;tiles:Tile[]};
export const bentoSample:Bento={columns:4,tablet:2,mobile:1,gap:16,tiles:[{label:'Portfolio',col:1,row:1,wide:2,tall:2,tablet:2,mobile:1},{label:'Selected work',col:3,row:1,wide:2,tall:1,tablet:2,mobile:1},{label:'About',col:3,row:2,wide:1,tall:1,tablet:1,mobile:1},{label:'Contact',col:4,row:2,wide:1,tall:1,tablet:1,mobile:1}]};
function whole(value:unknown,min:number,max:number,label:string){
 if(typeof value!=='number'||!Number.isInteger(value)||value<min||value>max)throw Error(label+' must be a whole number from '+min+' to '+max+'.');
 return value;
}
function map(value:unknown):Record<string,unknown>{if(value===null||typeof value!=='object'||Array.isArray(value))throw Error('Enter an object with the listed settings.');return value as Record<string,unknown>;}
function fromJson(raw:string):unknown{if(raw.length>16384)throw Error('Use at most 16,384 characters.');try{return JSON.parse(raw);}catch{throw Error('Paste valid JSON with the listed settings.');}}
function hasControl(text:string,allowLineBreaks:boolean){
 return Array.from(text).some(x=>{const n=x.charCodeAt(0);return n===127||(n<32&&!(allowLineBreaks&&(n===9||n===10||n===13)));});
}
const escapeHtml=(raw:string)=>raw.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]??c);
export function buildBento(value:unknown){
 const b=map(value),columns=whole(b.columns,1,8,'Desktop columns'),tablet=whole(b.tablet,1,columns,'Tablet columns'),mobile=whole(b.mobile,1,tablet,'Mobile columns'),gap=whole(b.gap,0,48,'Gap');
 if(!Array.isArray(b.tiles)||b.tiles.length<1||b.tiles.length>12)throw Error('Add between 1 and 12 cards.');
 const occupied=new Set<number>();
 const tiles=b.tiles.map((entry:unknown,i):Tile=>{
  const t=map(entry),n='Card '+(i+1),col=whole(t.col,1,columns,n+' column'),row=whole(t.row,1,12,n+' row'),wide=whole(t.wide,1,columns-col+1,n+' desktop width'),tall=whole(t.tall,1,13-row,n+' desktop height');
  if(typeof t.label!=='string'||!t.label.trim()||t.label.length>80||hasControl(t.label,false))throw Error(n+' needs a one-line label of up to 80 characters.');
  for(let r=row;r<row+tall;r++)for(let c=col;c<col+wide;c++){const k=r*16+c;if(occupied.has(k))throw Error(n+' overlaps another card on desktop.');occupied.add(k);}
  return {label:t.label.trim(),col,row,wide,tall,tablet:whole(t.tablet,1,tablet,n+' tablet width'),mobile:whole(t.mobile,1,mobile,n+' mobile width')};
 });
 const css=['.tile-grid {','  display: grid;', '  grid-template-columns: repeat('+columns+', minmax(0, 1fr));','  grid-auto-rows: minmax(5rem, auto);','  gap: '+gap+'px;','}','.tile-grid > article { padding: 1rem; border: 1px solid #a5aac0; border-radius: 1rem; overflow-wrap: anywhere; }',
  ...tiles.map((t,i)=>'.tile-'+(i+1)+' { grid-column: '+t.col+' / span '+t.wide+'; grid-row: '+t.row+' / span '+t.tall+'; }'),
  ...([[800,tablet,'tablet'],[480,mobile,'mobile']] as const).flatMap(([limit,n,mode])=>['@media (max-width: '+limit+'px) {','  .tile-grid { grid-template-columns: repeat('+n+', minmax(0, 1fr)); }',...tiles.map((t,i)=>'  .tile-'+(i+1)+' { grid-column: auto / span '+t[mode]+'; grid-row: auto; }'),'}'])].join('\n');
 const html='<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Responsive cards</title>\n<style>\n'+css+'\n</style></head><body>\n<main class="tile-grid" aria-label="Responsive cards">\n'+tiles.map((t,i)=>'  <article class="tile-'+(i+1)+'">'+escapeHtml(t.label)+'</article>').join('\n')+'\n</main>\n</body></html>\n';
 return {columns,tablet,mobile,gap,tiles,css,html};
}
export const exportBento=(text:string)=>buildBento(fromJson(text)).css;

export type Scale={base:number;ratio:number;lower:number;upper:number;unit:'px'|'rem';root:number};
export const scaleSample:Scale={base:16,ratio:1.25,lower:1,upper:3,unit:'px',root:16};
function decimal(value:unknown,min:number,max:number,label:string){
 if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max)throw Error(label+' must be from '+min+' to '+max+'.');return value;
}
export function buildScale(value:unknown){
 const s=map(value),base=decimal(s.base,8,64,'Base size'),ratio=decimal(s.ratio,1.05,2,'Ratio'),lower=whole(s.lower,0,4,'Smaller steps'),upper=whole(s.upper,0,6,'Larger steps'),root=decimal(s.root,8,32,'Root size'),unit=s.unit;
 if(unit!=='px'&&unit!=='rem')throw Error('Choose px or rem.');
 const steps=Array.from({length: lower+upper+1},(_,i)=>{
  const step=i-lower,px=base*ratio**step;return {name:step<0?'--type-minus-'+-step:step>0?'--type-plus-'+step:'--type-base',value:Number((unit==='rem'?px/root:px).toFixed(4))+unit,px};
 });
 return {steps,css:':root {\n'+steps.map(t=>'  '+t.name+': '+t.value+';').join('\n')+'\n}'};
}
export const exportScale=(text:string)=>buildScale(fromJson(text)).css;

type ColorRole='plain'|'keyword'|'string'|'number'|'comment';
type Token={role:ColorRole;text:string};
type CodeOptions={language:'js'|'json'|'plain';theme:'dark'|'light';numbered:boolean;source:string};
export const codeSample:CodeOptions={language:'js',theme:'dark',numbered:true,source:'const items = [2, 4];\n  // double each value\n  return items.map(n => n * 2);'};
const JS=/^(?:const|let|var|function|return|if|else|for|while|class|new|import|export|from|async|await|throw|true|false|null|undefined)\b/;
const JSON_WORD=/^(?:true|false|null)\b/;
function stringSize(text:string){
 const quote=text[0];for(let i=1;i<text.length;i++){if(text[i]==='\\'){i++;continue;}if(text[i]===quote)return i+1;}
 return text.length;
}
export function buildCode(value:unknown){
 const c=map(value),language=c.language,theme=c.theme,numbered=c.numbered,source=c.source;
 if(language!=='js'&&language!=='json'&&language!=='plain')throw Error('Choose JavaScript, JSON or plain text.');
 if(theme!=='dark'&&theme!=='light')throw Error('Choose light or dark.');
 if(typeof numbered!=='boolean')throw Error('Choose whether to show line numbers.');
 if(typeof source!=='string'||!source.trim()||source.length>6500||hasControl(source,true))throw Error('Enter up to 6,500 characters of plain code or text.');
 const lines=source.replace(/\r\n?/g,'\n').replace(/\t/g,'    ').split('\n');
 if(lines.length>52||lines.some(x=>x.length>140))throw Error('Use at most 52 lines and 140 characters on each line after tabs are expanded.');
 const totals={plain:0,keyword:0,string:0,number:0,comment:0};
 const tokens=lines.map(line=>{
  const out:Token[]=[];
  while(line.length){
   const role:ColorRole=language==='plain'?'plain':language==='js'&&line.startsWith('//')?'comment':line.startsWith('"')||(language==='js'&&(line.startsWith("'")||line.startsWith('\x60')))?'string':((language==='js'?JS:JSON_WORD).test(line))?'keyword':/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?\b/.test(line)?'number':'plain';
   const size=language==='plain'||role==='comment'?line.length:role==='string'?stringSize(line):role==='keyword'?(line.match(language==='js'?JS:JSON_WORD)?.[0].length??1):role==='number'?(line.match(/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?\b/)?.[0].length??1):(line.match(/^[\w$]+|^[^\x20-\x7e]+/u)?.[0].length??1);
   const text=line.slice(0,size);line=line.slice(size);
   if(out.at(-1)?.role===role&&role==='plain')out.at(-1)!.text+=text;else out.push({role,text});
   if(role!=='plain')totals[role]++;
  }
  totals.plain+=out.filter(x=>x.role==='plain').length;
  return out;
 });
 return {tokens,totals,theme:theme as CodeOptions['theme'],numbered,lines};
}
export function codeReport(text:string){
 const c=buildCode(fromJson(text));return JSON.stringify({lines:c.lines.length,theme:c.theme,lineNumbers:c.numbered,keywords:c.totals.keyword,strings:c.totals.string,numbers:c.totals.number,comments:c.totals.comment},null,2);
}
const colors={dark:{page:'#181b32',panel:'#242944',plain:'#e8ebff',keyword:'#d6b2ff',string:'#a3e9bf',number:'#ffc98d',comment:'#b3bedf'},light:{page:'#e9edf9',panel:'#ffffff',plain:'#19213b',keyword:'#6d2399',string:'#136042',number:'#8a390a',comment:'#4d5f80'}};
export function paintCode(canvas:HTMLCanvasElement,result:ReturnType<typeof buildCode>){
 const theme=colors[result.theme],gutter=result.numbered?46:0,pad=26,row=24,font='16px ui-monospace, SFMono-Regular, Consolas, monospace';
 const context=canvas.getContext('2d');if(!context)throw Error('This browser could not open the canvas.');
 context.font=font;
 const width=Math.max(300,Math.ceil(Math.max(...result.lines.map(s=>context.measureText(s).width)))+gutter+pad*2),height=result.lines.length*row+pad*2;
 if(width>3600)throw Error('Shorten the widest line before making the image.');
 canvas.width=width;canvas.height=height; context.fillStyle=theme.page; context.fillRect(0,0,width,height);
 context.fillStyle=theme.panel;context.fillRect(8,8,width-16,height-16);
 context.font=font;context.textBaseline='top';
 result.tokens.forEach((line,i)=>{
  let x=pad+gutter;const y=pad+i*row;
  if(result.numbered){context.fillStyle=theme.comment;context.fillText(String(i+1),pad,y);}
  for(const token of line){context.fillStyle=theme[token.role];context.fillText(token.text,x,y);x+=context.measureText(token.text).width;}
 });
 return {width,height};
}
