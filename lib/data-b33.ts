import {parseReconcileCsv} from './csv-key-reconcile.ts';
export const dataB33Slugs=['csv-promote-record-to-header','markdown-heading-inventory-csv','csv-weighted-mean-by-group'] as const;
export type DataB33Slug=(typeof dataB33Slugs)[number];
export const isDataB33=(s:string):s is DataB33Slug=>(dataB33Slugs as readonly string[]).includes(s);
const encoder=new TextEncoder();
const maxCsv=2*1024*1024, maxMarkdown=256*1024;
const csvCell=(s:string)=>s===''||/[",\r\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;
const csvOut=(rows:string[][])=>rows.map(row=>row.map(csvCell).join(',')).join('\n')+'\n';

function checked(source:string,limit:number){
 if(source.length>limit||encoder.encode(source).length>limit)throw Error('Input exceeds '+limit/1024+' KiB.');
 if(/\p{Surrogate}/u.test(source)||source.includes('\0'))throw Error('Use valid Unicode text without null characters.');
 if(!source.trim())throw Error('Enter input first.');
 return source.replace(/^\uFEFF/,'');
}
export async function loadDataB33(file:File,key:DataB33Slug){
 const limit=key==='markdown-heading-inventory-csv'?maxMarkdown:maxCsv;
 if(file.size>limit)throw Error('File exceeds '+limit/1024+' KiB.');
 try{return checked(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()),limit);}
 catch(e){throw Error(e instanceof TypeError?'Save this file as UTF-8 first.':e instanceof Error?e.message:'Could not read this file.');}
}
function rawCsv(source:string){
 const rows:string[][]=[];let fields:string[]=[],value='',quoted=false,closed=false,used=false;
 const field=()=>{if(fields.length>=50)throw Error('Use up to 50 fields per record.');fields.push(value);value='';closed=false;};
 const record=()=>{if(used){field();rows.push(fields);if(rows.length>10001)throw Error('Use up to 10,001 nonempty logical records.');}fields=[];used=false;};
 for(let i=0;i<source.length;i++){
  const c=source[i];
  if(quoted){
   if(c==='"'){if(source[i+1]==='"'){value+='"';i++;}else{quoted=false;closed=true;}}
   else value+=c;
  }else if(c===','){used=true;field();}
  else if(c==='\n'||c==='\r'){record();if(c==='\r'&&source[i+1]==='\n')i++;}
  else if(c==='"'&&!value&&!closed){quoted=true;used=true;}
  else if(c==='"'||closed)throw Error('Check quoting near logical record '+(rows.length+1)+'.');
  else{value+=c;used=true;}
  if(value.length>4096)throw Error('Use up to 4,096 characters per field.');
 }
 if(quoted)throw Error('A quoted field is not closed.');
 record();return rows;
}
export function promoteCsvHeader(raw:string,recordIndex:string){
 const source=checked(raw,maxCsv), rows=rawCsv(source);
 if(!/^[1-9]\d{0,4}$/.test(recordIndex))throw Error('Enter a one-based header record number.');
 const index=Number(recordIndex)-1,header=rows[index];
 if(!header)throw Error('The header record is beyond the input.');
 if(header.some(x=>!x.trim()||x.length>256)||new Set(header).size!==header.length)throw Error('Choose a record with unique nonblank header names up to 256 characters.');
 const later=rows.slice(index+1);
 if(!later.length)throw Error('Keep at least one record after the header.');
 const uneven=later.findIndex(x=>x.length!==header.length);
 if(uneven>=0)throw Error('Logical record '+(index+uneven+2)+' has a different width than the selected header.');
 const output=csvOut([header,...later]);
 if(encoder.encode(output).length>maxCsv+65536)throw Error('Output exceeds the export limit.');
 return {output,summary:'Removed '+index+' record(s) before the header. Kept '+later.length+' data record(s).'};
}
export function inventoryMarkdownHeadings(raw:string){
 const source=checked(raw,maxMarkdown), lines=source.split(/\r\n|\r|\n/);
 if(lines.length>12000)throw Error('Use at most 12,000 source lines.');
 const output=[['Line','Level','Heading','Parent lines']];
 const parents:{level:number;line:number}[]=[];
 let fence:{mark:string;size:number}|undefined;
 let comment=false, front=lines[0]==='---';
 for(let i=0;i<lines.length;i++){
  const line=lines[i];
  if(front){if(i>0&&(line==='---'||line==='...'))front=false;continue;}
  const edge=/^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
  if(fence){
   if(edge&&edge[1][0]===fence.mark&&edge[1].length>=fence.size&&!edge[2].trim())fence=undefined;
   continue;
  }
  if(comment){if(line.includes('-->'))comment=false;continue;}
  if(line.trimStart().startsWith('<!--')){comment=!line.includes('-->');continue;}
  if(edge){fence={mark:edge[1][0],size:edge[1].length};continue;}
  const heading=/^ {0,3}(#{1,6})[ \t]+(.+?)\s*$/.exec(line);
  if(!heading)continue;
  const name=heading[2].trim().replace(/[ \t]+#+[ \t]*$/,'').trim();
  if(!name||!name.replace(/#/g,'').trim())continue;
  if(name.length>512||output.length>2000)throw Error('Use up to 2,000 headings of at most 512 characters.');
  const level=heading[1].length;
  while(parents.length&&parents[parents.length-1].level>=level)parents.pop();
  output.push([String(i+1),String(level),name,parents.map(x=>String(x.line)).join(' > ')]);
  parents.push({level,line:i+1});
 }
 if(fence||comment||front)throw Error('Close the fenced block, standalone comment or initial front matter before exporting.');
 if(output.length===1)throw Error('No supported ATX headings were found.');
 return {output:csvOut(output),summary:'Listed '+(output.length-1)+' heading(s) in source order.'};
}
const dec=/^([+-]?)(\d{1,16})(?:\.(\d{1,6}))?$/;
const scale=BigInt(1000000);
function fixed(raw:string){
 const m=dec.exec(raw.trim());
 if(!m)throw Error('Use plain decimals with up to 16 whole and 6 fractional digits.');
 return (m[1]==='-'?-BigInt(1):BigInt(1))*(BigInt(m[2])*scale+BigInt((m[3]??'').padEnd(6,'0')));
}
function decimal(v:bigint,digits:number){
 const s=(v<BigInt(0)?-v:v).toString().padStart(digits+1,'0');
 return (v<BigInt(0)?'-':'')+(digits?s.slice(0,-digits)+'.'+s.slice(-digits):s);
}
export function weightedByGroup(raw:string,group:string,value:string,weight:string){
 const {headers,rows}=parseReconcileCsv(checked(raw,maxCsv));
 const selected=[group,value,weight].map(h=>headers.indexOf(h));
 if(selected.some(i=>i<0)||new Set(selected).size!==3)throw Error('Enter three different exact CSV header names.');
 if(!rows.length)throw Error('Include at least one data record.');
 const totals=new Map<string,{weight:bigint;sum:bigint;count:number}>();
 for(const [i,row] of rows.entries()){
  const groupKey=row[selected[0]];
  if(!groupKey.trim()||groupKey.length>256)throw Error('Data record '+(i+1)+' needs a nonblank group of at most 256 characters.');
  let v:bigint,w:bigint;
  try{v=fixed(row[selected[1]]);w=fixed(row[selected[2]]);}
  catch{throw Error('Use valid decimal values and weights on data record '+(i+1)+'.');}
  if(w<BigInt(0))throw Error('Weights cannot be negative (data record '+(i+1)+').');
  const current=totals.get(groupKey)??{weight:BigInt(0),sum:BigInt(0),count:0};
  if(!totals.has(groupKey)&&totals.size>=1000)throw Error('Use at most 1,000 distinct groups.');
  current.weight+=w;current.sum+=v*w;current.count++;totals.set(groupKey,current);
 }
 const result=[['Group','Records','Total weight','Weighted mean']];
 for(const [key,v] of totals){
  let mean='';
  if(v.weight){
   const sign=v.sum<BigInt(0)?-BigInt(1):BigInt(1),n=v.sum*sign;
   const rounded=n/v.weight+((n%v.weight)*BigInt(2)>=v.weight?BigInt(1):BigInt(0));
   mean=decimal(sign*rounded,6);
  }
  result.push([key,String(v.count),decimal(v.weight,6),mean]);
 }
 return {output:csvOut(result),summary:'Summarized '+totals.size+' group(s). A blank mean means zero total weight.'};
}
