import {parseReconcileCsv} from './csv-key-reconcile.ts';

export const dataB29Slugs=['csv-stack-by-header','apply-unified-text-patch','ini-to-json'] as const;
export type DataB29Slug=(typeof dataB29Slugs)[number];
export const isDataB29=(slug:string):slug is DataB29Slug=>dataB29Slugs.some(x=>x===slug);
const textLimit=256*1024,csvLimit=2*1024*1024,encoder=new TextEncoder();
function bytesUnder(s:string,limit:number,name:string){
 if(s.length>limit||encoder.encode(s).length>limit)throw Error(name+' exceeds '+limit/1024+' KiB.');
}
export async function readDataB29(file:File,slug:DataB29Slug){
 const limit=slug==='csv-stack-by-header'?csvLimit:textLimit;
 if(file.size>limit)throw Error('Choose a UTF-8 file up to '+limit/1024+' KiB.');
 try{return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(await file.arrayBuffer());}
 catch{throw Error('Save the file as valid UTF-8 text and try again.');}
}

const csvCell=(s:string)=>/[",\n\r]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;
export function stackCsvByHeader(first:string,second:string,mode:'strict'|'union'){
 if(mode!=='strict'&&mode!=='union')throw Error('Choose an alignment mode.');
 const parse=(s:string,label:string)=>{
  if(s.includes('\u0000'))throw Error(label+' CSV contains a null character.');
  try{return parseReconcileCsv(s);}
  catch(error){throw Error(label+' CSV: '+(error instanceof Error?error.message:'Check the CSV structure.'));}
 };
 const a=parse(first,'First'),b=parse(second,'Second');
 const aIdx=new Map(a.headers.map((h,i)=>[h,i])),bIdx=new Map(b.headers.map((h,i)=>[h,i]));
 const missing=b.headers.filter(h=>!aIdx.has(h)),other=a.headers.filter(h=>!bIdx.has(h));
 if(mode==='strict'&&(missing.length||other.length))throw Error('The headers differ. Fix the labels or choose Keep all headers.');
 const columns=a.headers.concat(missing);
 if(columns.length>50||a.rows.length+b.rows.length>10000)throw Error('Use no more than 50 output columns and 10,000 combined data records.');
 if(!a.rows.length&&!b.rows.length)throw Error('Add at least one data record across the two files.');
 const lines=[columns.map(csvCell).join(',')];
 let total=encoder.encode(lines[0]).length+1;
 for(const [table,index] of [[a,aIdx],[b,bIdx]] as const){
  const order=columns.map(column=>index.get(column));
  for(const row of table.rows){
   const line=order.map(i=>i===undefined?'':csvCell(row[i])).join(',');
   total+=encoder.encode(line).length+1;
   if(total>4*1024*1024)throw Error('The aligned result exceeds 4 MiB. Split your inputs before combining.');
   lines.push(line);
  }
 }
 return lines.join('\n')+'\n';
}

type PatchLine={text:string;lf:boolean};
function normalizedLines(source:string):PatchLine[]{
 const parts=source.replace(/\r\n?/g,'\n').split('\n');
 return parts.flatMap<PatchLine>((text,index)=>index<parts.length-1?[{text,lf:true}]:(text?[{text,lf:false}]:[]));
}
const equalLine=(one:PatchLine|undefined,two:PatchLine)=>one?.text===two.text&&one.lf===two.lf;
export function applyUnifiedTextPatch(source:string,patch:string){
 bytesUnder(source,textLimit,'Original');bytesUnder(patch,textLimit,'Patch');
 if(source.includes('\0')||patch.includes('\0'))throw Error('Only plain UTF-8 text is supported.');
 if(!patch.trim())throw Error('Paste a unified diff first.');
 const before=normalizedLines(source), contents=normalizedLines(patch).map(line=>line.text);
 if(before.length>12000||contents.length>12000)throw Error('Use at most 12,000 lines in each input.');
 let i=0,pos=0,hunks=0,changed=0;
 const out:PatchLine[]=[];
 if(contents[0]?.startsWith('--- ')){
  if(!contents[1]?.startsWith('+++ '))throw Error('A one-file header must have both --- and +++ lines.');
  i=2;
 }
 const noLine='\\ No newline at end of file';
 while(i<contents.length){
  const touched=contents[i++].match(/^@@ -(\d{1,6})(?:,(\d{1,6}))? \+(\d{1,6})(?:,(\d{1,6}))? @@(?: .*)?$/);
  if(!touched)throw Error('Use one plain unified diff with @@ hunk headers. Git metadata and multiple-file diffs are not supported.');
  if(++hunks>200)throw Error('Use at most 200 hunks.');
  const [,a,b,c,d]=touched,oldStart=Number(a),oldCount=b===undefined?1:Number(b),newStart=Number(c),newCount=d===undefined?1:Number(d);
  const atOld=oldStart-(oldCount?1:0),atNew=newStart-(newCount?1:0);
  if(atOld<pos||atOld>before.length||atNew<0||oldCount>before.length-atOld||newCount>12000||(!oldCount&&!newCount))
   throw Error('Hunk '+hunks+' has invalid or overlapping line ranges.');
  out.push(...before.slice(pos,atOld));pos=atOld;
  if(out.length!==atNew)throw Error('Hunk '+hunks+' does not match the new-line position.');
  let seenOld=0,seenNew=0;
  while(seenOld<oldCount||seenNew<newCount){
   const line=contents[i++],prefix=line?.[0];
   if(!line||![' ','-','+'].includes(prefix))throw Error('Hunk '+hunks+' ended before its declared line counts.');
   if((prefix!=='+'&&seenOld>=oldCount)||(prefix!=='-'&&seenNew>=newCount))throw Error('Hunk '+hunks+' exceeds its declared line counts.');
   const lf=contents[i]!==noLine;
   if(!lf)i++;
   const payload={text:line.slice(1),lf};
   if(prefix!=='+'){
    if(!equalLine(before[pos],payload))throw Error('Hunk '+hunks+' did not match original line '+(pos+1)+'. No partial result was created.');
    pos++;seenOld++;
   }
   if(prefix!=='-'){out.push(payload);seenNew++;}
   if(prefix!==' ')changed++;
  }
 }
 if(!changed)throw Error('The patch does not contain any additions or removals.');
 out.push(...before.slice(pos));
 if(out.length>12000)throw Error('Use at most 12,000 output lines.');
 if(out.some((l,j)=>!l.lf&&j!==out.length-1))throw Error('A missing-newline marker can only describe the final line.');
 const result=out.map(line=>line.text+(line.lf?'\n':'')).join('');
 bytesUnder(result,512*1024,'Result');
 return result;
}

const badNames=new Set(['__proto__','prototype','constructor']);
function iniName(value:string,line:number){
 if(!value||value.length>128||/[\u0000-\u001f\u007f\[\]=]/.test(value)||badNames.has(value.toLowerCase()))throw Error('Invalid or reserved name on line '+line+'.');
 return value;
}
export function iniToJson(source:string){
 bytesUnder(source,textLimit,'INI');
 const lines=source.replace(/^\uFEFF/,'').split(/\r\n?|\n/);
 if(lines.length>5000)throw Error('Use at most 5,000 INI lines.');
 const globals=Object.create(null) as Record<string,string>;
 const sections=Object.create(null) as Record<string,Record<string,string>>;
 let active=globals,count=0;
 lines.forEach((raw,n)=>{
  const line=n+1,s=raw.trim();
  if(!s||s.startsWith(';')||s.startsWith('#'))return;
  if(s.startsWith('[')){
   const match=s.match(/^\[([^\[\]]+)\]$/);
   if(!match)throw Error('Check the section header on line '+line+'.');
   const name=iniName(match[1].trim(),line);
   if(Object.hasOwn(sections,name))throw Error('Repeated section on line '+line+'.');
   active=sections[name]=Object.create(null) as Record<string,string>;
   return;
  }
  const sep=s.indexOf('=');
  if(sep<0)throw Error('Use key=value on line '+line+'.');
  const key=iniName(s.slice(0,sep).trim(),line),value=s.slice(sep+1).trim();
  if(Object.hasOwn(active,key))throw Error('Repeated key in this section on line '+line+'.');
  if(value.length>4096||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value))throw Error('Use a printable single-line value up to 4,096 characters on line '+line+'.');
  if(/\$\{|%\([^)]*\)[a-z]/i.test(value))throw Error('Replace interpolation syntax with a literal value on line '+line+'.');
  if(raw.endsWith('\\'))throw Error('Line continuations are not supported (line '+line+').');
  active[key]=value;count++;
 });
 if(!count)throw Error('Add at least one key=value pair.');
 const result=JSON.stringify({globals,sections},null,2)+'\n';
 bytesUnder(result,1024*1024,'JSON result');
 return result;
}

// Registry runners use this compact transport; the application exposes labeled fields instead.
export function runDataB29(slug:DataB29Slug,input:string){
 if(slug==='ini-to-json')return iniToJson(input);
 bytesUnder(input,9*1024*1024,'Paired input');
 let fields:unknown;
 try{fields=JSON.parse(input);}catch{throw Error('Enter the paired text fields as a JSON array of two strings.');}
 if(!Array.isArray(fields)||fields.length!==2||typeof fields[0]!=='string'||typeof fields[1]!=='string')throw Error('Enter the paired text fields as a JSON array of two strings.');
 return slug==='csv-stack-by-header'?stackCsvByHeader(fields[0],fields[1],'strict'):applyUnifiedTextPatch(fields[0],fields[1]);
}
