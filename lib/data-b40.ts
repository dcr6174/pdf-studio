import {parseReconcileCsv} from './csv-key-reconcile.ts';
import {readB38,readJson} from './data-b38.ts';

export const readDataB40=readB38;
const limit=256*1024,utf8=new TextEncoder();
function inputCsv(source:string){
 if(source.length>limit||utf8.encode(source).length>limit||/[\p{Cs}\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/u.test(source))throw Error('Use UTF-8 CSV up to 256 KiB without unsupported control characters.');
 const {headers,rows}=parseReconcileCsv(source);
 if(!rows.length||rows.length>2500||headers.length>40)throw Error('Use 1–2,500 CSV data records and at most 40 columns.');
 return {headers,rows};
}
function exactFields(headers:string[],chosen:string[]){
 const indices=chosen.map(h=>headers.indexOf(h));
 if(indices.includes(-1)||new Set(indices).size!==indices.length)throw Error('Use distinct exact column names from the CSV header.');
 return indices;
}
function position(value:string){
 if(!/^(0|[1-9][0-9]{0,8})$/.test(value))throw Error('Use whole-number positions from 0 to 999999999 without leading zeros.');
 return Number(value);
}
export function csvCoverageGaps(source:string,group:string,start:string,end:string,lower:string,upper:string){
 const {headers,rows}=inputCsv(source),[gi,si,ei]=exactFields(headers,[group,start,end]);
 const lo=position(lower),hi=position(upper);
 if(lo>=hi)throw Error('The window end must be greater than its start.');
 const resources=new Map<string,{start:number;end:number}[]>();
 for(const [i,row] of rows.entries()){
  const id=row[gi],a=position(row[si]),b=position(row[ei]);
  if(!id.trim()||id.length>128||a>=b)throw Error('Record '+(i+1)+' needs a nonblank resource (up to 128 characters) and increasing endpoints.');
  const list=resources.get(id)??[];
  if(!resources.has(id)){if(resources.size>=100)throw Error('Use at most 100 distinct resources.');resources.set(id,list);}
  if(a<hi&&b>lo)list.push({start:Math.max(a,lo),end:Math.min(b,hi)});
 }
 let totalGaps=0;
 const coverage=[...resources].map(([resource,items])=>{
  let cursor=lo;
  const gaps:{start:number;end:number;length:number}[]=[];
  function add(a:number,b:number){if(a<b)gaps.push({start:a,end:b,length:b-a});}
  for(const item of items.sort((a,b)=>a.start-b.start||a.end-b.end)){
   add(cursor,item.start);cursor=Math.max(cursor,item.end);
  }
  add(cursor,hi);
  totalGaps+=gaps.length;
  return {resource,gaps,uncovered:gaps.reduce((sum,gap)=>sum+gap.length,0)};
 });
 return {window:{start:lo,end:hi},totalGaps,coverage};
}
const decimal=/^-?(?:0|[1-9][0-9]{0,11})(?:\.[0-9]{1,6})?$/u, scale=BigInt(1_000_000);
function micros(text:string){
 const [whole,fraction='']=text.replace(/^-/u,'').split('.');
 return (text.startsWith('-')?-BigInt(1):BigInt(1))*(BigInt(whole)*scale+BigInt(fraction.padEnd(6,'0')));
}
function roundDivide(a:bigint,b:bigint){
 const sign=a<BigInt(0)?-BigInt(1):BigInt(1),abs=a*sign;
 return sign*((BigInt(2)*abs+b)/(BigInt(2)*b));
}
function decimalText(n:bigint){
 const abs=n<BigInt(0)?-n:n,frac=(abs%scale).toString().padStart(6,'0').replace(/0+$/u,'');
 return (n<BigInt(0)?'-':'')+(abs/scale)+(frac?'.'+frac:'');
}
function writeCsv(records:string[][],numericColumn:number){
 let guarded=0,bytes=0;
 const text=records.map((record,i)=>{
  const safe=record.map((v,k)=>{
   if(i>0&&k===numericColumn&&(v===''||decimal.test(v)))return v;
   if(/^[\t\r\n]|^[\s\uFEFF\u200B]*[=+\-@＝＋－＠]/u.test(v)){guarded++;return "'"+v;}
   return v;
  });
  if(!i&&new Set(safe).size!==safe.length)throw Error('The spreadsheet-safe CSV headers would repeat.');
  const line=safe.map(v=>/[,"\n\r]/.test(v)?'"'+v.replaceAll('"','""')+'"':v).join(',')+'\r\n';
  bytes+=utf8.encode(line).byteLength;
  if(bytes>1024*1024)throw Error('The CSV output exceeds 1 MiB.');
  return line;
 }).join('');
 return {text,guarded};
}
export function csvInterpolateBlank(source:string,field:string){
 const {headers,rows}=inputCsv(source),[idx]=exactFields(headers,[field]);
 const anchors:{i:number;value:bigint}[]=[];
 for(const [i,row] of rows.entries()){
  const v=row[idx];
  if(v==='')continue;
  if(!decimal.test(v))throw Error('Record '+(i+1)+' needs a plain decimal (at most 12 whole and 6 fraction digits) or an empty cell.');
  anchors.push({i,value:micros(v)});
 }
 if(anchors.length<2)throw Error('Give the selected column at least two known numeric readings.');
 let filled=0;
 for(let k=1;k<anchors.length;k++){
  const a=anchors[k-1],b=anchors[k],span=BigInt(b.i-a.i);
  for(let i=a.i+1;i<b.i;i++){
   const offset=BigInt(i-a.i);
   rows[i][idx]=decimalText(roundDivide(a.value*(span-offset)+b.value*offset,span));
   filled++;
  }
 }
 return {...writeCsv([headers,...rows],idx),filled,unfilled:rows.length-anchors.length-filled};
}
export function jsonScalarCounts(source:string,field:string){
 if(!field.trim()||field.length>128||/[\p{Control}\p{Cs}]/u.test(field)||['__proto__','prototype','constructor'].includes(field))throw Error('Enter one supported exact field name up to 128 characters.');
 const root=readJson(source);
 if(root.type!=='array'||!root.items.length||root.items.length>750)throw Error('Use an array of 1–750 objects.');
 let missing=0;
 const counts=new Map<string,{type:string;value:string|boolean|null;count:number}>();
 for(const [i,record] of root.items.entries()){
  if(record.type!=='object')throw Error('Record '+(i+1)+' must be an object.');
  const own=record.entries.get(field);
  if(!own){missing++;continue;}
  if(own.type!=='value')throw Error('Record '+(i+1)+' must contain a scalar in the selected field, or omit it.');
  const raw=own.raw;
  const type=raw.startsWith('"')?'string':raw==='null'?'null':raw==='true'||raw==='false'?'boolean':'number';
  const value=type==='number'?raw:JSON.parse(raw) as string|boolean|null;
  if(typeof value==='string'&&value.length>256)throw Error('Each scalar must fit within 256 characters.');
  const key=type+':'+JSON.stringify(value);
  const prior=counts.get(key);
  if(prior)prior.count++;
  else{if(counts.size>=300)throw Error('Use at most 300 distinct scalar values.');counts.set(key,{type,value,count:1});}
 }
 return {field,records:root.items.length,missing,values:[...counts.values()]};
}
