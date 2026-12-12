import {parseReconcileCsv} from './csv-key-reconcile.ts';
import {strictDataBytes} from './data-b34.ts';

export const dataB38Limit=256*1024;
const encoder=new TextEncoder();
export async function readB38(file:File){
 if(!file.size||file.size>dataB38Limit)throw Error('Choose a nonempty UTF-8 file up to 256 KiB.');
 return strictDataBytes(await file.arrayBuffer(),dataB38Limit);
}
function bound(s:string){
 if(!s.trim()||s.length>dataB38Limit||encoder.encode(s).length>dataB38Limit||/[\p{Surrogate}\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/u.test(s))
  throw Error('Choose nonempty UTF-8 up to 256 KiB without unsupported control characters.');
}
function makeCsv(rows:string[][],integerColumn=-1){
 let guarded=0,bytes=0;
 const text=rows.map((row,i)=>{
  const line=row.map((v,j)=>{
   if(!(i&&j===integerColumn)&&/^[\t\r\n]|^[\s\uFEFF\u200B]*[=+\-@＝＋－＠]/u.test(v)){v="'"+v;guarded++;}
   return /[,"\n\r]/.test(v)?'"'+v.replaceAll('"','""')+'"':v;
  }).join(',')+'\r\n';
  bytes+=encoder.encode(line).length;if(bytes>1024*1024)throw Error('The CSV output exceeds 1 MiB.');
  return line;
 }).join('');
 return {text,guarded};
}
export function expandIntegerRanges(source:string,start:string,end:string){
 bound(source);
 const {headers,rows}=parseReconcileCsv(source);
 const a=headers.indexOf(start),b=headers.indexOf(end);
 if(a<0||b<0||a===b||headers.includes('expanded_value')||headers.length>30||!rows.length||rows.length>1000)
  throw Error('Use two different exact headers, 1–1,000 rows, no expanded_value header, and at most 30 columns.');
 const exact=(v:string)=>{
  if(!/^-?(?:0|[1-9]\d{0,19})$/.test(v))throw Error('Use exact integer endpoints of up to 20 digits without leading zeros.');
  return BigInt(v);
 };
 let count=0;
 const output=[headers.concat('expanded_value')];
 for(const row of rows){
  const lo=exact(row[a]),hi=exact(row[b]),span=hi-lo+BigInt(1);
  if(span<BigInt(1))throw Error('Each range must be ascending.');
  if(span>BigInt(2500-count))throw Error('Expand at most 2,500 result rows.');
  count+=Number(span);
  for(let i=lo;i<=hi;i++)output.push(row.concat(i.toString()));
 }
 return {...makeCsv(output,headers.length),count};
}

type Row={group:number;cells:{text:string;rs:number;cs:number}[]};
function decodeCell(v:string){
 const names:Record<string,string>={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:'\u00a0'};
 return v.replace(/&([^;&\s]{1,20});/g,(_,key:string)=>{
  if(Object.hasOwn(names,key))return names[key];
  const cp=/^#[0-9]{1,7}$/.test(key)?Number(key.slice(1)):/^#x[0-9a-f]{1,6}$/i.test(key)?parseInt(key.slice(2),16):NaN;
  if(!Number.isInteger(cp)||cp<32||cp>0x10ffff||cp>=0x7f&&cp<=0x9f||cp>=0xd800&&cp<=0xdfff)
   throw Error('Use common text entities or printable numeric references.');
  return String.fromCodePoint(cp);
 });
}
export function htmlGridToCsv(source:string){
 bound(source);
 const scan=/<[^<>]{1,200}>|[^<]+/y,stack:string[]=[],rows:Row[]=[];
 let seen=false,group=0,implicit=0,cell:Row['cells'][number]|undefined,pos=0,tokens=0;
 while(pos<source.length){
  scan.lastIndex=pos;
  const m=scan.exec(source);if(!m||++tokens>16000)throw Error('Use one small, explicitly closed plain HTML table.');
  pos=scan.lastIndex;const t=m[0],parent=stack.at(-1);
  if(!t.startsWith('<')){
   if(cell){
    cell.text+=decodeCell(t);if(cell.text.length>4096)throw Error('Use at most 4,096 characters per cell.');
   }else if(t.trim()&&parent!=='caption')throw Error('Use text only in table cells or the caption.');
   continue;
  }
  const tag=/^<(\/?)([a-z]+)([^<>]*)>$/i.exec(t);
  if(!tag)throw Error('Unsupported table markup.');
  const name=tag[2].toLowerCase(),attr=tag[3];
  if(tag[1]){
   if(attr.trim()||name!==parent)throw Error('Close each table tag in opening order.');
   if(name==='th'||name==='td')cell=undefined;
   if(name==='thead'||name==='tbody'||name==='tfoot')implicit=0;
   stack.pop();continue;
  }
  const section=['thead','tbody','tfoot'].includes(name);
  if(!parent&&name==='table'&&!seen)seen=true;
  else if(parent==='table'&&(section||name==='caption')){if(section){group++;implicit=0;}}
  else if(name==='tr'&&(parent==='table'||['thead','tbody','tfoot'].includes(parent??''))){
   if(rows.length>=250)throw Error('Use at most 250 table rows.');
   if(parent==='table'&&!implicit)implicit=++group;
   rows.push({group:parent==='table'?implicit:group,cells:[]});
  }else if(parent==='tr'&&(name==='th'||name==='td')){
   cell={text:'',rs:1,cs:1};
   const spans=new Set<string>();let left=attr;
   while(left.trim()){
    const match=/^\s+(rowspan|colspan)\s*=\s*(?:"([1-9]\d?)"|'([1-9]\d?)'|([1-9]\d?))(?=\s|$)/i.exec(left);
    if(!match)throw Error('Only explicit rowspan and colspan attributes are supported.');
    const key=match[1].toLowerCase(),n=Number(match[2]??match[3]??match[4]);
    if(n>20||spans.has(key))throw Error('Use distinct row and column spans from 1 to 20.');
    spans.add(key);if(key==='rowspan')cell.rs=n;else cell.cs=n;left=left.slice(match[0].length);
   }
   rows.at(-1)!.cells.push(cell);
  }else throw Error('Unsupported table markup.');
  if(name!=='th'&&name!=='td'&&attr.trim())throw Error('Only cell span attributes are supported.');
  stack.push(name);
 }
 if(stack.length||!rows.length)throw Error('Use one small, explicitly closed plain HTML table.');
 const grid=rows.map(()=>new Map<number,string>());let width=0;
 for(let y=0;y<rows.length;y++){
  let x=0;
  for(const c of rows[y].cells){
   while(grid[y].has(x))x++;
   if(x+c.cs>40||y+c.rs>rows.length||rows[y+c.rs-1].group!==rows[y].group)
    throw Error('Use up to 40 table columns; spans must stay inside their row group.');
   const value=c.text.replace(/[\t\n\r ]+/g,' ').trim();
   for(let i=y;i<y+c.rs;i++)for(let j=x;j<x+c.cs;j++){
    if(grid[i].has(j))throw Error('Table cell spans overlap.');
    grid[i].set(j,value);
   }
   x+=c.cs;width=Math.max(width,x);if(rows.length*width>8000)throw Error('Use at most 8,000 expanded table cells.');
  }
  if(!grid[y].size)throw Error('Each table row must contain a cell or a spanning value.');
 }
 return {...makeCsv(grid.map(row=>Array.from({length:width},(_,x)=>row.get(x)??''))),count:rows.length,width};
}

type JsonNode={type:'object';entries:Map<string,JsonNode>}|{type:'array';items:JsonNode[]}|{type:'value';raw:string};
export function readJson(source:string){
 bound(source);
 try{JSON.parse(source);}catch{throw Error('Choose a syntactically valid JSON document.');}
 const tokens=source.matchAll(/"(?:[^"\\]|\\[\s\S])*"|[^\s{}\[\],:]+|[{}\[\],:]/g);
 const next=()=>tokens.next().value?.[0];let token=next(),count=0;
 const advance=()=>{token=next();};
 function read(depth:number):JsonNode{
  if(++count>4000||depth>40)throw Error('Use no more than 4,000 JSON nodes and 40 nesting levels per file.');
  if(token==='{'){
   const entries=new Map<string,JsonNode>();advance();
   while(String(token)!=='}'){
    const key=JSON.parse(token!) as string;
    if(['__proto__','prototype','constructor'].includes(key))throw Error('Prototype-related JSON keys are not supported.');
    if(entries.has(key))throw Error('Duplicate JSON keys are ambiguous.');
    advance();advance();entries.set(key,read(depth+1));
    if(String(token)===',')advance();
   }
   advance();return {type:'object',entries};
  }
  if(token==='['){
   const items:JsonNode[]=[];advance();
   while(String(token)!==']'){items.push(read(depth+1));if(String(token)===',')advance();}
   advance();return {type:'array',items};
  }
  const raw=token!;advance();return {type:'value',raw:raw.startsWith('"')?JSON.stringify(JSON.parse(raw)):raw};
 }
 return read(0);
}
export function serialize(node:JsonNode):string{
 if(node.type==='value')return node.raw;
 if(node.type==='array')return '['+node.items.map(serialize).join(',')+']';
 return '{'+[...node.entries].map(([key,value])=>JSON.stringify(key)+':'+serialize(value)).join(',')+'}';
}
function same(a:JsonNode,b:JsonNode):boolean{
 if(a.type==='value'&&b.type==='value')return a.raw===b.raw;
 if(a.type==='array'&&b.type==='array')return a.items.length===b.items.length&&a.items.every((v,i)=>same(v,b.items[i]));
 if(a.type==='object'&&b.type==='object')return a.entries.size===b.entries.size&&[...a.entries].every(([k,v])=>b.entries.has(k)&&same(v,b.entries.get(k)!));
 return false;
}
export function generateJsonPatch(base:string,updated:string){
 const before=readJson(base),after=readJson(updated),ops:string[]=[];
 const child=(p:string,key:string)=>p+'/'+key.replaceAll('~','~0').replaceAll('/','~1');
 function emit(op:string,path:string,value?:JsonNode){
  if(ops.length>=250||path.length>4096)throw Error('Use at most 250 patch operations and 4,096 characters per pointer.');
  ops.push('  {"op":'+JSON.stringify(op)+',"path":'+JSON.stringify(path)+(value===undefined?'':',"value":'+serialize(value))+'}');
 }
 function walk(a:JsonNode,b:JsonNode,path:string){
  if(a.type==='object'&&b.type==='object'){
   for(const key of a.entries.keys())if(!b.entries.has(key))emit('remove',child(path,key));
   for(const [key,value] of b.entries){const prev=a.entries.get(key);if(prev===undefined)emit('add',child(path,key),value);else walk(prev,value,child(path,key));}
  }else if(!same(a,b))emit('replace',path,b);
 }
 walk(before,after,'');
 const text=ops.length?'[\n'+ops.join(',\n')+'\n]\n':'[]\n';
 if(encoder.encode(text).length>1024*1024)throw Error('The patch output exceeds 1 MiB.');
 return {text,count:ops.length};
}
