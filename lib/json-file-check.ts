/**
 * One JSON or JSON Lines upload, the checks that need no setting.
 * A check that does not apply to the file says so and the rest still report.
 * Nothing leaves the browser.
 */
import {summarizeChecks,type CheckSection} from './check-report.ts';
import {jsonArrayShapeProfile,jsonKeyWhitespaceAudit} from './everyday-tools.ts';
import {unsafeIntegerLiterals} from './data-b43.ts';

export type JsonCheckSection=CheckSection;

const tokenPattern=/"(?:[^"\\]|\\.)*"|[^\s{}[\],:]+|[{}\[\],:]/g;
const parseOne=(source:string)=>{
 try{return JSON.parse(source) as unknown;}
 catch{throw Error('Choose one syntactically valid JSON document.');}
};
const pointer=(parent:string,key:string)=>parent+'/'+key.replace(/~/g,'~0').replace(/\//g,'~1');

/** Token walk over the raw text, so keys JSON.parse would discard are still visible. */
function scan(source:string,onKey:(path:string,key:string,index:number)=>void){
 const tokens=[...source.matchAll(tokenPattern)];
 let at=0,levels=0;
 function walk(path:string){
  if(++levels>96)throw Error('Use at most 96 levels of nesting.');
  const first=tokens[at];
  if(!first)throw Error('The JSON ends before it is complete.');
  if(first[0]==='{'){
   at++;
   while(tokens[at]&&tokens[at][0]!=='}'){
    const keyToken=tokens[at];
    const key=JSON.parse(keyToken[0]) as string;
    onKey(path,key,keyToken.index??0);
    at+=2;
    walk(pointer(path,key));
    if(tokens[at]?.[0]===',')at++;
   }
   at++;
  }else if(first[0]==='['){
   at++;let index=0;
   while(tokens[at]&&tokens[at][0]!==']'){
    walk(pointer(path,String(index++)));
    if(tokens[at]?.[0]===',')at++;
   }
   at++;
  }else at++;
  levels--;
 }
 walk('');
}

function duplicateKeys(source:string){
 parseOne(source);
 let count=0;
 const findings:{objectPath:string;key:string;line:number;column:number}[]=[];
 const seen=new Map<string,Set<string>>();
 scan(source,(path,key,index)=>{
  let names=seen.get(path);
  if(!names){names=new Set();seen.set(path,names);}
  if(names.has(key)){
   count++;
   if(findings.length<100){
    const before=source.slice(0,index);
    const line=(before.match(/\n/g)?.length??0)+1;
    findings.push({objectPath:path,key,line,column:index-(before.lastIndexOf('\n')+1)+1});
   }
  }else names.add(key);
 });
 return {duplicateOccurrences:count,findings,omittedFindings:count-findings.length};
}

function jsonLines(source:string){
 if(source.charCodeAt(0)===0xfeff)throw Error('Remove the byte order mark. JSON Lines is UTF-8 without a BOM.');
 if(!source.trim())throw Error('The file has no JSON Lines records.');
 const records=source.split(/\r?\n/);
 if(records.at(-1)==='')records.pop();
 if(records.length>10000)throw Error('Use at most 10,000 physical lines.');
 const types={object:0,array:0,string:0,number:0,boolean:0,null:0};
 const problems:{line:number;issue:string}[]=[];let invalid=0;
 const report=(line:number,issue:string)=>{invalid++;if(problems.length<100)problems.push({line,issue});};
 records.forEach((record,index)=>{
  if(!record.trim()){report(index+1,'Blank line');return;}
  if(record.includes('\r')){report(index+1,'Use LF or CRLF line endings');return;}
  let value:unknown;
  try{value=JSON.parse(record);}catch{report(index+1,'Not a complete JSON value');return;}
  if(value===null)types.null++;
  else if(Array.isArray(value))types.array++;
  else if(typeof value==='object')types.object++;
  else if(typeof value==='string')types.string++;
  else if(typeof value==='number')types.number++;
  else if(typeof value==='boolean')types.boolean++;
 });
 return {physicalLines:records.length,validRecords:records.length-invalid,invalidLines:invalid,types,problems,omittedProblems:invalid-problems.length};
}

function keyWhitespace(source:string){
 parseOne(source);
 let keys=0,whitespaceKeys=0;
 const objects=new Set<string>();
 const issues:{objectPath:string;key:string;side:string}[]=[];
 scan(source,(path,key)=>{
  objects.add(path);keys++;
  const leading=key!==key.trimStart(),trailing=key!==key.trimEnd();
  if(leading||trailing){
   whitespaceKeys++;
   if(issues.length<100)issues.push({objectPath:path,key,side:leading&&trailing?'both':leading?'start':'end'});
  }
 });
 return {objects:objects.size,keys,whitespaceKeys,issues,omittedIssues:whitespaceKeys-issues.length};
}

function arrayShape(source:string){
 const root=parseOne(source);
 if(!Array.isArray(root))throw Error('Choose a JSON file whose top level is an array of objects.');
 if(!root.length)throw Error('The array has no records.');
 if(root.length>10000)throw Error('Use at most 10,000 records.');
 const fields=new Map<string,{present:number;types:Record<string,number>}>();
 let records=0,skipped=0;
 for(const record of root){
  if(!record||typeof record!=='object'||Array.isArray(record)){skipped++;continue;}
  records++;
  for(const [field,value] of Object.entries(record as Record<string,unknown>)){
   if(field.length>160)throw Error('Use field names of at most 160 characters.');
   let counts=fields.get(field);
   if(!counts){counts={present:0,types:{}};fields.set(field,counts);}
   counts.present++;
   const kind=value===null?'null':Array.isArray(value)?'array':typeof value;
   counts.types[kind]=(counts.types[kind]??0)+1;
  }
 }
 return {records,skippedNonObjects:skipped,fields:[...fields].map(([field,counts])=>({field,present:counts.present,missing:records-counts.present,types:Object.entries(counts.types).map(([kind,count])=>kind+' x'+count).join(', ')}))};
}

function unsafeIntegers(source:string){
 const result=unsafeIntegerLiterals(source);
 try{return JSON.parse(result.text) as unknown;}catch{return result.text;}
}

export function jsonFileCheck(source:string){
 const document=source.replace(/^\uFEFF/,'');
 const checks:{key:string;label:string;run:()=>unknown}[]=[
  {key:'duplicate-keys',label:'Repeated keys inside an object (JSON)',run:()=>duplicateKeys(document)},
  {key:'lines',label:'One JSON record per line (JSON Lines)',run:()=>jsonLines(source)},
  {key:'key-whitespace',label:'Keys with leading or trailing whitespace (JSON)',run:()=>keyWhitespace(document)},
  {key:'array-shape',label:'Field presence and types across an array of objects (JSON)',run:()=>arrayShape(document)},
  {key:'key-whitespace-positions',label:'Key whitespace by position, without key names (JSON)',run:()=>JSON.parse(jsonKeyWhitespaceAudit(document))},
  {key:'strict-array-shape',label:'Exact field presence and type counts; requires all records to be objects (JSON)',run:()=>JSON.parse(jsonArrayShapeProfile(document))},
  {key:'unsafe-integers',label:'Plain integers outside the safe range (JSON)',run:()=>unsafeIntegers(document)},
 ];
 const sections:JsonCheckSection[]=checks.map(check=>{
  try{return {key:check.key,label:check.label,report:check.run()};}
  catch(error){return {key:check.key,label:check.label,error:error instanceof Error?error.message:'This property could not be read from the file.'};}
 });
 return {sections,summary:summarizeChecks(sections,'Names and counts only: no property values or file contents are printed.'),json:JSON.stringify({checks:sections},null,2)};
}
