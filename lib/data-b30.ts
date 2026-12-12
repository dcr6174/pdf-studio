import {parseReconcileCsv} from './csv-key-reconcile.ts';

export const dataB30Slugs=['dotenv-key-parity','csv-group-carry-forward','csv-to-xml-records'] as const;
export type DataB30Slug=(typeof dataB30Slugs)[number];
export const isDataB30=(slug:string):slug is DataB30Slug=>dataB30Slugs.some(x=>x===slug);
const encoder=new TextEncoder(),envLimit=128*1024,csvLimit=2*1024*1024,resultLimit=4*1024*1024;
function bytesUnder(s:string,limit:number,message:string){
 if(s.length>limit||encoder.encode(s).byteLength>limit)throw Error(message);
}
export async function readDataB30(file:File,slug:DataB30Slug){
 const limit=slug==='dotenv-key-parity'?envLimit:csvLimit;
 if(file.size>limit)throw Error('Choose UTF-8 text up to '+limit/1024+' KiB.');
 try{return new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());}
 catch{throw Error('Save the file as valid UTF-8 text and try again.');}
}
function dotenvKeys(raw:string,label:string){
 bytesUnder(raw,envLimit,label+' input exceeds 128 KiB.');
 const rows=raw.replace(/^\uFEFF/,'').split(/\r\n|\r|\n/);
 if(rows.length>4001)throw Error(label+' input exceeds 4,000 lines.');
 const keys=new Set<string>(),duplicates=new Set<string>();
 for(const [i,row] of rows.entries()){
  const line=row.trim();
  if(!line||line.startsWith('#'))continue;
  const match=/^(?:export[ \t]+)?([A-Za-z_][A-Za-z0-9_]{0,127})[ \t]*=[ \t]*(.*)$/.exec(line);
  const invalid=()=>Error(label+' line '+(i+1)+' is not a supported single-line NAME=value assignment.');
  if(!match||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(line))throw invalid();
  const [,key,value]=match;
  if(value.startsWith('"')||value.startsWith("'")){
   const quote=value[0];let end=-1;
   for(let k=1;k<value.length;k++){
    if(quote==='"'&&value[k]==='\\'){k++;continue;}
    if(value[k]===quote){end=k;break;}
   }
   if(end<0||!/^\s*(?:#.*)?$/.test(value.slice(end+1)))throw invalid();
  }
  if(keys.has(key))duplicates.add(key);else keys.add(key);
 }
 if(!keys.size)throw Error(label+' input needs at least one assignment.');
 return {keys,duplicates:[...duplicates].sort()};
}
export function dotenvKeyParity(reference:string,candidate:string){
 const a=dotenvKeys(reference,'Reference'),b=dotenvKeys(candidate,'Comparison');
 const sorted=[...a.keys].sort();
 return JSON.stringify({
  shared:sorted.filter(key=>b.keys.has(key)),
  onlyReference:sorted.filter(key=>!b.keys.has(key)),
  onlyComparison:[...b.keys].filter(key=>!a.keys.has(key)).sort(),
  duplicateReference:a.duplicates,duplicateComparison:b.duplicates,
 },null,2)+'\n';
}
function table(raw:string){
 if(raw.includes('\0'))throw Error('The CSV has a null character.');
 const data=parseReconcileCsv(raw);
 if(!data.rows.length)throw Error('Add at least one data record.');
 return data;
}
const csvCell=(s:string)=>/[",\n\r]/.test(s)||!s?'"'+s.replaceAll('"','""')+'"':s;
function collect(output:string[],text:string,total:number){
 const next=total+encoder.encode(text).byteLength;
 if(next>resultLimit)throw Error('The result exceeds 4 MiB. Split the source into smaller files.');
 output.push(text);return next;
}
export function csvGroupCarryForward(raw:string,keyName:string,valueName:string){
 const {headers,rows}=table(raw);
 const keyIndex=headers.indexOf(keyName),valueIndex=headers.indexOf(valueName);
 if(keyIndex<0||valueIndex<0||keyIndex===valueIndex)throw Error('Enter the exact names of two different columns.');
 let group:string|undefined,carry='',total=0;
 const pieces:string[]=[];
 total=collect(pieces,headers.map(csvCell).join(',')+'\n',total);
 for(const [i,row] of rows.entries()){
  const current=row[keyIndex];
  if(!current.trim())throw Error('Data record '+(i+1)+' needs a nonblank group key.');
  if(current!==group){group=current;carry='';}
  if(row[valueIndex]==='')row[valueIndex]=carry;else carry=row[valueIndex];
  total=collect(pieces,row.map(csvCell).join(',')+'\n',total);
 }
 return pieces.join('');
}

function xmlValue(s:string,attribute=false){
 for(const c of s){
  const n=c.codePointAt(0)!;
  if(n!==9&&n!==10&&n!==13&&(n<32||(n>=0xd800&&n<=0xdfff)||n===0xfffe||n===0xffff))throw Error('A CSV field contains a character XML 1.0 cannot represent.');
 }
 const common=s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('\r','&#13;');
 return attribute?common.replaceAll('"','&quot;').replaceAll('\t','&#9;').replaceAll('\n','&#10;'):common;
}
export function csvToXmlRecords(raw:string){
 const {headers,rows}=table(raw);
 const names=headers.map(h=>xmlValue(h,true));
 const pieces=['<?xml version="1.0" encoding="UTF-8"?>\n<records>\n'];
 let total=pieces[0].length+11;
 for(const row of rows){
  total=collect(pieces,'  <record>\n',total);
  for(const [i,cell] of row.entries())total=collect(pieces,'    <field name="'+names[i]+'">'+xmlValue(cell)+'</field>\n',total);
  total=collect(pieces,'  </record>\n',total);
 }
 return pieces.join('')+'</records>\n';
}

export function runDataB30(slug:DataB30Slug,input:string){
 if(slug==='csv-to-xml-records')return csvToXmlRecords(input);
 bytesUnder(input,3*1024*1024,'The combined input exceeds 3 MiB.');
 let data:unknown;
 try{data=JSON.parse(input);}catch{throw Error('Use a JSON array with the required text fields.');}
 if(!Array.isArray(data)||data.length!==(slug==='dotenv-key-parity'?2:3)||data.some(x=>typeof x!=='string'))throw Error('Use the required text fields.');
 return slug==='dotenv-key-parity'?dotenvKeyParity(data[0],data[1]):csvGroupCarryForward(data[0],data[1],data[2]);
}
