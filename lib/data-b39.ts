import {parseReconcileCsv} from './csv-key-reconcile.ts';
import {readB38,readJson,serialize} from './data-b38.ts';

export const readDataB39=readB38;
const utf8=new TextEncoder();
function csv(source:string,relaxed=false){
 if(!source.trim()||source.length>256*1024||utf8.encode(source).length>256*1024||/[\p{Surrogate}\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/u.test(source))throw Error('Choose a nonempty UTF-8 CSV up to 256 KiB without unsupported control characters.');
 const parsed=parseReconcileCsv(source,relaxed);
 if(parsed.rows.length>2500||parsed.headers.length>40)throw Error('Choose CSV with at most 2,500 data rows and 40 columns.');
 return parsed;
}
function exportCsv(rows:string[][]){
 let guarded=0,bytes=0;
 const text=rows.map((row,i)=>{
  const safe=row.map(v=>{
   if(/^[\t\r\n]|^[\s\uFEFF\u200B]*[=+\-@＝＋－＠]/u.test(v)){guarded++;return "'"+v;}
   return v;
  });
  if(!i&&new Set(safe).size!==safe.length)throw Error('The spreadsheet-safe exported headers would repeat. Rename conflicting headers.');
  const line=safe.map(v=>/[,"\n\r]/.test(v)?'"'+v.replaceAll('"','""')+'"':v).join(',')+'\r\n';
  bytes+=utf8.encode(line).byteLength;
  if(bytes>1024*1024)throw Error('The CSV output exceeds 1 MiB.');
  return line;
 }).join('');
 return {text,guarded};
}
export function flattenCsvHeader(source:string,levels:number,separator:string){
 if(!Number.isInteger(levels)||levels<2||levels>4)throw Error('Choose two, three, or four heading rows.');
 if(!separator||[...separator].length>12||/[\p{Control}\p{Surrogate}]/u.test(separator))throw Error('Use a separator of 1–12 printable characters.');
 const {headers,rows}=csv(source,true);
 if(rows.length<levels)throw Error('Keep at least one data record after the heading rows.');
 const heading=[headers,...rows.slice(0,levels-1)].map(row=>row.map(v=>v.trim()));
 const combined=headers.map((_,i)=>heading.map(r=>r[i]).filter(Boolean).join(separator));
 if(combined.some(h=>!h||h.length>256||/[\r\n\t]/.test(h))||new Set(combined).size!==combined.length)
  throw Error('Give every column a distinct nonempty combined header, at most 256 characters, without tabs or line breaks.');
 return {...exportCsv([combined,...rows.slice(levels-1)]),columns:combined.length,records:rows.length-levels+1};
}
export function appendCsvTupleKey(source:string,fieldList:string,newHeader:string){
 const {headers,rows}=csv(source);
 const fields=parseReconcileCsv(fieldList);
 if(fields.rows.length)throw Error('Use one comma-delimited record of exact field names.');
 const fieldRecord=fields.headers;
 const keyColumns=fieldRecord.map(k=>headers.indexOf(k));
 if(!rows.length||headers.length>=40||keyColumns.length<2||keyColumns.length>6||keyColumns.includes(-1))
  throw Error('Choose 2–6 distinct exact field names, 1–2,500 data rows and at most 39 source columns.');
 if(!newHeader.trim()||newHeader.length>100||headers.includes(newHeader)||/[\p{Control}\p{Surrogate}]/u.test(newHeader))
  throw Error('Choose a new, nonblank key header up to 100 characters.');
 const seen=new Set<string>();
 let duplicates=0;
 const output=rows.map(row=>{
  const key=JSON.stringify(keyColumns.map(i=>row[i]));
  if(key.length>4096)throw Error('Combined tuple keys must be at most 4,096 characters.');
  if(seen.has(key))duplicates++;
  seen.add(key);
  return [...row,key];
 });
 return {...exportCsv([[...headers,newHeader],...output]),records:rows.length,duplicates};
}
export function indexJsonRecords(source:string,idProperty:string){
 if(!idProperty.trim()||idProperty.length>128||/[\p{Control}\p{Surrogate}]/u.test(idProperty))throw Error('Enter one exact property name up to 128 characters.');
 const root=readJson(source);
 if(root.type!=='array'||!root.items.length||root.items.length>750)throw Error('Choose a top-level JSON array of 1–750 objects.');
 const indexed=new Map<string,string>();
 for(const [i, item] of root.items.entries()){
  const id=item.type==='object'?item.entries.get(idProperty):undefined;
  if(id?.type!=='value'||!id.raw.startsWith('"'))throw Error('Record '+(i+1)+' needs a string in the selected ID property.');
  const key=JSON.parse(id.raw) as string;
  if(!key.trim()||key.length>128||/[\p{Control}\p{Surrogate}]/u.test(key)||['__proto__','prototype','constructor'].includes(key))
   throw Error('Record '+(i+1)+' has a blank or unsupported ID. Use nonblank text IDs up to 128 characters.');
  if(indexed.has(key))throw Error('Record '+(i+1)+' repeats an ID. IDs must be unique.');
  indexed.set(key,serialize(item));
 }
 return {text:'{\n'+[...indexed].map(([key,record])=>'  '+JSON.stringify(key)+': '+record).join(',\n')+'\n}\n',records:indexed.size};
}
