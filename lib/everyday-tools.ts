import {isRetiredToolPath} from './retired-tool-paths.ts';
import {timezoneToolsB45} from './timezones-b45.ts';
import {shareComposerLinks,auditCanonicalMap,checkLocaleReturns} from './link-review-b23.ts';
import {bentoSample,codeReport,codeSample,exportBento,exportScale,scaleSample} from "./design-b23.ts";
export type Utility = {slug:string;title:string;category:string;description:string;sample:string;label:string;run:(input:string)=>string|Promise<string>;table?:{settings:string[];format:TableFormat};printFields?:string[];head?:boolean};
const list:Utility[]=[];
function add(slug:string,title:string,category:string,description:string,sample:string,run:Utility['run'],label='Input',head=true){list.push({slug,title,category,description,sample,label,run,head});}
const lines=(s:string)=>s.replace(/\r\n?/g,'\n').split('\n');
const words=(s:string)=>s.match(/[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}]+)*/gu)??[];
const chars=(s:string)=>Array.from(s);
const json=(s:string):unknown=>JSON.parse(s);
const pretty=(x:unknown)=>JSON.stringify(x,null,2)??'';
const enc=new TextEncoder();
const fmt=(n:number)=>{if(!Number.isFinite(n))throw Error('Result is outside the supported numeric range.');return Number(n.toPrecision(12)).toString();};
const textSample='Hello world!\nPDF Studio is free.\nHello world!';
const text=(slug:string,title:string,desc:string,run:Utility['run'],sample=textSample)=>add(slug,title,'Text',desc,sample,run);
text('word-counter','Word counter','Count Unicode words.',s=>String(words(s).length));
text('character-counter','Character counter','Count Unicode code points and UTF-8 bytes.',s=>pretty({characters:chars(s).length,withoutWhitespace:chars(s.replace(/\s/gu,'')).length,bytes:enc.encode(s).length}));
text('line-counter','Line counter','Count total and non-empty lines.',s=>pretty({lines:s?lines(s).length:0,nonEmpty:lines(s).filter(x=>x.trim()).length}));
text('reading-time','Reading time','Estimate reading and speaking time at 200 and 130 words/minute.',s=>pretty({words:words(s).length,readingMinutes:Math.ceil(words(s).length/200),speakingMinutes:Math.ceil(words(s).length/130)}));
text('uppercase','Uppercase','Convert text to upper case.',s=>s.toUpperCase());
text('lowercase','Lowercase','Convert text to lower case.',s=>s.toLowerCase());
text('title-case','Title case','Capitalize the first letter of each word.',s=>s.toLowerCase().replace(/(^|[^\p{L}\p{M}\p{N}])(\p{L})/gu,(_,p:string,c:string)=>p+c.toUpperCase()));
text('sentence-case','Sentence case','Capitalize text after sentence punctuation.',s=>s.toLowerCase().replace(/(^|[.!?]\s+)(\p{L})/gu,(_,p:string,c:string)=>p+c.toUpperCase()));
text('remove-duplicate-lines','Remove duplicate lines','Keep the first exact occurrence of each line.',s=>[...new Set(lines(s))].join('\n'));
text('remove-empty-lines','Remove empty lines','Remove blank and whitespace-only lines.',s=>lines(s).filter(l=>l.trim()).join('\n'));
text('sort-lines','Sort lines','Sort lines alphabetically.',s=>lines(s).sort((a,b)=>a.localeCompare(b)).join('\n'));
text('reverse-lines','Reverse lines','Reverse the line order.',s=>lines(s).reverse().join('\n'));
text('reverse-text','Reverse text','Reverse grapheme clusters without splitting emoji.',s=>Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(s),x=>x.segment).reverse().join(''));
text('trim-lines','Trim lines','Remove leading and trailing whitespace from each line.',s=>lines(s).map(l=>l.trim()).join('\n'));
text('normalize-spaces','Normalize spaces','Collapse spaces and tabs within each line.',s=>lines(s).map(l=>l.replace(/[ \t]+/g,' ').trim()).join('\n'));
text('number-lines','Number lines','Prefix each line with its line number.',s=>lines(s).map((l,i)=>(i+1)+'. '+l).join('\n'));
text('join-lines','Join lines','Join nonempty lines with spaces.',s=>lines(s).map(l=>l.trim()).filter(Boolean).join(' '));
text('remove-punctuation','Remove punctuation','Remove Unicode punctuation characters.',s=>s.replace(/\p{P}/gu,''));
text('extract-emails','Extract emails','List distinct email addresses found in text.',s=>[...new Set(s.match(/[\w.!#$%&'*+/=?^_{}|~-]+@[\w.-]+\.[A-Za-z]{2,}/g)??[])].join('\n'),'Contact hello@example.com or help@example.org');
text('extract-urls','Extract URLs','List HTTP and HTTPS URLs in text.',s=>[...new Set((s.match(/https?:\/\/[^\s<>"']+/gi)??[]).map(x=>x.replace(/[.,;!?]+$/,'')))].join('\n'),'Visit https://example.com and https://pdf-studio.in/');
text('extract-hashtags','Extract hashtags','Find unique Unicode hashtags.',s=>[...new Set(s.match(/#[\p{L}\p{M}\p{N}_]+/gu)??[])].join('\n'),'#PDF #tools #తెలుగు');
text('word-frequency','Word frequency','Count words, most frequent first.',s=>{const counts=new Map<string,number>();for(const w of words(s.toLowerCase()))counts.set(w,(counts.get(w)??0)+1);return [...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).map(([w,n])=>w+'\t'+n).join('\n');});
text('slug-generator','URL slug generator','Create a lowercase, hyphen-separated Unicode slug.',s=>s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,'-').replace(/^-+|-+$/g,''),'My New Project!');
text('unicode-normalizer','Unicode normalizer','Normalize Unicode text to NFC.',s=>s.normalize('NFC'),'Cafe\u0301');
text('snake-case','Snake case','Convert words to snake_case.',s=>words(s.replace(/(\p{Ll})(\p{Lu})/gu,'$1 $2')).map(w=>w.toLowerCase()).join('_'),'myNew Project');
text('camel-case','Camel case','Convert words to lower camelCase.',s=>words(s.replace(/(\p{Ll})(\p{Lu})/gu,'$1 $2')).map((w,i)=>i?w[0].toUpperCase()+w.slice(1).toLowerCase():w.toLowerCase()).join(''),'my new project');

const dev=(slug:string,title:string,desc:string,sample:string,run:Utility['run'])=>add(slug,title,'Developer',desc,sample,run);
function formatJsonText(source:string,indent:boolean){
 JSON.parse(source); // Check syntax, but don't reserialize JS numbers or drop duplicate keys.
 const tokens=source.match(/"(?:[^"\\]|\\.)*"|[^\s{}\[\],:]+|[{}\[\],:]/g)??[];
 if(!indent)return tokens.join('');
 let depth=0,result='';
 const newline=()=> '\n'+'  '.repeat(depth);
 for(let i=0;i<tokens.length;i++){
  const token=tokens[i],prev=tokens[i-1];
  if(token==='{'||token==='['){
   if(++depth>256)throw Error('JSON is nested too deeply to format. Try the minifier.');
   result+=token;
   if(tokens[i+1]!== (token==='{'?'}':']'))result+=newline();
  }else if(token==='}'||token===']'){
   depth--;
   if(prev!== (token==='}'?'{':'['))result+=newline();
   result+=token;
  }else if(token===',')result+=','+newline();
  else if(token===':')result+=': ';
  else result+=token;
  if(result.length>2000000)throw Error('Formatted output is too large. Try the minifier.');
 }
 return result;
}
dev('json-formatter','JSON formatter','Validate and pretty-print JSON without changing its values.','{"name":"Studio","count":3}',s=>formatJsonText(s,true));
dev('json-minifier','JSON minifier','Validate JSON and remove insignificant whitespace.','{ "name": "Studio" }',s=>formatJsonText(s,false));
dev('json-validator','JSON validator','Check JSON syntax.','{"ok":true}',s=>{json(s);return 'Valid JSON';});
function sortKeys(x:unknown):unknown{if(Array.isArray(x))return x.map(sortKeys);if(x&&typeof x==='object')return Object.fromEntries(Object.entries(x).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,sortKeys(v)]));return x;}
dev('json-sort-keys','JSON key sorter','Sort object keys recursively.','{"z":1,"a":{"z":2,"a":1}}',s=>pretty(sortKeys(json(s))));
/** Scan only after a syntax check. A reviver cannot see keys JSON.parse already discarded. */
function inspectJsonStructure(source:string,visit?:(path:string,kind:string,value?:string|boolean)=>void){
 try{JSON.parse(source);}catch{throw Error('Enter one syntactically valid JSON document.');}
 const tokens=source.matchAll(/"(?:[^"\\]|\\.)*"|[^\s{}\[\],:]+|[{}\[\],:]/g);
 let token=tokens.next().value;
 let count=0,breakIndex=0,line=1,lineStart=0;
 const findings:{objectPath:string;key:string;line:number;column:number}[]=[];
 const advance=()=>{token=tokens.next().value;};
 const current=()=>token?.[0];
 const pointer=(parent:string,key:string)=>parent+'/'+key.replace(/~/g,'~0').replace(/\//g,'~1');
 function walk(path:string,depth:number){
  if(depth>96||path.length>4096)throw Error('Use at most 96 levels and paths up to 4,096 characters.');
  if(current()==='{'){
   visit?.(path,'object');
   const seen=new Set<string>();
   advance();
   while(token&&token[0]!=='}'){
    const key=JSON.parse(token[0]) as string;
    if(seen.has(key)){
     count++;
     if(findings.length<100){
      for(;breakIndex<token.index;breakIndex++){
       if(source[breakIndex]==='\n'||(source[breakIndex]==='\r'&&source[breakIndex+1]!=='\n')){line++;lineStart=breakIndex+1;}
      }
      findings.push({objectPath:path,key,line,column:token.index-lineStart+1});
     }
    }else seen.add(key);
    advance();advance();
    walk(pointer(path,key),depth+1);
    if(current()===',')advance();
   }
   advance();
  }else if(current()==='['){
   visit?.(path,'array');
   advance();let index=0;
   while(token&&token[0]!==']'){
    walk(pointer(path,String(index++)),depth+1);
    if(current()===',')advance();
   }
   advance();
  }else{
   const raw=current()!;
   if(visit){
    if(raw==='null')visit(path,'null');
    else if(raw==='true'||raw==='false')visit(path,'boolean',raw==='true');
    else if(raw.startsWith('"'))visit(path,'string',JSON.parse(raw) as string);
    else visit(path,'number',raw);
   }
   advance();
  }
 }
 walk('',0);
 return {duplicateOccurrences:count,findings,omittedFindings:count-findings.length};
}
dev('json-duplicate-key-audit','JSON duplicate key checker','Find repeated keys within each JSON object before parsing discards them. Reports positions without echoing values.','{\n  "mode": "draft",\n  "mode": "final"\n}',s=>pretty(inspectJsonStructure(s)));

function inspectJsonLines(source:string){
 if(source.charCodeAt(0)===0xfeff)throw Error('Remove the byte order mark. JSON Lines uses UTF-8 without a BOM.');
 if(!source.trim())throw Error('Enter at least one JSON Lines record.');
 const records=source.split(/\r?\n/);
 if(records.at(-1)==='')records.pop();
 if(records.length>10000)throw Error('Use at most 10,000 physical lines.');
 const types={object:0,array:0,string:0,number:0,boolean:0,null:0};
 const problems:{line:number;issue:string}[]=[];let invalid=0;
 const report=(line:number,issue:string)=>{invalid++;if(problems.length<100)problems.push({line,issue});};
 records.forEach((record,i)=>{
  if(!record.trim()){report(i+1,'Blank line');return;}
  if(record.includes('\r')){report(i+1,'Use LF or CRLF line endings');return;}
  try{
   const v:unknown=JSON.parse(record);
   if(v===null)types.null++;
   else if(Array.isArray(v))types.array++;
   else switch(typeof v){
    case 'object': types.object++;break;
    case 'string': types.string++;break;
    case 'number': types.number++;break;
    case 'boolean': types.boolean++;break;
   }
  }catch{report(i+1,'Not a complete JSON value');}
 });
 return pretty({validRecords:records.length-invalid,invalidLines:invalid,types,problems,omittedProblems:invalid-problems.length});
}
dev('json-lines-audit','JSON Lines validator','Check one JSON record per physical line. Locate malformed and blank rows without echoing values. No schema checks.','{"event":"open"}\n{"event":"close"}\n',inspectJsonLines);

function chapterVtt(source:string){
 const rows=source.trim().split(/\r?\n/);
 if(rows.length<2||rows.length>201)throw Error('Enter the video end time, then 1–200 chapter rows.');
 function milliseconds(value:string){
  const match=/^(\d{2}):([0-5]\d):([0-5]\d)(?:\.(\d{3}))?$/.exec(value);
  if(!match)throw Error('Use HH:MM:SS or HH:MM:SS.mmm with two-digit hours.');
  return Number(match[1])*3600000+Number(match[2])*60000+Number(match[3])*1000+Number(match[4]??0);
 }
 const end=milliseconds(rows.shift()!);
 const chapters=rows.map((row,i)=>{
  const sep=row.search(/[|\t]/);
  if(sep<0)throw Error('Chapter '+(i+1)+': separate the start and title with | or a tab.');
  const title=row.slice(sep+1).trim();
  if(!title||Array.from(title).length>120||/[\x00-\x1F\x7F]/.test(title)||title.includes('-->'))throw Error('Chapter '+(i+1)+': use a plain title of 1–120 characters without an arrow or control characters.');
  return {time:milliseconds(row.slice(0,sep).trim()),title:title.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]!))};
 });
 if(chapters[0].time!==0)throw Error('Start the first chapter at 00:00:00.');
 if(chapters.some((c,i)=>c.time>=end||(i>0&&c.time<=chapters[i-1].time)))throw Error('List chapter starts in increasing order, before the video end.');
 const stamp=(n:number)=>[Math.floor(n/3600000),Math.floor(n/60000)%60,Math.floor(n/1000)%60].map(v=>String(v).padStart(2,'0')).join(':')+'.'+String(n%1000).padStart(3,'0');
 return 'WEBVTT\n\n'+chapters.map((c,i)=>stamp(c.time)+' --> '+stamp(chapters[i+1]?.time??end)+'\n'+c.title).join('\n\n')+'\n';
}
add('webvtt-chapter-maker','WebVTT chapter maker','Developer','Build a .vtt chapter track. First line: video end time (HH:MM:SS). Then one start time | title per line.','00:03:00\n00:00:00 | Intro\n00:01:12 | Practice',chapterVtt,'Video end time, then chapter start | title rows');

function diffJsonStructures(source:string){
 const sections=source.split(/^---\r?$/m);
 if(sections.length!==2)throw Error('Separate two JSON documents with a single line containing only ---.');
 type Node={kind:string;value?:string|boolean};
 function read(text:string,heading:string){
  const nodes=new Map<string,Node>();let pathChars=0;
  try{
   const scan=inspectJsonStructure(text,(path,kind,value)=>{
    pathChars+=path.length;
    if(nodes.size>=10000||pathChars>400000)throw Error('Use at most 10,000 nodes and shorter key paths.');
    nodes.set(path,{kind,value});
   });
   if(scan.duplicateOccurrences)throw Error('Remove duplicate JSON keys before comparing.');
  }catch(e){throw Error(heading+': '+(e instanceof Error?e.message:'Could not read JSON.'));}
  return nodes;
 }
 const a=read(sections[0],'First document'),b=read(sections[1],'Second document');
 const changes:{path:string;kind:string;from:string|null;to:string|null}[]=[];let total=0;
 const mark=(path:string,kind:string,from:string|null,to:string|null)=>{
  total++;if(changes.length<100)changes.push({path,kind,from,to});
 };
 const ignored=new Set<string>();
 const isUnderChangedContainer=(path:string)=>{
  for(let index=path.lastIndexOf('/');index>=0;index=path.lastIndexOf('/',index-1)){
   if(ignored.has(path.slice(0,index)))return true;
   if(index===0)break;
  }
  return false;
 };
 for(const path of Array.from(new Set([...a.keys(),...b.keys()])).sort()){
  // Treat an added/removed subtree or a change of container type as one change.
  if(isUnderChangedContainer(path))continue;
  const left=a.get(path),right=b.get(path);
  if(!left||!right||left.kind!==right.kind){
   mark(path,!left?'added':!right?'removed':'type changed',left?.kind??null,right?.kind??null);
   if(left?.kind==='object'||left?.kind==='array'||right?.kind==='object'||right?.kind==='array')ignored.add(path);
  }else if(left.value!==right.value)mark(path,left.kind==='number'?'number spelling changed':'value changed',left.kind,right.kind);
 }
 return pretty({changes:total,details:changes,omittedChanges:total-changes.length});
}
add('json-structural-diff','JSON structural diff','Developer','Compare JSON without key order or values in the report. Array order and number spelling matter.','{"id":1,"mode":"draft"}\n---\n{"mode":"final","id":1}',diffJsonStructures,'First JSON document, a line with ---, then the second JSON document');

function typescriptSampleType(source:string){
 const scan=inspectJsonStructure(source);
 if(scan.duplicateOccurrences)throw Error('Remove duplicate JSON keys before generating types.');
 const root:unknown=JSON.parse(source);
 let items=0,totalCharacters=0;
 const quoted=(key:string)=>JSON.stringify(key).replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
 function infer(v:unknown,depth:number,indent=0):string{
  if(++items>4000||depth>25)throw Error('Use a sample with at most 4,000 values and 25 nested levels.');
  let result:string;
  const prefix='  '.repeat(indent+1);
  if(v===null)result='null';
  else if(Array.isArray(v)){
   const choices=new Set<string>();
   for(const item of v){
    choices.add(infer(item,depth+1,indent));
    if(choices.size>24)throw Error('Use at most 24 distinct shapes per array.');
   }
   result='Array<'+(Array.from(choices).sort().join(' | ')||'unknown')+'>';
  }else if(typeof v==='object'){
   const keys=Object.keys(v).sort();
   result=keys.length?'{\n'+keys.map(key=>prefix+quoted(key)+': '+infer((v as Record<string,unknown>)[key],depth+1,indent+1)+';').join('\n')+'\n'+'  '.repeat(indent)+'}':'Record<string, unknown>';
  }else result=typeof v;
  totalCharacters+=result.length;
  if(totalCharacters>240000||result.length>60000)throw Error('Use a smaller or less deeply nested sample.');
  return result;
 }
 return 'export type Sample = '+infer(root,0)+';\n';
}
dev('json-to-typescript','JSON to TypeScript','Infer a TypeScript type from sample JSON. Keep distinct array shapes; this is not runtime validation.','{"name":"Asha","tags":["design"],"manager":null}',typescriptSampleType);

function billableSessionSummary(source:string){
 const records=source.trim().split(/\r?\n/);
 if(!source.trim()||records.length>200)throw Error('Enter 1–200 session rows.');
 const session=(line:string,index:number)=>{
  const fields=line.split('|').map(x=>x.trim());
  if(fields.length!==5)throw Error('Line '+index+': use date | start | end | project | hourly rate.');
  const [date,start,end,project,rate]=fields;
  const datePattern=/^\d{4}-\d{2}-\d{2}$/;
  const parsedDate=new Date(date+'T00:00:00Z');
  if(!datePattern.test(date)||!Number.isFinite(parsedDate.valueOf())||parsedDate.toISOString().slice(0,10)!==date)throw Error('Line '+index+': use a valid YYYY-MM-DD date.');
  const time=(value:string)=>{
   if(value==='24:00')return 1440;
   const m=/^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
   if(!m)throw Error('Line '+index+': use 24-hour HH:MM times.');
   return Number(m[1])*60+Number(m[2]);
  };
  const from=time(start),to=time(end);
  if(to<=from)throw Error('Line '+index+': end must be after start on the same date. Split a session at midnight.');
  if(!project||project.length>80||/[\x00-\x1f\x7f]/.test(project))throw Error('Line '+index+': enter a project name of 1–80 characters.');
  const amount=/^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(rate);
  if(!amount)throw Error('Line '+index+': enter a nonnegative hourly rate with up to two decimals, without a currency symbol.');
  return {index,date,from,to,project,rate:BigInt(amount[1])*BigInt(100)+BigInt((amount[2]??'').padEnd(2,'0'))};
 };
 const rows=records.map((line,i)=>session(line,i+1)).sort((a,b)=>a.date.localeCompare(b.date)||a.from-b.from);
 const projects=new Map<string,{minutes:number;minuteRateSum:bigint}>();
 let totalMinutes=0;
 for(const [i,row] of rows.entries()){
  const previous=rows[i-1];
  if(previous?.date===row.date&&previous.to>row.from)throw Error('Lines '+previous.index+' and '+row.index+' overlap. Resolve the overlap before billing.');
  const duration=row.to-row.from;
  const total=projects.get(row.project)??{minutes:0,minuteRateSum:BigInt(0)};
  total.minutes+=duration;
  total.minuteRateSum+=BigInt(duration)*row.rate;
  totalMinutes+=duration;
  projects.set(row.project,total);
 }
 const decimal=(n:bigint)=>(n/BigInt(100)).toString()+'.'+(n%BigInt(100)).toString().padStart(2,'0');
 let amount=BigInt(0);
 const lines=Array.from(projects,([project,{minutes,minuteRateSum}])=>{
  const minor=(minuteRateSum+BigInt(30))/BigInt(60);
  amount+=minor;
  return {project,minutes,amount:decimal(minor)};
 });
 return pretty({sessions:rows.length,totalMinutes,amount:decimal(amount),projects:lines});
}
add('billable-session-summary','Billable session summary','Business','Total non-overlapping work sessions by project. Use one currency and local clock times; excludes taxes.','2026-12-10 | 09:00 | 09:30 | Design | 1200\n2026-12-10 | 10:15 | 11:00 | Support | 600',billableSessionSummary,'One session per line: date | start | end | project | hourly rate');

function cleanTrackingLink(source:string){
 const raw=source.trim();
 if(!raw||raw.length>12000||/[\x00-\x20\x7f\\]/.test(raw)||!/^https?:\/\/[^/?#]+/i.test(raw))throw Error('Enter a single absolute HTTP or HTTPS link, up to 12,000 characters.');
 let parsed:URL;
 try{parsed=new URL(raw);}catch{throw Error('Enter a valid absolute HTTP or HTTPS link.');}
 if(parsed.username||parsed.password)throw Error('Use a public-style link without embedded username or password.');
 const fragmentStart=raw.indexOf('#'),question=raw.indexOf('?');
 if(question<0||(fragmentStart>=0&&question>fragmentStart))return raw;
 const fragment=fragmentStart<0?'':raw.slice(fragmentStart);
 const base=raw.slice(0,question);
 const query=raw.slice(question+1,fragmentStart<0?undefined:fragmentStart);
 const items=query.split('&');
 if(items.length>300)throw Error('Use a link with up to 300 query entries.');
 function queryName(item:string){
  try{return decodeURIComponent(item.split('=',1)[0]).toLowerCase();}
  catch{throw Error('The query contains a malformed percent-encoded name.');}
 }
 const names=items.map(queryName);
 if(names.some(name=>['signature','sig','hmac','s','token','access_token','auth','authorization','policy','key-pair-id'].includes(name)||/^x-(?:amz|goog|ms)-/.test(name)))throw Error('This link may be signed or private. Use the original link instead of cleaning it.');
 const tracking=new Set(['utm_source','utm_medium','utm_campaign','utm_term','utm_content','utm_id','utm_source_platform','utm_creative_format','utm_marketing_tactic','gclid','dclid','fbclid','msclkid','ttclid','twclid','igshid','mc_cid','mc_eid','gbraid','wbraid']);
 const kept=items.filter((_,i)=>!tracking.has(names[i]));
 if(kept.length===items.length)return raw;
 const keptQuery=kept.join('&');
 return base+(keptQuery?'?'+keptQuery:'')+fragment;
}
add('link-tracking-cleaner','Link tracking cleaner','Privacy & security','Remove common tracking keys from a link. Keep other query text and fragments. Refuses common signed-link markers.','https://example.com/events?city=a%20b&utm_source=newsletter#schedule',cleanTrackingLink,'Link to clean');

dev('base64-encode','Base64 encoder','Encode UTF-8 text as Base64.','Hello 🌍',s=>btoa(Array.from(enc.encode(s),b=>String.fromCharCode(b)).join('')));
dev('base64-decode','Base64 decoder','Decode Base64 into UTF-8 text.','SGVsbG8=',s=>new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(s.trim()),c=>c.charCodeAt(0))));
dev('url-encode','URL encoder','Percent-encode a URL component.','hello world & more',encodeURIComponent);
dev('url-decode','URL decoder','Decode a percent-encoded URL component.','hello%20world%20%26%20more',decodeURIComponent);
dev('url-parser','URL parser','Inspect an absolute HTTP or HTTPS URL.','https://example.com/path?q=hello#top',s=>{const u=new URL(s.trim());if(!['http:','https:'].includes(u.protocol))throw Error('Enter an HTTP or HTTPS URL.');return pretty({origin:u.origin,hostname:u.hostname,port:u.port,pathname:u.pathname,query:[...u.searchParams.entries()],fragment:u.hash});});
dev('html-escape','HTML encoder','Escape five HTML-sensitive characters.','<p>Hello & goodbye</p>',s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!)));
dev('html-unescape','HTML decoder','Decode common named and numeric HTML entities without executing markup.','&lt;p&gt;Hello &amp; goodbye&lt;/p&gt;',s=>s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi,(m,k:string)=>{if(k[0]==='#'){const n=k[1].toLowerCase()==='x'?parseInt(k.slice(2),16):Number(k.slice(1));return n>0&&n<=0x10ffff&&!(n>=0xd800&&n<=0xdfff)?String.fromCodePoint(n):m;}return ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"} as Record<string,string>)[k.toLowerCase()]??m;}));
dev('text-to-hex','Text to hex','Convert UTF-8 bytes into hexadecimal.','Hello',s=>Array.from(enc.encode(s),b=>b.toString(16).padStart(2,'0')).join(' '));
dev('hex-to-text','Hex to text','Decode hexadecimal UTF-8 bytes.','48 65 6c 6c 6f',s=>{const h=s.replace(/\s/g,'');if(!/^(?:[0-9a-f]{2})+$/i.test(h))throw Error('Enter complete hexadecimal byte pairs.');return new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(h.match(/../g)!,x=>parseInt(x,16)));});
dev('unicode-code-points','Unicode code points','List each character and its Unicode code point.','PDF తెలుగు 🌍',s=>chars(s).map(c=>'U+'+c.codePointAt(0)!.toString(16).toUpperCase().padStart(4,'0')+'\t'+JSON.stringify(c)).join('\n'));
dev('uuid-generator','UUID generator','Generate 1–100 cryptographically random UUID v4 values.','5',s=>{const n=Number(s);if(!Number.isInteger(n)||n<1||n>100)throw Error('Enter a whole number from 1 to 100.');return Array.from({length:n},()=>crypto.randomUUID()).join('\n');});
for(const algorithm of ['SHA-256','SHA-384','SHA-512'] as const)dev(algorithm.toLowerCase(),algorithm+' hash','Calculate a hexadecimal '+algorithm+' digest.','hello',async s=>Array.from(new Uint8Array(await crypto.subtle.digest(algorithm,enc.encode(s))),x=>x.toString(16).padStart(2,'0')).join(''));
dev('unix-to-iso','Unix timestamp to ISO','Convert Unix seconds to UTC ISO 8601.','1700000000',s=>{if(!s.trim())throw Error('Enter seconds.');return new Date(Number(s)*1000).toISOString();});
dev('iso-to-unix','ISO to Unix timestamp','Convert an ISO date-time with explicit timezone to Unix seconds.','2026-01-01T00:00:00Z',s=>{if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/i.test(s.trim()))throw Error('Include a date, time and timezone.');return fmt(Date.parse(s.trim())/1000);});
dev('jwt-decoder','JWT decoder','Decode JWT header and payload without verifying its signature.','eyJhbGciOiJub25lIn0.eyJzdWIiOiJzYW1wbGUifQ.',s=>{const p=s.trim().split('.');if(p.length!==3)throw Error('Enter a three-part JWT.');const d=(x:string)=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(x.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));return pretty({verified:false,header:d(p[0]),payload:d(p[1])});});

function nums(s:string,count:number){const p=s.trim().split(/[\s,]+/).map(Number);if(!s.trim()||p.length!==count||!p.every(Number.isFinite))throw Error('Enter '+count+' numbers separated by spaces.');return p;}
function calc(slug:string,title:string,desc:string,sample:string,count:number,fn:(n:number[])=>number){add(slug,title,'Calculators',desc,sample,s=>fmt(fn(nums(s,count))),'Numbers in the order described');}
// Print planning estimates from user-provided dimensions. No printer or portal requirements are inferred.
function printTool(slug:string,title:string,description:string,fields:string[],sample:string,calculate:(values:number[])=>string){
 list.push({slug,title,description,category:'Design',sample,label:'Print dimensions and settings',printFields:fields,run:(value)=>{
  const tokens=value.trim().split(/\s+/);
  if(tokens.length!==fields.length||tokens.some(t=>!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(t)))throw Error('Enter a number in each field. Use a dot for decimals.');
  const values=tokens.map(Number);
  if(values.some(n=>!Number.isFinite(n)||n<0||n>1000000))throw Error('Use values from 0 to 1,000,000.');
  return calculate(values);
 }});
}
const printPositive=(n:number)=>{if(n<.001)throw Error('Width, height, resolution, and stock thickness must be at least 0.001.');return n;};
const printCount=(n:number)=>{if(!Number.isSafeInteger(n)||n<1)throw Error('Enter a positive whole number for pages, copies or sheets.');return n;};
const printSides=(n:number)=>{if(n!==1&&n!==2)throw Error('Use 1 for single-sided or 2 for double-sided.');return n;};
const displayMM=(n:number)=>fmt(n)+' mm';
function countFit(area:number,piece:number,gap:number){return Math.floor((area+gap)/(piece+gap)+1e-10);}
printTool('print-pixel-dimensions','Print pixel dimensions','Find the raster pixel width and height needed for a physical print size at your chosen sampling resolution. Rounds up to whole pixels.',['Print width (mm)','Print height (mm)','Target PPI'],'210 297 300',([w,h,p])=>{
 const width=Math.ceil(printPositive(w)*printPositive(p)/25.4),height=Math.ceil(printPositive(h)*p/25.4);
 return 'Image width: '+width+' px\nImage height: '+height+' px\nTarget resolution: '+fmt(p)+' PPI\nThis is a dimension estimate, not a file-size estimate.';
});
printTool('effective-print-resolution','Effective print resolution','Find pixels per inch on each axis for an existing image printed at a specified physical size. Unequal results show a mismatch in proportions.',['Image width (px)','Image height (px)','Print width (mm)','Print height (mm)'],'2480 3508 210 297',([w,h,pw,ph])=>{
 printCount(w);printCount(h);
 const x=w*25.4/printPositive(pw),y=h*25.4/printPositive(ph);
 return 'Horizontal: '+x.toFixed(2)+' PPI\nVertical: '+y.toFixed(2)+' PPI\nLower axis resolution: '+Math.min(x,y).toFixed(2)+' PPI';
});
printTool('print-bleed-calculator','Print bleed calculator','Add the same bleed on all four edges. Shows the finished trim size and the larger artwork size before trimming.',['Trim width (mm)','Trim height (mm)','Bleed per edge (mm)'],'210 297 3',([w,h,b])=>{
 return 'Finished trim: '+displayMM(printPositive(w))+' × '+displayMM(printPositive(h))+'\nArtwork with bleed: '+displayMM(w+2*b)+' × '+displayMM(h+2*b)+'\nBleed per edge: '+displayMM(b)+'\nConfirm the required bleed with your print provider.';
});
printTool('poster-tile-count','Poster tile count planner','Estimate how many sheets a large poster needs after overlap, using the printable width and height of each sheet. Does not create a PDF.',['Poster width (mm)','Poster height (mm)','Printable tile width (mm)','Printable tile height (mm)','Overlap (mm)'],'1000 750 190 277 10',([w,h,tw,th,o])=>{
 printPositive(w);printPositive(h);printPositive(tw);printPositive(th);
 if(o>=tw||o>=th)throw Error('Overlap must be smaller than both printable tile dimensions.');
 const across=Math.max(1,Math.ceil((w-o)/(tw-o)-1e-10)),down=Math.max(1,Math.ceil((h-o)/(th-o)-1e-10));
 const count=across*down;if(!Number.isSafeInteger(count))throw Error('The overlap leaves too little printable area per sheet.');
 const sheets=(n:number)=>n+(n===1?' sheet':' sheets');
 return 'Across: '+sheets(across)+'\nDown: '+sheets(down)+'\nTotal: '+sheets(count)+'\nPaper must have at least the printable dimensions entered.';
});
printTool('print-sheet-yield','Print sheet yield planner','Compare two uniform grid orientations for labels, cards or photos. Exact margins and gutters are used; mixed orientations are not tested.',['Sheet width (mm)','Sheet height (mm)','Piece width (mm)','Piece height (mm)','Margin per edge (mm)','Gap between pieces (mm)'],'210 297 90 50 5 2',([w,h,pw,ph,m,gap])=>{
 const aw=printPositive(w)-2*m,ah=printPositive(h)-2*m;printPositive(pw);printPositive(ph);
 if(aw<=0||ah<=0)throw Error('The margins must leave positive width and height.');
 const across=countFit(aw,pw,gap),down=countFit(ah,ph,gap),rotAcross=countFit(aw,ph,gap),rotDown=countFit(ah,pw,gap);
 const count=across*down,rot=rotAcross*rotDown;
 if(!Number.isSafeInteger(Math.max(count,rot)))throw Error('The piece size is too small for a reliable sheet count.');
 return 'Original: '+across+' × '+down+' = '+count+' pieces\nRotated: '+rotAcross+' × '+rotDown+' = '+rot+' pieces\nBest uniform grid: '+Math.max(count,rot)+' pieces per sheet';
});
printTool('print-run-paper-count','Print run paper count','Estimate the sheets for a document run with separate copies and optional spoilage. An odd last page does not share a sheet with the next copy.',['Pages per copy','Number of copies','Printed sides per sheet (1 or 2)','Extra stock (%)'],'17 100 2 5',([pages,copies,sides,extra])=>{
 if(extra>100)throw Error('Use extra stock from 0 to 100 percent.');
 const each=Math.ceil(printCount(pages)/printSides(sides)),base=each*printCount(copies),spares=Math.ceil(base*extra/100);
 return 'Sheets per copy: '+each+'\nBase sheets: '+base+'\nExtra sheets: '+spares+'\nStock to prepare: '+(base+spares)+' sheets';
});
printTool('paper-stack-weight','Paper stack weight','Estimate unboxed paper weight from sheet dimensions, grams per square metre, and number of sheets. Excludes packaging, ink and moisture changes.',['Sheet width (mm)','Sheet height (mm)','Paper weight (gsm)','Number of sheets'],'210 297 80 500',([w,h,g,n])=>{
 const gramsEach=printPositive(w)*printPositive(h)*printPositive(g)/1000000,grams=gramsEach*printCount(n);
 return 'Weight per sheet: '+fmt(gramsEach)+' g\nStack weight: '+fmt(grams/1000)+' kg\nExcludes packaging.';
});
printTool('frame-mat-opening','Frame mat opening calculator','Calculate a centered picture-mat opening from its outer size, the artwork size, and the overlap on each edge. No cut or bevel allowance added.',['Mat outer width (mm)','Mat outer height (mm)','Artwork width (mm)','Artwork height (mm)','Overlap per edge (mm)'],'300 400 210 297 3',([w,h,pw,ph,o])=>{
 printPositive(w);printPositive(h);printPositive(pw);printPositive(ph);
 if(pw>w||ph>h||pw<=2*o||ph<=2*o)throw Error('The artwork must fit, and overlap must leave a positive opening.');
 const a=pw-2*o,b=ph-2*o;
 return 'Opening: '+displayMM(a)+' × '+displayMM(b)+'\nSide borders: '+displayMM((w-a)/2)+' each\nTop and bottom borders: '+displayMM((h-b)/2)+' each';
});
printTool('print-proof-scaling','Print proof scaling percentage','Compare the desired size against a measured print proof. Reports width and height corrections independently and flags when a single scale cannot match both.',['Measured width (mm)','Measured height (mm)','Desired width (mm)','Desired height (mm)'],'95 190 100 200',([m,n,w,h])=>{
 const x=printPositive(w)/printPositive(m)*100,y=printPositive(h)/printPositive(n)*100;
 return 'Width scale: '+x.toFixed(2)+'%\nHeight scale: '+y.toFixed(2)+'%\n'+(Math.abs(x-y)<=.05?'A single scale is close on both axes. Reprint and measure.':'The axes differ. Check printer scaling or artwork proportions before applying one percentage.');
});
printTool('book-spine-estimate','Book spine thickness estimate','Estimate book-block thickness from pages, printed sides, sheet caliper and two cover leaves. Does not include glue, folding swell or binding tolerance.',['Pages in the book block','Printed sides per sheet (1 or 2)','One sheet thickness (mm)','One cover thickness (mm)'],'240 2 0.09 0.35',([p,s,caliper,cover])=>{
 const sheets=Math.ceil(printCount(p)/printSides(s)),block=printPositive(caliper)*sheets;
 return 'Book-block sheets: '+sheets+'\nBook-block thickness: '+displayMM(block)+'\nWith both covers: '+displayMM(block+2*cover)+'\nConfirm the production spine size with your binder.';
});

function positive(n:number){if(n<=0)throw Error('Use a positive value.');return n;}
function nonnegative(n:number){if(n<0)throw Error('Use a nonnegative value.');return n;}
calc('percentage-calculator','Percentage calculator','Enter percentage and base amount.','15 200',2,([p,x])=>p*x/100);
calc('percentage-change','Percentage change','Enter original and new amount.','100 125',2,([a,b])=>(b-a)/positive(a)*100);
calc('discount-calculator','Discount calculator','Enter price and discount percentage (0–100).','999 20',2,([p,d])=>{if(d<0||d>100)throw Error('Discount must be 0–100.');return nonnegative(p)*(1-d/100);});
calc('gst-inclusive','Add GST','Enter pre-tax price and GST percent.','1000 18',2,([p,r])=>nonnegative(p)*(1+nonnegative(r)/100));
calc('gst-exclusive','Remove GST','Enter tax-inclusive price and GST percent.','1180 18',2,([p,r])=>nonnegative(p)/(1+nonnegative(r)/100));
calc('profit-margin','Profit margin','Enter selling price and cost. Returns percent.','150 100',2,([s,c])=>(positive(s)-nonnegative(c))/s*100);
calc('markup-calculator','Markup calculator','Enter cost and markup percentage. Returns selling price.','100 25',2,([c,m])=>nonnegative(c)*(1+nonnegative(m)/100));
calc('simple-interest','Simple interest','Enter principal, annual percent and years. Returns interest only.','10000 7 2',3,([p,r,y])=>nonnegative(p)*nonnegative(r)*nonnegative(y)/100);
calc('compound-interest','Compound growth','Enter principal, annual percent and years; annual compounding. Returns final amount.','10000 7 5',3,([p,r,y])=>nonnegative(p)*Math.pow(1+nonnegative(r)/100,nonnegative(y)));
calc('emi-calculator','Loan EMI','Enter loan amount, annual percent and whole number of months. Excludes fees.','100000 10 12',3,([p,r,m])=>{if(!Number.isInteger(m)||m<1)throw Error('Enter a positive whole month count.');const i=nonnegative(r)/1200;return i===0?nonnegative(p)/m:nonnegative(p)*i/(-Math.expm1(-m*Math.log1p(i)));});
calc('tip-calculator','Tip calculator','Enter bill and tip percentage. Returns tip amount.','850 10',2,([p,r])=>nonnegative(p)*nonnegative(r)/100);
calc('fuel-cost','Fuel cost calculator','Enter distance in km, mileage in km/L and price per litre.','250 18 105',3,([d,m,p])=>nonnegative(d)/positive(m)*nonnegative(p));
calc('rectangle-area','Rectangle area','Enter length and width in the same unit.','12 5',2,([a,b])=>nonnegative(a)*nonnegative(b));
calc('circle-area','Circle area','Calculate the area inside a circle from its radius.','5',1,([r])=>Math.PI*nonnegative(r)**2);
calc('triangle-area','Triangle area','Enter base and perpendicular height.','8 5',2,([b,h])=>nonnegative(b)*nonnegative(h)/2);
calc('cylinder-volume','Cylinder volume','Enter radius and height.','3 10',2,([r,h])=>Math.PI*nonnegative(r)**2*nonnegative(h));
calc('aspect-ratio','Aspect ratio calculator','Enter width, height and target width. Returns target height.','1920 1080 1280',3,([w,h,t])=>positive(h)/positive(w)*positive(t));

const conversions:[string,string,string,number][]=[
 ['km-to-miles','Kilometres','miles',1/1.609344],['miles-to-km','Miles','kilometres',1.609344],
 ['cm-to-inches','Centimetres','inches',1/2.54],['inches-to-cm','Inches','centimetres',2.54],
 ['meters-to-feet','Metres','feet',1/0.3048],['feet-to-meters','Feet','metres',0.3048],
 ['kg-to-lbs','Kilograms','pounds',1/0.45359237],['lbs-to-kg','Pounds','kilograms',0.45359237],
 ['litres-to-us-gallons','Litres','US gallons',1/3.785411784],['us-gallons-to-litres','US gallons','litres',3.785411784],
 ['sqft-to-sqm','Square feet','square metres',0.09290304],['sqm-to-sqft','Square metres','square feet',1/0.09290304],
 ['acres-to-hectares','Acres','hectares',0.40468564224],['hectares-to-acres','Hectares','acres',1/0.40468564224],
 ['kph-to-mph','Kilometres/hour','miles/hour',1/1.609344],['mph-to-kph','Miles/hour','kilometres/hour',1.609344],
 ['hours-to-seconds','Hours','seconds',3600],['seconds-to-hours','Seconds','hours',1/3600],
 ['bytes-to-mib','Bytes','MiB',1/1048576],['mib-to-bytes','MiB','bytes',1048576],
 ['kwh-to-joules','kWh','joules',3600000],['joules-to-kwh','Joules','kWh',1/3600000],
 ['bar-to-psi','Bar','psi',100000/6894.757293168],['psi-to-bar','PSI','bar',6894.757293168/100000]
];
for(const [slug,from,to,factor] of conversions)add(slug,from+' to '+to,'Converters','Convert '+from.toLowerCase()+' to '+to+'.','10',s=>fmt(nums(s,1)[0]*factor),from);
add('celsius-to-fahrenheit','Celsius to Fahrenheit','Converters','Convert °C to °F.','25',s=>fmt((nonnegative(nums(s,1)[0]+273.15)-273.15)*9/5+32),'Celsius');
add('fahrenheit-to-celsius','Fahrenheit to Celsius','Converters','Convert °F to °C.','77',s=>fmt(nonnegative((nums(s,1)[0]-32)*5/9+273.15)-273.15),'Fahrenheit');
add('celsius-to-kelvin','Celsius to kelvin','Converters','Convert °C to K.','25',s=>fmt(nonnegative(nums(s,1)[0]+273.15)),'Celsius');
add('kelvin-to-celsius','Kelvin to Celsius','Converters','Convert K to °C.','298.15',s=>fmt(nonnegative(nums(s,1)[0])-273.15),'Kelvin');

// Additional high-frequency tasks, kept separate from the PDF engine.
text('kebab-case','Kebab case','Convert words to lowercase hyphen-separated names.',s=>words(s.replace(/(\p{Ll})(\p{Lu})/gu,'$1 $2')).map(w=>w.toLowerCase()).join('-'),'myNew Project');
text('pascal-case','Pascal case','Capitalize and join words for identifiers.',s=>words(s.replace(/(\p{Ll})(\p{Lu})/gu,'$1 $2')).map(w=>w[0].toUpperCase()+w.slice(1).toLowerCase()).join(''),'my new project');
text('swap-case','Swap case','Swap upper and lower case letters.',s=>chars(s).map(c=>c===c.toUpperCase()?c.toLowerCase():c.toUpperCase()).join(''));
text('remove-digits','Remove digits','Remove Unicode decimal digits.',s=>s.replace(/\p{Nd}/gu,''),'Invoice 123 / ౧౨౩');
text('extract-numbers','Extract numbers','List signed decimal numbers in text.',s=>(s.match(/[+-]?(?:\d+(?:\.\d+)?|\.\d+)/g)??[]).join('\n'),'Total 123.45, refund -10.50');
text('remove-whitespace','Remove whitespace','Remove all whitespace characters.',s=>s.replace(/\s/gu,''));
text('sort-lines-numeric','Numeric line sorter','Sort one finite number per line.',s=>lines(s).filter(l=>l.trim()).map(l=>{const n=Number(l);if(!Number.isFinite(n))throw Error('Use one number per line.');return n;}).sort((a,b)=>a-b).join('\n'),'10\n2\n-3');
text('line-frequency','Line frequency','Count exact repeated lines.',s=>{const counts=new Map<string,number>();for(const l of lines(s))counts.set(l,(counts.get(l)??0)+1);return [...counts].sort((a,b)=>b[1]-a[1]).map(([l,n])=>n+'\t'+l).join('\n');});
text('extract-mentions','Extract mentions','Find distinct @handles in text.',s=>[...new Set(s.match(/@[\p{L}\p{M}\p{N}_]+/gu)??[])].join('\n'),'Thanks @studio and @example');
text('rot13','ROT13','Rotate ASCII letters by 13 positions.',s=>s.replace(/[a-z]/gi,c=>String.fromCharCode(c.charCodeAt(0)+(c.toLowerCase()<'n'?13:-13))),'Hello world');
text('text-to-lines','Words to lines','Put each Unicode word on a separate line.',s=>words(s).join('\n'));
text('remove-diacritics','Remove diacritics','Remove combining marks after decomposition. May change meaning in some scripts.',s=>s.normalize('NFD').replace(/\p{M}/gu,'').normalize('NFC'),'Café résumé');

function csvRows(s:string):string[][] {
 const rows:string[][]=[];let row:string[]=[],field='',quoted=false,closed=false;
 const pushField=()=>{row.push(field);field='';closed=false;};
 const pushRow=()=>{pushField();rows.push(row);row=[];};
 for(let i=0;i<s.length;i++){const ch=s[i];
  if(quoted){if(ch==='"'){if(s[i+1]==='"'){field+='"';i++;}else{quoted=false;closed=true;}}else field+=ch;continue;}
  if(ch===','){pushField();continue;}
  if(ch==='\r'||ch==='\n'){if(ch==='\r'&&s[i+1]==='\n')i++;pushRow();continue;}
  if(closed)throw Error('Unexpected text after a quoted CSV field.');
  if(ch==='"'){if(field)throw Error('Quotes must start at the beginning of a field.');quoted=true;}else field+=ch;
 }
 if(quoted)throw Error('Unclosed CSV quote.');
 if(row.length||field||closed||!rows.length)pushRow();
 return rows;
}
const quoteCsv=(s:string)=>/[,"\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;
function csvObjects(s:string){const [headers,...rows]=csvRows(s);if(headers.some(h=>!h.trim())||new Set(headers).size!==headers.length)throw Error('Use distinct nonempty column headers.');return rows.map(row=>{if(row.length!==headers.length)throw Error('Every row must match the header column count.');return Object.fromEntries(headers.map((h,i)=>[h,row[i]]));});}
dev('csv-to-json','CSV to JSON','Convert CSV with a header row into JSON objects.','name,amount\nAlice,10\nBob,20',s=>pretty(csvObjects(s)));
dev('json-to-csv','JSON to CSV','Convert an array of flat JSON objects to CSV.','[{"name":"Alice","amount":10},{"name":"Bob","amount":20}]',s=>{const x=json(s);if(!Array.isArray(x)||!x.length||x.some(o=>!o||typeof o!=='object'||Array.isArray(o)))throw Error('Enter a nonempty array of objects.');const rows=x as Record<string,unknown>[];const keys=[...new Set(rows.flatMap(Object.keys))];return [keys.map(quoteCsv).join(','),...rows.map(o=>keys.map(k=>{const v=Object.hasOwn(o,k)?o[k]:'';if(v!==null&&typeof v==='object')throw Error('Use flat values, not nested objects.');return quoteCsv(v==null?'':String(v));}).join(','))].join('\n');});
dev('csv-preview','CSV preview','Count CSV rows and columns and flag irregular rows.','name,amount\nAlice,10\nBob,20',s=>{const r=csvRows(s);return pretty({rows:r.length,columns:r[0].length,irregularRows:r.flatMap((x,i)=>x.length===r[0].length?[]:[i+1])});});
dev('json-keys','JSON object keys','List top-level JSON object keys.','{"name":"Studio","count":3}',s=>{const x=json(s);if(!x||typeof x!=='object'||Array.isArray(x))throw Error('Enter a JSON object.');return Object.keys(x).join('\n');});
dev('json-string-escape','JSON string encoder','Escape plain text as a JSON string literal.','Hello "world"',s=>JSON.stringify(s));
dev('json-string-unescape','JSON string decoder','Decode a JSON string literal.','"Hello\\nworld"',s=>{const x=json(s);if(typeof x!=='string')throw Error('Enter a JSON string literal.');return x;});
dev('text-to-binary','Text to binary','Convert UTF-8 bytes to eight-bit binary groups.','Hello',s=>Array.from(enc.encode(s),b=>b.toString(2).padStart(8,'0')).join(' '));
dev('binary-to-text','Binary to text','Decode complete eight-bit UTF-8 binary groups.','01001000 01101001',s=>{const b=s.replace(/\s/g,'');if(!/^(?:[01]{8})+$/.test(b))throw Error('Enter complete eight-bit binary groups.');return new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(b.match(/.{8}/g)!,x=>parseInt(x,2)));});
function baseNumber(s:string,from:number,to:number){const clean=s.trim();const pattern=from===2?/^[01]+$/:from===8?/^[0-7]+$/:from===10?/^\d+$/:/^[0-9a-f]+$/i;if(clean.length>4096||!pattern.test(clean))throw Error('Enter a valid unsigned integer in base '+from+'.');const n=BigInt((from===2?'0b':from===8?'0o':from===16?'0x':'')+clean);return n.toString(to);}
for(const [from,label] of [[2,'binary'],[8,'octal'],[10,'decimal'],[16,'hexadecimal']] as const)for(const [to,target] of [[2,'binary'],[8,'octal'],[10,'decimal'],[16,'hexadecimal']] as const){if(from===to)continue;dev(label+'-to-'+target,label[0].toUpperCase()+label.slice(1)+' to '+target,'Convert an unsigned base '+from+' integer to base '+to+'.',from===2?'101010':from===8?'52':from===16?'2a':'42',s=>baseNumber(s,from,to));}
dev('query-string-parser','Query string parser','Decode URL query parameters while retaining repeated keys.','q=hello+world&tag=a&tag=b',s=>pretty([...new URLSearchParams(s.trim()).entries()]));
dev('password-generator','Password generator','Generate a random password of 12–128 characters using Web Crypto.','24',s=>{const n=Number(s);if(!Number.isInteger(n)||n<12||n>128)throw Error('Enter a whole length from 12 to 128.');const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*_-+=';let result='';const limit=256-(256%alphabet.length);while(result.length<n){for(const b of crypto.getRandomValues(new Uint8Array(128))){if(b<limit)result+=alphabet[b%alphabet.length];if(result.length===n)break;}}return result;});
dev('random-hex','Random hex generator','Generate 1–128 cryptographically random bytes as hex.','16',s=>{const n=Number(s);if(!Number.isInteger(n)||n<1||n>128)throw Error('Enter a whole number from 1 to 128.');return Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,'0')).join('');});
dev('random-number','Random integer generator','Enter inclusive integer minimum and maximum, range up to one million.','1 100',s=>{const [a,b]=nums(s,2),range=b-a+1;if(!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||range<1||range>1000000)throw Error('Enter safe integers spanning at most one million values.');const limit=Math.floor(4294967296/range)*range;let r:number;do{r=crypto.getRandomValues(new Uint32Array(1))[0];}while(r>=limit);return String(a+r%range);});
dev('css-unit-rem','Pixels to rem','Enter pixel size and root font size in pixels.','24 16',s=>{const [p,root]=nums(s,2);return fmt(p/positive(root))+'rem';});
dev('css-unit-px','Rem to pixels','Enter rem value and root font size in pixels.','1.5 16',s=>{const [r,root]=nums(s,2);return fmt(r*positive(root))+'px';});

function dataNumbers(s:string){const values=s.trim().split(/[\s,]+/).map(Number);if(!s.trim()||values.length>50000||!values.every(Number.isFinite))throw Error('Enter up to 50,000 finite numbers separated by spaces or commas.');return values;}
function stats(slug:string,title:string,description:string,run:(values:number[])=>number){add(slug,title,'Statistics',description,'10 20 30 40 50',s=>fmt(run(dataNumbers(s))),'Numbers separated by spaces or commas');}
const mean=(x:number[])=>x.reduce((a,b)=>a+b,0)/x.length;
stats('sum','Sum calculator','Add all numbers.',x=>x.reduce((a,b)=>a+b,0));
stats('average','Average calculator','Find the arithmetic mean.',mean);
stats('median','Median calculator','Find the middle value of sorted numbers.',x=>{x.sort((a,b)=>a-b);const m=Math.floor(x.length/2);return x.length%2?x[m]:(x[m-1]+x[m])/2;});
stats('minimum','Minimum calculator','Find the smallest number.',x=>x.reduce((a,b)=>Math.min(a,b)));
stats('maximum','Maximum calculator','Find the largest number.',x=>x.reduce((a,b)=>Math.max(a,b)));
stats('range','Range calculator','Find maximum minus minimum.',x=>x.reduce((a,b)=>Math.max(a,b))-x.reduce((a,b)=>Math.min(a,b)));
stats('population-variance','Population variance','Calculate population variance.',x=>{const m=mean(x);return mean(x.map(n=>(n-m)**2));});
stats('population-standard-deviation','Population standard deviation','Calculate population standard deviation.',x=>{const m=mean(x);return Math.sqrt(mean(x.map(n=>(n-m)**2)));});
stats('sample-standard-deviation','Sample standard deviation','Calculate sample standard deviation (n−1).',x=>{if(x.length<2)throw Error('Enter at least two numbers.');const m=mean(x);return Math.sqrt(x.reduce((sum,n)=>sum+(n-m)**2,0)/(x.length-1));});
stats('geometric-mean','Geometric mean','Find the geometric mean of positive numbers.',x=>Math.exp(mean(x.map(n=>Math.log(positive(n))))));
stats('harmonic-mean','Harmonic mean','Find the harmonic mean of positive numbers.',x=>1/mean(x.map(n=>1/positive(n))));
calc('percentage-of-total','Percentage of total','Enter part and positive total. Returns percentage.','25 80',2,([p,t])=>p/positive(t)*100);
calc('sales-tax','Sales tax amount','Enter pretax price and tax percent. Returns tax only.','120 8',2,([p,r])=>nonnegative(p)*nonnegative(r)/100);
calc('split-bill','Split bill','Enter total and number of people. Returns equal share.','1865 5',2,([p,n])=>{if(!Number.isSafeInteger(n)||n<1)throw Error('Enter a positive whole number of people.');return nonnegative(p)/n;});
calc('sip-calculator','SIP calculator','Enter monthly contribution, annual percentage and months. Assumes end-of-month contributions and monthly compounding.','5000 8 60',3,([p,r,m])=>{if(!Number.isSafeInteger(m)||m<1)throw Error('Enter a positive whole month count.');const i=nonnegative(r)/1200;return nonnegative(p)*(i===0?m:Math.expm1(m*Math.log1p(i))/i);});
calc('loan-total-interest','Loan interest estimate','Enter principal, annual percentage and months. Returns amortizing-loan interest, excluding fees.','100000 10 12',3,([p,r,m])=>{if(!Number.isSafeInteger(m)||m<1)throw Error('Enter positive whole months.');const i=nonnegative(r)/1200;return i===0?0:nonnegative(p)*i/(-Math.expm1(-m*Math.log1p(i)))*m-p;});
calc('sphere-volume','Sphere volume','Enter radius. Returns cubic units.','5',1,([r])=>4*Math.PI*nonnegative(r)**3/3);
calc('sphere-surface-area','Sphere surface area','Calculate the exterior surface area of a sphere from its radius.','5',1,([r])=>4*Math.PI*nonnegative(r)**2);
calc('pythagorean-calculator','Right triangle hypotenuse','Enter the two perpendicular side lengths.','3 4',2,([a,b])=>Math.hypot(nonnegative(a),nonnegative(b)));
calc('speed-calculator','Average speed','Enter distance in km and time in hours. Returns km/h.','120 2',2,([d,t])=>nonnegative(d)/positive(t));
calc('travel-time','Travel time','Enter distance in km and speed in km/h. Returns hours.','120 60',2,([d,v])=>nonnegative(d)/positive(v));
calc('distance-calculator','Travel distance','Enter speed in km/h and time in hours. Returns km.','60 2',2,([v,t])=>nonnegative(v)*nonnegative(t));
calc('electricity-cost','Electricity cost estimate','Enter device watts, hours used and price per kWh.','1000 5 8',3,([w,h,p])=>nonnegative(w)*nonnegative(h)*nonnegative(p)/1000);
calc('ppi-calculator','Display PPI','Enter pixel width, pixel height and diagonal inches.','1920 1080 24',3,([w,h,d])=>Math.hypot(positive(w),positive(h))/positive(d));
calc('print-size','Print width calculator','Enter pixel width and pixels per inch. Returns inches.','3000 300',2,([w,p])=>positive(w)/positive(p));
calc('pace-calculator','Running pace','Enter minutes and distance in km. Returns minutes per km.','30 5',2,([m,d])=>nonnegative(m)/positive(d));

function rgbInput(s:string){const values=nums(s,3);if(values.some(n=>!Number.isInteger(n)||n<0||n>255))throw Error('Enter three whole RGB values from 0 to 255.');return values;}
function hexRgb(s:string){let h=s.trim().replace(/^#/,'');if(/^[0-9a-f]{3}$/i.test(h))h=chars(h).map(c=>c+c).join('');if(!/^[0-9a-f]{6}$/i.test(h))throw Error('Enter a 3- or 6-digit hexadecimal color.');return h.match(/../g)!.map(x=>parseInt(x,16));}
function color(slug:string,title:string,desc:string,sample:string,run:Utility['run']){add(slug,title,'Design',desc,sample,run);}
color('hex-to-rgb','HEX to RGB','Convert a hexadecimal color to RGB.','#6a4dff',s=>'rgb('+hexRgb(s).join(', ')+')');
color('rgb-to-hex','RGB to HEX','Convert red, green and blue integers into a hexadecimal color code.','106 77 255',s=>'#'+rgbInput(s).map(n=>n.toString(16).padStart(2,'0')).join(''));
color('rgb-to-hsl','RGB to HSL','Convert red, green and blue integers into hue, saturation and lightness.','106 77 255',s=>{const [r,g,b]=rgbInput(s).map(n=>n/255),max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2;const sat=d===0?0:d/(1-Math.abs(2*l-1));const h=d===0?0:60*(max===r?((g-b)/d+6)%6:max===g?(b-r)/d+2:(r-g)/d+4);return 'hsl('+fmt(h)+' '+fmt(sat*100)+'% '+fmt(l*100)+'%)';});
color('color-contrast','Color contrast checker','Enter two HEX colors. Calculate WCAG contrast ratio and text thresholds.','#ffffff #111111',s=>{const pair=s.trim().split(/\s+/);if(pair.length!==2)throw Error('Enter two HEX colors.');const lum=(h:string)=>hexRgb(h).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);const a=lum(pair[0]),b=lum(pair[1]),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);return pretty({ratio:Number(ratio.toFixed(3)),AA_normal:ratio>=4.5,AA_large:ratio>=3,AAA_normal:ratio>=7,AAA_large:ratio>=4.5});});
color('complementary-color','Complementary RGB color','Invert each RGB channel of a HEX color.','#6a4dff',s=>'#'+hexRgb(s).map(n=>(255-n).toString(16).padStart(2,'0')).join(''));
color('css-linear-gradient','CSS gradient generator','Enter angle in degrees and two HEX colors.','135 #6a4dff #22c55e',s=>{const p=s.trim().split(/\s+/);if(p.length!==3||!Number.isFinite(Number(p[0])))throw Error('Enter angle and two HEX colors.');return 'linear-gradient('+fmt(Number(p[0]))+'deg, #'+hexRgb(p[1]).map(n=>n.toString(16).padStart(2,'0')).join('')+', #'+hexRgb(p[2]).map(n=>n.toString(16).padStart(2,'0')).join('')+')';});

function dateOnly(s:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(s))throw Error('Use YYYY-MM-DD.');const d=new Date(s+'T00:00:00Z');if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==s)throw Error('Enter a valid calendar date.');return d;}
add('roommate-utility-split','Roommate Utility Bill Splitter','Planning','Split fixed and usage charges with roommates. Change who pays by days stayed or divide the bill evenly, then download the breakdown.','{"start":"2026-06-01","end":"2026-06-30","fixed":"60.00","usage":"180.00","mode":"days","people":[{"name":"Anu","from":"","to":""},{"name":"Dev","from":"2026-06-16","to":""}]}',async input=>{const {splitRoommateUtilities,roommateSplitCsv,roommateSplitExamples}=await import('./roommate-utility-split.ts');return roommateSplitCsv(splitRoommateUtilities(input.trim()?JSON.parse(input):roommateSplitExamples[0].input),'INR');});
add('pdf-table-region-review','PDF Table Review by Region','Files','Select a table area across PDF pages, check and edit the extracted rows, then download a reviewed spreadsheet.','{"page":1,"left":"007","right":"4"}',async input=>{const v=JSON.parse(input);if(!Number.isSafeInteger(v.page)||v.page<1||typeof v.left!=='string'||typeof v.right!=='string')throw Error('Enter a source page and two cell strings.');const {buildRegionTable}=await import('./pdf-region-table.ts');const r=buildRegionTable([{page:v.page,items:[{x0:.15,x1:.23,y:.26,text:v.left},{x0:.6,x1:.69,y:.26,text:v.right}]}],{left:.1,right:.9,top:.1,bottom:.8,cuts:[.5],rowTolerance:.005});return JSON.stringify(r.rows);},'PDF table');
add('return-warranty-desk','Return & Warranty Desk','Planning','Track return and warranty deadlines you enter, and download selected dates as a private calendar file.','{"today":"2028-02-29","returnBy":"2028-03-02","warrantyBy":"2029-02-28","product":"Headphones"}',async input=>{const v=JSON.parse(input);const {validatedPurchase,upcomingPurchaseDeadlines}=await import('./return-warranty-core.ts');const item=validatedPurchase({id:'sample',retailer:'',note:'',disposition:'open',product:v.product,returnBy:v.returnBy,warrantyBy:v.warrantyBy});return JSON.stringify(upcomingPurchaseDeadlines([item],v.today));},'Purchases');
add('timed-caption-editor','Subtitle Editor','Media','Add, edit and preview SRT captions with or without a local video, then download a revised subtitle file.','1\n00:00:00,300 --> 00:00:01,400\nWelcome',async input=>{const {readCaptionProject,makeCaptionSrt}=await import('./timed-caption-editor.ts');return makeCaptionSrt(readCaptionProject(input));},'Subtitle project');
add('application-upload-check','Application Upload Check','Files','Check your photo, signature and supporting PDF against separate file-size, dimension and page limits.','270',async input=>{const width=Number(input);if(!/^\d+$/.test(input.trim())||!Number.isSafeInteger(width)||width<1||width>100000)throw Error('Enter a stored signature width in pixels.');const {applicationChecklist,blankApplicationRules}=await import('./application-upload-check.ts');const rules=blankApplicationRules();rules.signature.width='250';return JSON.stringify(applicationChecklist(rules,{photo:{format:'JPEG',width:400,height:500,bytes:7600},signature:{format:'PNG',width,height:100,bytes:4900},'supporting PDF':null}));},'Attachments');
add('rental-condition-photo-report','Rental Condition Photo Report','Planning','Pair move-in and move-out photos by location, add notes, and download a private PDF report.','Kitchen counter',input=>{const locations=lines(input).map(v=>v.trim()).filter(Boolean);if(!locations.length||locations.length>8||locations.some(v=>v.length>64))throw Error('Enter one to eight location names, up to 64 characters each.');return locations.map((v,i)=>(i+1)+'. '+v+' — move-in and move-out photo slots').join('\n');},'Locations');
add('doorway-fit-planner','Doorway Fit Planner','Planning','Check if one rectangular item orientation clears all your measured doorways. Review the tightest opening and download a checklist.','Shared fit',async input=>{
 const {doorwaySample,planDoorwayFit}=await import('./doorway-fit-planner.ts');
 const result=planDoorwayFit(input==='Shared fit'?doorwaySample('shared'):input==='Different openings'?doorwaySample('different'):JSON.parse(input));
 return [result.top.state,result.top.limiting.label,String(result.top.margin/100)+' '+result.unit].join(' · ');
},'Sample measurements');
add('lost-pet-flyer','Lost Pet Flyer Maker','Planning','Make a one-page flyer with a pet photo, last-seen details, and only the contact you choose to print.','Photo flyer',async input=>{
 const {flyerDetails,flyerSample}=await import('./lost-pet-flyer.ts');
 const d=flyerDetails(input==='Photo flyer'?flyerSample('photo'):input==='Text-only flyer'?flyerSample('private-contact'):JSON.parse(input));
 return [d.name,d.dateLabel,d.area,d.publicContact??'No contact printed'].join(' · ');
},'Sample flyer');
add('split-pdf-by-size-limit','Split PDF by Size Limit','Files','Make whole-page PDFs that each fit a size cap. Check the actual byte counts before downloading the ZIP.','8 KB',async input=>{
 const {sizeLimitBytes}=await import('./pdf-size-limit-settings.ts');
 const {sizeLimitFixture,splitPdfBySize}=await import('./pdf-size-limit.ts');
 const [,amount,unit]=/^(\S+) (KB|MiB)$/.exec(input.trim())??[];
 if(!amount||(unit!=='KB'&&unit!=='MiB'))throw Error('Enter a sample limit such as 8 KB.');
 const fixture=await sizeLimitFixture('packet');
 const report=await splitPdfBySize(fixture.bytes,sizeLimitBytes(amount,unit));
 return report.parts.map(part=>part.start+'-'+part.end).join(', ');
},'Sample limit');
add('pet-sitter-handoff-sheet','Pet Sitter Handoff Sheet','Planning','Make a one-page sitter brief with each pet’s routine, per-feeding amount and the contacts you choose to include.','Two pets',async input=>{
 const {petSheetExample,verifyPetSheet}=await import('./pet-sitter-sheet.ts');
 const sheet=input==='Two pets'?petSheetExample('meals'):input==='Backup contact'?petSheetExample('contact'):JSON.parse(input);
 const result=verifyPetSheet(sheet);
 return result.pets.map(p=>p.name+': '+p.amount+' '+p.unit+' per feeding').join('\n');
},'Sample care brief');
add('chronological-photo-copies','Chronological Photo Copies','Files','Put JPEG copies in stored capture-time order and download them in a numbered ZIP.','Mixed photo order',async input=>{
 const {storedCaptureDate,photoOrder}=await import('./chronological-photo-core.ts');
 const dates=input==='Mixed photo order'?['2026:11:18 15:00:00','2026:11:18 09:04:00','2026:11:18 09:04:00']:input.split('\n');
 if(dates.length>40)throw Error('Enter up to 40 stored capture times.');
 return photoOrder(dates.map((raw,index)=>({index,name:'Photo '+(index+1),size:0,capture:storedCaptureDate(raw)}))).ordered.map(p=>p.target).join('\n');
},'Photo order example');
add('contact-duplicate-review','Contact Duplicate Review','Files','Review exact copies and shared details in a vCard export. Download a new copy without changing your contacts.','Exact-copy example',async input=>{
 const {contactExampleExact,contactExampleShared,readContacts}=await import('./contact-duplicate-review.ts');
 const source=input==='Exact-copy example'?contactExampleExact:input==='Shared-number example'?contactExampleShared:input;
 const r=readContacts(new TextEncoder().encode(source));
 return r.cards.length+' records; '+r.exact.length+(r.exact.length===1?' exact-copy group; ':' exact-copy groups; ')+r.hints.length+' shared details.';
},'Contacts review example');
add('screen-uniformity-check','Screen Uniformity Check','Developer','Manually compare fixed spots and uneven brightness on static screen colors.','Mid gray: left corner looks darker than the center.',async input=>{
 const {screenObservationReport}=await import('./screen-uniformity.ts');
 return screenObservationReport(input);
},'Manual observation');
add('browser-support-report','Browser Support Report','Developer','Check your screen and browser features, then share only the sections you choose.','Layout only',async input=>{
 const {supportReportExample}=await import('./browser-support-report.ts');
 return supportReportExample(input);
},'Example report section');
add('calendar-busy-time-snapshot','Calendar Busy-Time Snapshot','Planning','Share the busy times in an exported calendar without sharing event details. For stand-alone UTC events.','Share a workday',async input=>{
 const {calendarExample}=await import('./calendar-busy-snapshot.ts');
 return calendarExample(input);
},'Calendar sample');
add('moving-box-finder','Moving Box Finder','Planning','Know what’s in each box, find essentials by item, and make labels without showing what’s inside.','kettle',async input=>{
 const {summarizeMovingSample}=await import('./moving-box-finder.ts');
 return summarizeMovingSample(input);
},'Find a box in the sample move');
add('recording-timestamp-notebook','Recording Timestamp Notebook','Media','Save notes at exact times in a local audio or video recording and jump back to them.','0:03.200\tRecheck the chart\n0:06.750\tReview the last instruction',async input=>{
 const {recordingNotebookSampleNotes}=await import('./recording-notebook.ts');
 return recordingNotebookSampleNotes(input);
},'Timestamped recording notes example');
add('whatsapp-text-export-reader','WhatsApp Text Export Reader','Files','Open an exported WhatsApp text conversation, find messages by date or sender, and download just your results.','18/05/26, 19:05 - Anu: Bring the train tickets\nMeet by the east gate.',async input=>{
 const {parseChatArchive,readChatEntries}=await import('./whatsapp-text-reader-core.ts');
 const source=parseChatArchive(new TextEncoder().encode(input));
 return JSON.stringify(readChatEntries(source));
},'Chat text example');
add('invoice-payment-mapper','Invoice Payment Mapper','Business','Assign one payment to several invoices, or several payments to one invoice. Review what is still open and download a spreadsheet.','{"currency":"INR","invoices":[{"customer":"Lotus","invoice":"0007","amount":"750"},{"customer":"Lotus","invoice":"0008","amount":"500"}],"payments":[{"customer":"Lotus","payment":"0091","amount":"1200"}],"allocations":[{"customer":"Lotus","payment":"0091","invoice":"0007","amount":"750"},{"customer":"Lotus","payment":"0091","invoice":"0008","amount":"450"}]}',async input=>{
 if(input.length>150000)throw Error('Use a short invoice and payment mapping example.');
 const {invoicePaymentReview}=await import('./invoice-payment-mapper-core.ts');
 return JSON.stringify(invoicePaymentReview(JSON.parse(input)));
},'Invoice allocation example');
add('screenshot-redactor','Screenshot Redactor','Files','Cover private details in a still PNG with solid black boxes, then download a separate redacted copy.','5 4 1 1 4 3',async input=>{
 const parts=input.trim().split(/ +/);
 if(parts.length!==6||parts.some(part=>!/^\d{1,4}$/.test(part)))throw Error('Enter image width, height, left, top, right and bottom as whole pixels.');
 const [width,height,left,top,right,bottom]=parts.map(Number);
 const {redactionScanlines}=await import('./screenshot-redaction-core.ts');
 return JSON.stringify({covered:redactionScanlines(width,height,[{left,top,right,bottom}]).covered});
},'PNG box coordinates');
add('freezer-label-maker','Freezer Label Maker','Planning','Print dated labels for freezer meals and leftovers, with multiple copies per food.','[{"name":"Tomato soup","packed":"2026-11-08","useFirst":"","note":"2 portions","copies":"4"}]',async input=>{
 const {prepareFreezerLabels,MAX_LABEL_ROWS}=await import('./freezer-labels.ts');
 if(input.length>9000)throw Error('Enter a list of up to 16 short label rows.');
 const rows:unknown=JSON.parse(input);
 if(!Array.isArray(rows)||rows.length>MAX_LABEL_ROWS||rows.some(row=>!row||typeof row!=='object'||!['name','packed','useFirst','note','copies'].every(key=>typeof row[key]==='string')))throw Error('Enter short label rows with name, packed, useFirst, note and copies.');
 return JSON.stringify(prepareFreezerLabels(rows));
});
add('pantry-use-first-list','Pantry Use-First List','Planning','Track pantry stock by location and bring items with earlier use-first dates to the top.','Yogurt',async input=>{const {pantryLists,pantrySample}=await import('./pantry-use-first.ts');return JSON.stringify(pantryLists(pantrySample,'all',input));});
add('dice-roller','Dice Roller & Coin Flip','Math','Roll tabletop dice, add a modifier, or flip a coin. See each die and the last six turns.','2 6 0',async input=>{const parts=input.trim().split(/\s+/);if(parts.length!==3)throw Error('Enter dice count, sides and modifier.');const {diceSettings}=await import('./tabletop-dice.ts');const d=diceSettings(parts[0],parts[1],parts[2]);return d.count+'d'+d.sides+' totals '+(d.count+d.modifier)+' to '+(d.count*d.sides+d.modifier)+'.';});
add('countdown-timer','Countdown Timer','Dates & time','Set a one-off timer, pause it, add time, or hear a chime at zero.','5 0',async input=>{const parts=input.trim().split(/\s+/);if(parts.length!==2)throw Error('Enter minutes and seconds.');const c=await import('./countdown-timer.ts');return c.formatCountdown(c.countdownDuration(parts[0],parts[1]));});
add('age-calculator','Age Calculator','Dates & time','Calculate age in years, months and days, and see the next birthday.','1990-08-17 2026-07-01',async input=>{const dates=input.trim().split(/\s+/);if(dates.length!==2)throw Error('Enter two calendar dates.');const a=(await import('./age-calendar.ts')).calculateAge(dates[0],dates[1]);return a.years+' years, '+a.months+' months, '+a.days+' days';});
add('days-between','Days between dates','Dates & time','Enter two YYYY-MM-DD dates. Returns signed calendar days.','2026-01-01 2026-02-01',s=>{const p=s.trim().split(/\s+/);if(p.length!==2)throw Error('Enter two dates.');return String((+dateOnly(p[1])-+dateOnly(p[0]))/86400000);});
add('add-days','Add days to a date','Dates & time','Enter YYYY-MM-DD and an integer number of days, positive or negative.','2026-01-01 30',s=>{const p=s.trim().split(/\s+/);if(p.length!==2||!Number.isSafeInteger(Number(p[1])))throw Error('Enter a date and whole number of days.');return new Date(+dateOnly(p[0])+Number(p[1])*86400000).toISOString().slice(0,10);});
add('day-of-week','Day of week','Dates & time','Find the weekday for a calendar date.','2026-12-08',s=>['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][dateOnly(s.trim()).getUTCDay()]);
add('leap-year','Leap year checker','Dates & time','Check a Gregorian calendar year.','2028',s=>{const y=nums(s,1)[0];if(!Number.isInteger(y)||y<1||y>9999)throw Error('Enter a year from 1 to 9999.');return y%4===0&&(y%100!==0||y%400===0)?'Leap year':'Not a leap year';});
add('seconds-to-duration','Seconds to duration','Dates & time','Convert nonnegative integer seconds to days, hours, minutes and seconds.','90061',s=>{const n=nums(s,1)[0];if(!Number.isSafeInteger(n)||n<0)throw Error('Enter nonnegative whole seconds.');return Math.floor(n/86400)+'d '+Math.floor(n%86400/3600)+'h '+Math.floor(n%3600/60)+'m '+n%60+'s';});
add('duration-to-seconds','Duration to seconds','Dates & time','Enter days, hours, minutes, seconds as nonnegative whole numbers.','1 1 1 1',s=>{const v=nums(s,4);if(v.some(n=>!Number.isSafeInteger(n)||n<0))throw Error('Enter four nonnegative whole numbers.');return fmt(v[0]*86400+v[1]*3600+v[2]*60+v[3]);});

// Each direction is a usable, preconfigured converter; all share one tested conversion engine.
type Unit = readonly [id:string,label:string,baseFactor:number,fresh?:boolean,exact?:boolean];
type Family = {category:string;units:readonly Unit[]};
const families:Family[]=[
 {category:'Length',units:[['nanometres','Nanometres',1e-9,true],['micrometres','Micrometres',1e-6,true],['millimetres','Millimetres',.001],['centimetres','Centimetres',.01],['metres','Metres',1],['kilometres','Kilometres',1000],['inches','Inches',.0254],['feet','Feet',.3048],['yards','Yards',.9144],['miles','Miles',1609.344],['nautical-miles','Nautical miles',1852],['astronomical-units','Astronomical units',1.495978707e11,true],['light-years','Light-years',9.4607304725808e15,true,true]]},
 {category:'Mass',units:[['micrograms','Micrograms',1e-9,true],['milligrams','Milligrams',.000001],['grams','Grams',.001],['carats','Carats',.0002,true],['grains','Grains',.00006479891,true],['kilograms','Kilograms',1],['tonnes','Metric tonnes',1000],['ounces','Ounces (avoirdupois)',.028349523125],['pounds','Pounds (avoirdupois)',.45359237],['stone','Stone',6.35029318],['short-tons','US short tons',907.18474,true],['long-tons','Long tons',1016.0469088,true]]},
 {category:'Area',units:[['square-millimetres','Square millimetres',.000001,true],['square-centimetres','Square centimetres',.0001],['square-metres','Square metres',1],['square-kilometres','Square kilometres',1e6],['square-inches','Square inches',.00064516],['square-feet','Square feet',.09290304],['square-yards','Square yards',.83612736],['square-miles','Square miles',2589988.110336,true],['acres','Acres',4046.8564224],['hectares','Hectares',10000]]},
 {category:'Volume',units:[['millilitres','Millilitres',.001],['cubic-centimetres','Cubic centimetres',.001,true],['us-teaspoons','US teaspoons',.00492892159375,true],['us-tablespoons','US tablespoons',.01478676478125,true],['cubic-inches','Cubic inches',.016387064,true],['litres','Litres',1],['us-fluid-ounces','US fluid ounces',.0295735295625],['us-cups','US customary cups',.2365882365],['us-pints','US liquid pints',.473176473],['imperial-pints','Imperial pints',.56826125,true],['us-quarts','US liquid quarts',.946352946],['us-gallons','US liquid gallons',3.785411784],['imperial-gallons','Imperial gallons',4.54609,true],['cubic-feet','Cubic feet',28.316846592,true],['oil-barrels','Oil barrels',158.987294928,true],['cubic-metres','Cubic metres',1000]]},
 {category:'Time units',units:[['milliseconds','Milliseconds',.001],['seconds','Seconds',1],['minutes','Minutes',60],['hours','Hours',3600],['days','Days',86400],['weeks','Weeks',604800]]},
 {category:'Digital storage',units:[['bits','Bits',.125],['bytes','Bytes',1],['kb','Kilobytes (KB)',1000],['kib','Kibibytes (KiB)',1024],['mb','Megabytes (MB)',1e6],['mib','Mebibytes (MiB)',1048576],['gb','Gigabytes (GB)',1e9],['gib','Gibibytes (GiB)',1073741824],['terabytes','Terabytes (TB)',1e12,true],['tebibytes','Tebibytes (TiB)',1099511627776,true],['petabytes','Petabytes (PB)',1e15,true]]},
 {category:'Speed',units:[['metres-per-second','Metres per second',1],['feet-per-minute','Feet per minute',.00508,true],['feet-per-second','Feet per second',.3048],['kilometres-per-hour','Kilometres per hour',1/3.6],['miles-per-hour','Miles per hour',.44704],['knots','Knots',1852/3600],['kilometres-per-second','Kilometres per second',1000,true]]},
 {category:'Pressure',units:[['pascals','Pascals',1],['kilopascals','Kilopascals',1000],['millimetres-of-mercury','Millimetres of mercury (mmHg)',133.322387415,true],['torr','Torr',101325/760],['inches-of-mercury','Inches of mercury (inHg)',3386.389,true],['bar','Bar',100000],['psi','Pounds per square inch (psi)',6894.757293168],['atmospheres','Standard atmospheres',101325]]},
 {category:'Energy',units:[['joules','Joules',1],['foot-pounds','Foot-pounds',1.3558179483314004,true],['kilojoules','Kilojoules',1000],['british-thermal-units','British thermal units (BTU)',1055.05585262,true],['kilocalories','Thermochemical kilocalories',4184],['watt-hours','Watt-hours',3600],['kilowatt-hours','Kilowatt-hours',3600000],['therms','Therms',105505585.262,true]]},
 {category:'Power',units:[['watts','Watts',1],['btu-per-hour','BTU per hour',0.2930710701722222,true],['kilowatts','Kilowatts',1000],['metric-horsepower','Metric horsepower',735.49875,true],['mechanical-horsepower','Mechanical horsepower',745.6998715822702],['megawatts','Megawatts',1e6]]},
 {category:'Angles',units:[['arcseconds','Arcseconds',Math.PI/648000,true],['arcminutes','Arcminutes',Math.PI/10800,true],['degrees','Degrees',Math.PI/180],['gradians','Gradians',Math.PI/200],['milliradians','Milliradians',.001,true],['radians','Radians',1],['turns','Turns',2*Math.PI]]},
 {category:'Frequency',units:[['rpm','Revolutions per minute (rpm)',1/60,true],['hz','Hertz',1],['khz','Kilohertz',1000],['mhz','Megahertz',1e6],['ghz','Gigahertz',1e9]]},
 {category:'Data rate',units:[['bits-per-second','Bits per second (bit/s)',1,true],['kilobits-per-second','Kilobits per second (kbit/s)',1000,true],['megabits-per-second','Megabits per second (Mbit/s)',1e6,true],['gigabits-per-second','Gigabits per second (Gbit/s)',1e9,true],['bytes-per-second','Bytes per second (B/s)',8,true],['kilobytes-per-second','Kilobytes per second (kB/s)',8000,true],['megabytes-per-second','Megabytes per second (MB/s)',8e6,true],['gigabytes-per-second','Gigabytes per second (GB/s)',8e9,true]]},
 {category:'Torque',units:[['newton-metres','Newton-metres',1,true],['kilogram-force-metres','Kilogram-force metres',9.80665,true],['pound-force-feet','Pound-force feet',1.3558179483314004,true],['pound-force-inches','Pound-force inches',.1129848290276167,true]]},
 {category:'Illuminance',units:[['lux','Lux',1,true],['foot-candles','Foot-candles',10.763910416709722,true],['phot','Phot',10000,true]]},
];
// Fuel economy mixes direct and inverse units, so it converts through kilometres per litre instead of a single factor.
type FuelUnit = readonly [id:string,label:string,toKmPerLitre:(n:number)=>number,fromKmPerLitre:(n:number)=>number];
const fuelUnits:FuelUnit[]=[
 ['miles-per-us-gallon','Miles per US gallon (mpg)',n=>n*1.609344/3.785411784,n=>n*3.785411784/1.609344],
 ['miles-per-imperial-gallon','Miles per imperial gallon (mpg)',n=>n*1.609344/4.54609,n=>n*4.54609/1.609344],
 ['litres-per-100-kilometres','Litres per 100 kilometres (L/100 km)',n=>100/n,n=>100/n],
 ['kilometres-per-litre','Kilometres per litre (km/L)',n=>n,n=>n],
];
for(const from of fuelUnits)for(const to of fuelUnits){
 if(from[0]===to[0])continue;
 add(from[0]+'-to-'+to[0],from[1]+' to '+to[1].toLowerCase(),'Fuel economy','Convert '+from[1].toLowerCase()+' to '+to[1].toLowerCase()+'.','30',s=>{const value=nums(s,1)[0];if(!(value>0))throw Error('Enter a fuel economy above zero.');return fmt(to[3](from[2](value)));},from[1],false);
}
for(const tool of timezoneToolsB45) add(tool.slug,tool.title,tool.category,tool.description,tool.sample,tool.run,tool.label,false);
// Retain existing public slugs for their equivalent directions, rather than count aliases twice.
const earlier:Record<string,string>={
 'kilometres-to-miles':'km-to-miles','miles-to-kilometres':'miles-to-km',
 'centimetres-to-inches':'cm-to-inches','inches-to-centimetres':'inches-to-cm',
 'metres-to-feet':'meters-to-feet','feet-to-metres':'feet-to-meters',
 'kilograms-to-pounds':'kg-to-lbs','pounds-to-kilograms':'lbs-to-kg',
 'square-feet-to-square-metres':'sqft-to-sqm','square-metres-to-square-feet':'sqm-to-sqft',
 'kilometres-per-hour-to-miles-per-hour':'kph-to-mph','miles-per-hour-to-kilometres-per-hour':'mph-to-kph',
 'kilowatt-hours-to-joules':'kwh-to-joules','joules-to-kilowatt-hours':'joules-to-kwh',
};
for(const family of families)for(const from of family.units)for(const to of family.units){
 if(from[0]===to[0])continue;
 const slug=from[0]+'-to-'+to[0],existing=list.find(t=>t.slug===(earlier[slug]??slug));
 if(existing){existing.category=family.category;continue;}
 // Units defined by an exact factor can need more than twelve significant digits
 // (a light-year is 9,460,730,472,580.8 km). Keep the exact reading for those pairs.
 const format=(from[4]||to[4])?(n:number)=>String(Number(n.toPrecision(15))):fmt;
 add(slug,from[1]+' to '+to[1].toLowerCase(),family.category,'Convert '+from[1].toLowerCase()+' to '+to[1].toLowerCase()+'.','10',s=>format(nums(s,1)[0]*from[2]/to[2]),from[1],!(from[3]||to[3]));
}
for(const t of list)if(t.category==='Converters')t.category='Temperature';
add('fahrenheit-to-kelvin','Fahrenheit to kelvin','Temperature','Convert °F to K.','77',s=>fmt(nonnegative((nums(s,1)[0]-32)*5/9+273.15)),'Fahrenheit');
add('kelvin-to-fahrenheit','Kelvin to Fahrenheit','Temperature','Convert K to °F.','298.15',s=>fmt(nonnegative(nums(s,1)[0])*9/5-459.67),'Kelvin');

// Independent utility batch: text editing, data preparation, mathematics and design.
function pairInput(s:string){const i=s.indexOf('\n');if(i<0)throw Error('Enter the parameter on the first line, followed by your text.');return [s.slice(0,i).replace(/\r$/,''),s.slice(i+1)] as const;}
text('prefix-lines','Prefix lines','First line: prefix. Remaining lines: text to prefix.',s=>{const [prefix,body]=pairInput(s);const l=lines(body);if(body.length+prefix.length*l.length>1000000)throw Error('Result exceeds one million characters.');return l.map(v=>prefix+v).join('\n');},'> \nFirst\nSecond');
text('suffix-lines','Suffix lines','First line: suffix. Remaining lines: text to append it to.',s=>{const [suffix,body]=pairInput(s);const l=lines(body);if(body.length+suffix.length*l.length>1000000)throw Error('Result exceeds one million characters.');return l.map(v=>v+suffix).join('\n');},';\nalpha\nbeta');
text('filter-lines','Filter matching lines','First line: literal search text. Keep matching lines, case-sensitive.',s=>{const [q,body]=pairInput(s);if(!q)throw Error('Enter a search term.');return lines(body).filter(l=>l.includes(q)).join('\n');},'apple\napple juice\nbanana\napple pie');
text('exclude-lines','Exclude matching lines','First line: literal search text. Remove matching lines, case-sensitive.',s=>{const [q,body]=pairInput(s);if(!q)throw Error('Enter a search term.');return lines(body).filter(l=>!l.includes(q)).join('\n');},'apple\napple juice\nbanana\napple pie');
text('find-replace-text','Find and replace text','First line: literal search. Second line: replacement. Remaining lines: body.',s=>{const [q,rest]=pairInput(s),[r,body]=pairInput(rest);if(!q)throw Error('The search string cannot be empty.');let count=0,at=0;while((at=body.indexOf(q,at))!==-1){count++;at+=q.length;}if(body.length+count*(r.length-q.length)>1000000)throw Error('Replacement would produce too much text.');return body.split(q).join(r);},'cat\ndog\nA cat and a cat.');
text('indent-text','Indent text','First line: spaces per line (0–32). Remaining lines: text to indent.',s=>{const [n,body]=pairInput(s);const count=Number(n);if(!n.trim()||!Number.isInteger(count)||count<0||count>32)throw Error('Enter 0–32 spaces.');const l=lines(body);if(body.length+count*l.length>1000000)throw Error('Result exceeds one million characters.');return l.map(v=>' '.repeat(count)+v).join('\n');},'4\nalpha\nbeta');
text('dedent-text','Remove common indentation','Remove shared leading spaces or tabs from nonempty lines.',s=>{const l=lines(s),nonempty=l.filter(x=>x.trim());if(!nonempty.length)return s;const lead=nonempty.map(x=>x.match(/^[ \t]*/)?.[0]??'');let common=lead[0];for(const p of lead){let i=0;while(i<common.length&&i<p.length&&common[i]===p[i])i++;common=common.slice(0,i);}return l.map(x=>x.startsWith(common)?x.slice(common.length):x).join('\n');},'    alpha\n      beta');
text('paragraph-counter','Paragraph counter','Count groups of text separated by blank lines.',s=>String(s.trim()?s.trim().split(/\r?\n[ \t]*\r?\n(?:[ \t]*\r?\n)*/).length:0),'First paragraph.\n\nSecond paragraph.');
text('sentence-counter','Sentence counter','Estimate sentence count using Unicode-aware sentence segmentation.',s=>String(Array.from(new Intl.Segmenter(undefined,{granularity:'sentence'}).segment(s)).filter(x=>x.segment.trim()).length),'Hello. How are you?');
text('unique-words','Unique words','List distinct Unicode words, ignoring case and normalizing NFC.',s=>[...new Set(words(s.normalize('NFC').toLowerCase()))].join('\n'),'Apple apple banana తెలుగు');
text('text-difference','Line difference','Enter two lists separated by a line containing ---; show removed and added lines.',s=>{const l=lines(s),i=l.indexOf('---');if(i<0)throw Error('Separate the two lists with a line containing ---');const a=new Set(l.slice(0,i)),b=new Set(l.slice(i+1));return pretty({removed:[...a].filter(x=>!b.has(x)),added:[...b].filter(x=>!a.has(x))});},'a\nb\n---\nb\nc');
text('list-intersection','List intersection','Enter two newline lists separated by ---; keep common distinct lines.',s=>{const l=lines(s),i=l.indexOf('---');if(i<0)throw Error('Separate lists with ---');const b=new Set(l.slice(i+1));return [...new Set(l.slice(0,i))].filter(x=>b.has(x)).join('\n');},'apple\npear\n---\npear\nbanana');
text('list-union','List union','Combine two newline lists separated by --- without repeated entries.',s=>{const l=lines(s),i=l.indexOf('---');if(i<0)throw Error('Separate lists with ---');return [...new Set([...l.slice(0,i),...l.slice(i+1)])].join('\n');},'apple\npear\n---\npear\nbanana');
text('text-repeat','Repeat text','First line: count (1–1000). Remaining text: repeat on separate lines.',s=>{const [raw,body]=pairInput(s),n=Number(raw);if(!Number.isInteger(n)||n<1||n>1000||(body.length+1)*n>1000000)throw Error('Use 1–1000 repeats and at most one million output characters.');return Array.from({length:n},()=>body).join('\n');},'3\nHello');
text('wrap-text','Wrap text','First line: width (10–200). Wrap remaining words without splitting words.',s=>{const [raw,body]=pairInput(s),n=Number(raw);if(!Number.isInteger(n)||n<10||n>200)throw Error('Use a width from 10 to 200.');return lines(body).map(l=>{const out:string[]=[];let line='';for(const w of l.trim().split(/\s+/)){if(line&&Array.from(line+' '+w).length>n){out.push(line);line=w;}else line+=(line?' ':'')+w;}out.push(line);return out.join('\n');}).join('\n');},'20\nA simple utility for wrapping a long sentence.');

dev('base64url-encode','Base64url encoder','Encode UTF-8 bytes in unpadded URL-safe Base64.','Hello 🌍',s=>btoa(Array.from(enc.encode(s),b=>String.fromCharCode(b)).join('')).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''));
dev('base64url-decode','Base64url decoder','Decode URL-safe Base64 as UTF-8.','SGVsbG8',s=>{const x=s.trim();if(!/^[A-Za-z0-9_-]*={0,2}$/.test(x))throw Error('Enter valid Base64url.');return new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(x.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)));});
dev('json-array-length','JSON array length','Count top-level array entries.','[1,2,3]',s=>{const x=json(s);if(!Array.isArray(x))throw Error('Enter a JSON array.');return String(x.length);});
dev('json-array-deduplicate','Deduplicate JSON array','Remove repeated primitive JSON values without changing their order.','[1,2,1,"a","a",null]',s=>{const x=json(s);if(!Array.isArray(x)||x.some(v=>v!==null&&!['string','number','boolean'].includes(typeof v)||typeof v==='number'&&!Number.isSafeInteger(v)))throw Error('Use an array of strings, booleans, null or safe integers.');return pretty([...new Set(x)]);});
dev('csv-to-tsv','CSV to TSV','Convert quoted CSV fields to tab-separated values; rejects embedded tabs/newlines.','name,amount\nAlice,20',s=>csvRows(s).map(r=>{if(r.some(v=>/[\t\r\n]/.test(v)))throw Error('Fields contain tabs or newlines; cannot represent as plain TSV.');return r.join('\t');}).join('\n'));
dev('tsv-to-csv','TSV to CSV','Convert tab-separated fields into quoted CSV rows.','name\tamount\nAlice\t20',s=>lines(s).map(l=>l.split('\t').map(quoteCsv).join(',')).join('\n'));
dev('csv-transpose','Transpose CSV','Swap columns and rows of a rectangular CSV table.','name,amount\nAlice,20\nBob,30',s=>{const r=csvRows(s);if(r.some(x=>x.length!==r[0].length))throw Error('Every row must have the same number of columns.');return r[0].map((_,i)=>r.map(row=>quoteCsv(row[i])).join(',')).join('\n');});
dev('csv-column-extract','Extract CSV column','First line: exact header name. Remaining text: CSV with headers.','name\nname,amount\nAlice,20\nBob,30',s=>{const [h,body]=pairInput(s),r=csvRows(body),i=r[0].indexOf(h);if(i<0||r[0].lastIndexOf(h)!==i||r.some(x=>x.length!==r[0].length))throw Error('Use a unique header and equal-width rows.');return r.slice(1).map(x=>quoteCsv(x[i])).join('\n');});
dev('csv-sort-rows','Sort CSV rows','First line: header name. Sort remaining CSV records by that column.','name\nname,amount\nBob,30\nAlice,20',s=>{const [h,body]=pairInput(s),[head,...rows]=csvRows(body),i=head.indexOf(h);if(i<0||head.lastIndexOf(h)!==i||rows.some(x=>x.length!==head.length))throw Error('Use a unique header and equal-width rows.');return [head,...rows.sort((a,b)=>a[i].localeCompare(b[i],undefined,{numeric:true}))].map(row=>row.map(quoteCsv).join(',')).join('\n');});
dev('query-string-builder','Query string builder','Encode a JSON object of strings or arrays of strings as URL query parameters.','{"q":"hello world","tag":["a","b"]}',s=>{const x=json(s);if(!x||typeof x!=='object'||Array.isArray(x))throw Error('Enter a JSON object.');const p=new URLSearchParams();for(const [k,v] of Object.entries(x)){for(const item of Array.isArray(v)?v:[v]){if(typeof item!=='string')throw Error('Values must be strings or string arrays.');p.append(k,item);}}return p.toString();});
dev('crc32','CRC-32 checksum','Calculate the standard CRC-32 checksum of UTF-8 text.','123456789',s=>{let c=0xffffffff;for(const b of enc.encode(s)){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return ((c^0xffffffff)>>>0).toString(16).padStart(8,'0');});
dev('uuid-validator','UUID validator','Check canonical UUID syntax, without checking existence.','550e8400-e29b-41d4-a716-446655440000',s=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s.trim())?'Valid UUID syntax':'Invalid UUID syntax');
dev('ipv4-validator','IPv4 validator','Validate dotted decimal IPv4 syntax.','192.168.1.1',s=>{const p=s.trim().split('.');return p.length===4&&p.every(x=>/^(0|[1-9]\d{0,2})$/.test(x)&&Number(x)<=255)?'Valid IPv4 address':'Invalid IPv4 address';});
dev('ipv4-to-integer','IPv4 to integer','Convert a dotted decimal IPv4 address to an unsigned 32-bit integer.','192.168.1.1',s=>{const p=s.trim().split('.');if(p.length!==4||!p.every(x=>/^(0|[1-9]\d{0,2})$/.test(x)&&Number(x)<=255))throw Error('Enter a valid IPv4 address.');return String(p.reduce((a,x)=>a*256+Number(x),0));});
dev('integer-to-ipv4','Integer to IPv4','Convert an unsigned 32-bit integer to dotted decimal IPv4.','3232235777',s=>{const n=Number(s);if(!/^\d+$/.test(s.trim())||!Number.isInteger(n)||n<0||n>4294967295)throw Error('Enter an integer from 0 to 4294967295.');return [24,16,8,0].map(k=>(n>>>k)&255).join('.');});

function whole(n:number,max=1000000){if(!Number.isSafeInteger(n)||n<0||n>max)throw Error('Enter a whole number from 0 to '+max+'.');return n;}
function gcd(a:number,b:number){while(b){const r=a%b;a=b;b=r;}return a;}
calc('greatest-common-divisor','Greatest common divisor','Enter two nonnegative whole numbers, not both zero.','24 36',2,([a,b])=>{if(!a&&!b)throw Error('At least one value must be positive.');return gcd(whole(a),whole(b));});
calc('least-common-multiple','Least common multiple','Enter two nonnegative whole numbers.','12 18',2,([a,b])=>{whole(a);whole(b);return !a||!b?0:a/gcd(a,b)*b;});
calc('factorial','Factorial calculator','Enter a whole number from 0 to 170. Result is rounded to 12 significant digits.','10',1,([n])=>{whole(n,170);let p=1;for(let i=2;i<=n;i++)p*=i;return p;});
calc('permutation-count','Permutation count','Count ordered selections of r items from n distinct items (0 ≤ r ≤ n ≤ 170).','10 3',2,([n,r])=>{whole(n,170);whole(r,n);let p=1;for(let i=0;i<r;i++)p*=n-i;return p;});
calc('combination-count','Combination count','Count unordered selections of r items from n distinct items (0 ≤ r ≤ n ≤ 170).','10 3',2,([n,r])=>{whole(n,170);whole(r,n);const k=Math.min(r,n-r);let p=1;for(let i=1;i<=k;i++)p=p*(n-i+1)/i;return Math.round(p);});
calc('trapezoid-area','Trapezoid area','Enter two parallel sides and perpendicular height.','6 10 4',3,([a,b,h])=>(nonnegative(a)+nonnegative(b))*nonnegative(h)/2);
calc('ellipse-area','Ellipse area','Enter semimajor and semiminor radii.','5 3',2,([a,b])=>Math.PI*nonnegative(a)*nonnegative(b));
calc('cone-volume','Cone volume','Enter radius and perpendicular height.','3 9',2,([r,h])=>Math.PI*nonnegative(r)**2*nonnegative(h)/3);
calc('cuboid-volume','Cuboid volume','Enter length, width and height.','3 4 5',3,([a,b,c])=>nonnegative(a)*nonnegative(b)*nonnegative(c));
calc('circle-circumference','Circle circumference','Enter radius. Returns length of the circumference.','5',1,([r])=>2*Math.PI*nonnegative(r));
calc('break-even-units','Break-even units','Enter fixed cost, selling price per unit and variable cost per unit.','10000 100 60',3,([f,p,v])=>Math.ceil(nonnegative(f)/positive(nonnegative(p)-nonnegative(v))));
calc('effective-annual-rate','Effective annual interest rate','Enter nominal annual percent and compounding periods per year.','12 12',2,([r,n])=>{if(!Number.isInteger(n)||n<1||n>366)throw Error('Use 1–366 periods.');return Math.expm1(n*Math.log1p(nonnegative(r)/(100*n)))*100;});
stats('root-mean-square','Root mean square','Calculate the square root of the mean of squared values.',x=>Math.sqrt(mean(x.map(n=>n*n))));
stats('sample-variance','Sample variance','Calculate variance using the n−1 denominator.',x=>{if(x.length<2)throw Error('Enter at least two values.');const m=mean(x);return x.reduce((a,n)=>a+(n-m)**2,0)/(x.length-1);});
stats('interquartile-range','Interquartile range','Find Q3 minus Q1 using linear interpolation.',x=>{x.sort((a,b)=>a-b);const q=(p:number)=>{const i=(x.length-1)*p,k=Math.floor(i);return x[k]+(x[Math.min(k+1,x.length-1)]-x[k])*(i-k);};return q(.75)-q(.25);});
stats('coefficient-of-variation','Coefficient of variation','Population standard deviation divided by the absolute nonzero mean, as a percentage.',x=>{const m=mean(x);return Math.sqrt(mean(x.map(n=>(n-m)**2)))/positive(Math.abs(m))*100;});
add('mode-calculator','Mode calculator','Statistics','List all most-frequent numbers; reports no mode when each appears once.','1 2 2 3 3',s=>{const m=new Map<number,number>();for(const n of dataNumbers(s))m.set(n,(m.get(n)??0)+1);let max=0;for(const v of m.values())max=Math.max(max,v);return max<2?'No repeated values': [...m].filter(([,v])=>v===max).map(([n])=>n).sort((a,b)=>a-b).join(', ');});

function hexString(rgb:number[]){return '#'+rgb.map(n=>Math.round(n).toString(16).padStart(2,'0')).join('');}
color('color-grayscale','Color to grayscale','Convert HEX to a grayscale HEX using weighted RGB channels.','#6a4dff',s=>{const [r,g,b]=hexRgb(s),v=.2126*r+.7152*g+.0722*b;return hexString([v,v,v]);});
color('color-mix','Mix two colors','Enter two HEX colors and percentage of the second color (0–100).','#ff0000 #0000ff 50',s=>{const p=s.trim().split(/\s+/),n=Number(p[2]);if(p.length!==3||!Number.isFinite(n)||n<0||n>100)throw Error('Enter two HEX colors and a percentage.');const a=hexRgb(p[0]),b=hexRgb(p[1]);return hexString(a.map((v,i)=>v+(b[i]-v)*n/100));});
color('hex-to-css-rgba','HEX to RGBA','Enter a HEX color and alpha from 0 to 1.','#6a4dff 0.5',s=>{const p=s.trim().split(/\s+/),a=Number(p[1]);if(p.length!==2||!Number.isFinite(a)||a<0||a>1)throw Error('Enter a HEX color and alpha from 0 to 1.');return 'rgba('+hexRgb(p[0]).join(', ')+', '+a+')';});
function buildCssPolygon(source:string){
 const rows=lines(source).map(row=>row.trim()).filter(Boolean);
 if(rows.length<3||rows.length>16)throw Error('Enter three to sixteen perimeter vertices.');
 const points=rows.map((row,i)=>{
  const match=/^(\d{1,3})[ \t]+(\d{1,3})$/.exec(row);
  if(!match||+match[1]>100||+match[2]>100)throw Error('Vertex '+(i+1)+' needs two whole percentages from 0 to 100.');
  return [+match[1],+match[2]];
 });
 if(new Set(points.map(p=>p.join(','))).size!==points.length)throw Error('Vertices must be unique. The final edge closes automatically.');
 const cross=(a:number[],b:number[],c:number[])=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const within=(a:number[],b:number[],c:number[])=>[0,1].every(k=>c[k]>=Math.min(a[k],b[k])&&c[k]<=Math.max(a[k],b[k]));
 const n=points.length;
 for(let i=0;i<n;i++){
  const a=points[i],b=points[(i+1)%n],c=points[(i+2)%n];
  if(cross(a,b,c)===0)throw Error('Remove unnecessary vertices on the same straight edge.');
  for(let j=i+2;j<n;j++){
   if(i===0&&j===n-1)continue;
   const d=points[j],e=points[(j+1)%n],p=cross(a,b,d),q=cross(a,b,e),r=cross(d,e,a),t=cross(d,e,b);
   if((p*q<0&&r*t<0)||(p===0&&within(a,b,d))||(q===0&&within(a,b,e))||(r===0&&within(d,e,a))||(t===0&&within(d,e,b)))
    throw Error('Edges cannot cross or touch. List vertices around the perimeter.');
  }
 }
 return 'clip-path: polygon('+points.map(([x,y])=>x+'% '+y+'%').join(', ')+');';
}
function cssStripePattern(input:string){
 if(input.length>120)throw Error('Use five short stripe settings.');
 const values=input.trim().split(/\s+/);
 if(values.length!==5)throw Error('Set the angle, both HEX colors and both stripe widths.');
 const [angle,colorA,widthA,colorB,widthB]=values;
 if(!/^\d{1,3}$/.test(angle)||Number(angle)>360)throw Error('Use a whole gradient angle from 0 to 360 degrees.');
 if(![colorA,colorB].every(v=>/^#[0-9a-f]{6}$/i.test(v)))throw Error('Use six-digit HEX colors such as #f7e2ff.');
 if(![widthA,widthB].every(v=>/^\d{1,3}$/.test(v)&&Number(v)>=1&&Number(v)<=256))throw Error('Use whole stripe widths from 1 to 256 px.');
 const a=Number(widthA),b=Number(widthB);
 return 'background-image: repeating-linear-gradient('+Number(angle)+'deg, '+colorA.toLowerCase()+' 0px '+a+'px, '+colorB.toLowerCase()+' '+a+'px '+(a+b)+'px);';
}
function cssBezierEasing(input:string){
 if(input.length>100)throw Error('Use four short decimal values.');
 const parts=input.trim().split(/\s+/);
 if(parts.length!==4||parts.some(v=>!/^[-+]?(?:\d{1,2}(?:\.\d{1,4})?|\.\d{1,4})$/.test(v)))throw Error('Enter four decimals with at most four digits after the point.');
 const values=parts.map(Number);
 if([values[0],values[2]].some(x=>x<0||x>1))throw Error('Both time coordinates (X) must be from 0 to 1.');
 if([values[1],values[3]].some(y=>y<-2||y>3))throw Error('Use progress coordinates (Y) from −2 to 3.');
 return 'animation-timing-function: cubic-bezier('+values.join(', ')+');';
}
function cssSpriteStrip(source:string){
 const fields=source.trim().split(/\s+/);
 if(fields.length!==4||!fields.every(f=>/^\d{1,5}$/.test(f)))throw Error('Enter a whole frame width, height, frame count and duration.');
 const [width,height,frames,ms]=fields.map(Number);
 if(width<1||width>1024||height<1||height>1024||frames<2||frames>60||width*frames>16384||ms<100||ms>60000)throw Error('Use 1–1,024 px per frame axis, 2–60 frames, strip width up to 16,384 px, and 100–60,000 ms.');
 return `.sprite-strip {
  width: ${width}px;
  height: ${height}px;
  background-repeat: no-repeat;
  background-size: ${width*frames}px ${height}px;
  background-position: 0 0;
  animation: sprite-strip-play ${ms}ms steps(${frames}, jump-none) infinite;
}
@keyframes sprite-strip-play {
  to { background-position: -${width*(frames-1)}px 0; }
}
@media (prefers-reduced-motion: reduce) {
  .sprite-strip { animation: none; }
}`;
}
export function cssScrollSnapStrip(source:string){
 if(source.length>64)throw Error('Use three short snap-strip settings.');
 const [mode,spacing,padding,...extra]=source.trim().toLowerCase().split(/\s+/);
 const gap=Number(spacing),inset=Number(padding);
 if(extra.length||!/^\d{1,3}$/.test(spacing)||!/^\d{1,3}$/.test(padding)||gap>64||inset>64||(mode!=='mandatory'&&mode!=='proximity'))
  throw Error('Use mandatory or proximity, and whole gap and inset values from 0 to 64 px.');
 return `.snap-strip {
  display: flex;
  overflow-x: auto;
  gap: ${gap}px;
  padding-inline: ${inset}px;
  scroll-padding-inline: ${inset}px;
  scroll-snap-type: x ${mode};
}
.snap-strip > * {
  flex: 0 0 min(75%, 16rem);
  min-width: 0;
  overflow-wrap: anywhere;
  scroll-snap-align: start;
}`;
}
color('css-scroll-snap-strip','CSS Scroll Snap Strip','Generate CSS for a horizontal strip of cards with optional breathing room and mandatory or proximity snap stops. The preview needs no JavaScript scrolling.','mandatory 12 16',cssScrollSnapStrip);

export function cssResponsiveCardGrid(source:string){
 if(source.length>64)throw Error('Use three short card grid settings.');
 const [minimum,gutter,mode,...extra]=source.trim().toLowerCase().split(/\s+/);
 const width=Number(minimum),gap=Number(gutter);
 if(extra.length||!/^\d{1,3}$/.test(minimum)||!/^\d{1,3}$/.test(gutter)||width<80||width>640||gap>96||(mode!=='auto-fit'&&mode!=='auto-fill'))
  throw Error('Choose a minimum card width from 80 to 640 px, a gap from 0 to 96 px, and auto-fit or auto-fill.');
 return `display: grid;
grid-template-columns: repeat(${mode}, minmax(min(100%, ${width}px), 1fr));
gap: ${gap}px;`;
}
color('css-responsive-card-grid','CSS Responsive Card Grid','Build adaptive equal-width CSS card tracks with a minimum card width and a gap. Auto-fit collapses empty tracks; auto-fill keeps them. Very narrow containers cap the minimum at their own width.','160 12 auto-fit',cssResponsiveCardGrid);

export function cssConicWedgePattern(source:string){
 if(source.length>80)throw Error('Use four short wedge settings.');
 const [count,rotation,first,second,...extra]=source.trim().split(/\s+/);
 const sectors=Number(count),angle=Number(rotation);
 if(extra.length||! /^(?:2|4|6|8|10|12)$/.test(count)||! /^-?\d{1,3}$/.test(rotation)||Math.abs(angle)>360||! /^#[a-f0-9]{6}$/i.test(first)||! /^#[a-f0-9]{6}$/i.test(second))
  throw Error('Use 2, 4, 6, 8, 10 or 12 equal sectors, a whole rotation from −360 to 360, and two six-digit HEX colors.');
 const colors=[first.toLowerCase(),second.toLowerCase()];
 const span=360/sectors;
 const stops=Array.from({length:sectors},(_,i)=>colors[i%2]+' '+i*span+'deg '+(i+1)*span+'deg');
 return 'background-image: conic-gradient(from '+angle+'deg, '+stops.join(', ')+');';
}
color('css-conic-wedge-pattern','CSS Conic Wedge Pattern','Make sharp alternating wedges around the center of a CSS background. Set an equal even sector count, two colors and a clockwise starting rotation.','4 0 #003366 #ffcc00',cssConicWedgePattern);

function cssMeasuringGrid(source:string){
 if(source.length>80)throw Error('Use four short grid settings.');
 const fields=source.trim().split(/\s+/);
 if(fields.length!==4||!fields.slice(0,3).every(x=>/^\d{1,3}$/.test(x)))throw Error('Enter horizontal pitch, vertical pitch, line thickness and a six-digit HEX color.');
 const [x,y,t]=fields.slice(0,3).map(Number),color=fields[3].toLowerCase();
 if(x<2||y<2||x>512||y>512||t<1||t>=Math.min(x,y)||!/^#[0-9a-f]{6}$/.test(color))throw Error('Use pitches from 2 to 512, a positive thickness smaller than both pitches, and a six-digit HEX color.');
 return `background-image: linear-gradient(to right, ${color} 0 ${t}px, transparent ${t}px), linear-gradient(to bottom, ${color} 0 ${t}px, transparent ${t}px);
background-size: ${x}px ${y}px;
background-repeat: repeat;`;
}
color('css-measuring-grid','CSS Measuring Grid','Draw two sets of intersecting CSS guide lines with independently spaced columns and rows. The cells stay transparent so the grid can sit over a design proof.','16 12 2 #335577',cssMeasuringGrid);

function cssCheckerboardPattern(source:string){
 if(source.length>80)throw Error('Use four short checkerboard settings.');
 const [w,h,a,b,...extra]=source.trim().split(/\s+/);
 if(extra.length||![w,h].every(x=>/^\d{1,3}$/.test(x)&&Number(x)>=1&&Number(x)<=256)||![a,b].every(x=>/^#[0-9a-f]{6}$/i.test(x)))
  throw Error('Use whole tiles from 1 to 256 px on each side and two six-digit HEX colors.');
 const first=a.toLowerCase(),second=b.toLowerCase();
 return 'background-image: conic-gradient('+first+' 0turn 0.25turn, '+second+' 0.25turn 0.5turn, '+first+' 0.5turn 0.75turn, '+second+' 0.75turn 1turn);\nbackground-size: '+(2*Number(w))+'px '+(2*Number(h))+'px;\nbackground-repeat: repeat;';
}
function cssDotTile(source:string){
 const [pitchX,pitchY,radius,dot,back]=designParts(source,5);
 const x=designNumber(pitchX,2,256),y=designNumber(pitchY,2,256),r=designNumber(radius,1,128);
 if(![x,y,r].every(Number.isInteger)||2*r>Math.min(x,y))throw Error('Use whole pixels and a dot diameter no greater than either pitch.');
 return 'background-image: radial-gradient(circle at center, '+hexString(hexRgb(dot))+' '+r+'px, '+hexString(hexRgb(back))+' '+r+'px);\nbackground-size: '+x+'px '+y+'px;\nbackground-repeat: repeat;';
}
color('css-dot-tile','CSS Dot Tile','Build an evenly repeated tile of filled dots with independent horizontal and vertical spacing. Preview and export plain CSS, with no image needed.','12 16 2 #334455 #ddeeff',cssDotTile);
color('css-checkerboard-pattern','CSS Checkerboard Pattern','Build a two-color CSS checkerboard with square or rectangular tiles. Preview the result and export CSS; no image needed.', '12 12 #f3eefc #9a75df',cssCheckerboardPattern);
color('css-sprite-strip-animator','CSS Sprite Strip Animator','Generate frame-sized CSS and stepped keyframes for a single horizontal sprite strip. Set your own background image. Reduced-motion users see the first frame.', '32 24 4 800',cssSpriteStrip);
color('css-bezier-easing','CSS Bézier Easing Builder','Set two cubic Bézier control points, preview the time-to-progress curve without animation, and export a CSS timing function. Supports bounded overshoot.', '0.42 0 1 1',cssBezierEasing);
color('css-stripe-pattern','CSS Stripe Pattern','Build a hard-edged repeating stripe pattern from two HEX colors, two stripe widths and a gradient angle. Preview it and copy the CSS.', '45 #f7e2ff 12 #7135a6 4',cssStripePattern);
color('css-polygon-clip-builder','CSS Polygon Clip Builder','Create a CSS clipping shape from 3–16 ordered vertices, one x y pair per line. Use whole percentages; nonadjacent edges cannot cross.','0 0\n85 0\n100 15\n100 100\n0 100',buildCssPolygon);
function buildTextShadowStack(source:string){
 const rows=lines(source).map(line=>line.trim()).filter(Boolean);
 if(!rows.length||rows.length>8)throw Error('Enter one to eight text shadow layers.');
 const shadows=rows.map((line,i)=>{
  const match=/^([+-]?\d{1,3})[ \t]+([+-]?\d{1,3})[ \t]+(\d{1,3})[ \t]+(#[\da-f]{6}(?:[\da-f]{2})?)$/i.exec(line);
  if(!match)throw Error('Line '+(i+1)+' needs x, y, nonnegative blur, and a six- or eight-digit HEX color.');
  const [x,y,blur]=match.slice(1,4).map(Number);
  if(Math.abs(x)>512||Math.abs(y)>512||blur>256)throw Error('Use x/y offsets of −512 to 512 px and a blur of 0 to 256 px.');
  return x+'px '+y+'px '+blur+'px '+match[4].toLowerCase();
 });
 return 'text-shadow: '+shadows.join(',\n             ')+';';
}
color('css-text-shadow-stack','CSS Text Shadow Stack','Generate a single text-shadow declaration with up to eight layers. Each line: x y blur color; all lengths are whole pixels. HEX may include alpha.','0 1 0 #000000\n0 3 6 #00000080',buildTextShadowStack);
color('css-box-shadow','CSS box shadow generator','Enter x, y, blur and spread in pixels followed by a HEX color.','0 4 16 0 #222222',s=>{const p=s.trim().split(/\s+/);if(p.length!==5)throw Error('Enter four numbers and a HEX color.');const [x,y,b,spread]=nums(p.slice(0,4).join(' '),4);return [x,y,nonnegative(b),spread].map(n=>fmt(n)+'px').join(' ')+' '+hexString(hexRgb(p[4]));});

calc('fd-calculator','Fixed deposit calculator','Enter deposit, annual interest percent, months and compounding periods per year. Returns maturity before tax.','100000 7 36 4',4,([p,r,m,n])=>{if(!Number.isSafeInteger(m)||m<1||m>600||![1,2,4,12].includes(n)||m*n%12!==0)throw Error('Use 1–600 months and 1, 2, 4 or 12 compounding periods per year, with a whole number of periods.');return nonnegative(p)*Math.exp(m*n/12*Math.log1p(nonnegative(r)/(100*n)));});
calc('bmi-calculator','Adult BMI calculator','Enter weight in kilograms and height in centimetres. Returns adult BMI, a screening measure, not a diagnosis.','70 175',2,([w,h])=>positive(w)/(positive(h)/100)**2);
calc('take-home-salary','Take-home salary estimate','Enter monthly gross pay, monthly income tax and all other monthly payroll deductions. Does not calculate tax or statutory contributions.','50000 2500 3000',3,([p,t,d])=>{const net=nonnegative(p)-nonnegative(t)-nonnegative(d);if(net<0)throw Error('Deductions exceed gross pay.');return net;});
// Tax Year 2026–27 (1 April 2026–31 March 2027). Resident individuals,
// ordinary salary income only; no special-rate income or surcharge cases.
// Income-tax Act 2025, sections 19, 156 and 202; Finance Act 2026, section 3.
export function indiaSalaryTax2026(gross:number,otherEligibleDeduction:number){
 if(!Number.isFinite(gross)||gross<0||gross>5075000||!Number.isFinite(otherEligibleDeduction)||otherEligibleDeduction<0)throw Error('Use salary up to ₹50.75 lakh and nonnegative eligible deductions.');
 const standard=Math.min(gross,75000);
 if(otherEligibleDeduction>gross-standard)throw Error('Eligible deductions cannot exceed salary after the standard deduction.');
 const taxable=Math.round((gross-standard-otherEligibleDeduction)/10)*10;
 if(taxable>5000000)throw Error('This calculator excludes surcharge cases above ₹50 lakh of taxable income.');
 const brackets=[[400000,0],[800000,.05],[1200000,.1],[1600000,.15],[2000000,.2],[2400000,.25],[Infinity,.3]];
 let lower=0,slabTax=0;
 for(const [upper,rate] of brackets){slabTax+=Math.max(0,Math.min(upper,taxable)-lower)*rate;lower=upper;}
 const rebate=taxable<=1200000?Math.min(slabTax,60000):0;
 const marginalRelief=taxable>1200000?Math.max(0,slabTax-(taxable-1200000)):0;
 const netTax=Math.max(0,slabTax-rebate-marginalRelief),cess=netTax*.04;
 const tax=Math.round((netTax+cess)/10)*10;
 return {gross,standard,otherEligibleDeduction,taxable,slabTax,rebate,marginalRelief,cess,tax,monthlyTax:tax/12};
}
calc('income-tax-india-2026-27','India income tax calculator · TY 2026–27','Estimate new-regime tax for resident individuals with ordinary salary income only. Enter annual salary before standard deduction and other eligible new-regime deductions; excludes special-rate income and surcharge.','1500000 0',2,([gross,d])=>indiaSalaryTax2026(gross,d).tax);
calc('rd-calculator','Recurring deposit estimate','Enter monthly deposit, annual interest percent and months. Monthly compounding, deposits at month-end; actual bank RD terms may differ.','5000 7 24',3,([p,r,m])=>{if(!Number.isSafeInteger(m)||m<1||m>600)throw Error('Use 1–600 whole months.');const i=nonnegative(r)/1200;return nonnegative(p)*(i===0?m:Math.expm1(m*Math.log1p(i))/i);});
calc('cagr-calculator','CAGR calculator','Enter starting value, ending value and years. Returns compounded annual growth percentage, excluding interim cash flows.','100000 200000 5',3,([a,b,y])=>Math.expm1(Math.log(positive(b)/positive(a))/positive(y))*100);
calc('inflation-calculator','Inflation calculator','Enter current price, annual inflation percentage and years. Returns estimated future price.','100000 6 10',3,([p,r,y])=>nonnegative(p)*Math.exp(nonnegative(y)*Math.log1p(nonnegative(r)/100)));
calc('purchasing-power','Future purchasing power','Enter future amount, annual inflation percentage and years. Returns its equivalent in today’s money.','100000 6 10',3,([p,r,y])=>nonnegative(p)*Math.exp(-nonnegative(y)*Math.log1p(nonnegative(r)/100)));
calc('daily-interest-estimate','Daily interest estimate','Enter principal and annual interest percentage. Simple interest per day using a 365-day year, before tax.','100000 5.5',2,([p,r])=>nonnegative(p)*nonnegative(r)/36500);


// SEO utilities inspect or generate supplied content only. No crawling or network requests.
const seo=(slug:string,title:string,desc:string,sample:string,run:Utility['run'],label='Input')=>add(slug,title,'SEO & websites',desc,sample,run,label);
const escapeAttribute=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
function webUrl(value:string){let u:URL;try{u=new URL(value.trim());}catch{throw Error('Enter an absolute HTTP or HTTPS URL.');}if(!['http:','https:'].includes(u.protocol)||u.username||u.password)throw Error('Use an HTTP or HTTPS URL without credentials.');return u;}
function readFields(s:string,min:number,max=min){const v=lines(s).map(x=>x.trim());if(v.length<min||v.length>max||v.slice(0,min).some(x=>!x))throw Error('Enter '+min+(max===min?'':'–'+max)+' lines as described.');return v;}
seo('seo-title-description','SEO snippet preview','First line: page title. Second line: meta description. Third line: page URL. Reports character counts and a plain-text preview; search engines may rewrite snippets.','Free PDF Tools\nEdit and convert PDFs privately in your browser.\nhttps://example.com/tools',s=>{const [title,description,url]=readFields(s,3);return pretty({title,description,url:webUrl(url).href,titleCharacters:chars(title).length,descriptionCharacters:chars(description).length,preview:title+'\n'+webUrl(url).href+'\n'+description});});
seo('meta-tag-generator','Meta tag generator','Enter a page title and description on separate lines. Generate escaped HTML title and description tags.','Free PDF tools\nEdit & convert PDFs locally.',s=>{const [title,description]=readFields(s,2);return '<title>'+escapeAttribute(title)+'</title>\n<meta name="description" content="'+escapeAttribute(description)+'">';});
seo('canonical-tag-generator','Canonical tag generator','Generate a canonical link element from an absolute page URL, excluding the fragment.','https://example.com/tools#section',s=>{const u=webUrl(s);u.hash='';return '<link rel="canonical" href="'+escapeAttribute(u.href)+'">';},'Canonical URL');
seo('open-graph-generator','Open Graph tag generator','Enter title, description, page URL and image URL on four lines. Generate escaped Open Graph metadata.','Free PDF tools\nProcess documents locally.\nhttps://example.com/tools\nhttps://example.com/social.png',s=>{const [title,description,url,img]=readFields(s,4);return [['og:type','website'],['og:title',title],['og:description',description],['og:url',webUrl(url).href],['og:image',webUrl(img).href]].map(([k,v])=>'<meta property="'+k+'" content="'+escapeAttribute(v)+'">').join('\n');});
seo('social-card-tags','Social card tag generator','Enter title, description and image URL on three lines. Generate X/Twitter summary-large-image metadata.','Free PDF tools\nFast and private.\nhttps://example.com/social.png',s=>{const [title,description,image]=readFields(s,3);return [['twitter:card','summary_large_image'],['twitter:title',title],['twitter:description',description],['twitter:image',webUrl(image).href]].map(([k,v])=>'<meta name="'+k+'" content="'+escapeAttribute(v)+'">').join('\n');});
seo('utm-link-builder','UTM campaign URL builder','Enter URL, source, medium, campaign, then optional term and content on separate lines. Replaces existing matching UTM parameters.','https://example.com/tools?lang=en\nnewsletter\nemail\nwinter-launch',s=>{const [url,source,medium,campaign,term,content]=readFields(s,4,6),u=webUrl(url);for(const [k,v] of Object.entries({utm_source:source,utm_medium:medium,utm_campaign:campaign,utm_term:term,utm_content:content})){if(v)u.searchParams.set(k,v);else u.searchParams.delete(k);}return u.href;});
seo('remove-tracking-parameters','Remove common tracking parameters','Remove UTM parameters and common click IDs from an absolute URL while retaining other parameters and the fragment.','https://example.com/?q=pdf&utm_source=email&gclid=123#top',s=>{const u=webUrl(s);for(const k of [...u.searchParams.keys()])if(/^utm_/i.test(k)||['gclid','dclid','fbclid','msclkid','ttclid','twclid','igshid','mc_cid','mc_eid','yclid','gbraid','wbraid'].includes(k.toLowerCase()))u.searchParams.delete(k);return u.href;},'Page URL');
seo('robots-meta-generator','Robots meta tag generator','Enter comma-separated index/noindex, follow/nofollow, nosnippet, noarchive or noimageindex directives. Generates a tag, not a ranking guarantee.','noindex, follow',s=>{const v=[...new Set(s.toLowerCase().split(',').map(x=>x.trim()).filter(Boolean))];if(!v.length||v.some(x=>!['index','noindex','follow','nofollow','nosnippet','noarchive','noimageindex'].includes(x))||v.includes('index')&&v.includes('noindex')||v.includes('follow')&&v.includes('nofollow'))throw Error('Use supported, noncontradictory directives.');return '<meta name="robots" content="'+v.join(', ')+'">';});
seo('robots-txt-generator','Robots.txt generator','First line: sitemap URL. Remaining lines: optional disallowed root-relative paths, one per line. Generates a rule group for all crawlers.','https://example.com/sitemap.xml\n/private/\n/admin/',s=>{const [url,...paths]=lines(s).map(x=>x.trim()),u=webUrl(url);if(u.hash)throw Error('Use a sitemap URL without a fragment.');const rules=paths.filter(Boolean);if(rules.some(x=>!x.startsWith('/')||/[\s#]/.test(x)))throw Error('Disallowed paths must start with / and have no spaces or #. Encode literal spaces as %20.');return 'User-agent: *\n'+(rules.length?rules.map(p=>'Disallow: '+p).join('\n'):'Disallow:')+'\n\nSitemap: '+u.href+'\n';});
seo('xml-sitemap-generator','XML sitemap generator','Enter up to 1,000 absolute URLs from the same origin, one per line. Deduplicate and generate escaped XML; does not verify indexing.','https://example.com/\nhttps://example.com/tools?q=a&lang=en',s=>{const entries=lines(s).map(x=>x.trim()).filter(Boolean);if(!entries.length||entries.length>1000)throw Error('Enter 1–1,000 URLs.');const urls=entries.map(webUrl),origin=urls[0].origin;if(urls.some(u=>u.origin!==origin||u.hash))throw Error('Use one origin and omit URL fragments.');return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+[...new Set(urls.map(u=>u.href))].map(u=>'  <url><loc>'+escapeAttribute(u)+'</loc></url>').join('\n')+'\n</urlset>';},'One page URL per line');
seo('hreflang-generator','Hreflang tag generator','Enter language tag and absolute URL per line, separated by whitespace. Supports x-default. Does not verify reciprocal links.','en https://example.com/en/\nte https://example.com/te/\nx-default https://example.com/',s=>{const items=lines(s).map(x=>x.trim()).filter(Boolean);if(!items.length||items.length>100)throw Error('Enter 1–100 language/URL pairs.');const seen=new Set<string>();return items.map(l=>{const p=l.split(/\s+/);if(p.length!==2)throw Error('Use one language tag and one URL per line.');let lang=p[0];if(lang.toLowerCase()==='x-default')lang='x-default';else{if(!/^[a-z]{2,3}(?:-[a-z]{4})?(?:-[a-z]{2})?$/i.test(lang))throw Error('Use language, optional script and country codes (e.g. en-IN).');lang=Intl.getCanonicalLocales(lang)[0];}if(seen.has(lang))throw Error('Each language tag must be unique.');seen.add(lang);return '<link rel="alternate" hreflang="'+lang+'" href="'+escapeAttribute(webUrl(p[1]).href)+'">';}).join('\n');});
seo('keyword-frequency','Keyword frequency checker','First line: keyword or exact phrase. Remaining lines: page text. Counts Unicode whole-word phrase matches, not SEO ranking.','pdf tools\nFree PDF tools are useful. Local PDF tools work offline.',s=>{const [keyword,body]=pairInput(s),q=words(keyword.normalize('NFC').toLowerCase()),w=words(body.normalize('NFC').toLowerCase());if(!q.length||q.length>20)throw Error('Enter a phrase of 1–20 words.');let hits=0;for(let i=0;i<=w.length-q.length;i++){if(q.every((v,j)=>w[i+j]===v)){hits++;i+=q.length-1;}}return pretty({keyword,words:w.length,matches:hits,matchedWordPercentage:w.length?Number((hits*q.length/w.length*100).toFixed(2)):0});});
seo('url-list-deduplicator','URL list deduplicator','Normalize absolute HTTP URLs and remove repeated URLs; keeps distinct paths, query strings and fragments.','https://example.com/\nhttps://EXAMPLE.com/\nhttps://example.com/tools',s=>{const entries=lines(s).map(x=>x.trim()).filter(Boolean);if(!entries.length||entries.length>5000)throw Error('Enter 1–5,000 URLs.');return [...new Set(entries.map(v=>webUrl(v).href))].join('\n');},'One URL per line');
seo('breadcrumb-jsonld','Breadcrumb JSON-LD generator','Enter breadcrumb name and absolute URL per line separated by a tab. Generates JSON-LD BreadcrumbList data.','Home\thttps://example.com/\nTools\thttps://example.com/tools',s=>{const items=lines(s).filter(x=>x.trim());if(items.length<2||items.length>50)throw Error('Enter 2–50 breadcrumb entries.');return pretty({'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:items.map((l,i)=>{const p=l.split('\t');if(p.length!==2||!p[0].trim())throw Error('Separate each name and URL with a tab.');return {'@type':'ListItem',position:i+1,name:p[0].trim(),item:webUrl(p[1]).href};})}).replace(/</g,'\\u003c');});
seo('faq-jsonld-generator','FAQ JSON-LD generator','Enter question and answer pairs separated by a tab, one pair per line. Generates FAQPage data; rich result eligibility is not guaranteed.','Is it free?\tYes, the basic tools are free.\nAre files uploaded?\tNo, processing is local.',s=>{const items=lines(s).filter(x=>x.trim());if(!items.length||items.length>100)throw Error('Enter 1–100 question and answer pairs.');return pretty({'@context':'https://schema.org','@type':'FAQPage',mainEntity:items.map(l=>{const p=l.split('\t');if(p.length!==2||!p[0].trim()||!p[1].trim())throw Error('Separate each question and answer with a tab.');return {'@type':'Question',name:p[0].trim(),acceptedAnswer:{'@type':'Answer',text:p[1].trim()}};})}).replace(/</g,'\\u003c');});


// Data preparation: preserve CSV cell strings and never evaluate formulas.
const dataTool=(slug:string,title:string,description:string,sample:string,run:Utility['run'])=>add(slug,title,'Data & spreadsheets',description,sample,run);
function tableRows(input:string){const [head,...rows]=csvRows(input);if(!head.length||head.some(h=>!h.trim())||new Set(head).size!==head.length||rows.some(r=>r.length!==head.length))throw Error('Use a CSV header with distinct nonempty names and equal-width rows.');return {head,rows};}
function csvString(rows:string[][]){return rows.map(row=>row.map(quoteCsv).join(',')).join('\n');}
function columnNumber(head:string[],key:string){const i=head.indexOf(key);if(i<0)throw Error('Column not found: '+key);return i;}
function numericCell(s:string){if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s.trim())||!Number.isFinite(Number(s)))throw Error('Numeric columns must contain finite numbers, without grouping separators.');return Number(s);}
dataTool('csv-deduplicate-rows','Deduplicate CSV rows','Remove identical data records, keeping the header and first occurrence of each row.','name,score\nAlice,10\nBob,20\nAlice,10',s=>{const {head,rows}=tableRows(s),seen=new Set<string>();return csvString([head,...rows.filter(r=>{const k=JSON.stringify(r);if(seen.has(k))return false;seen.add(k);return true;})]);});
dataTool('csv-remove-blank-rows','Remove blank CSV rows','Remove records whose cells are all blank or whitespace, retaining other rows.','name,score\nAlice,10\n,\nBob,20',s=>{const {head,rows}=tableRows(s);return csvString([head,...rows.filter(r=>r.some(c=>c.trim()))]);});
dataTool('csv-trim-cells','Trim CSV cells','Trim surrounding whitespace in data cells, preserving header names and quoted content.','name,score\n Alice , 10 \n" Bob ",20',s=>{const {head,rows}=tableRows(s);return csvString([head,...rows.map(r=>r.map(v=>v.trim()))]);});
dataTool('csv-select-columns','Select CSV columns','First line: comma-separated exact column names in desired order. Remaining lines: CSV.','score,name\nname,score,city\nAlice,10,Hyderabad\nBob,20,Delhi',s=>{const [selection,body]=pairInput(s),{head,rows}=tableRows(body),keys=csvRows(selection)[0];if(!keys.length||new Set(keys).size!==keys.length)throw Error('Select distinct column names.');const indexes=keys.map(k=>columnNumber(head,k));return csvString([keys,...rows.map(r=>indexes.map(i=>r[i]))]);});
dataTool('csv-rename-column','Rename CSV column','First line: old header. Second line: new header. Remaining lines: CSV.','name\ncustomer\nname,score\nAlice,10',s=>{const [old,rest]=pairInput(s),[next,body]=pairInput(rest),{head,rows}=tableRows(body),i=columnNumber(head,old);if(!next.trim()||head.some((h,j)=>j!==i&&h===next))throw Error('Choose a unique nonempty header.');head[i]=next;return csvString([head,...rows]);});
dataTool('csv-filter-equals','Filter CSV by value','First line: column name. Second line: exact cell value. Remaining lines: CSV.','city\nHyderabad\nname,city\nAlice,Hyderabad\nBob,Delhi',s=>{const [key,rest]=pairInput(s),[value,body]=pairInput(rest),{head,rows}=tableRows(body),i=columnNumber(head,key);return csvString([head,...rows.filter(r=>r[i]===value)]);});
dataTool('csv-column-statistics','CSV numeric column statistics','First line: numeric column name. Remaining lines: CSV. Report count, sum, mean, min and max.','score\nname,score\nAlice,10\nBob,20',s=>{const [key,body]=pairInput(s),{head,rows}=tableRows(body),i=columnNumber(head,key),v=rows.map(r=>numericCell(r[i]));if(!v.length)throw Error('Provide at least one data row.');const sum=v.reduce((a,b)=>a+b,0);return pretty({count:v.length,sum:Number(fmt(sum)),mean:Number(fmt(sum/v.length)),min:v.reduce((a,b)=>Math.min(a,b)),max:v.reduce((a,b)=>Math.max(a,b))});});
dataTool('csv-group-count','CSV group count','First line: column name. Remaining lines: CSV. Count records by exact cell value.','city\nname,city\nAlice,Delhi\nBob,Delhi\nCara,Mumbai',s=>{const [key,body]=pairInput(s),{head,rows}=tableRows(body),i=columnNumber(head,key),counts=new Map<string,number>();for(const r of rows)counts.set(r[i],(counts.get(r[i])??0)+1);return csvString([[key,key==='count'?'row_count':'count'],...[...counts].map(([k,v])=>[k,String(v)])]);});
dataTool('csv-group-sum','CSV group sum','First line: grouping column. Second line: numeric value column. Remaining lines: CSV.','city\namount\ncity,amount\nDelhi,10\nDelhi,20\nMumbai,5',s=>{const [key,rest]=pairInput(s),[value,body]=pairInput(rest),{head,rows}=tableRows(body),i=columnNumber(head,key),j=columnNumber(head,value),sums=new Map<string,number>();for(const r of rows)sums.set(r[i],(sums.get(r[i])??0)+numericCell(r[j]));const label='sum_'+value;return csvString([[key,key===label?'group_sum':label],...[...sums].map(([k,v])=>[k,fmt(v)])]);});
dataTool('csv-add-row-number','Add CSV row numbers','Add a one-based record number column without replacing existing headers.','name,score\nAlice,10\nBob,20',s=>{const {head,rows}=tableRows(s);let label='row_number',i=2;const used=new Set(head);while(used.has(label))label='row_number_'+i++;return csvString([[label,...head],...rows.map((r,j)=>[String(j+1),...r])]);});
dataTool('csv-missing-values','CSV missing value report','Count blank or whitespace-only cells for each column, including quoted empty fields.','name,score\nAlice,\n,20\nBob,30',s=>{const {head,rows}=tableRows(s),missing=head.map(()=>0);for(const row of rows)row.forEach((c,i)=>{if(!c.trim())missing[i]++;});return pretty({rows:rows.length,columns:head.map((column,i)=>({column,missing:missing[i],present:rows.length-missing[i]}))});});
dataTool('csv-to-html-table','CSV to HTML table','Generate an escaped HTML table with accessible column headers from CSV data.','name,score\nAlice,10\nBob,20',s=>{const {head,rows}=tableRows(s);return '<table>\n<thead><tr>'+head.map(h=>'<th scope="col">'+escapeAttribute(h)+'</th>').join('')+'</tr></thead>\n<tbody>\n'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+escapeAttribute(v)+'</td>').join('')+'</tr>').join('\n')+'\n</tbody>\n</table>';});
dataTool('spreadsheet-column-label','Spreadsheet column label','Convert a one-based column number from 1 to 16,384 into an Excel-style column label.','702',s=>{let n=Number(s.trim());if(!/^\d+$/.test(s.trim())||!Number.isInteger(n)||n<1||n>16384)throw Error('Enter a column number from 1 to 16384.');let out='';while(n){n--;out=String.fromCharCode(65+n%26)+out;n=Math.floor(n/26);}return out;});
dataTool('spreadsheet-column-index','Spreadsheet column index','Convert an Excel-style column label A–XFD into a one-based index.','AA',s=>{const k=s.trim().toUpperCase();if(!/^[A-Z]{1,3}$/.test(k))throw Error('Enter a column label A–XFD.');const n=Array.from(k).reduce((a,c)=>a*26+c.charCodeAt(0)-64,0);if(n>16384)throw Error('Enter a column label A–XFD.');return String(n);});

// Each table tool handles a distinct job and shares the existing quoted CSV parser.
type TableFormat='csv'|'md'|'json'|'sql'|'jsonl'|'txt';
function tableTool(slug:string,title:string,description:string,settings:string[],sample:string,run:Utility['run'],format:TableFormat='csv'){
 list.push({slug,title,description,category:'Data & spreadsheets',sample,label:'CSV with headers',run,table:{settings,format}});
}
function tableParts(s:string,count:number){
 const settings:string[]=[];
 for(let i=0;i<count;i++){
  const end=s.indexOf('\n');
  if(end<0)throw Error('Enter the settings and then a CSV table.');
  settings.push(s.slice(0,end).replace(/\r$/,''));s=s.slice(end+1);
 }
 return {settings,csv:s};
}
function readTable(s:string,n=0){
 const {settings,csv}=tableParts(s,n);
 const [headers,...rows]=csvRows(csv.replace(/^\uFEFF/,''));
 if(headers.length>256||rows.length>10000)throw Error('Use at most 256 columns and 10,000 data rows.');
 if(headers.some(x=>!x.trim())||new Set(headers).size!==headers.length)throw Error('Use distinct, nonempty column headers.');
 for(const [i,row] of rows.entries())if(row.length!==headers.length)throw Error('Data row '+(i+1)+' has '+row.length+' fields; expected '+headers.length+'.');
 return {settings,headers,rows};
}
function column(headers:string[],name:string){
 const exact=headers.indexOf(name),i=exact<0?headers.indexOf(name.trim()):exact;
 if(i<0)throw Error(name.trim()?'No column named “'+name+'”. Check the header spelling and case.':'Enter a column header.');
 return i;
}
function columns(headers:string[],list:string){
 const names=csvRows(list);
 if(names.length!==1||names[0].some(x=>!x.trim()))throw Error('Enter one or more comma-separated headers.');
 const positions=names[0].map(h=>column(headers,h));
 if(new Set(positions).size!==positions.length)throw Error('List each column only once.');
 return positions;
}
function writeTable(headers:string[],rows:string[][]){
 const lines:string[]=[];let size=0;
 for(const row of [headers,...rows]){
  const line=row.length===1&&row[0]===''?'""':row.map(quoteCsv).join(',');size+=line.length+2;
  if(size>400002)throw Error('The output is too large. Use a smaller table.');
  lines.push(line);
 }
 return lines.join('\r\n');
}
const starterTable='team,name,amount\nOps,Asha,10.25\nSales,Devi,4.10\nOps,Ravi,2.75';
tableTool('csv-dedupe-keys','Remove duplicate CSV rows by key','Keep the first row for each combination of selected keys. Key values are compared exactly, including blanks and case.',['Key headers'],'team\n'+starterTable,s=>{
 const {settings:[names],headers,rows}=readTable(s,1),indices=columns(headers,names),seen=new Set<string>();
 return writeTable(headers,rows.filter(row=>{const key=JSON.stringify(indices.map(i=>row[i]));if(seen.has(key))return false;seen.add(key);return true;}));
});
tableTool('csv-fill-blanks','Fill blank cells in a CSV column','Replace empty and whitespace-only cells in one column. Other columns and nonblank values stay unchanged.',['Column header','Replacement value'],'city\nUnknown\nname,city\nAsha,\nDevi,Delhi',s=>{
 const {settings:[name,value],headers,rows}=readTable(s,2),i=column(headers,name);
 if(!value.trim())throw Error('Enter a replacement value.');
 return writeTable(headers,rows.map(row=>row.map((x,j)=>j===i&&!x.trim()?value:x)));
});
tableTool('csv-mask-columns','Mask selected CSV columns','Replace the values in named columns with “[masked]” in a new CSV. Other columns can still identify someone; review before sharing.',['Columns to mask'],'email\nname,email,team\nAsha,asha@example.com,Ops',s=>{
 const {settings:[names],headers,rows}=readTable(s,1),indices=new Set(columns(headers,names));
 return writeTable(headers,rows.map(row=>row.map((value,j)=>indices.has(j)&&value!==''?'[masked]':value)));
});
tableTool(
 'csv-pseudonymizer','CSV Pseudonymizer',
 'Give matching values the same replacement ID across selected CSV columns. This is not anonymization: unselected data and repeated patterns can still reveal identities.',
 ['Columns to replace (comma-separated)'],
 'customer_id\ncustomer_id,event\nA42,opened\nB17,paid\nA42,closed',
 s=>{
  if(enc.encode(s).length>200000)throw Error('Use up to 200,000 bytes of UTF-8 input.');
  if(s.includes('\0'))throw Error('Use plain UTF-8 CSV without null characters.');
  const {settings:[names],headers,rows}=readTable(s,1);
  if(!rows.length)throw Error('Add at least one data row below the header.');
  const selected=new Set(columns(headers,names));
  // For retained fields, reject formula-like starts rather than silently changing cell data.
  const mightBeFormula=(value:string)=>{
   const text=value.replace(/^[\s\p{C}]*/u,'');
   if(/^[\t\r\n]/.test(value))return true;
   if(!/^[=+\-@＝＋－＠]/u.test(text))return false;
   return !/^[+-](?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(text);
  };
  if(headers.some(mightBeFormula))throw Error('A header may be read as a spreadsheet formula. Rename it before running this tool.');
  const occupied=new Set(headers);
  for(const [i,row] of rows.entries())for(const [j,value] of row.entries()){
   if(!selected.has(j)&&mightBeFormula(value))throw Error('Data row '+(i+1)+' has a possible formula in an unselected column. Replace that column too, or remove the formula in a copy of the input.');
   occupied.add(value);
  }
  const ids=new Map<string,string>();
  let counter=0;
  return writeTable(headers,rows.map(row=>row.map((value,j)=>{
   if(!selected.has(j)||value==='')return value;
   const existing=ids.get(value);
   if(existing)return existing;
   let id:string;
   do{id='PS-'+String(++counter).padStart(6,'0');}while(occupied.has(id));
   ids.set(value,id);
   return id;
  })));
 },
);
tableTool('csv-required-values','Find missing required CSV values','List data record numbers and which required fields are empty. The first record below the header is data row 1.',['Required column headers'],'name,amount\nname,amount\nAsha,\n,5',s=>{
 const {settings:[names],headers,rows}=readTable(s,1),indices=columns(headers,names);
 const issues=rows.flatMap((row,i)=>{const missing=indices.filter(j=>!row[j].trim()).map(j=>headers[j]);return missing.length ? [[String(i+1),missing.map(quoteCsv).join(',')]]:[];});
 return writeTable(['Data row','Missing columns'],issues);
});
tableTool('csv-to-markdown-table','CSV to Markdown table','Make a Markdown table for a README or note. Escapes Markdown formatting and shows cell line breaks as spaces. Output is for display, not lossless conversion.',[],'name,notes\nAsha,"Uses A | B"\nDevi,"A note, with commas"',s=>{
 const {headers,rows}=readTable(s);
 const cell=(x:string)=>x.replace(/[\r\n\t]+/g,' ').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]!)).replace(/[\\|`*_\[\]~]/g,c=>'\\'+c);
 const line=(row:string[])=>'| '+row.map(cell).join(' | ')+' |';
 const output=[line(headers),line(headers.map(()=> '---')),...rows.map(line)].join('\n');
 if(output.length>400000)throw Error('The output is too large. Use a smaller table.');
 return output;
},'md');
function unusedHeader(headers:string[],base:string){
 let name=base,suffix=2;while(headers.includes(name))name=base+' '+suffix++;return name;
}
tableTool('csv-add-constant-column','Add a constant CSV column','Append a new column with the same supplied value on each row. Existing headers and cells are not replaced.',['New column header','Fixed value'],'Region\nSouth\nname,amount\nAsha,10',s=>{
 const {settings:[name,value],headers,rows}=readTable(s,2);
 if(!name.trim()||headers.includes(name))throw Error('Enter a distinct, nonempty header.');
 return writeTable([...headers,name],rows.map(row=>[...row,value]));
});
tableTool('csv-fill-down','Fill down CSV values','Fill blank cells from the most recent nonblank value above in one column. Leading blank cells stay blank.',['Column header'],'team\nteam,name\n,Asha\nOps,Devi\n,Ravi',s=>{
 const {settings:[name],headers,rows}=readTable(s,1),i=column(headers,name);let previous:string|undefined;
 return writeTable(headers,rows.map(row=>{if(row[i].trim())previous=row[i];else if(previous!==undefined)row[i]=previous;return row;}));
});
tableTool('csv-merge-two-columns','Combine two CSV columns','Append a new column joining two selected cells with a literal, nonblank separator. The two source columns stay intact.',['First column','Second column','Separator'],'first\nlast\n / \nfirst,last\nAsha,Rao',s=>{
 const {settings:[first,second,separator],headers,rows}=readTable(s,3),a=column(headers,first),b=column(headers,second);
 if(a===b||!separator.trim())throw Error('Choose two different columns and a nonblank separator.');
 return writeTable([...headers,unusedHeader(headers,'Combined')],rows.map(row=>[...row,row[a]+separator+row[b]]));
});
tableTool('csv-column-differences','Compare CSV columns row by row','Report record numbers where two columns differ, with both original values. Exact comparisons preserve case and leading zeroes.',['First column','Second column'],'expected\nactual\nexpected,actual\n01,1\n2,2',s=>{
 const {settings:[first,second],headers,rows}=readTable(s,2),a=column(headers,first),b=column(headers,second);
 if(a===b)throw Error('Choose two different columns.');
 return writeTable(['Data row','First value','Second value'],rows.flatMap((row,i)=>row[a]===row[b]?[]:[[String(i+1),row[a],row[b]]]));
});
tableTool('csv-pivot-count','Build a CSV count pivot table','Count combinations of two columns in a cross-tab. Both sets of group values stay in first-seen order. A blank value is its own group.',['Row group column','Column group column'],'team\nshift\nteam,shift\nOps,Day\nOps,Day\nSales,Night',s=>{
 const {settings:[rowName,colName],headers,rows}=readTable(s,2),a=column(headers,rowName),b=column(headers,colName);
 if(a===b)throw Error('Choose two different columns.');
 const ys=new Set<string>(),grid=new Map<string,Map<string,number>>();
 for(const row of rows){const x=row[a],y=row[b];ys.add(y);let counts=grid.get(x);if(!counts){counts=new Map();grid.set(x,counts);}counts.set(y,(counts.get(y)??0)+1);
  if(ys.size>100||grid.size>200)throw Error('Use at most 100 column groups and 200 row groups.');}
 const groups=[...ys], labels=groups.map(y=>'Count: '+y);
 return writeTable([unusedHeader(labels,headers[a]),...labels],[...grid].map(([x,c])=>[x,...groups.map(y=>String(c.get(y)??0))]));
});
tableTool('csv-split-column-first','Split a CSV column in two','Append left and right columns split at the first occurrence of a literal delimiter. Values without the delimiter stay on the left.',['Source column','Split at'],'code\n/\ncode,id\nAB/C/D,7\nXYZ,8',s=>{
 const {settings:[name,divider],headers,rows}=readTable(s,2),idx=column(headers,name);
 if(!divider.trim())throw Error('Enter a nonblank delimiter.');
 const left=unusedHeader(headers,headers[idx]+' left'),right=unusedHeader([...headers,left],headers[idx]+' right');
 return writeTable([...headers,left,right],rows.map(row=>{const value=row[idx],at=value.indexOf(divider);return at<0?[...row,value,'']:[...row,value.slice(0,at),value.slice(at+divider.length)];}));
});
tableTool('csv-unpivot-columns','Unpivot CSV columns into records','Turn selected wide columns into Identifier, Field, Value records. Keeps empty values and original row and field order.',['Identifier column','Columns to unpivot'],'team\nJan,Feb\nteam,Jan,Feb\nOps,01,\nSales,3,4',s=>{
 const {settings:[name,fields],headers,rows}=readTable(s,2),id=column(headers,name),indices=columns(headers,fields);
 if(indices.includes(id))throw Error('Do not list the identifier among the columns to unpivot.');
 if(rows.length*indices.length>10000)throw Error('The result exceeds 10,000 records. Select fewer columns or rows.');
 return writeTable(['Identifier','Field','Value'],rows.flatMap(row=>indices.map(i=>[row[id],headers[i],row[i]])));
});




// Advanced tabular tasks reuse the same bounded CSV workspace.
tableTool('csv-row-range','Extract CSV row range','Keep an inclusive range of one-based data records and retain the header.',['First data row','Last data row'],'2\n3\nname,score\nA,10\nB,20\nC,30',s=>{
 const {settings:[first,last],headers,rows}=readTable(s,2),a=Number(first),b=Number(last);
 if(!/^\d+$/.test(first.trim())||!/^\d+$/.test(last.trim())||a<1||b<a||b>rows.length)throw Error('Choose an inclusive row range within the data records.');
 return writeTable(headers,rows.slice(a-1,b));
});
tableTool('csv-drop-columns','Remove CSV columns','Drop selected columns, keeping all remaining fields and their original order.',['Columns to remove'],'email\nname,email,team\nAsha,a@example.com,Ops',s=>{
 const {settings:[names],headers,rows}=readTable(s,1),removed=new Set(columns(headers,names));
 const keep=headers.map((_,i)=>i).filter(i=>!removed.has(i));if(!keep.length)throw Error('Keep at least one column.');
 return writeTable(keep.map(i=>headers[i]),rows.map(row=>keep.map(i=>row[i])));
});
tableTool('csv-reverse-rows','Reverse CSV records','Reverse the order of data records without moving the header or changing cell text.',[],'name,score\nA,10\nB,20',s=>{
 const {headers,rows}=readTable(s);return writeTable(headers,rows.reverse());
});
tableTool('csv-filter-numeric-range','Filter CSV numeric range','Keep rows whose selected numeric field is between inclusive minimum and maximum values.',['Numeric column','Minimum','Maximum'],'score\n10\n20\nname,score\nA,5\nB,15\nC,20',s=>{
 const {settings:[name,low,high],headers,rows}=readTable(s,3),i=column(headers,name),a=numericCell(low),b=numericCell(high);
 if(b<a)throw Error('Maximum must be at least the minimum.');
 return writeTable(headers,rows.filter(row=>{const x=numericCell(row[i]);return x>=a&&x<=b;}));
});
tableTool('csv-group-average','CSV group average','Calculate the arithmetic mean of a numeric column for each exact group value. Floating-point results are rounded to 12 significant digits.',['Group column','Numeric column'],'team\namount\nteam,amount\nOps,10\nSales,4\nOps,20',s=>{
 const {settings:[key,value],headers,rows}=readTable(s,2),i=column(headers,key),j=column(headers,value),groups=new Map<string,{sum:number;count:number}>();
 for(const row of rows){const g=groups.get(row[i])??{sum:0,count:0};g.sum+=numericCell(row[j]);g.count++;groups.set(row[i],g);}
 return writeTable([headers[i],unusedHeader([headers[i]],'Average '+headers[j]),unusedHeader([headers[i],'Average '+headers[j]],'Count')],[...groups].map(([key,g])=>[key,fmt(g.sum/g.count),String(g.count)]));
});
tableTool('csv-running-total','CSV running total','Append a cumulative sum of a numeric column in current record order. Floating-point results are rounded to 12 significant digits.',['Numeric column'],'amount\nname,amount\nA,10\nB,-3\nC,5',s=>{
 const {settings:[name],headers,rows}=readTable(s,1),i=column(headers,name);let total=0;
 return writeTable([...headers,unusedHeader(headers,'Running total')],rows.map(row=>{total+=numericCell(row[i]);return [...row,fmt(total)];}));
});
tableTool('csv-sort-numeric','Sort CSV by numeric column','Sort records by a finite numeric field in ascending order, keeping the original cell text.',['Numeric column'],'score\nname,score\nA,10\nB,2\nC,-5',s=>{
 const {settings:[name],headers,rows}=readTable(s,1),i=column(headers,name),ordered=rows.map(row=>({row,value:numericCell(row[i])})).sort((a,b)=>a.value-b.value);
 return writeTable(headers,ordered.map(x=>x.row));
});
tableTool('csv-column-lengths','CSV cell length column','Append the Unicode code-point count of each selected cell, including spaces and line breaks.',['Source column'],'name\nname,score\nతెలుగు,10\nA🌍,20',s=>{
 const {settings:[name],headers,rows}=readTable(s,1),i=column(headers,name);
 return writeTable([...headers,unusedHeader(headers,'Character count')],rows.map(row=>[...row,String(Array.from(row[i]).length)]));
});
tableTool('csv-unique-values','List unique CSV column values','Produce one record per distinct exact cell value in first-seen order, including blank values.',['Source column'],'team\nname,team\nA,Ops\nB,Sales\nC,Ops',s=>{
 const {settings:[name],headers,rows}=readTable(s,1),i=column(headers,name);
 return writeTable([headers[i]],[...new Set(rows.map(row=>row[i]))].map(value=>[value]));
});

// Offline IPv4 arithmetic. No requests to external hosts.
function ipv4Number(input:string){
 const p=input.trim().split('.');if(p.length!==4||!p.every(x=>/^(0|[1-9]\d{0,2})$/.test(x)&&Number(x)<=255))throw Error('Enter a valid dotted-decimal IPv4 address.');
 return p.reduce((a,x)=>a*256+Number(x),0);
}
function ipv4Text(n:number){return [24,16,8,0].map(k=>(n>>>k)&255).join('.');}
function ipv4Prefix(raw:string){const n=Number(raw);if(!/^\d{1,2}$/.test(raw)||n<0||n>32)throw Error('Use an IPv4 prefix length from 0 to 32.');return n;}
function cidrInfo(raw:string){
 const p=raw.trim().split('/');if(p.length!==2)throw Error('Use address/prefix, for example 192.168.1.25/24.');
 const ip=ipv4Number(p[0]),prefix=ipv4Prefix(p[1]),size=2**(32-prefix),network=Math.floor(ip/size)*size,last=network+size-1;
 return {prefix,size,network,last,mask:4294967296-size};
}
dev('ipv4-cidr-info','IPv4 CIDR calculator','Calculate the range, subnet mask and address count from IPv4 CIDR, with a traditional usable-host estimate.','192.168.1.25/24',s=>{
 const r=cidrInfo(s);return pretty({network:ipv4Text(r.network)+'/'+r.prefix,firstAddress:ipv4Text(r.network),lastAddress:ipv4Text(r.last),subnetMask:ipv4Text(r.mask),totalAddresses:r.size,traditionalUsableHosts:r.prefix<=30?r.size-2:r.size,note:r.prefix===31?'Two usable addresses for point-to-point links.':r.prefix===32?'One host address.':'Total addresses include the network and broadcast addresses; assignments depend on configuration.'});
});
dev('ipv4-cidr-membership','IPv4 subnet membership','First line: CIDR prefix. Then enter 1–5,000 IPv4 addresses, one per line, to check membership offline.','192.168.1.0/24\n192.168.1.50',s=>{
 const [prefix,body]=pairInput(s),r=cidrInfo(prefix),addresses=lines(body).map(line=>line.trim()).filter(Boolean);
 if(!addresses.length||addresses.length>5000)throw Error('Enter 1–5,000 addresses.');
 const inside=(address:string)=>{const ip=ipv4Number(address);return ip>=r.network&&ip<=r.last;};
 return addresses.length===1?(inside(addresses[0])?'Address is within the CIDR range':'Address is outside the CIDR range'):pretty(addresses.map(address=>({address,inSubnet:inside(address)})));
});
dev('ipv4-range-count','IPv4 address range count','Enter two IPv4 addresses on separate lines; count the inclusive address range.','192.168.1.10\n192.168.1.20',s=>{
 const [a,b]=pairInput(s),start=ipv4Number(a),end=ipv4Number(b);if(end<start)throw Error('The last address must be at least the first address.');return String(end-start+1);
});
dev('ipv4-prefix-to-mask','IPv4 prefix to subnet mask','Convert an IPv4 prefix length from 0 to 32 into a dotted-decimal subnet mask.','24',s=>ipv4Text(4294967296-2**(32-ipv4Prefix(s.trim()))));
dev('ipv4-mask-to-prefix','IPv4 subnet mask to prefix','Convert a contiguous dotted-decimal subnet mask into its prefix length; reject noncontiguous masks.','255.255.255.0',s=>{
 const bits=ipv4Number(s).toString(2).padStart(32,'0');if(!/^1*0*$/.test(bits))throw Error('Subnet mask bits must be contiguous.');return String(bits.replace(/0/g,'').length);
});
dev('ipv4-range-to-cidr','IPv4 range to CIDR blocks','Cover an inclusive IPv4 range exactly with the smallest aligned CIDR blocks. Enter first and last addresses on separate lines.','192.168.1.10\n192.168.1.20',s=>{
 const [a,b]=pairInput(s);let start=ipv4Number(a);const end=ipv4Number(b),blocks:string[]=[];if(end<start)throw Error('The last address must be at least the first address.');
 while(start<=end){let size=1;while(size<4294967296&&start%(size*2)===0&&start+size*2-1<=end)size*=2;blocks.push(ipv4Text(start)+'/'+(32-Math.log2(size)));start+=size;}return blocks.join('\n');
});
dev('json-structure-report','JSON structure report','Count object, array and primitive nodes, object properties and maximum nesting depth. The root has depth zero.','{"name":"Studio","items":[1,true,null,{"id":2}]}',s=>{
 const root=json(s),stack:[unknown,number][]=[[root,0]];let objects=0,arrays=0,primitives=0,properties=0,maxDepth=0;
 while(stack.length){const [v,depth]=stack.pop()!;maxDepth=Math.max(maxDepth,depth);
 if(Array.isArray(v)){arrays++;for(const x of v)stack.push([x,depth+1]);}else if(v!==null&&typeof v==='object'){objects++;const values=Object.values(v);properties+=values.length;for(const x of values)stack.push([x,depth+1]);}else primitives++;}
 return pretty({objects,arrays,primitives,objectProperties:properties,maximumDepth:maxDepth,note:'Duplicate object keys are interpreted using JSON.parse semantics.'});
});
dev('json-pointer-list','JSON pointer path list','List RFC 6901 JSON Pointers for every parsed node, including the root as an empty string; output is a JSON array of strings.','{"a/b":{"~key":[1,2]}}',s=>{
 const stack:[unknown,string][]=[[json(s),'']],paths:string[]=[];let size=4,scheduled=1;
 while(stack.length){const [v,path]=stack.pop()!;paths.push(path);
 if(v!==null&&typeof v==='object'){const entries=Object.entries(v);for(let i=entries.length-1;i>=0;i--){const [k,x]=entries[i],next=path+'/'+k.replace(/~/g,'~0').replace(/\//g,'~1');size+=JSON.stringify(next).length+1;scheduled++;if(next.length>10000||size>200000||scheduled>10000)throw Error('Too many or too-long JSON paths. Use a smaller document.');stack.push([x,next]);}}}
 return JSON.stringify(paths);
});
dev('json-pointer-type','JSON pointer type inspector','First line: JSON Pointer (empty line means root). Remaining lines: JSON. Report the selected value type, without rewriting the value.','/items/0\n{"items":[42]}',s=>{
 const [pointer,body]=pairInput(s);let v=json(body);
 if(pointer&&(!pointer.startsWith('/')||/~(?![01])/g.test(pointer)))throw Error('Use a valid JSON Pointer starting with / and escape ~ as ~0 and / as ~1.');
 for(const raw of pointer?pointer.slice(1).split('/'):[]){const k=raw.replace(/~1/g,'/').replace(/~0/g,'~');if(v===null||typeof v!=='object'||(Array.isArray(v)&&!/^(0|[1-9]\d*)$/.test(k))||!Object.hasOwn(v,k))throw Error('JSON Pointer does not identify an existing value.');v=(v as Record<string,unknown>)[k];}
 return v===null?'null':Array.isArray(v)?'array':typeof v;
});


// Numerical summaries using strict decimal input and bounded paired datasets.
const statTool=(slug:string,title:string,description:string,sample:string,run:Utility['run'])=>add(slug,title,'Statistics',description,sample,run);
function decimalSeries(input:string){const parts=input.trim().split(/[\s,]+/);if(!input.trim()||parts.length>50000||parts.some(p=>!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?$/i.test(p)))throw Error('Enter up to 50,000 decimal numbers separated by spaces or commas.');const values=parts.map(Number);if(values.some(v=>!Number.isFinite(v)||Math.abs(v)>1e100))throw Error('Use finite values within ±1e100.');return values;}
function percentileValue(sorted:number[],p:number){const index=(sorted.length-1)*p,lo=Math.floor(index);return sorted[lo]+(sorted[Math.min(lo+1,sorted.length-1)]-sorted[lo])*(index-lo);}
function pairedStats(input:string){const rows=lines(input).filter(l=>l.trim());if(rows.length<2||rows.length>10000)throw Error('Enter 2–10,000 paired observations, one x,y pair per line.');const pairs=rows.map(row=>{const v=decimalSeries(row);if(v.length!==2)throw Error('Each line must contain exactly two numbers.');return v;});let mx=0,my=0,xx=0,yy=0,xy=0,k=0;for(const [x,y] of pairs){k++;const dx=x-mx,dy=y-my;mx+=dx/k;my+=dy/k;xx+=dx*(x-mx);yy+=dy*(y-my);xy+=dx*(y-my);}return {count:k,mx,my,xx,yy,xy};}
statTool('percentile-calculator','Percentile calculator','First line: percentile from 0 to 100. Remaining text: numeric dataset. Uses linear interpolation.','90\n10 20 30 40 50',s=>{const [p,body]=pairInput(s),q=decimalSeries(p);if(q.length!==1||q[0]<0||q[0]>100)throw Error('Enter one percentile between 0 and 100.');return fmt(percentileValue(decimalSeries(body).sort((a,b)=>a-b),q[0]/100));});
statTool('five-number-summary','Five-number summary','Report minimum, quartiles, median and maximum using linear-interpolated percentiles.','1 2 3 4 5 6 7 8',s=>{const v=decimalSeries(s).sort((a,b)=>a-b);return pretty({count:v.length,minimum:v[0],q1:Number(fmt(percentileValue(v,.25))),median:Number(fmt(percentileValue(v,.5))),q3:Number(fmt(percentileValue(v,.75))),maximum:v[v.length-1]});});
statTool('median-absolute-deviation','Median absolute deviation','Calculate unscaled median absolute deviation, a robust spread measure.','1 2 2 3 100',s=>{const v=decimalSeries(s).sort((a,b)=>a-b),m=percentileValue(v,.5),d=v.map(x=>Math.abs(x-m)).sort((a,b)=>a-b);return fmt(percentileValue(d,.5));});
statTool('pearson-correlation','Pearson correlation calculator','Enter one numeric x,y pair per line. Calculate linear Pearson correlation for nonconstant variables.','1,2\n2,4\n3,6\n4,8',s=>{const {xx,yy,xy,count}=pairedStats(s);if(xx<=0||yy<=0)throw Error('Both variables must have nonzero variation.');return pretty({count,correlation:Number(fmt(Math.max(-1,Math.min(1,xy/Math.sqrt(xx)/Math.sqrt(yy)))))});});
statTool('sample-covariance','Sample covariance calculator','Enter paired x,y observations, one pair per line. Calculate covariance with denominator n−1.','1,2\n2,4\n3,6',s=>{const {xy,count}=pairedStats(s);return fmt(xy/(count-1));});
statTool('linear-regression-fit','Simple linear regression','Fit y = intercept + slope × x to paired observations by ordinary least squares.','1,3\n2,5\n3,7\n4,9',s=>{const {xx,yy,xy,mx,my,count}=pairedStats(s);if(xx<=0)throw Error('x values must have nonzero variation.');const slope=xy/xx,intercept=my-slope*mx,r=yy>0?Math.max(-1,Math.min(1,xy/Math.sqrt(xx)/Math.sqrt(yy))):null;return pretty({count,slope:Number(fmt(slope)),intercept:Number(fmt(intercept)),rSquared:r===null?null:Number(fmt(r*r)),note:r===null?'R² is undefined for constant y.':'A linear fit describes association, not causation.'});});
statTool('weighted-mean','Weighted mean calculator','Enter value,weight pairs on separate lines with nonnegative weights and positive total weight.','70,2\n90,3',s=>{const rows=lines(s).filter(l=>l.trim());if(!rows.length||rows.length>10000)throw Error('Enter 1–10,000 value,weight pairs.');let sum=0,total=0;for(const row of rows){const pair=decimalSeries(row);if(pair.length!==2||pair[1]<0)throw Error('Each line needs one value and a nonnegative weight.');sum+=pair[0]*pair[1];total+=pair[1];}if(total<=0)throw Error('Total weight must be positive.');return fmt(sum/total);});
statTool('tukey-outlier-checker','Tukey outlier checker','Flag values beyond 1.5 times the interquartile range using linear-interpolated quartiles.','1 2 3 4 5 6 100',s=>{const v=decimalSeries(s).sort((a,b)=>a-b);if(v.length<4)throw Error('Enter at least four observations.');const q1=percentileValue(v,.25),q3=percentileValue(v,.75),iqr=q3-q1,lower=q1-1.5*iqr,upper=q3+1.5*iqr,outliers=v.filter(x=>x<lower||x>upper);return pretty({q1:Number(fmt(q1)),q3:Number(fmt(q3)),lowerFence:Number(fmt(lower)),upperFence:Number(fmt(upper)),outlierCount:outliers.length,outliers,note:'Flagged points are not automatically errors; review context.'});});

// Design utilities: explicit sRGB arithmetic and bounded CSS values.
function designNumber(s:string,min:number,max:number){if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s)||!Number.isFinite(Number(s))||Number(s)<min||Number(s)>max)throw Error('Enter a number between '+min+' and '+max+'.');return Number(s);}
function designParts(s:string,count:number){const p=s.trim().split(/\s+/);if(p.length!==count)throw Error('Enter exactly '+count+' values separated by spaces.');return p;}
function hslChannels(h:number,s:number,l:number){const a=s*Math.min(l,1-l);return [0,8,4].map(n=>{const k=(n+h/30)%12;return 255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)));});}
color('hsl-to-hex','HSL to HEX','Enter hue in degrees, saturation percent and lightness percent; convert HSL to six-digit sRGB HEX.','240 100 50',s=>{const [h,a,l]=designParts(s,3);return hexString(hslChannels(designNumber(h,0,360)%360,designNumber(a,0,100)/100,designNumber(l,0,100)/100));});
color('hex-to-cmyk','HEX to CMYK estimate','Convert a HEX color to a mathematical CMYK percentage estimate without an ICC print profile.','#ff6600',s=>{const [r,g,b]=hexRgb(s).map(x=>x/255),k=1-Math.max(r,g,b);const values=k===1?[0,0,0,100]:[(1-r-k)/(1-k)*100,(1-g-k)/(1-k)*100,(1-b-k)/(1-k)*100,k*100];return 'CMYK('+values.map(x=>Number(x.toFixed(3))+'%').join(', ')+')';});
color('cmyk-to-hex','CMYK to HEX estimate','Enter four CMYK percentages and estimate sRGB HEX with a simple mathematical model, not color-managed print conversion.','0 60 100 0',s=>{const [c,m,y,k]=designParts(s,4).map(x=>designNumber(x,0,100)/100);return hexString([c,m,y].map(v=>255*(1-v)*(1-k)));});
color('color-tint-palette','HEX tint palette','Generate five progressively lighter sRGB colors by mixing a base HEX with 10–90% white.','#3264c8',s=>{const a=hexRgb(s);return [10,30,50,70,90].map(p=>hexString(a.map(v=>v+(255-v)*p/100))).join('\n');});
color('color-shade-palette','HEX shade palette','Generate five progressively darker sRGB colors by mixing a base HEX with 10–90% black.','#3264c8',s=>{const a=hexRgb(s);return [10,30,50,70,90].map(p=>hexString(a.map(v=>v*(100-p)/100))).join('\n');});
color('color-alpha-composite','Alpha color composite','Enter foreground HEX, background HEX and opacity from zero to one; compute the opaque composite in sRGB.','#ff0000 #0000ff 0.5',s=>{const [f,b,a]=designParts(s,3),p=designNumber(a,0,1),fg=hexRgb(f),bg=hexRgb(b);return hexString(fg.map((x,i)=>x*p+bg[i]*(1-p)));});
color('color-readable-text','Black or white text contrast','Compare black and white text contrast on a solid HEX background, reporting the better of the two.','#3264c8',s=>{const lum=hexRgb(s).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0),black=(lum+.05)/.05,white=1.05/(lum+.05);return pretty({recommendedText:black>=white?'#000000':'#ffffff',blackContrast:Number(black.toFixed(3)),whiteContrast:Number(white.toFixed(3))});});
color('css-radial-gradient','CSS radial gradient generator','Enter center X and Y percentages followed by two HEX colors to create a circular CSS gradient.','50 50 #ffffff #3264c8',s=>{const [x,y,a,b]=designParts(s,4);return 'radial-gradient(circle at '+designNumber(x,0,100)+'% '+designNumber(y,0,100)+'%, '+hexString(hexRgb(a))+', '+hexString(hexRgb(b))+')';});
color('css-border-radius','CSS corner radius generator','Enter four nonnegative corner radii in pixels in top-left, top-right, bottom-right, bottom-left order.','12 24 12 24',s=>'border-radius: '+designParts(s,4).map(x=>designNumber(x,0,10000)+'px').join(' ')+';');
color('css-clamp-font','Fluid CSS font size generator','Enter minimum font px, maximum font px, minimum viewport px and maximum viewport px to generate a linear clamp expression.','16 24 320 1280',s=>{const [a,b,x,y]=designParts(s,4).map(t=>designNumber(t,1,10000));if(b<a||y<=x)throw Error('Maximum font size must not be smaller; maximum viewport must exceed minimum.');const m=(b-a)/(y-x),base=a-m*x;return 'font-size: clamp('+fmt(a)+'px, calc('+fmt(m*100)+'vw '+(base<0?'- ':'+ ')+fmt(Math.abs(base))+'px), '+fmt(b)+'px);';});
color('css-transition','CSS transition generator','Enter a CSS property name, duration in milliseconds and delay in milliseconds. Generates an ease transition declaration.','opacity 200 0',s=>{const [p,d,t]=designParts(s,3);if(!/^(?:--[a-zA-Z_][a-zA-Z0-9_-]*|[a-zA-Z][a-zA-Z0-9-]*)$/.test(p)||['none','initial','inherit','unset','revert','revert-layer'].includes(p.toLowerCase()))throw Error('Enter a CSS property name, such as opacity.');return 'transition: '+p+' '+designNumber(d,0,60000)+'ms ease '+designNumber(t,0,60000)+'ms;';});
color('css-outline','CSS outline generator','Enter outline width in pixels, offset in pixels and HEX color for a solid focus outline.','2 3 #3264c8',s=>{const [w,o,c]=designParts(s,3);return 'outline: '+designNumber(w,0,100)+'px solid '+hexString(hexRgb(c))+';\noutline-offset: '+designNumber(o,-100,100)+'px;';});

// Calendar calculations use UTC calendar fields, never the local timezone.
const calendar=(slug:string,title:string,description:string,sample:string,run:Utility['run'])=>add(slug,title,'Dates & time',description,sample,run);
function calendarDate(raw:string){const d=dateOnly(raw);if(d.getUTCFullYear()<1||d.getUTCFullYear()>9999)throw Error('Use a year from 0001 to 9999.');return d;}
function calendarISO(d:Date){if(!Number.isFinite(+d)||d.getUTCFullYear()<1||d.getUTCFullYear()>9999)throw Error('Result is outside years 0001–9999.');return d.toISOString().slice(0,10);}
function monthEdge(year:number,month:number,day:number){const d=new Date(0);d.setUTCFullYear(year,month,day);d.setUTCHours(0,0,0,0);return d;}
function daysInCalendarMonth(year:number,month:number){return monthEdge(year,month+1,0).getUTCDate();}
function calendarMonthInput(s:string){const m=/^(\d{4})-(0[1-9]|1[0-2])$/.exec(s.trim());if(!m||Number(m[1])<1)throw Error('Enter a valid YYYY-MM month.');return [Number(m[1]),Number(m[2])-1];}
calendar('days-in-month','Days in a month','Enter YYYY-MM to find the number of calendar days, including Gregorian leap years.','2028-02',s=>{const [y,m]=calendarMonthInput(s);return String(daysInCalendarMonth(y,m));});
calendar('month-boundaries','First and last day of month','Enter YYYY-MM to report the first and final calendar dates of the selected month.','2026-02',s=>{const [y,m]=calendarMonthInput(s);return pretty({first:calendarISO(monthEdge(y,m,1)),last:calendarISO(monthEdge(y,m,daysInCalendarMonth(y,m)))});});
calendar('quarter-boundaries','Calendar quarter boundaries','Enter a date to report its calendar quarter, start and end dates. Fiscal-year offsets are not used.','2026-12-08',s=>{const d=calendarDate(s.trim()),y=d.getUTCFullYear(),q=Math.floor(d.getUTCMonth()/3),m=q*3;return pretty({quarter:q+1,first:calendarISO(monthEdge(y,m,1)),last:calendarISO(monthEdge(y,m+2,daysInCalendarMonth(y,m+2)))});});
calendar('day-of-year','Day of the year','Calculate the one-based ordinal day number within a Gregorian calendar year.','2028-03-01',s=>{const d=calendarDate(s.trim());return String((+d-+monthEdge(d.getUTCFullYear(),0,1))/86400000+1);});
calendar('iso-week-number','ISO week number','Calculate the ISO 8601 week and week-year for a calendar date, using Monday-start weeks.','2027-01-01',s=>{const d=calendarDate(s.trim());d.setUTCDate(d.getUTCDate()+4-(d.getUTCDay()||7));const y=d.getUTCFullYear(),first=monthEdge(y,0,1),week=Math.ceil(((+d-+first)/86400000+1)/7);return String(y).padStart(4,'0')+'-W'+String(week).padStart(2,'0');});
calendar('add-calendar-months','Add calendar months','Enter a date and signed whole months; clamp the day to the last valid day of the destination month.','2028-01-31 1',s=>{const [date,raw]=designParts(s,2),d=calendarDate(date),n=designNumber(raw,-120000,120000);if(!Number.isInteger(n))throw Error('Enter whole months.');const offset=d.getUTCFullYear()*12+d.getUTCMonth()+n,y=Math.floor(offset/12),m=offset-y*12;if(y<1||y>9999)throw Error('Result is outside years 0001–9999.');return calendarISO(monthEdge(y,m,Math.min(d.getUTCDate(),daysInCalendarMonth(y,m))));});
calendar('completed-calendar-years','Completed calendar years','Enter birth/start date and reference date to count completed years and elapsed days. A February 29 anniversary is March 1 in a nonleap year.','2000-02-29 2026-12-08',s=>{const [a,b]=designParts(s,2),start=calendarDate(a),end=calendarDate(b);if(end<start)throw Error('Reference date cannot precede start date.');let years=end.getUTCFullYear()-start.getUTCFullYear();if(end.getUTCMonth()<start.getUTCMonth()||end.getUTCMonth()===start.getUTCMonth()&&end.getUTCDate()<start.getUTCDate())years--;return pretty({completedYears:years,elapsedDays:(+end-+start)/86400000});});
calendar('week-boundaries-monday','Monday–Sunday week boundaries','Find the Monday and Sunday of the calendar week containing an entered date.','2026-12-08',s=>{const d=calendarDate(s.trim()),first=new Date(+d-((d.getUTCDay()+6)%7)*86400000),last=new Date(+first+6*86400000);return pretty({monday:calendarISO(first),sunday:calendarISO(last)});});
calendar('unix-milliseconds-to-iso','Unix milliseconds to ISO','Convert a signed integer Unix millisecond timestamp to a UTC ISO 8601 date-time.','1767225600000',s=>{const raw=s.trim(),v=Number(raw);if(!/^[+-]?\d+$/.test(raw)||!Number.isSafeInteger(v)||Math.abs(v)>8640000000000000)throw Error('Enter a supported integer millisecond timestamp.');return new Date(v).toISOString();});
calendar('time-of-day-difference','Time of day difference','Enter two 24-hour HH:MM times; find elapsed minutes, treating an earlier end as the next day. Equal times mean zero.','22:30 06:15',s=>{const [a,b]=designParts(s,2);const minutes=(v:string)=>{const m=/^([01]\d|2[0-3]):([0-5]\d)$/.exec(v);if(!m)throw Error('Use 24-hour HH:MM times.');return Number(m[1])*60+Number(m[2]);};const n=(minutes(b)-minutes(a)+1440)%1440;return pretty({minutes:n,hours:Math.floor(n/60),remainingMinutes:n%60});});
calendar('add-clock-minutes','Add minutes to clock time','Enter HH:MM and signed whole minutes; return the new time and signed day offset.','23:45 45',s=>{const [clock,raw]=designParts(s,2),m=/^([01]\d|2[0-3]):([0-5]\d)$/.exec(clock),n=designNumber(raw,-100000000,100000000);if(!m||!Number.isInteger(n))throw Error('Use HH:MM and whole minutes.');const t=Number(m[1])*60+Number(m[2])+n,days=Math.floor(t/1440),within=t-days*1440;return pretty({time:String(Math.floor(within/60)).padStart(2,'0')+':'+String(within%60).padStart(2,'0'),dayOffset:days});});
calendar('seconds-to-timecode','Seconds to media timecode','Enter nonnegative seconds to generate a decimal HH:MM:SS.mmm timestamp rounded to the nearest millisecond.','3661.125',s=>{const ms=Math.round(designNumber(s.trim(),0,359999999.999)*1000),p=(n:number,d=2)=>String(n).padStart(d,'0');return p(Math.floor(ms/3600000))+':'+p(Math.floor(ms/60000)%60)+':'+p(Math.floor(ms/1000)%60)+'.'+p(ms%1000,3);});

// Bounded descriptive statistics and paired-data analysis. These are not inferential claims.
function strictData(s:string){
 const tokens=s.trim().split(/[\s,]+/);
 if(!s.trim()||tokens.length>50000||tokens.some(t=>!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?$/i.test(t)))throw Error('Enter up to 50,000 decimal numbers, separated by spaces or commas.');
 const values=tokens.map(Number);if(values.some(n=>!Number.isFinite(n)||Math.abs(n)>1e100))throw Error('Use finite numbers with absolute value at most 1e100.');
 return values;
}
function stableAverage(x:number[]){const origin=x[0];return origin+x.reduce((a,b)=>a+(b-origin)/x.length,0);}
function pairedSeries(s:string,min=2){
 const rows=lines(s).filter(r=>r.trim());if(rows.length!==2)throw Error('Enter two series on separate lines.');
 const x=strictData(rows[0]),y=strictData(rows[1]);if(x.length!==y.length||x.length<min)throw Error('Use equal-length series with at least '+min+' values each.');
 return {x,y};
}
function statsExtra(slug:string,title:string,desc:string,sample:string,run:(s:string)=>string){add(slug,title,'Statistics',desc,sample,run,'Numbers as described');}
statsExtra('mean-absolute-deviation','Mean absolute deviation','Calculate the arithmetic mean of absolute deviations from the arithmetic mean.','1 2 3 4 5',s=>{const x=strictData(s),m=stableAverage(x);return fmt(stableAverage(x.map(n=>Math.abs(n-m))));});
statsExtra('population-z-scores','Population z-score calculator','Standardize each value using the data mean and population standard deviation. Constant data cannot be standardized.','1 2 3',s=>{const x=strictData(s),m=stableAverage(x),sd=Math.sqrt(stableAverage(x.map(n=>(n-m)**2)));if(!sd)throw Error('Standard deviation must be positive.');return x.map(n=>fmt((n-m)/sd)).join('\n');});
statsExtra('min-max-normalization','Min-max normalization','Rescale data to the range 0 to 1, preserving order. Requires nonconstant data.','10 20 30',s=>{const x=strictData(s),lo=x.reduce((a,b)=>Math.min(a,b)),hi=x.reduce((a,b)=>Math.max(a,b));if(lo===hi)throw Error('Use at least two distinct values.');return x.map(n=>fmt((n-lo)/(hi-lo))).join('\n');});
statsExtra('mean-absolute-error','Mean absolute error','First line: actual values. Second line: predicted values. Calculate mean absolute prediction error.','10 20 30\n12 18 30',s=>{const {x,y}=pairedSeries(s,1);return fmt(stableAverage(x.map((n,i)=>Math.abs(n-y[i]))));});
statsExtra('root-mean-square-error','Root mean square error','Compare actual and predicted series on separate lines. Compute the square root of the mean squared error.','1 2 3\n2 2 2',s=>{const {x,y}=pairedSeries(s,1);return fmt(Math.sqrt(stableAverage(x.map((n,i)=>(n-y[i])**2))));});
statsExtra('moving-average','Simple moving average','First line: integer window size. Second line: ordered data. Returns complete trailing windows only.','3\n1 2 3 4 5',s=>{const rows=lines(s).filter(r=>r.trim());if(rows.length!==2)throw Error('Enter window size and data on separate lines.');const w=strictData(rows[0]),x=strictData(rows[1]);if(w.length!==1||!Number.isInteger(w[0])||w[0]<1||w[0]>x.length)throw Error('Window size must be an integer within the data length.');const k=w[0];let sum=0;const out:string[]=[];for(let i=0;i<x.length;i++){if(i>=k)sum-=x[i-k]/k;sum+=x[i]/k;if(i>=k-1)out.push(fmt(sum));}return out.join('\n');});
// Independent geometry and practical calculations; all dimensions use consistent units.
calc('frustum-volume','Conical frustum volume','Enter two nonnegative radii and perpendicular height; at least one radius must be positive.','5 3 6',3,([r,s,h])=>{nonnegative(r);nonnegative(s);positive(r+s);return Math.PI*positive(h)*(r*r+r*s+s*s)/3;});
calc('torus-volume','Ring torus volume','Enter major radius and tube radius. The major radius must exceed the tube radius.','5 2',2,([r,t])=>{positive(t);if(r<=t)throw Error('Major radius must exceed tube radius.');return 2*Math.PI**2*r*t*t;});
calc('spherical-cap-volume','Spherical cap volume','Enter sphere radius and cap height from zero through twice the radius.','5 2',2,([r,h])=>{positive(r);nonnegative(h);if(h>2*r)throw Error('Cap height cannot exceed the sphere diameter.');return Math.PI*h*h*(r-h/3);});
calc('gear-ratio','Gear ratio calculator','Enter tooth counts for the driving and driven gears. Returns driven teeth divided by driving teeth.','20 60',2,([a,b])=>{if(!Number.isSafeInteger(a)||!Number.isSafeInteger(b))throw Error('Enter positive whole tooth counts.');return positive(b)/positive(a);});


// Advanced text, offline developer tools, and calendar operations.
function graphemes(s:string){return Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(s),x=>x.segment);}
text('grapheme-counter','Grapheme cluster counter','Count user-perceived characters, including combined emoji and accents.',s=>String(graphemes(s).length),'A👩‍💻Cafe\u0301');
text('text-palindrome','Palindrome checker','Check whether a case-insensitive Unicode letter and number sequence reads the same in reverse; punctuation is ignored.',s=>{const a=graphemes(s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu,''));if(!a.length)throw Error('Enter at least one letter or number.');return a.join('')===a.slice().reverse().join('')?'Palindrome':'Not a palindrome';},'Never odd or even');
text('line-length-report','Line length report','Report each line’s Unicode code-point length, including spaces.',s=>lines(s).map((l,i)=>(i+1)+'\t'+Array.from(l).length).join('\n'),'Hello\nతెలుగు\n🌍');
text('longest-lines','Longest lines','Return every line tied for the maximum Unicode code-point length, retaining original order.',s=>{const a=lines(s),n=a.reduce((m,l)=>Math.max(m,Array.from(l).length),0);return a.filter(l=>Array.from(l).length===n).join('\n');},'short\nlongest line\nmedium');
text('extract-quoted-text','Extract double-quoted text','Extract double-quoted substrings, recognizing escaped quotes and backslashes without evaluating them.',s=>{const a=[...s.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map(m=>m[1]);return a.length?a.join('\n'):'No complete double-quoted strings found.';},'Say "hello" and "world".');
text('visible-whitespace','Show invisible whitespace','Display spaces, tabs and line endings using visible markers. This is a diagnostic view, not a reversible encoding.',s=>s.replace(/\r\n|\r|\n|\t| /g,c=>({'\r\n':'␍␊\n','\r':'␍\n','\n':'␊\n','\t':'⇥',' ':'·'}[c]!)),'one two\tthree\nnext');
text('remove-line-numbers','Remove line-number prefixes','Remove leading decimal line numbers followed by a period or closing parenthesis and whitespace.',s=>lines(s).map(l=>l.replace(/^\s*\d+[.)][ \t]+/,'')).join('\n'),'1. Apple\n2) Banana\nKeep this');
text('line-chunking','Split text into line batches','First line: number of lines per batch (1–10000). Remaining lines: content. Insert a blank separator between batches.',s=>{const a=lines(s),raw=a.shift()??'',n=Number(raw);if(!/^\d+$/.test(raw.trim())||n<1||n>10000||!a.length)throw Error('Enter a valid batch size followed by content.');const chunks:string[]=[];for(let i=0;i<a.length;i+=n)chunks.push(a.slice(i,i+n).join('\n'));return chunks.join('\n\n');},'2\nA\nB\nC\nD\nE');
text('numbered-list-to-bullets','Numbered list to bullets','Replace decimal list markers with bullets without changing the indentation or list body.',s=>lines(s).map(l=>l.replace(/^([ \t]*)\d+[.)]([ \t]+)/,'$1- ')).join('\n'),'1. First\n  2) Second');
text('text-utf8-byte-budget','UTF-8 byte budget checker','First line: maximum UTF-8 bytes. Remaining lines: text. Report bytes used and remaining or exceeded.',s=>{const [limit,body]=pairInput(s),n=Number(limit);if(!/^\d+$/.test(limit.trim())||!Number.isSafeInteger(n)||n<0)throw Error('Use a nonnegative whole byte limit.');const used=enc.encode(body).length;return pretty({limit:n,used,remaining:Math.max(0,n-used),overBy:Math.max(0,used-n),fits:used<=n});},'20\nHello 🌍');
dev('ascii-table','ASCII character table','Enter inclusive decimal ASCII start and end codes from 0 to 127. Outputs decimal, hex and character/control labels.','65 70',s=>{const [a,b]=nums(s,2);if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b>127||b<a)throw Error('Choose ASCII codes from 0 to 127.');const controls=['NUL','SOH','STX','ETX','EOT','ENQ','ACK','BEL','BS','HT','LF','VT','FF','CR','SO','SI','DLE','DC1','DC2','DC3','DC4','NAK','SYN','ETB','CAN','EM','SUB','ESC','FS','GS','RS','US'];return Array.from({length:b-a+1},(_,i)=>{const n=i+a;return n+'\t'+n.toString(16).padStart(2,'0')+'\t'+(n<32?controls[n]:n===32?'SPACE':n===127?'DEL':String.fromCharCode(n));}).join('\n');});
dev('unicode-escape-encoder','JavaScript Unicode escape encoder','Encode every UTF-16 code unit as a JavaScript \\uXXXX escape, including surrogate pairs.','A🌍',s=>{let out='';for(let i=0;i<s.length;i++)out+='\\u'+s.charCodeAt(i).toString(16).padStart(4,'0');return out;});
dev('unicode-escape-decoder','JavaScript Unicode escape decoder','Decode a string containing only consecutive \\uXXXX escapes. Rejects malformed escapes.','\\u0041\\ud83c\\udf0d',s=>{const raw=s.trim();if(!/^(?:\\u[0-9a-fA-F]{4})+$/.test(raw))throw Error('Enter consecutive \u005cuXXXX escapes.');return raw.replace(/\\u([0-9a-f]{4})/gi,(_,h:string)=>String.fromCharCode(parseInt(h,16)));});
dev('hex-byte-validator','Hex byte string validator','Check whether input contains complete hexadecimal byte pairs, optionally separated by whitespace.','de ad be ef',s=>{const a=s.trim().split(/\s+/);return a.every(x=>/^(?:[0-9a-fA-F]{2})+$/.test(x))?'Valid hexadecimal bytes':'Invalid hexadecimal byte string';});
dev('hex-byte-xor','XOR two hex byte strings','Enter two equal-length hexadecimal byte strings on separate lines. Return their bytewise XOR.','ff 00\n0f 55',s=>{const [a,b]=pairInput(s),x=a.replace(/\s/g,''),y=b.replace(/\s/g,'');if(!/^(?:[0-9a-f]{2})+$/i.test(x)||!/^(?:[0-9a-f]{2})+$/i.test(y)||x.length!==y.length)throw Error('Enter equal-length hexadecimal byte strings.');let out='';for(let i=0;i<x.length;i+=2)out+=(parseInt(x.slice(i,i+2),16)^parseInt(y.slice(i,i+2),16)).toString(16).padStart(2,'0');return out;});
dev('json-top-level-shape','JSON top-level shape','Report the root JSON type and top-level item or property count without rewriting the content.','{"a":1,"b":2}',s=>{const v=json(s),type=v===null?'null':Array.isArray(v)?'array':typeof v;return pretty({type,count:Array.isArray(v)?v.length:v!==null&&typeof v==='object'?Object.keys(v).length:null});});
dev('json-array-type-count','JSON array type frequencies','Count top-level array elements by JSON type; nested objects and arrays count as one item.','[1,"a",true,null,[],{}]',s=>{const v=json(s);if(!Array.isArray(v))throw Error('Enter a JSON array.');const counts={number:0,string:0,boolean:0,null:0,array:0,object:0};for(const x of v){const type=x===null?'null':Array.isArray(x)?'array':typeof x as 'number'|'string'|'boolean'|'object';counts[type]++;}return pretty(counts);});
dev('url-origin-list','Extract URL origins','Enter one HTTP(S) URL per line. Return distinct normalized origins in first-seen order.','https://example.com/a\nhttps://example.com/b\nhttp://example.org',s=>{const origins=new Set<string>();for(const l of lines(s).filter(x=>x.trim())){const u=new URL(l.trim());if(!['http:','https:'].includes(u.protocol))throw Error('Use HTTP or HTTPS URLs only.');origins.add(u.origin);}if(!origins.size)throw Error('Enter at least one URL.');return [...origins].join('\n');});
dev('url-path-segments','URL path segment inspector','List encoded path segments of an HTTP(S) URL, preserving empty segments and percent escapes.','https://example.com/a//b%20c/',s=>{const u=new URL(s.trim());if(!['http:','https:'].includes(u.protocol))throw Error('Use an HTTP or HTTPS URL.');return pretty(u.pathname.slice(1).split('/'));});
dev('http-header-parser','HTTP header line parser','Parse header fields from a plain text block, retaining repeated names and their original values. No requests are sent.','Content-Type: application/json\nX-Tag: one\nX-Tag: two',s=>{const result:{name:string;value:string}[]=[];for(const l of lines(s).filter(x=>x.trim())){const m=/^([!#$%&'*+.^_\x60|~0-9A-Za-z-]+):[ \t]*(.*)$/.exec(l);if(!m||/[\x00-\x08\x0a-\x1f\x7f]/.test(m[2]))throw Error('Use valid header name: value lines.');result.push({name:m[1],value:m[2].trim()});}if(!result.length)throw Error('Enter at least one header.');return pretty(result);});
function calendarTool(slug:string,title:string,description:string,sample:string,run:(s:string)=>string){add(slug,title,'Dates & time',description,sample,run,'Date input as described');}
const calendarStamp=(d:Date)=>{const y=d.getUTCFullYear();if(y<1||y>9999)throw Error('Result date is outside 0001–9999.');return d.toISOString().slice(0,10);};
function calendarShift(d:Date,months:number){if(!Number.isSafeInteger(months)||Math.abs(months)>120000)throw Error('Use a whole month offset within 120,000 months.');const next=new Date(+d),day=d.getUTCDate();next.setUTCDate(1);next.setUTCMonth(next.getUTCMonth()+months);const last=new Date(+next);last.setUTCMonth(last.getUTCMonth()+1,0);next.setUTCDate(Math.min(day,last.getUTCDate()));return next;}
calendarTool('add-calendar-years','Add calendar years','Enter a date and signed whole year offset. Clamp leap-day dates to February 28 when necessary.','2024-02-29 1',s=>{const p=s.trim().split(/\s+/);if(p.length!==2||!/^[-+]?\d+$/.test(p[1]))throw Error('Enter YYYY-MM-DD and a whole year offset.');return calendarStamp(calendarShift(calendarDate(p[0]),Number(p[1])*12));});
calendarTool('days-remaining-in-year','Days remaining in year','Count calendar days after the given date through December 31, excluding the input day.','2026-12-08',s=>{const d=calendarDate(s.trim()),end=new Date(+d);end.setUTCMonth(11,31);return String((+end-+d)/86400000);});
calendarTool('date-interval-breakdown','Calendar interval breakdown','Enter start and end dates in ascending order. Count complete calendar months using clamped month arithmetic, then remaining days.','2024-01-31 2024-03-02',s=>{const p=s.trim().split(/\s+/);if(p.length!==2)throw Error('Enter two dates.');const a=calendarDate(p[0]),b=calendarDate(p[1]);if(+b<+a)throw Error('End must not precede start.');let m=(b.getUTCFullYear()-a.getUTCFullYear())*12+b.getUTCMonth()-a.getUTCMonth();if(+calendarShift(a,m)>+b)m--;return pretty({completeMonths:m,remainingDays:(+b-+calendarShift(a,m))/86400000,totalDays:(+b-+a)/86400000});});
calendarTool('date-to-ordinal','Date to ordinal date','Convert YYYY-MM-DD to an ISO-style YYYY-DDD ordinal date.','2024-03-01',s=>{const d=calendarDate(s.trim()),first=new Date(+d);first.setUTCMonth(0,1);return s.trim().slice(0,4)+'-'+String((+d-+first)/86400000+1).padStart(3,'0');});
calendarTool('ordinal-to-date','Ordinal date to calendar date','Convert YYYY-DDD to a Gregorian date, validating leap years and ordinal bounds.','2024-061',s=>{const m=/^(\d{4})-(\d{3})$/.exec(s.trim());if(!m)throw Error('Use YYYY-DDD.');const first=calendarDate(m[1]+'-01-01'),n=Number(m[2]),d=new Date(+first+(n-1)*86400000);if(n<1||d.getUTCFullYear()!==first.getUTCFullYear())throw Error('Ordinal day is outside the year.');return calendarStamp(d);});

// Offline network calculations and privacy helpers: no probing, requests or secret storage.
const netTool=(slug:string,title:string,description:string,sample:string,run:Utility['run'])=>add(slug,title,'Network',description,sample,run);
const privacyTool=(slug:string,title:string,description:string,sample:string,run:Utility['run'])=>add(slug,title,'Privacy & security',description,sample,run);
function ipv6Words(raw:string){const s=raw.trim();if(!s.includes(':')||!/^[0-9a-f:.]+$/i.test(s))throw Error('Enter an IPv6 address without a zone identifier or brackets.');let host:string;try{host=new URL('http://['+s+']/').hostname.slice(1,-1);}catch{throw Error('Invalid IPv6 address.');}const parts=host.split('::');const left=parts[0]?parts[0].split(':'):[],right=parts[1]?parts[1].split(':'):[];return parts.length===2?[...left,...Array<string>(8-left.length-right.length).fill('0'),...right]:left;}
netTool('ipv6-expand','Expand IPv6 address','Expand IPv6 into eight lowercase four-digit hexadecimal groups.','2001:db8::1',s=>ipv6Words(s).map(w=>w.padStart(4,'0')).join(':'));
netTool('ipv6-compress','Compress IPv6 address','Canonicalize IPv6 using lowercase groups and the longest zero run.','2001:0db8:0000:0000:0000:0000:0000:0001',s=>{const p=ipv6Words(s);return new URL('http://['+p.join(':')+']/').hostname.slice(1,-1);});
netTool('mac-address-normalizer','MAC address normalizer','Normalize a six-byte MAC address to lowercase colon-separated notation.','AABB.CCDD.EEFF',s=>{const v=s.trim();if(!/^(?:[0-9a-f]{12}|(?:[0-9a-f]{2}:){5}[0-9a-f]{2}|(?:[0-9a-f]{2}-){5}[0-9a-f]{2}|(?:[0-9a-f]{4}\.){2}[0-9a-f]{4})$/i.test(v))throw Error('Enter a 48-bit MAC address.');return v.replace(/[:.-]/g,'').toLowerCase().match(/../g)!.join(':');});
const hexBytes=(b:ArrayBuffer)=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
privacyTool('sha256-compare','SHA-256 digest comparison','First line: expected 64-digit hexadecimal SHA-256. Remaining text: exact UTF-8 content to check.','2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824\nhello',async s=>{const [expected,body]=pairInput(s);if(!/^[0-9a-f]{64}$/i.test(expected.trim()))throw Error('Enter a 64-character hexadecimal SHA-256 digest.');const actual=hexBytes(await crypto.subtle.digest('SHA-256',enc.encode(body)));return pretty({matches:actual===expected.trim().toLowerCase(),actual,expected:expected.trim().toLowerCase()});});
privacyTool('hmac-sha256','HMAC-SHA256 generator','First line: nonempty UTF-8 key. Remaining text: message. Calculate a hexadecimal HMAC, not a password hash.','key\nThe quick brown fox jumps over the lazy dog',async s=>{const [secret,message]=pairInput(s);if(!secret||secret.length>4096)throw Error('Use a nonempty key of at most 4096 characters.');const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return hexBytes(await crypto.subtle.sign('HMAC',key,enc.encode(message)));});
privacyTool('secure-token-generator','Secure random token generator','Generate 16–64 random bytes as unpadded URL-safe Base64 using Web Crypto.','32',s=>{const n=Number(s.trim());if(!/^\d+$/.test(s.trim())||!Number.isInteger(n)||n<16||n>64)throw Error('Enter a whole byte count from 16 to 64.');return btoa(Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>String.fromCharCode(x)).join('')).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');});
privacyTool('literal-text-redactor','Literal text redactor','First line: exact sensitive text to replace. Remaining lines: content. Replace every literal occurrence with [REDACTED]; review manually.','example@example.com\nContact example@example.com for details.',s=>{const [needle,body]=pairInput(s);if(!needle)throw Error('Enter nonempty text to redact.');let hits=0,i=0;while((i=body.indexOf(needle,i))>=0){hits++;i+=needle.length;}if(body.length+hits*(10-needle.length)>1000000)throw Error('Result exceeds one million characters.');return body.split(needle).join('[REDACTED]');});
// Only recognize complete, ordinary ASCII addresses; never substitute part of a Unicode local part.
const asciiEmail=/((?<![\p{L}\p{N}\p{M}.!#$%&'*+/=?^_`{|}~@-])[A-Z0-9!#$%&'*+/=?^_`{|}~.-]{1,64})(@(?:[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?\.)+[A-Z]{2,63})(?![\p{L}\p{N}\p{M}_@-]|\.[\p{L}\p{N}\p{M}_-])/giu;
privacyTool('email-address-masker','Mask email addresses in text','Replace common ASCII email local parts with [hidden], retaining domains. Quoted or international addresses may be missed; review before sharing.','Contact alex@example.com or support@example.org.',s=>s.replace(asciiEmail,(match,local:string,domain:string)=>local.startsWith('.')||local.endsWith('.')||local.includes('..')?match:'[hidden]'+domain));
privacyTool('unicode-invisible-inspector','Inspect invisible Unicode characters','Report code-point positions of control and format characters, excluding ordinary tabs and line breaks. Some are meaningful in multilingual text.','A\u200bB\u202eC',s=>{const found:{position:number;codePoint:string}[]=[];let i=0;for(const ch of s){i++;if(/[\p{Cc}\p{Cf}]/u.test(ch)&&!['\n','\r','\t'].includes(ch)){if(found.length>=5000)throw Error('More than 5000 matching characters; split your input.');found.push({position:i,codePoint:'U+'+ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4,'0')});}}return pretty({count:found.length,characters:found});});
privacyTool('ascii-control-cleaner','Remove ASCII control characters','Remove ASCII C0 control characters and DEL except tab, carriage return and newline. Preserve Unicode script formatting.','Hello\u0000 world\u007f!',s=>s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,''));
privacyTool('luhn-checksum-validator','Luhn checksum validator','Check an identifier containing 2–32 decimal digits, spaces or hyphens against the Luhn checksum. This does not verify account validity.','79927398713',s=>{if(!/^[\d -]+$/.test(s))throw Error('Use decimal digits, spaces or hyphens.');const digits=s.replace(/[ -]/g,'');if(digits.length<2||digits.length>32)throw Error('Enter 2–32 digits.');let total=0;for(let i=digits.length-1;i>=0;i--){let n=Number(digits[i]);if((digits.length-1-i)%2){n*=2;if(n>9)n-=9;}total+=n;}return total%10===0?'Valid Luhn checksum':'Invalid Luhn checksum';});

// Browser-only text and schedule utilities. Only headings/links in documented Markdown subset.
function plainMarkdownLines(source:string){
 const rows=lines(source);
 if(rows.length>4000||rows.some(row=>row.length>1600))throw Error('Use at most 4,000 lines and 1,600 characters per line.');
 let fence:{marker:string;length:number}|undefined,comment=false;
 return rows.map((text,index)=>{
  const candidate=text.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
  if(fence){
   if(candidate&&candidate[1][0]===fence.marker&&candidate[1].length>=fence.length&&!candidate[2].trim())fence=undefined;
   return {line:index+1,text:''};
  }
  if(!comment&&candidate){fence={marker:candidate[1][0],length:candidate[1].length};return {line:index+1,text:''};}
  // Drop each complete comment or remainder until its closer. Do not join text across comments.
  const parts=[];let cursor=0;
  while(cursor<text.length){
   const match=text.indexOf(comment?'-->':'<!--',cursor);
   if(match<0){if(!comment)parts.push(text.slice(cursor));break;}
   if(!comment)parts.push(text.slice(cursor,match));
   cursor=match+(comment?3:4);comment=!comment;
  }
  return {line:index+1,text:parts.join(' ')};
 });
}
function plainMarkdownToc(source:string){
 const used=new Set<string>(),serial=new Map<string,number>();
 const headings=[];
 for(const {text} of plainMarkdownLines(source)){
  const match=text.match(/^ {0,3}(#{1,6})[ \t]+(.+?)\s*$/);
  if(!match)continue;
  const title=match[2].replace(/[ \t]+#+[ \t]*$/,'').trim();
  // Accept simple titles rather than pretending to reproduce renderer-dependent markup anchors.
  if(!title||!/[\p{L}\p{N}]/u.test(title)||/[^\p{L}\p{N}\p{M} \t.,:;!?()–—-]/u.test(title))continue;
  const base=title.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}\p{M}\s-]/gu,'').trim().replace(/\s+/g,'-');
  let next=serial.get(base)??0;let target=next===0?base:base+'-'+next;
  while(used.has(target))target=base+'-'+(++next);
  serial.set(base,next+1);used.add(target);headings.push({depth:match[1].length,title,target});
  if(headings.length>200)throw Error('Use up to 200 supported headings at a time.');
 }
 if(!headings.length)throw Error('No plain # headings found. Leave a space after the hash marks.');
 const baseLevel=Math.min(...headings.map(h=>h.depth));
 // Use an indentation stack so skipping from H2 to H5 does not make a code block.
 const nesting:number[]=[];
 return headings.map(h=>{
  while(nesting.length&&nesting[nesting.length-1]>=h.depth)nesting.pop();
  const depth=h.depth===baseLevel?0:Math.min(nesting.length,5);
  nesting.push(h.depth);
  return '  '.repeat(depth)+'- ['+h.title+'](#'+encodeURIComponent(h.target)+')';
 }).join('\n')+'\n';
}
function markdownWithoutInlineCode(text:string){
  const runs=[...text.matchAll(/`+/g)],nextAt=new Map<number,number>(),endMatch=new Map<number,number>();
  for(let i=runs.length-1;i>=0;i--){
   const n=runs[i][0].length,end=nextAt.get(n);
   if(end!==undefined)endMatch.set(i,end);
   nextAt.set(n,i);
  }
  let codeFree='',start=0;
  for(let i=0;i<runs.length;i++){
   const j=endMatch.get(i);
   if(j===undefined)continue;
   codeFree+=text.slice(start,runs[i].index)+' ';
   start=runs[j].index+runs[j][0].length;i=j;
  }
  codeFree+=text.slice(start); return codeFree;
}
function inlineMarkdownLinks(source:string){
 const links:{line:number;label:string;destination:string}[]=[];
 let omitted=0;
 for(const {line,text} of plainMarkdownLines(source)){
  // Support ordinary inline links only: no titles, nested escapes, angle or reference forms.
  if(/^ {4}|^\t/.test(text))continue;
  const codeFree=markdownWithoutInlineCode(text);
  for(const m of codeFree.matchAll(/(?<![!\\\[])\[([^\[\]\\<>]{1,160})\]\(([^\s()<>"'\\]{1,700})\)/gu)){
   if(!/^(?:#|\/(?!\/)|\.\.?\/|https?:\/\/[^/])/i.test(m[2]))continue;
   if(links.length>=300){omitted++;continue;}
   links.push({line,label:m[1],destination:m[2]});
  }
 }
 return pretty({linksFound:links.length+omitted,links,omitted});
}
const invisibleCharacters:Readonly<Record<number,string>>={
 0xA0:'No-break space',0xAD:'Soft hyphen',0x61C:'Arabic letter mark',0x180E:'Mongolian vowel separator',
 0x2007:'Figure space',0x200B:'Zero-width space',0x200C:'Zero-width non-joiner',0x200D:'Zero-width joiner',
 0x200E:'Left-to-right mark',0x200F:'Right-to-left mark',0x202A:'Left-to-right embedding',0x202B:'Right-to-left embedding',
 0x202C:'Pop directional formatting',0x202D:'Left-to-right override',0x202E:'Right-to-left override',0x202F:'Narrow no-break space',
 0x2060:'Word joiner',0x2066:'Left-to-right isolate',0x2067:'Right-to-left isolate',0x2068:'First strong isolate',
 0x2069:'Pop directional isolate',0xFEFF:'Zero-width no-break space or BOM',
};
function auditInvisibleCharacters(source:string){
 const counts:Record<string,number>={},findings:{line:number;column:number;code:string;name:string}[]=[];
 let line=1,column=1,previousWasCr=false,total=0;
 for(const ch of source){
  if(ch==='\r'||ch==='\n'){if(ch==='\r'||!previousWasCr)line++;column=1;previousWasCr=ch==='\r';continue;}
  previousWasCr=false;
  const cp=ch.codePointAt(0)!;
  const name=invisibleCharacters[cp]??(cp>=0xFE00&&cp<=0xFE0F||cp>=0xE0100&&cp<=0xE01EF?'Variation selector':undefined);
  if(name){
   const code='U+'+cp.toString(16).toUpperCase().padStart(4,'0');
   total++;counts[code]=(counts[code]??0)+1;
   if(findings.length<150)findings.push({line,column,code,name});
  }
  column++;
 }
 return pretty({findingsCount:total,counts,findings,omitted:total-findings.length});
}
function fixedWidthCsv(source:string){
 const [rawWidths='',...rows]=lines(source);
 const terms=rawWidths.trim().split(/[ ,\t]+/),widths=terms.map(x=>Number(x));
 if(terms.length<2||terms.length>40||terms.some(x=>!/^\d{1,3}$/.test(x))||widths.some(x=>x<1||x>300))throw Error('Enter 2–40 column widths, each 1–300 characters, on the first line.');
 const width=widths.reduce((a,b)=>a+b,0);
 if(rows.at(-1)==='')rows.pop();
 if(!rows.length||rows.length>5000)throw Error('Enter 1–5,000 fixed-width records after the widths.');
 const table=rows.map((row,i)=>{
  if(/[\t\p{Cc}]/u.test(row))throw Error('Record '+(i+1)+': remove tabs or control characters.');
  const chars=Array.from(row);
  if(chars.length!==width)throw Error('Record '+(i+1)+': expected '+width+' code points; found '+chars.length+'.');
  let index=0;
  return widths.map(w=>{
   const val=chars.slice(index,index+=w).join('').replace(/ +$/g,'');
   const normalized=val.normalize('NFKC').replace(/^[\p{White_Space}\p{Cf}]*/u,'');
   if(/^[=+@-]/.test(normalized)&&!/^-[0-9]+(?:\.[0-9]+)?$/.test(normalized))throw Error('Record '+(i+1)+': a cell might be interpreted as a spreadsheet formula.');
   return val;
  });
 });
 return csvString(table);
}
function commonAvailability(source:string){
 const rows=lines(source).map(text=>text.trim()).filter(Boolean);
 if(rows.length<2||rows.length>30)throw Error('Enter 2–30 people, one per line.');
 const all=rows.map((row,i)=>{
  const parts=row.split('|').map(x=>x.trim());
  if(parts.length<2||parts.length>17||!parts[0]||parts[0].length>80)throw Error('Line '+(i+1)+': use a person label and 1–16 windows separated by |.');
  return parts.slice(1).map(range=>{
   const match=range.match(/^(\d\d:\d\d)\s*-\s*(\d\d:\d\d)$/);
   const clock=(s:string)=>{const [h,m]=s.split(':').map(Number);return m<60&&h<24?h*60+m:s==='24:00'?1440:NaN;};
   if(!match)throw Error('Line '+(i+1)+': use HH:MM-HH:MM for every window.');
   const a=clock(match[1]),b=clock(match[2]);
   if(!(a<b))throw Error('Line '+(i+1)+': every window needs a valid same-day end after its start.');
   return [a,b];
  });
 });
 // A 1,440-minute fixed sweep unions each person's own overlaps before intersecting people.
 const together=new Uint8Array(1440);
 for(const ranges of all){
  const present=new Uint8Array(1440);
  for(const [a,b] of ranges)present.fill(1,a,b);
  for(let i=0;i<present.length;i++)together[i]+=present[i];
 }
 const minutes=(n:number)=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
 const windows:{start:string;end:string;minutes:number}[]=[];
 let totalMinutes=0;
 for(let i=0;i<1440;){
  if(together[i]!==all.length){i++;continue;}
  const a=i++;
  while(i<1440&&together[i]===all.length)i++;
  totalMinutes+=i-a;windows.push({start:minutes(a),end:minutes(i),minutes:i-a});
 }
 return pretty({people:all.length,totalMinutes,windows});
}
function binaryConfusionTable(source:string){
 const rows=lines(source);
 if(rows.at(-1)==='')rows.pop();
 if(!rows.length||rows.length>10000)throw Error('Enter 1–10,000 actual,predicted pairs.');
 let trueNegative=0,falsePositive=0,falseNegative=0,truePositive=0;
 for(let i=0;i<rows.length;i++){
  const m=rows[i].match(/^\s*([01])\s*,\s*([01])\s*$/);
  if(!m)throw Error('Row '+(i+1)+': enter 0 or 1 for each of actual,predicted.');
  if(m[1]==='1'){if(m[2]==='1')truePositive++;else falseNegative++;}
  else if(m[2]==='1')falsePositive++;else trueNegative++;
 }
 const total=rows.length,precisionDenominator=truePositive+falsePositive,recallDenominator=truePositive+falseNegative;
 const rounded=(value:number)=>Number(value.toFixed(6));
 return pretty({total,trueNegative,falsePositive,falseNegative,truePositive,accuracy:rounded((truePositive+trueNegative)/total),
  precision:precisionDenominator?rounded(truePositive/precisionDenominator):null,recall:recallDenominator?rounded(truePositive/recallDenominator):null});
}
add('markdown-toc','Plain Markdown table of contents','Text','Build a nested Markdown contents list from plain # headings. Skips fences and comments; anchor conventions vary by renderer.','# Setup\n## Install\n## Test',plainMarkdownToc,'Paste Markdown with plain # headings');
add('markdown-link-inventory','Markdown inline link inventory','Text','List ordinary HTTP(S), slash-relative and anchor inline Markdown links with line numbers. It never opens them and skips images and reference links.','[Setup](#setup)\n[Guide](https://example.com/guide)',inlineMarkdownLinks,'Paste Markdown containing inline links');
add('invisible-unicode-audit','Invisible Unicode character audit','Text','Locate selected invisible spaces, joiners, directional markers and variation selectors without removing them or echoing private text.','A\u200BB\nC\u00A0D',auditInvisibleCharacters,'Paste text to check for invisible characters');
add('fixed-width-to-csv','Fixed-width text to CSV','Data & spreadsheets','Split aligned text records at explicit Unicode code-point widths, remove right-padding spaces and download CSV. Not a byte-offset or display-width converter.','4 5\n0123Blue \n0456Red  ',fixedWidthCsv,'First line: column widths. Then paste fixed-width records.');
add('common-availability','Common availability finder','Dates & time','Intersect 2–30 people’s same-day availability windows on one clock, without sharing schedules or assuming time zones.','Ana | 09:00-12:00\nBala | 10:30-13:00',commonAvailability,'One person per line: label | HH:MM-HH:MM | optional extra windows');
add('binary-confusion-table','Binary classification confusion table','Statistics','Count true and false positives and negatives from binary actual,predicted pairs. Compute descriptive accuracy, precision and recall without uploading labels.','1,1\n1,0\n0,1\n0,0',binaryConfusionTable,'One actual,predicted pair per line, using 0 and 1');

// Additional privacy-first workflows: proofreading, exact allocation and practical planning.
function findAdjacentWords(source:string){
 const findings:{line:number;column:number;word:string}[]=[];let total=0;
 const rows=lines(source);
 if(rows.length>10000)throw Error('Use up to 10,000 lines.');
 for(let line=0;line<rows.length;line++){
  const row=rows[line];
  let previous='',end=0,offset=0,column=1;
  for(const m of row.matchAll(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’][\p{L}\p{M}\p{N}]+)*/gu)){
   const key=m[0].normalize('NFC').toLowerCase();
   if(previous===key&&/^[ \t]+$/.test(row.slice(end,m.index))){
    total++;
    if(findings.length<200){
     // Count Unicode code points, not UTF-16 units. Report the second occurrence.
     column+=Array.from(row.slice(offset,m.index)).length;offset=m.index;
     findings.push({line:line+1,column,word:m[0].slice(0,160)});
    }
   }
   previous=key;end=m.index+m[0].length;
  }
 }
 return pretty({repetitions:total,findings,omitted:total-findings.length});
}
function allocateWholeUnits(source:string){
 const [totalRaw,...rest]=lines(source);
 if(!/^\d{1,12}$/.test(totalRaw.trim()))throw Error('First line: enter a whole-unit total of up to 12 digits.');
 const rows=rest.filter(x=>x.trim());
 if(rows.length<2||rows.length>100)throw Error('Enter 2–100 labels with nonnegative weights.');
 const used=new Set<string>(),value=BigInt(totalRaw.trim());
 const parts=rows.map((line,index)=>{
  const [label,weight,...extra]=line.split('|').map(s=>s.trim());
  if(extra.length||!label||label.length>100||used.has(label)||!weight||!/^\d{1,9}(?:\.\d{1,4})?$/.test(weight))throw Error('Row '+(index+1)+': use a unique label | weight, with up to four decimal places.');
  used.add(label);
  const [whole,fraction='']=weight.split('.');
  return {label,weight:BigInt(whole+fraction.padEnd(4,'0')),i:index,units:BigInt(0),remainder:BigInt(0)};
 });
 const weights=parts.reduce((n,x)=>n+x.weight,BigInt(0));
 if(weights===BigInt(0))throw Error('At least one weight must be positive.');
 let remaining=value;
 for(const part of parts){
  const share=value*part.weight;
  part.units=share/weights;part.remainder=share%weights;remaining-=part.units;
 }
 const largest=parts.slice().sort((a,b)=>a.remainder===b.remainder?a.i-b.i:a.remainder>b.remainder?-1:1);
 for(let i=0;i<Number(remaining);i++)largest[i].units+=BigInt(1);
 return pretty({total:Number(value),allocations:parts.map(p=>({label:p.label,units:Number(p.units)}))});
}
function finalMarkTarget(source:string){
 // Score and percent inputs have at most two decimals, computed as basis points.
 const parts=source.trim().split(/[\s,]+/);
 function integer(value:string){
  if(!/^\d{1,3}(?:\.\d{1,2})?$/.test(value))throw Error('Use percentages between 0 and 100 with up to two decimal places.');
  const [whole,decimal='']=value.split('.');const number=Number(whole+decimal.padEnd(2,'0'));
  if(number>10000)throw Error('Use percentages between 0 and 100.');
  return number;
 }
 if(parts.length!==3)throw Error('Enter current average, final exam weight and desired overall grade, in that order.');
 const [current,weight,target]=parts.map(integer);
 if(!weight)throw Error('The final exam weight must be greater than zero.');
 const minimumNeeded=Math.max(0,Math.ceil((target*10000-current*(10000-weight))/weight));
 return pretty({reachable:minimumNeeded<=10000,requiredFinalPercent:minimumNeeded/100,
  overallAtZeroPercent:current*(10000-weight)/1000000,
  overallAtPerfectPercent:(current*(10000-weight)+10000*weight)/1000000});
}
const gcdBig=(a:bigint,b:bigint):bigint=>b===BigInt(0)?a:gcdBig(b,a%b);
function recipeScaleExact(source:string){
 const [settings='',...rawRows]=lines(source);
 const numbers=settings.trim().split(/[ \t]+/);
 if(numbers.length!==2||numbers.some(x=>!/^\d{1,4}$/.test(x)||!Number(x)))throw Error('First line: enter two positive whole serving counts (original then new).');
 const [original,next]=numbers.map(BigInt);
 const rows=rawRows.filter(x=>x.trim());
 if(!rows.length||rows.length>60)throw Error('Enter 1–60 ingredient lines.');
 return rows.map((row,i)=>{
  const [qty,label,...extra]=row.split('|').map(x=>x.trim());
  if(extra.length||!label||label.length>160)throw Error('Ingredient '+(i+1)+': write quantity | ingredient name and unit.');
  const frac=qty.match(/^(?:(\d{1,5})[ \t]+)?(\d{1,5})\/(\d{1,5})$/);
  const dec=qty.match(/^(\d{1,5})(?:\.(\d{1,4}))?$/);
  let n:bigint,d:bigint;
  if(frac){d=BigInt(frac[3]);n=BigInt(frac[1]||'0')*d+BigInt(frac[2]);if(!d)throw Error('Ingredient '+(i+1)+': fraction denominator must be positive.');}
  else if(dec){d=BigInt(10)**BigInt((dec[2]??'').length);n=BigInt(dec[1]+(dec[2]??''));}
  else throw Error('Ingredient '+(i+1)+': enter a number, a fraction or a mixed number.');
  n*=next;d*=original;
  const g=gcdBig(n,d);n/=g;d/=g;
  const whole=n/d,remainder=n%d;
  const amount=!remainder?String(whole):(whole>BigInt(0)?String(whole)+' ':'')+remainder+'/'+d;
  return amount+' | '+label;
 }).join('\n');
}
function frameSpan(source:string){
 const data=source.trim().split(/\s+/);
 if(data.length!==3||!['24','25','30','48','50','60'].includes(data[0]))throw Error('Enter a supported whole fps rate (24, 25, 30, 48, 50 or 60), then start and exclusive end in HH:MM:SS:FF.');
 const fps=Number(data[0]);
 const read=(code:string)=>{
  if(!/^\d{2}:\d{2}:\d{2}:\d{2}$/.test(code))throw Error('Use HH:MM:SS:FF non-drop timecode with colons.');
  const [hours,minutes,seconds,frame]=code.split(':').map(Number);
  if(hours>=24||minutes>=60||seconds>=60||frame>=fps)throw Error('Timecode fields are out of range for this frame rate.');
  return (hours*3600+minutes*60+seconds)*fps+frame;
 };
 const start=read(data[1]),end=read(data[2]);
 if(end<=start)throw Error('Use an exclusive end after the start within the same timecode day.');
 const count=end-start,seconds=Math.floor(count/fps);
 const code=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60,count%fps].map(v=>String(v).padStart(2,'0')).join(':');
 return pretty({fps,frames:count,durationTimecode:code});
}
function decimalFrequencyBins(source:string){
 const [ranges='',...rows]=lines(source);
 const parse=(value:string)=>{
  const m=value.match(/^(-?)(\d{1,8})(?:\.(\d{1,6}))?$/);
  if(!m)throw Error('Use ordinary signed decimals with up to 8 whole digits and 6 decimal places.');
  return BigInt(m[1]+m[2]+(m[3]??'').padEnd(6,'0'));
 };
 const raw=ranges.trim().split(/[ ,\t]+/);
 if(raw.length<2||raw.length>41)throw Error('First line: enter 2–41 increasing numeric bin edges.');
 const edges=raw.map(parse);
 if(edges.some((e,i)=>i>0&&e<=edges[i-1]))throw Error('Bin edges must strictly increase.');
 const samples=rows.join('\n').trim().split(/[ ,\t\n]+/);
 if(!samples[0]||samples.length>15000)throw Error('Enter 1–15,000 numeric observations below the edges.');
 const counts=raw.slice(1).map((upper,i)=>({lower:raw[i],upper,count:0}));
 let below=0,above=0;
 for(const str of samples){
  const x=parse(str);
  if(x<edges[0]){below++;continue;}
  if(x>=edges.at(-1)!){above++;continue;}
  let low=0,high=counts.length;
  while(high-low>1){const mid=(low+high)>>1;if(x<edges[mid])high=mid;else low=mid;}
  counts[low].count++;
 }
 return pretty({observations:samples.length,belowFirstEdge:below,atOrAboveLastEdge:above,bins:counts});
}
add('adjacent-word-finder','Repeated word finder','Text','Locate adjacent repeated words across spaces or tabs, case-insensitively, without altering the source.','Check the the agenda.\nPlease please review.',findAdjacentWords,'Paste the text you want to proofread');
add('whole-unit-allocation','Weighted whole-unit allocator','Statistics','Distribute a whole-number total across weighted groups without losing or creating units. Equal remainders use input order.','11\nA | 1\nB | 2\nC | 1',allocateWholeUnits,'First line: total units. Then one group | weight per line.');
add('final-grade-target','Final exam grade target','Statistics','Find the minimum final exam percentage to reach a target, based on the current grade and final weight.','82 30 85',finalMarkTarget,'Current grade %, final exam weight %, desired overall %');
add('recipe-scale-exact','Scale a recipe by servings','Planning','Resize a list of ingredient quantities for a different number of servings. Keeps exact fractions and does not change units.','4 6\n1 1/2 | cups rice\n3/4 | cup water',recipeScaleExact,'First line: original and new servings. Then quantity | ingredient with unit.');
add('whole-frame-timecode-span','Video timecode frame span','Dates & time','Find exact frame counts and durations between two non-drop timecodes at a supported whole frame rate.','25 00:00:01:24 00:00:03:00',frameSpan,'Whole fps, start HH:MM:SS:FF, exclusive end HH:MM:SS:FF');
add('decimal-frequency-bins','Decimal frequency table','Statistics','Group decimal observations into custom, lower-inclusive bins with exact boundaries and counts for values outside the bins.','0 1 2\n-1 0 0.999999 1 2',decimalFrequencyBins,'First line: increasing bin edges. Then paste the numeric observations.');
// Explicit, bounded quoted-dialect parser shared by two independent table workflows.
const dialects:Readonly<Record<string,string>>={Comma:',',Tab:'\t',Semicolon:';',Pipe:'|'};
function strictDelimited(source:string,delimiter:string,onRagged?:(record:number,fields:number)=>void){
 const input=source.replace(/^\uFEFF/,'');
 if(!input||input.length>180000)throw Error('Enter 1–180,000 characters of table data.');
 if(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u.test(input))throw Error('Remove unsupported control characters.');
 const rows:string[][]=[];let row:string[]=[],cell='',state:'start'|'bare'|'quote'|'closed'='start';
 const invalid=(reason:string)=>Error('Record '+(rows.length+1)+', field '+(row.length+1)+': '+reason);
 function pushCell(){
  if(row.length>=100)throw invalid('use at most 100 columns.');
  row.push(cell);cell='';state='start';
 }
 function pushRow(){
  pushCell();if(rows.length>=5001)throw Error('Use at most 5,001 records including the header, if present.');
  if(rows.length&&row.length!==rows[0].length){
   if(!onRagged)throw Error('Record '+(rows.length+1)+' has '+row.length+' fields; expected '+rows[0].length+'. Check the selected delimiter.');
   onRagged(rows.length+1,row.length);
  }
  rows.push(row);row=[];
 }
 for(let i=0;i<input.length;i++){
  const c=input[i];
  if(state==='quote'){
   if(c!=='"')cell+=c;
   else if(input[i+1]==='"'){cell+='"';i++;}
   else state='closed';
   continue;
  }
  if(c===delimiter){pushCell();continue;}
  if(c==='\r'||c==='\n'){if(c==='\r'&&input[i+1]==='\n')i++;pushRow();continue;}
  if(state==='closed')throw invalid('expected the delimiter or line end after the closing quote.');
  if(c==='"'){if(state!=='start')throw invalid('an unquoted field contains a double quote.');state='quote';}
  else{cell+=c;state='bare';}
 }
 if(state==='quote')throw invalid('close the quoted field.');
 if(row.length||state!=='start')pushRow();
 if(!rows.length)throw Error('Enter a table with at least one record.');
 return rows;
}
function csvShapeAudit(source:string){
 const ragged:{record:number;fields:number}[]=[];
 let widthMismatches=0,rows:string[][];
 try{
  rows=strictDelimited(source,',',(record,fields)=>{widthMismatches++;if(ragged.length<100)ragged.push({record,fields});});
 }catch(e){
  // The strict reader emits structure/limit messages only, never raw CSV fields.
  const reason=e instanceof Error?e.message:'The CSV structure could not be read.';
  return pretty({status:'invalid',parseError:reason});
 }
 const [headers]=rows,seen=new Map<string,number[]>(),blankHeaderColumns:number[]=[];
 for(const [i,value] of headers.entries()){
  if(!value.trim()){blankHeaderColumns.push(i+1);continue;}
  if(!seen.has(value))seen.set(value,[]);
  seen.get(value)!.push(i+1);
 }
 const duplicateHeaderColumns=[...seen.values()].filter(positions=>positions.length>1);
 return pretty({
  status:widthMismatches||blankHeaderColumns.length||duplicateHeaderColumns.length?'invalid':'valid',
  headerFields:headers.length,dataRecords:rows.length-1,
  blankHeaderColumns,duplicateHeaderColumns,widthMismatches,ragged,omitted:widthMismatches-ragged.length,
 });
}
tableTool('csv-shape-audit','CSV Shape Audit','Check a comma-delimited CSV for malformed quotes, mismatched record widths and blank or exactly repeated headers. Returns record and column locations, never CSV values. Stops at the first parsing error; does not fix the table.',[],'asset,status,note\nA,ready,ok\nB,held\nC,ready,ok,extra',csvShapeAudit,'json');
function boundedComparisonTable(csv:string){
 const [headers,...rows]=strictDelimited(csv,',');
 if(headers.some(h=>!h.trim())||new Set(headers).size!==headers.length)throw Error('Use distinct nonblank headers.');
 return {headers,rows};
}
function comparisonColumns(headers:string[],names:string){
 const [keys,...extra]=strictDelimited(names,',');
 if(extra.length||keys.some(key=>!key.trim())||new Set(keys).size!==keys.length)throw Error('Enter distinct comma-separated column headers.');
 return keys.map(key=>{
  const index=headers.indexOf(key);
  if(index<0)throw Error('A selected header was not found. Use exact spelling and case.');
  return index;
 });
}
tableTool('csv-adjacent-change-report','CSV Adjacent Change Report','Find data records where selected columns change from the preceding record. Scan log transitions in source order. The report contains column and record numbers, not cell contents.',['Columns to track'],'status\ntime,status\n08:00,ready\n08:02,ready\n08:05,held',source=>{
 const {settings:[names],csv}=tableParts(source,1),{headers,rows}=boundedComparisonTable(csv),chosen=comparisonColumns(headers,names);
 if(rows.length<2)throw Error('Add at least two data records.');
 const findings:{record:number;columns:number[]}[]=[];
 let changedRecords=0;
 for(let i=1;i<rows.length;i++){
  const changed=chosen.filter(c=>rows[i-1][c]!==rows[i][c]);
  if(!changed.length)continue;
  changedRecords++;
  if(findings.length<200)findings.push({record:i+1,columns:changed.map(c=>c+1)});
 }
 return pretty({dataRecords:rows.length,changedRecords,findings,omitted:changedRecords-findings.length});
},'json');
list.push({
 slug:'csv-key-absence-report',title:'CSV Key Absence Report',category:'Data & spreadsheets',
 description:'Find source rows whose selected key is absent from a reference CSV. Keys can use several same-named columns, in either column order. Compare exactly, skip wholly empty or partly blank keys, and report only source record numbers.',
 sample:JSON.stringify({keys:'code',source:'code,name\n001,A\n002,B',reference:'code\n002'}),
 label:'Source CSV with headers',table:{settings:['Key headers (comma-separated)'],format:'json'},
 run:raw=>{
  if(inspectJsonStructure(raw).duplicateOccurrences)throw Error('Use one keys, source, and reference field each.');
  const payload:unknown=JSON.parse(raw);
  if(!payload||typeof payload!=='object'||Array.isArray(payload))throw Error('Enter a source CSV and a reference CSV.');
  const {keys,source,reference}=payload as Record<string,unknown>;
  if(typeof keys!=='string'||typeof source!=='string'||typeof reference!=='string'||Object.keys(payload).length!==3)throw Error('Provide the selected headers and both CSV tables.');
  const left=boundedComparisonTable(source),right=boundedComparisonTable(reference);
  const leftColumns=comparisonColumns(left.headers,keys),rightColumns=comparisonColumns(right.headers,keys);
  if(!left.rows.length||!right.rows.length)throw Error('Use at least one data record in each table.');
  const key=(row:string[],cols:number[])=>{
   const values=cols.map(c=>row[c]);
   return values.some(value=>!value.trim())?null:JSON.stringify(values);
  };
  let skippedReferenceBlankKeys=0,skippedSourceBlankKeys=0;
  const known=new Set<string>();
  for(const row of right.rows){
   const entry=key(row,rightColumns);
   if(entry===null)skippedReferenceBlankKeys++;
   else known.add(entry);
  }
  const missingSourceRecords:number[]=[];
  for(const [index,row] of left.rows.entries()){
   const entry=key(row,leftColumns);
   if(entry===null)skippedSourceBlankKeys++;
   else if(!known.has(entry))missingSourceRecords.push(index+1);
  }
  return pretty({sourceRecords:left.rows.length,referenceRecords:right.rows.length,skippedSourceBlankKeys,skippedReferenceBlankKeys,missingSourceRecords});
 },
});


list.push({
 slug:'csv-lookup-enrichment',title:'CSV Lookup Enrichment',category:'Data & spreadsheets',
 description:'Append fields from a lookup CSV to every source row using one or more same-named exact key columns. Source order and unmatched rows stay intact. Blank keys never match; repeated nonblank lookup keys stop the run. Import untrusted output as literal text in spreadsheets.',
 sample:JSON.stringify({keys:'code',source:'code,item\n001,Tray\n002,Shelf',reference:'code,bin\n001,South'}),
 label:'Source CSV with headers',table:{settings:['Key headers (comma-separated)'],format:'csv'},
 run:raw=>{
  if(inspectJsonStructure(raw).duplicateOccurrences)throw Error('Use one keys, source, and reference field each.');
  const payload:unknown=JSON.parse(raw);
  if(!payload||typeof payload!=='object'||Array.isArray(payload))throw Error('Enter a source CSV and a lookup CSV.');
  const {keys,source,reference}=payload as Record<string,unknown>;
  if(typeof keys!=='string'||typeof source!=='string'||typeof reference!=='string'||Object.keys(payload).length!==3)throw Error('Provide key headers and both CSV tables.');
  const left=boundedComparisonTable(source),right=boundedComparisonTable(reference);
  if(!left.rows.length||!right.rows.length)throw Error('Use at least one data record in each table.');
  const lkey=comparisonColumns(left.headers,keys),rkey=comparisonColumns(right.headers,keys),rightKeySet=new Set(rkey);
  const extras=right.headers.flatMap((_,i)=>rightKeySet.has(i)?[]:[i]),headers=[...left.headers];
  if(!extras.length)throw Error('Add at least one non-key lookup column to append.');
  if(headers.length+extras.length>100||left.rows.length*(headers.length+extras.length)>150000)throw Error('The result has too many fields. Use a smaller table or fewer lookup columns.');
  for(const i of extras)headers.push(unusedHeader(headers,headers.includes(right.headers[i])?'Lookup '+right.headers[i]:right.headers[i]));
  const key=(row:string[],indexes:number[])=>{
   const parts=indexes.map(i=>row[i]);
   return parts.some(x=>!x.trim())?null:JSON.stringify(parts);
  };
  const lookup=new Map<string,string[]>();
  for(const [index,row] of right.rows.entries()){
   const k=key(row,rkey);
   if(k===null)continue;
   if(lookup.has(k))throw Error('Lookup data record '+(index+1)+' repeats a nonblank key. Make lookup keys unique.');
   lookup.set(k,extras.map(i=>row[i]));
  }
  const blanks=extras.map(()=>'');
  return writeTable(headers,left.rows.map(row=>{
   const k=key(row,lkey);
   return [...row,...((k===null?undefined:lookup.get(k))??blanks)];
  }));
 }
});

function csvFormulaReason(value:string){
 if(!value)return null;
 const prefix=value.match(/^[\s\u200B-\u200D\u2060]*/u)?.[0]??'';
 const rest=value.slice(prefix.length).trimEnd();
 const symbol=rest[0]?.normalize('NFKC')??'';
 return /[\t\r\n]/u.test(prefix)?'leading-control-spacing':
  /^[=+@-]$/u.test(symbol)&&!/^[-+]\d+(?:\.\d+)?$/u.test(rest)?'possible-formula-prefix':null;
}
function csvFormulaReview(rows:string[][]){
 let flagged=0;
 const findings:{record:number;column:number;reason:string}[]=[];
 const dataColumns:number[]=[];
 for(const [ri,row] of rows.entries())for(const [ci,val] of row.entries()){
  const reason=csvFormulaReason(val);
  if(!reason)continue;
  flagged++;
  if(ri>0)dataColumns[ci]=(dataColumns[ci]??0)+1;
  if(findings.length<250)findings.push({record:ri+1,column:ci+1,reason});
 }
 return {report:{records:rows.length,flagged,findings,omitted:flagged-findings.length},dataColumns};
}
tableTool('csv-spreadsheet-formula-audit','CSV Spreadsheet Formula Audit','Find cells that may be interpreted as formulas or begin with control spacing when read by spreadsheet software. Reports positions, not values. Does not modify cells, predict every spreadsheet setting or guarantee a safe import.',[],'item,note\nBox,=1+1\nTape,plain',source=>pretty(csvFormulaReview(strictDelimited(source,',')).report),'json');

list.push({slug:'json-array-to-json-lines',title:'JSON Array to JSON Lines',category:'Data & spreadsheets',
 description:'Reframe a nonempty JSON array as one complete JSON value per line, in order. Keeps number token spelling and nested values, rejects ambiguous duplicate object keys, and writes UTF-8 LF lines. Check whether your destination requires objects only.',
 label:'JSON array',sample:'[{"id":9007199254740993},{"id":9007199254740994}]',
 table:{settings:[],format:'jsonl'},run:source=>{
  const root=inspectJsonTree(source);
  if(root.kind!=='array'||!root.next.size)throw Error('Enter a nonempty JSON array.');
  if(root.next.size>2000)throw Error('Use at most 2,000 top-level values.');
  function compact(node:InspectedNode):string{
   if(node.kind==='number')return String(node.value);
   if(node.kind==='null')return 'null';
   if(node.kind==='array')return '['+[...node.next.values()].map(compact).join(',')+']';
   if(node.kind==='object')return '{'+[...node.next].map(([key,child])=>JSON.stringify(key)+':'+compact(child)).join(',')+'}';
   return JSON.stringify(node.value);
  }
  return [...root.next.values()].map(compact).join('\n')+'\n';
 }
});

function clearCsvSentinels(source:string){
 const {settings:[columns,markers],csv}=tableParts(source,2);
 const {headers,rows}=boundedComparisonTable(csv),chosen=comparisonColumns(headers,columns);
 const [tokens,...extra]=strictDelimited(markers,',');
 if(extra.length||tokens.length>20||tokens.some(t=>!t.trim())||new Set(tokens).size!==tokens.length)throw Error('Enter 1–20 distinct nonblank markers on one CSV line.');
 if(!rows.length)throw Error('Add at least one data record.');
 const selected=new Set(tokens);
 for(const row of rows)for(const i of chosen)if(selected.has(row[i]))row[i]='';
 return writeTable(headers,rows);
}
tableTool('csv-clear-null-markers','CSV Null Marker Cleaner','Clear specific literal missing-value markers in selected CSV columns without touching the same text in other fields. Matching is case- and whitespace-sensitive; results keep the original order and headers. This writes empty fields, not SQL NULL.',['Column headers (comma-separated)','Exact markers (comma-separated)'],'score\nN/A,-999\nid,score,note\n001,N/A,N/A\n002,-999,check\n003,0,done',clearCsvSentinels);

function rescaleCsvDecimals(source:string){
 const {settings:[columnName,factorValue],csv}=tableParts(source,2);
 const {headers,rows}=boundedComparisonTable(csv),[index]=comparisonColumns(headers,quoteCsv(columnName));
 const decimal=(text:string)=>{
  const m=/^([+-]?)([0-9]{1,24})(?:\.([0-9]{1,12}))?$/.exec(text);
  if(!m)return null;
  const scale=m[3]?.length??0;
  return {value:BigInt((m[1]==='-'?'-':'')+m[2]+(m[3]??'')),scale};
 };
 const factor=decimal(factorValue.trim());
 if(!factor)throw Error('Enter a plain decimal scale factor with up to 24 integer and 12 fractional digits.');
 if(!rows.length)throw Error('Add at least one data record.');
 for(const [record,row] of rows.entries()){
  if(row[index]==='')continue;
  const value=decimal(row[index].trim());
  if(!value)throw Error('CSV record '+(record+2)+' contains a number outside the supported decimal syntax in the selected column.');
  const product=factor.value*value.value,scale=factor.scale+value.scale;
  const absolute=(product<BigInt(0)?-product:product).toString().padStart(scale+1,'0');
  const frac=scale?absolute.slice(-scale).replace(/0+$/,''):'';
  row[index]=(product<BigInt(0)?'-':'')+(scale?absolute.slice(0,-scale):absolute)+(frac?'.'+frac:'');
 }
 return writeTable(headers,rows);
}
tableTool('csv-exact-decimal-rescale','CSV Exact Decimal Rescale','Multiply one CSV column by a plain decimal factor without floating-point rounding. Keeps truly empty fields empty. Rejects invalid fields before any download; leaves other columns alone. No grouping separators, exponents or unit inference.',['Column header','Decimal scale factor'],'amount\n0.01\nid,amount\n001,120\n002,-5\n003,',rescaleCsvDecimals);

function filterNdjsonScalar(raw:string){
 const {settings:[name,value],csv:source}=tableParts(raw,2);
 if(!name.trim()||name.length>256)throw Error('Enter one nonblank top-level field name up to 256 characters.');
 let target:InspectedNode;
 try{target=inspectJsonTree(value);}catch{throw Error('Enter a JSON scalar, such as true, null, 42 or "ready".');}
 if(target.kind==='object'||target.kind==='array')throw Error('Enter a JSON scalar, not an array or object.');
 const rows=source.replace(/^\uFEFF/,'').split(/\r?\n/u);
 if(rows.at(-1)==='')rows.pop();
 if(!rows.length||rows.length>2000)throw Error('Use 1–2,000 JSON Lines records.');
 const selected:string[]=[];
 for(const [i,line] of rows.entries()){
  if(line.includes('\r'))throw Error('Line '+(i+1)+' uses a stray carriage return. Use LF or CRLF.');
  let root:InspectedNode;
  try{root=inspectJsonTree(line);}catch{throw Error('Line '+(i+1)+' must contain one valid, bounded JSON object with no duplicate keys.');}
  if(root.kind!=='object')throw Error('Line '+(i+1)+' is not a JSON object.');
  const field=root.next.get(name);
  if(field?.kind===target.kind&&field.value===target.value)selected.push(line);
 }
 if(!selected.length)throw Error('No record matches that exact field value.');
 return selected.join('\n')+'\n';
}
list.push({slug:'ndjson-scalar-filter',title:'JSON Lines Scalar Filter',category:'Data & spreadsheets',
 description:'Keep complete JSON Lines object records whose chosen top-level field matches one JSON scalar. Distinguishes null from missing and numbers from strings; numeric spellings match literally. Keeps the selected source lines with LF line endings. Stops on malformed or duplicate-key records.',
 label:'JSON Lines objects',sample:'stage\n"ready"\n{"id":1,"stage":"ready"}\n{"id":2,"stage":"held"}',
 run:filterNdjsonScalar,table:{settings:['Top-level field name','Exact JSON scalar'],format:'jsonl'}});

// Batch 17: source-order data preflight. Reports do not echo source rows.
function csvHeaderCollisionReview(headers:string[]){
 const names=new Map<string,number[]>(),blank:number[]=[];
 for(const [i,h] of headers.entries()){
  const key=h.normalize('NFKC').trim().toLowerCase();
  if(!key){blank.push(i+1);continue;}
  const positions=names.get(key)??[];positions.push(i+1);names.set(key,positions);
 }
 return {columns:headers.length,blankColumns:blank,collisionColumns:[...names.values()].filter(x=>x.length>1)};
}
function csvCommonHeaderCollision(source:string){
 const [headers]=strictDelimited(source,',');
 return pretty(csvHeaderCollisionReview(headers));
}
tableTool('csv-normalized-header-collisions','CSV Normalized Header Collisions','Find headings that collapse to the same name after Unicode NFKC normalization, trimming outer whitespace and lowercasing. Reports column numbers, not header names. Compares this stated rule only; does not rename fields or predict every importer.',[],'Product, product ,code\nA,B,001',csvCommonHeaderCollision,'json');

function csvGroupDecimalExtrema(source:string){
 const {settings:[groupName,valueName],csv}=tableParts(source,2);
 const {headers,rows}=boundedComparisonTable(csv);
 const [key,value]=comparisonColumns(headers,[groupName,valueName].map(quoteCsv).join(','));
 if(!rows.length)throw Error('Add at least one data record.');
 type Group={min:bigint;max:bigint;minText:string;maxText:string;count:number};
 const groups=new Map<string,Group>();
 for(const [i,row] of rows.entries()){
  const raw=row[value].trim();
  if(!raw)continue;
  const m=/^([+-]?)([0-9]{1,24})(?:\.([0-9]{1,12}))?$/u.exec(raw);
  if(!m)throw Error('CSV record '+(i+2)+' has an invalid decimal. Use up to 24 whole and 12 fractional digits with no exponent.');
  const n=BigInt((m[1]==='-'?'-':'')+m[2]+(m[3]??'').padEnd(12,'0'));
  const group=groups.get(row[key]);
  if(!group){groups.set(row[key],{min:n,max:n,minText:raw,maxText:raw,count:1});continue;}
  if(n<group.min){group.min=n;group.minText=raw;}
  if(n>group.max){group.max=n;group.maxText=raw;}
  group.count++;
 }
 if(!groups.size)throw Error('Add at least one nonblank decimal.');
 return pretty({groups:[...groups].map(([group,{minText,maxText,count}])=>({group,minimum:minText,maximum:maxText,values:count}))});
}
tableTool('csv-group-decimal-extrema','CSV Group Decimal Extrema','Find the exact smallest and largest decimal within each group in a CSV. Omits blank numbers, retains the first spelling when tied, and exports group labels, ranges and counts as JSON. No floating-point rounding; no exponent notation.',['Grouping column header','Decimal column header'],'team\nscore\nteam,score\nA,-1.25\nA,1.2\nB,0',csvGroupDecimalExtrema,'json');

function ndjsonRecordByteBudget(input:string){
 const {settings:[rawLimit],csv:source}=tableParts(input,1),limit=Number(rawLimit);
 if(!/^[0-9]{1,6}$/u.test(rawLimit)||limit<1||limit>200000)throw Error('Enter a byte limit from 1 to 200,000.');
 if(source.startsWith('\uFEFF'))throw Error('Remove the UTF-8 byte order mark.');
 const lines=source.split(/\r?\n/u);
 if(lines.at(-1)==='')lines.pop();
 if(!lines.length||lines.length>2000)throw Error('Use 1–2,000 JSON Lines records.');
 const utf8=new TextEncoder(),oversized:{line:number;bytes:number}[]=[];
 let largestBytes=0;
 for(const [i,line] of lines.entries()){
  if(line.includes('\r'))throw Error('Line '+(i+1)+' contains a stray carriage return.');
  try{if(inspectJsonTree(line).kind!=='object')throw Error();}catch{throw Error('Line '+(i+1)+' must contain one bounded JSON object without duplicate keys.');}
  const bytes=utf8.encode(line).length;
  largestBytes=Math.max(largestBytes,bytes);
  if(bytes>limit)oversized.push({line:i+1,bytes});
 }
 return pretty({limit,records:lines.length,largestBytes,oversized});
}
list.push({slug:'ndjson-record-byte-budget',title:'JSON Lines Record Byte Budget',category:'Data & spreadsheets',description:'Check which JSON Lines objects exceed a per-record UTF-8 byte limit. Counts literal source characters including spaces and escapes, but excludes line endings. Exports only line numbers and sizes, not values; rejects ambiguous JSON.',sample:'10\n{"s":"é"}\n{"s":"🌍"}',label:'JSON Lines objects',run:ndjsonRecordByteBudget,table:{settings:['Maximum UTF-8 bytes per record'],format:'json'}});

function csvColumnTypeProfile(source:string){
 const {headers,rows}=boundedComparisonTable(source);
 if(!rows.length)throw Error('Add at least one data record.');
 const counts=headers.map(()=>({blank:0,boolean:0,integer:0,decimal:0,text:0}));
 for(const row of rows) for(const [i,cell] of row.entries()){
  const value=cell.trim();
  const kind=!value?'blank':/^(?:true|false)$/i.test(value)?'boolean':/^[+-]?(?:0|[1-9]\d*)$/u.test(value)?'integer':/^[+-]?(?:0|[1-9]\d*)(?:\.\d+(?:[eE][+-]?\d+)?|[eE][+-]?\d+)$/u.test(value)?'decimal':'text';
  counts[i][kind]++;
 }
 return pretty({dataRecords:rows.length,columns:headers.map((header,i)=>({header,...counts[i]}))});
}
tableTool('csv-column-type-profile','CSV Column Type Profile','Count blank, boolean, integer, decimal and text-looking cells for each column. Classifies trimmed spellings without changing the CSV or exposing cell values. Leading-zero IDs are treated as text; dates are not inferred.',[],'id,active,total\n002,true,1.5\n003,false,8\n,maybe,3e-2',csvColumnTypeProfile,'json');
// One CSV, the settings-free structure checks and a profile of every column.
// The rule-driven audits (date order, integer width, sequence gaps, field rules, key conflicts,
// header contract, range overlap) stay separate: they read their column from their own input.
function csvInspector(source:string){
 const shape=JSON.parse(csvShapeAudit(source)) as Record<string,unknown>;
 let rows:string[][];
 try{rows=strictDelimited(source,',',()=>{});}catch{return pretty({structure:shape});}
 const [headers,...data]=rows;
 const normalize=(header:string)=>header.normalize('NFKC').trim().replace(/\s+/gu,' ').toLowerCase();
 const seen=new Map<string,number[]>();
 headers.forEach((header,index)=>{const key=normalize(header);seen.set(key,[...(seen.get(key)??[]),index+1]);});
 const collisions=[...seen].filter(([,positions])=>positions.length>1).map(([key,positions])=>({normalized:key,columns:positions}));
 const formula=csvFormulaReview(rows);
 const columns=headers.map((header,index)=>{
  const cells=data.map(row=>row[index]??'');
  const counts={blank:0,boolean:0,integer:0,decimal:0,text:0};
  let padded=0,longest=0;
  const distinct=new Set<string>();
  for(const cell of cells){
   const value=cell.trim();
   if(!value)counts.blank++;
   else if(/^(?:true|false)$/i.test(value))counts.boolean++;
   else if(/^[+-]?(?:0|[1-9]\d*)$/u.test(value))counts.integer++;
   else if(/^[+-]?(?:0|[1-9]\d*)(?:\.\d+(?:[eE][+-]?\d+)?|[eE][+-]?\d+)$/u.test(value))counts.decimal++;
   else counts.text++;
   if(value){distinct.add(value);padded+=cell!==value?1:0;}
   longest=Math.max(longest,Array.from(value).length);
  }
  return {column:index+1,header,blank:counts.blank,boolean:counts.boolean,integer:counts.integer,decimal:counts.decimal,text:counts.text,distinctValues:distinct.size,longestCell:longest,paddedCells:padded,formulaLikeCells:formula.dataColumns[index]??0};
 });
 return pretty({
  structure:shape,
  normalizedHeaderCollisions:collisions,
  columns,
  formulaReview:formula.report,
  normalizedHeaderReview:csvHeaderCollisionReview(headers),
  paddedCellReview:csvEdgeWhitespaceReview(data),
  scope:'Shows header labels, positions and counts; no data row values are printed. Rule-based audits that need a named column (date order, integer width, sequence gaps, field rules, key conflicts, header contract, range overlap) stay on their own pages.',
 });
}
tableTool('csv-inspector','CSV inspector','Check one CSV for malformed quotes, mismatched record widths, blank or repeated headers, headers that collide once case and spacing are ignored, padded cells and formula-like cells, and profile every column in the same pass: type mix, blanks, distinct values, longest cell, padded cells and formula-like cells. Formula review lists up to 250 cell positions without showing their contents. Reports header labels, positions and counts, never values from data rows. Audits that need a named column stay separate.',[],'asset,status,note\nA,ready,ok\nB,held\nC,ready,ok,extra',csvInspector,'json');

function csvPadTrailingFields(source:string){
 const [headers,...rows]=strictDelimited(source,',',()=>{});
 if(headers.some(h=>!h.trim())||new Set(headers).size!==headers.length)throw Error('Use distinct nonblank headers.');
 if(!rows.length)throw Error('Add at least one data record.');
 for(const [i,row] of rows.entries()){
  if(row.length>headers.length)throw Error('CSV record '+(i+2)+' has extra fields. Nothing was truncated.');
  while(row.length<headers.length)row.push('');
 }
 return writeTable(headers,rows);
}
tableTool('csv-pad-trailing-fields','CSV Trailing Fields Padder','Make a rectangular CSV by appending blank fields to short rows. Assumes missing columns are at the end, refuses any row with extra fields, and never shifts or truncates values. Exports literal cell text; import untrusted output as text in spreadsheets.',[],'code,status,note\n001,ready\n002\n003,held,review',csvPadTrailingFields);

function projectNdjson(raw:string){
 const {settings:[selection],csv:source}=tableParts(raw,1);
 const [keys,...extra]=strictDelimited(selection,',');
 if(extra.length||keys.length>20||keys.some(k=>!k.trim())||new Set(keys).size!==keys.length)throw Error('Enter 1–20 distinct nonblank field names on one line.');
 const rows=source.split(/\r?\n/u);
 if(rows.at(-1)==='')rows.pop();
 if(!rows.length||rows.length>2000)throw Error('Use 1–2,000 JSON Lines records.');
 let length=0;
 function serialize(node:InspectedNode):string{
  if(node.kind==='number')return String(node.value);
  if(node.kind==='null')return 'null';
  if(node.kind==='array')return '['+[...node.next.values()].map(serialize).join(',')+']';
  if(node.kind==='object')return '{'+[...node.next].map(([name,child])=>JSON.stringify(name)+':'+serialize(child)).join(',')+'}';
  return JSON.stringify(node.value);
 }
 const output=rows.map((line,i)=>{
  if(line.includes('\r'))throw Error('Line '+(i+1)+' uses a stray carriage return. Use LF or CRLF.');
  let root:InspectedNode;
  try{root=inspectJsonTree(line);}
  catch{throw Error('Line '+(i+1)+' must contain one valid, bounded JSON object with no duplicate keys.');}
  if(root.kind!=='object')throw Error('Line '+(i+1)+' is not a JSON object.');
  const projected='{'+keys.flatMap(name=>{
   const child=root.next.get(name);
   return child?[JSON.stringify(name)+':'+serialize(child)]:[];
  }).join(',')+'}';
  if((length+=projected.length+1)>300000)throw Error('The projected output is too large. Use a shorter input.');
  return projected;
 });
 return output.join('\n')+'\n';
}
list.push({slug:'ndjson-field-projection',title:'JSON Lines Field Projection',category:'Data & spreadsheets',
 description:'Keep chosen top-level fields in each JSON Lines object, one record per line. Leaves missing fields out, keeps explicit nulls and exact number digits, and stops at the first malformed line rather than exporting part of a file.',
 label:'JSON Lines objects',sample:'id,state\n{"id":9007199254740993,"state":"ready","note":"private"}\n{"id":2,"state":null}',
 run:projectNdjson,table:{settings:['Fields to keep (comma-separated)'],format:'jsonl'}});

tableTool('csv-header-contract-audit','CSV Header Contract Audit','Check a CSV export against a fixed expected header layout. Report missing, unexpected and misplaced columns at one-based positions without changing the file. Checks exact names and sequence, not cell values.',['Expected headers (comma-separated)'],'code,item,quantity\nitem,code,status\nTray,004,held',s=>{
 const {settings:[spec],csv}=tableParts(s,1),{headers:actual}=boundedComparisonTable(csv);
 const [expected,...extra]=strictDelimited(spec,',');
 if(extra.length||expected.some(x=>!x.trim())||new Set(expected).size!==expected.length)throw Error('Enter one CSV record of distinct nonblank expected headers.');
 const expectedPositions=new Map(expected.map((name,i)=>[name,i+1])),actualPositions=new Map(actual.map((name,i)=>[name,i+1]));
 const missing=expected.flatMap((name,i)=>actualPositions.has(name)?[]:[{header:name,expectedColumn:i+1}]);
 const unexpected=actual.flatMap((name,i)=>expectedPositions.has(name)?[]:[{header:name,actualColumn:i+1}]);
 const misplaced=expected.flatMap((name,i)=>{
  const found=actualPositions.get(name);
  return found&&found!==i+1?[{header:name,expectedColumn:i+1,actualColumn:found}]:[];
 });
 return pretty({conforms:!(missing.length||unexpected.length||misplaced.length),expectedColumns:expected.length,actualColumns:actual.length,missing,unexpected,misplaced});
},'json');

tableTool('csv-integer-width-audit','CSV Integer Width Audit','Check one CSV column against a signed or unsigned 8, 16, 32 or 64-bit integer range. Compare exact decimal digits without rounding. The report uses record numbers and does not include field values.',['Column header','Integer width (for example Signed 16)'],'reading\nSigned 16\nreading\n32767\n32768\n-32769',s=>{
 const {settings:[name,rawWidth],csv}=tableParts(s,2),{headers,rows}=boundedComparisonTable(csv);
 const i=comparisonColumns(headers,quoteCsv(name))[0];
 const width=rawWidth.trim().match(/^(Signed|Unsigned) (8|16|32|64)$/i);
 if(!width)throw Error('Use Signed or Unsigned followed by 8, 16, 32 or 64.');
 if(!rows.length)throw Error('Add at least one data record.');
 const signed=width[1].toLowerCase()==='signed',bits=Number(width[2]);
 const one=BigInt(1),zero=BigInt(0),bound=one<<BigInt(bits-(signed?1:0));
 const min=signed?-bound:zero,max=bound-one;
 const counts={valid:0,blank:0,notInteger:0,outOfRange:0},findings:{record:number;issue:'blank'|'notInteger'|'outOfRange'}[]=[];
 for(const [r,row] of rows.entries()){
  const field=row[i].trim();
  let issue:'blank'|'notInteger'|'outOfRange'|null=null;
  if(!field)issue='blank';
  else if(!/^[+-]?[0-9]+$/.test(field))issue='notInteger';
  else {
   const digits=field.replace(/^[+-]?0*/u,'')||'0';
   if(digits.length>20)issue='outOfRange';
   else {
    const value=BigInt(digits)*(field.startsWith('-')?-one:one);
    if(value<min||value>max)issue='outOfRange';
   }
  }
  counts[issue??'valid']++;
  if(issue&&findings.length<200)findings.push({record:r+1,issue});
 }
 return pretty({bits,signed,minimum:String(min),maximum:String(max),dataRecords:rows.length,counts,findings,omitted:rows.length-counts.valid-findings.length});
},'json');

function changeTableDelimiter(source:string){
 const {settings:[from,to],csv}=tableParts(source,2);
 if(!Object.hasOwn(dialects,from)||!Object.hasOwn(dialects,to)||from===to)throw Error('Choose two different delimiters.');
 const target=dialects[to],rows=strictDelimited(csv,dialects[from]);
 const literal=(val:string)=>{
  const prefix=val.normalize('NFKC');
  const trimmed=prefix.replace(/^[\p{White_Space}\p{Cf}]*/u,'');
  // Never silently rewrite private data or prepare spreadsheet formulas for execution.
  if(/^[\t\r\n]|^[=+@-]/u.test(prefix)||/^[=+@-]/u.test(trimmed)){
   if(!/^-[0-9]+(?:\.[0-9]+)?$/.test(prefix))return false;
  }
  return true;
 };
 const output=rows.map((row,i)=>row.map((val,j)=>{
  if(!literal(val))throw Error('Record '+(i+1)+', field '+(j+1)+' may be read as a spreadsheet formula or begins with a control separator. Correct it in the source or use a plain-text workflow.');
  return val===''||val.includes(target)||/["\r\n]|^\s|\s$/.test(val)?'"'+val.replace(/"/g,'""')+'"':val;
 }).join(target)).join('\r\n');
 return output+'\r\n';
}
type FieldKind='text'|'integer'|'decimal'|'date'|'boolean';
const supportedFieldKinds=new Set<FieldKind>(['text','integer','decimal','date','boolean']);
function readColumnRules(raw:string){
 let input:unknown;
 try{input=JSON.parse(raw);}catch{throw Error('Enter rules as one JSON object. Use the sample format shown below.');}
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!['fields','atMost'].includes(k)))throw Error('Use a JSON object with fields and optionally atMost.');
 const {fields,atMost=[]}=input as {fields?:unknown;atMost?:unknown};
 if(!Array.isArray(fields)||!fields.length||fields.length>16||!Array.isArray(atMost)||atMost.length>12)throw Error('Enter 1–16 typed fields and no more than 12 order checks.');
 const result=new Map<string,{kind:FieldKind;optional:boolean}>();
 for(const pair of fields){
  if(!Array.isArray(pair)||pair.length!==2||typeof pair[0]!=='string'||typeof pair[1]!=='string'||!pair[0].trim()||pair[0].length>100||result.has(pair[0]))throw Error('List each field once as ["header","type"].');
  const [key,type]=pair,optional=type.endsWith('?'),kind=(optional?type.slice(0,-1):type) as FieldKind;
  if(!supportedFieldKinds.has(kind))throw Error('Choose text, integer, decimal, date, or boolean; add ? for optional values.');
  result.set(key,{kind,optional});
 }
 const orders:[string,string][]=[];
 for(const check of atMost){
  if(!Array.isArray(check)||check.length!==2||typeof check[0]!=='string'||typeof check[1]!=='string'||check[0]===check[1])throw Error('List each order check as ["lower header","upper header"].');
  const a=result.get(check[0])?.kind,b=result.get(check[1])?.kind;
  const numeric=(kind?:FieldKind)=>kind==='integer'||kind==='decimal';
  if(!(numeric(a)&&numeric(b)||a==='date'&&b==='date'))throw Error('Order checks must compare two typed numbers or two typed dates.');
  if(orders.some(pair=>pair[0]===check[0]&&pair[1]===check[1]))throw Error('List each order check once.');
  orders.push([check[0],check[1]]);
 }
 return {fields:result,orders};
}
function csvValue(kind:FieldKind,val:string):string|bigint|undefined{
 if(kind==='text')return val.trim()?val:undefined;
 if(kind==='boolean')return val==='true'||val==='false'?val:undefined;
 if(kind==='date'){
  const m=val.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if(!m)return;
  const [,y,mo,d]=m.map(Number),leap=y%4===0&&(y%100!==0||y%400===0);
  return y>=1&&mo>=1&&mo<=12&&d>=1&&d<=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][mo-1]?val:undefined;
 }
 const m=val.match(/^(-?)(\d{1,12})(?:\.(\d{1,6}))?$/);
 if(!m||(kind==='integer'&&m[3]))return;
 const units=BigInt(m[2]+(m[3]??'').padEnd(6,'0'));
 return m[1]?-units:units;
}
function checkCsvFieldRules(source:string){
 const {settings:[schema],csv}=tableParts(source,1);
 if(schema.length>1900)throw Error('Use up to 1,900 characters of rules.');
 const {fields,orders}=readColumnRules(schema);
 const [headers,...rows]=strictDelimited(csv,',');
 if(!rows.length)throw Error('Enter at least one data record below the CSV header.');
 if(headers.some(v=>!v.trim())||new Set(headers).size!==headers.length)throw Error('Use distinct nonempty CSV headers.');
 const indices=new Map(headers.map((header,i)=>[header,i]));
 for(const key of fields.keys())if(!indices.has(key))throw Error('A rule points to a missing header: compare the spelling and case.');
 const issues:{record:number;columns:string[];problem:string}[]=[];
 let issueCount=0,invalidRecords=0;
 for(let i=0;i<rows.length;i++){
  const before=issueCount;
  function report(columns:string[],problem:string){
   if(issueCount<100)issues.push({record:i+1,columns,problem});
   issueCount++;
  }
  const values=new Map<string,bigint|string>();
  for(const [key,{kind,optional}] of fields){
   const val=rows[i][indices.get(key)!];
   if(!val){if(!optional)report([key],'Required value is empty');continue;}
   const parsed=csvValue(kind,val);
   if(parsed===undefined)report([key],'Expected '+kind);else values.set(key,parsed);
  }
  for(const [a,b] of orders){
   const first=values.get(a),second=values.get(b);
   if(first!==undefined&&second!==undefined&&first>second)report([a,b],'First field exceeds second field');
  }
  if(issueCount!==before)invalidRecords++;
 }
 return pretty({records:rows.length,invalidRecords,issueCount,issues,omitted:issueCount-issues.length});
}
tableTool('delimited-text-converter','Delimited text converter','Change comma, tab, semicolon or pipe separators in a quoted table. Keep cell text and multiline values intact.',['Source delimiter','Output delimiter'],'Semicolon\nComma\nid;note\n001;"Moved; late"',changeTableDelimiter);
tableTool('csv-field-rule-audit','CSV field rule audit','Check CSV field types and same-row relationships, such as a start date after its end date. Reports identify records but omit their values.',['JSON field rules'],'{"fields":[["start","date"],["end","date"]],"atMost":[["start","end"]]}\nstart,end\n2026-12-09,2026-12-10\n2026-12-13,2026-12-11',checkCsvFieldRules,'json');
function reviewCsv(source:string,settingCount=0){
 const {settings,csv}=tableParts(source,settingCount);
 const [headers,...rows]=strictDelimited(csv,',');
 if(headers.some(x=>!x.trim())||new Set(headers).size!==headers.length)throw Error('Use distinct, nonempty column headers.');
 if(!rows.length)throw Error('Add at least one data record.');
 return {settings,headers,rows};
}
tableTool('csv-sequence-gap-report','CSV Sequence Gap Report','Find missing consecutive number ranges in a CSV ID column using explicit inclusive bounds. Treat zero-padded IDs as numbers, count repeated and out-of-range records without echoing their values, and never edit the CSV.',['ID header','Expected first ID','Expected last ID'],'tag\n1\n10\ntag,checked\n0001,true\n0005,true\n0005,false\n0010,true',s=>{
 const {headers,rows,settings:[name,startText,endText]}=reviewCsv(s,3),col=column(headers,name);
 const valid=(v:string)=>/^\d{1,12}$/.test(v);
 if(![startText,endText].every(valid)||Number(startText)>Number(endText))throw Error('Enter ascending whole-number bounds of up to 12 digits, including zero.');
 const start=Number(startText),end=Number(endText),seen=new Set<number>();
 let outside=0,repeated=0;
 for(const [i,row] of rows.entries()){
  if(!valid(row[col]))throw Error('Data record '+(i+1)+' has an ID that is not 1–12 decimal digits.');
  const id=Number(row[col]);
  if(id<start||id>end){outside++;continue;}
  if(seen.has(id))repeated++;
  else seen.add(id);
 }
 const ordered=[...seen].sort((a,b)=>a-b),gaps:{from:number;through:number;count:number}[]=[];
 let next=start,gapCount=0;
 const record=(from:number,through:number)=>{gapCount++;if(gaps.length<100)gaps.push({from,through,count:through-from+1});};
 for(const id of ordered){if(id>next)record(next,id-1);next=id+1;}
 if(next<=end)record(next,end);
 return pretty({records:rows.length,expectedStart:start,expectedEnd:end,distinctSeen:seen.size,missing:end-start+1-seen.size,repeatedInRangeRecords:repeated,outOfRangeRecords:outside,gapCount,gaps,omittedGaps:gapCount-gaps.length});
},'json');
tableTool('csv-range-overlap-audit','CSV Range Overlap Audit','Find intersecting half-open whole-number ranges for the same resource, such as station time slots or shelf spans. Touching endpoints do not overlap. Reports one earlier intersecting record for each flag, not every pair, with no resource labels in the result.',['Resource header','Start header','End header'],'station\nstart\nend\nstation,start,end\nA,10,50\nA,20,30\nB,20,30\nA,45,55',source=>{
 const {headers,rows,settings}=reviewCsv(source,3),indices=settings.map(h=>column(headers,h));
 const [resource,start,end]=indices;
 if(new Set(indices).size!==3)throw Error('Choose three different columns for resource, start and end.');
 const groups=new Map<string,{start:number;end:number;record:number}[]>();
 const valid=(s:string)=>/^-?\d{1,12}$/u.test(s);
 for(const [i,row] of rows.entries()){
  const key=row[resource],a=row[start],b=row[end],record=i+1;
  if(!key.trim())throw Error('Data record '+record+' needs a resource label.');
  if(!valid(a)||!valid(b)||Number(a)>=Number(b))throw Error('Data record '+record+' needs ascending whole-number bounds of up to 12 digits.');
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key)!.push({start:Number(a),end:Number(b),record});
 }
 const findings:{record:number;conflictsWith:number;overlapLength:number}[]=[];
 let flagged=0,resourcesWithOverlaps=0;
 for(const group of groups.values()){
  group.sort((a,b)=>a.start-b.start||a.record-b.record);
  let previous=group[0],resourceFlagged=false;
  for(let i=1;i<group.length;i++){
   const current=group[i];
   if(current.start<previous.end){
    flagged++;resourceFlagged=true;
    if(findings.length<100)findings.push({record:current.record,conflictsWith:previous.record,overlapLength:Math.min(current.end,previous.end)-current.start});
   }
   if(current.end>previous.end)previous=current;
  }
  if(resourceFlagged)resourcesWithOverlaps++;
 }
 return pretty({records:rows.length,resources:groups.size,resourcesWithOverlaps,flaggedRecords:flagged,findings,omitted:flagged-findings.length});
},'json');
tableTool('csv-key-conflict-audit','CSV Key Conflict Audit','Find repeated keys with inconsistent values in selected fields. For each key, compare later records with its first record; report positions and field names without showing the key or cell values. Keeps source rows intact.',['Key headers','Fields that should agree'],'sku\nunit\nsku,unit\nA,kg\nA,kg\nB,ea\nA,lb',s=>{
 const {headers,rows,settings:[keyFields,checkFields]}=reviewCsv(s,2),keys=columns(headers,keyFields),checks=columns(headers,checkFields);
 const keySet=new Set(keys);
 if(checks.some(i=>keySet.has(i)))throw Error('Choose checked fields outside the key columns.');
 const firstByKey=new Map<string,{row:string[];record:number;conflict:boolean}>();
 const findings:{firstRecord:number;record:number;fields:string[]}[]=[];
 let skippedBlankKeys=0,conflictingGroups=0,conflictingRecords=0;
 for(const [index,row] of rows.entries()){
  const key=keys.map(i=>row[i]);
  if(key.some(x=>!x.trim())){skippedBlankKeys++;continue;}
  const id=JSON.stringify(key),record=index+1,first=firstByKey.get(id);
  if(!first){firstByKey.set(id,{row,record,conflict:false});continue;}
  const fields=checks.filter(i=>row[i]!==first.row[i]).map(i=>headers[i]);
  if(fields.length){
   conflictingRecords++;
   if(!first.conflict){first.conflict=true;conflictingGroups++;}
   if(findings.length<75)findings.push({firstRecord:first.record,record,fields});
  }
 }
 const result=pretty({records:rows.length,skippedBlankKeys,conflictingGroups,conflictingRecords,findings,omitted:conflictingRecords-findings.length});
 if(result.length>400000)throw Error('The report is too large. Use fewer or shorter column headers.');
 return result;
},'json');
list.push({slug:'mock-csv-generator',title:'Mock CSV Generator',category:'Data & spreadsheets',
 description:'Generate repeatable synthetic test records from a two-line CSV schema. Enter column names then types: id, date, integer, flag, tag or blank. Use a seed from 0 to 4294967295 and up to 500 rows. Do not enter real customer or employee data.',
 label:'CSV schema: names first, then types',sample:'3\n7\nrecord_id,active,team_label\nid,flag,tag',
 table:{settings:['Synthetic record count','Seed'],format:'csv'},
 run:s=>{
  const {settings:[countText,seedText],csv}=tableParts(s,2),count=Number(countText),seed=Number(seedText);
  if(!/^\d{1,3}$/.test(countText)||count<1||count>500)throw Error('Enter a record count from 1 to 500.');
  if(!/^\d{1,10}$/.test(seedText)||!Number.isInteger(seed)||seed>4294967295)throw Error('Enter a whole-number seed from 0 to 4294967295.');
  const [headers,types,...others]=strictDelimited(csv,',');
  if(!types||others.length||headers.length>24)throw Error('Enter exactly two schema records with at most 24 columns.');
  if(headers.some(h=>!/^[\p{L}\p{N}_][\p{L}\p{N}\p{M}_ -]{0,63}$/u.test(h))||new Set(headers).size!==headers.length)
   throw Error('Use distinct names of 1–64 letters, numbers, spaces, underscores or hyphens. Start each with a letter, number or underscore.');
  const supported=new Set(['id','date','integer','flag','tag','blank']);
  if(types.some(t=>!supported.has(t)))throw Error('Use type id, date, integer, flag, tag or blank exactly as shown.');
  let state=seed>>>0;
  const draw=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state>>>8;};
  const values=Array.from({length:count},(_,i)=>types.map(type=>{
   switch(type){
    case 'id':return 'SYN-'+String(i+1).padStart(4,'0');
    case 'date':return new Date(Date.UTC(2024,0,1+draw()%366)).toISOString().slice(0,10);
    case 'integer':return String(draw()%101-50);
    case 'flag':return draw()%2?'true':'false';
    case 'tag':return ['Sample-A','Sample-B','Sample-C','Sample-D'][draw()%4];
    default:return '';
   }
  }));
  return writeTable(headers,values);
 }});

// Compact representations derived from the same bounded JSON token scanner.
type InferredSchema={type?:string;properties?:Record<string,InferredSchema>;required?:string[];items?:InferredSchema;anyOf?:InferredSchema[]};
type InspectedNode={kind:string;value?:string|boolean;next:Map<string,InspectedNode>};
function inspectJsonTree(source:string){
 let root:InspectedNode|undefined,count=0;
 const nodes=new Map<string,InspectedNode>();
 const duplicates=inspectJsonStructure(source,(path,kind,value)=>{
  if(++count>4000)throw Error('Use JSON with at most 4,000 nodes.');
  const node={kind,value,next:new Map<string,InspectedNode>()};
  if(!path){root=node;nodes.set(path,node);return;}
  const split=path.lastIndexOf('/');
  const key=path.slice(split+1).replace(/~1/g,'/').replace(/~0/g,'~');
  nodes.get(path.slice(0,split))!.next.set(key,node);
  nodes.set(path,node);
 });
 if(duplicates.duplicateOccurrences)throw Error('Repeated object keys are ambiguous. Remove duplicates first.');
 return root!;
}
function inferDraftSchema(source:string){
 function visit(node:InspectedNode):InferredSchema{
  if(node.kind==='object'){
   const entries=[...node.next].sort(([a],[b])=>a<b?-1:a>b?1:0);
   return {type:'object',properties:Object.fromEntries(entries.map(([key,child])=>[key,visit(child)])),required:entries.map(([key])=>key)};
  }
  if(node.kind==='array'){
   const alternatives=new Map<string,InferredSchema>();
   for(const child of node.next.values()){
    const schema=visit(child);
    alternatives.set(JSON.stringify(schema),schema);
   }
   if(!alternatives.size)return {type:'array'};
   const found=[...alternatives.values()];
   return {type:'array',items:found.length===1?found[0]:{anyOf:found}};
  }
  const type=node.kind==='number'&&/^-?\d+$/.test(String(node.value))?'integer':node.kind;
  return {type};
 }
 const schema=JSON.stringify({$schema:'https://json-schema.org/draft/2020-12/schema',...visit(inspectJsonTree(source))},null,2);
 if(schema.length>400000)throw Error('The inferred schema is too large. Try a smaller sample.');
 return schema;
}
function flattenPointerJson(source:string){
 const entries:{path:string;kind:string;value?:string|boolean|null}[]=[];
 let size=0;
 const inspected=inspectJsonStructure(source,(path,kind,value)=>{
  if(entries.length>=4000||(size+=path.length+(typeof value==='string'?value.length:8))>340000)throw Error('Use a smaller JSON document; the flat index is too large.');
  entries.push({path,kind,...(kind==='null'?{value:null}:value!==undefined?{value}:{})});
 });
 if(inspected.duplicateOccurrences)throw Error('Repeated object keys are ambiguous. Remove duplicates first.');
 const out=pretty(entries);
 if(out.length>500000)throw Error('Use a smaller JSON document; the flat index is too large.');
 return out;
}
function pointerParts(path:string){
 if(path==='')return [];
 if(!path.startsWith('/')||path.length>4096||/~(?![01])/u.test(path))throw Error('Use a JSON Pointer starting with /, escaping ~ as ~0 and / as ~1.');
 const segments=path.slice(1).split('/');
 if(segments.length>96)throw Error('Use at most 96 pointer levels.');
 return segments.map(key=>key.replace(/~1/g,'/').replace(/~0/g,'~'));
}
const arrayPosition=/^(?:0|[1-9]\d{0,3})$/u;
const jsonNumberLexeme=/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/u;
function displayJsonTree(node:InspectedNode){
 const chunks:string[]=[];
 let size=0;
 function push(part:string){size+=part.length;if(size>450000)throw Error('The formatted result is too large. Try a smaller selection.');chunks.push(part);}
 function walk(current:InspectedNode,depth:number){
  const array=current.kind==='array',object=current.kind==='object';
  if(!array&&!object){
   push(current.kind==='number'?String(current.value):current.kind==='null'?'null':JSON.stringify(current.value));
   return;
  }
  push(array?'[':'{');
  const indent='  '.repeat(depth),childIndent=indent+'  ';
  const entries=[...current.next];
  if(array)entries.sort(([a],[b])=>Number(a)-Number(b));
  for(const [i,[key,child]] of entries.entries()){
   push((i?',':'')+'\n'+childIndent);
   if(object)push(JSON.stringify(key)+': ');
   walk(child,depth+1);
  }
  if(entries.length)push('\n'+indent);
  push(array?']':'}');
 }
 walk(node,0);
 return chunks.join('');
}
function restorePointerJson(source:string){
 if(inspectJsonStructure(source).duplicateOccurrences)throw Error('Repeated index property names are ambiguous. Remove duplicates first.');
 const index:unknown=JSON.parse(source);
 if(!Array.isArray(index)||!index.length||index.length>4000)throw Error('Enter a typed pointer index with 1–4,000 entries.');
 const nodes=new Map<string,InspectedNode>();
 for(const [i,raw] of index.entries()){
  function invalid(){return Error('Index entry '+(i+1)+' has an invalid type or value. Use the typed flatten output.');}
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||typeof raw.path!=='string'||typeof raw.kind!=='string'||Object.keys(raw).some(k=>!['path','kind','value'].includes(k)))
   throw invalid();
  const {path,kind,value}=raw;
  pointerParts(path);
  if(nodes.has(path))throw Error('Index entry '+(i+1)+' repeats a pointer.');
  const valid=kind==='number'?typeof value==='string'&&jsonNumberLexeme.test(value):kind==='string'?typeof value==='string':
   kind==='boolean'?typeof value==='boolean':kind==='null'?value===null:['array','object'].includes(kind)&&!Object.hasOwn(raw,'value');
  if(!valid)throw invalid();
  nodes.set(path,{kind,...(kind!=='null'&&value!==undefined?{value}:{}),next:new Map()});
 }
 const root=nodes.get('');
 if(!root)throw Error('Include the root entry with an empty path.');
 for(const [path,node] of nodes){
  if(!path)continue;
  const split=path.lastIndexOf('/'),parent=nodes.get(path.slice(0,split)),key=pointerParts(path.slice(split))[0];
  if(!parent||!['array','object'].includes(parent.kind))throw Error('Each non-root entry needs an existing object or array parent.');
  if(parent.kind==='array'&&!arrayPosition.test(key))throw Error('Array entry keys must be nonnegative indices without leading zeros.');
  parent.next.set(key,node);
 }
 for(const node of nodes.values()){
  if(node.kind==='array'){
   for(let i=0;i<node.next.size;i++)if(!node.next.has(String(i)))throw Error('Array indices must be contiguous, starting at zero.');
  }
 }
 return displayJsonTree(root);
}
function extractPointerJson(source:string){
 const first=source.indexOf('\n');
 if(first<0)throw Error('Enter a pointer on the first line, then the JSON document. Use ROOT for the entire document.');
 const selector=source.slice(0,first).replace(/\r$/u,'');
 if(!selector)throw Error('Enter a pointer, or ROOT for the entire document.');
 const parts=selector==='ROOT'?[]:pointerParts(selector);
 let node=inspectJsonTree(source.slice(first+1));
 for(const [i,key] of parts.entries()){
  if(node.kind==='array'&&!arrayPosition.test(key))throw Error('Array index at pointer step '+(i+1)+' must be a zero-based index without leading zeros.');
  const next=node.next.get(key);
  if(!next)throw Error('No value was found at pointer step '+(i+1)+'. Check spelling and zero-based array positions.');
  node=next;
 }
 return displayJsonTree(node);
}
add('json-pointer-unflatten','JSON Pointer Unflatten','Developer','Rebuild nested JSON from this site’s typed pointer index. Keeps empty arrays and objects, literal property names, and number tokens without rounding. Dot-path maps are not supported.','[{"path":"","kind":"object"},{"path":"/items","kind":"array"},{"path":"/items/0","kind":"number","value":"9007199254740993"}]',restorePointerJson,'Typed JSON pointer index');
add('json-pointer-extract','JSON Pointer Extract','Developer','Enter a JSON Pointer on the first line, or ROOT for the whole document; put the JSON below. Copy or download the exact matching value, preserving number tokens. No wildcard, filtering or JSONPath expressions.','/records/0/id\n{"records":[{"id":9007199254740993},{"id":24}]}',extractPointerJson,'JSON Pointer on line one; document below');
function mergePatchJson(source:string){
 const envelope=inspectJsonTree(source),target=envelope.next.get('target'),patch=envelope.next.get('patch');
 if(envelope.kind!=='object'||envelope.next.size!==2||!target||!patch)throw Error('Enter exactly two named JSON fields: target and patch.');
 function apply(current:InspectedNode|undefined,change:InspectedNode):InspectedNode{
  if(change.kind!=='object')return change;
  const next=current?.kind==='object'?new Map(current.next):new Map<string,InspectedNode>();
  for(const [name,value] of change.next){
   if(value.kind==='null')next.delete(name);
   else next.set(name,apply(next.get(name),value));
  }
  return {kind:'object',next};
 }
 return displayJsonTree(apply(target,patch));
}
add('json-merge-patch','JSON Merge Patch','Developer','Preview an RFC 7396 merge patch from a JSON object with target and patch fields. Null members remove keys; arrays are replaced as a whole. Nothing is written back to a file or API.','{"target":{"region":"test","data":[1,2]},"patch":{"region":null,"data":[3],"visible":false}}',mergePatchJson,'JSON object containing target and patch');

function previewJsonPatch(source:string){
 const envelope=inspectJsonTree(source),target=envelope.next.get('target'),patch=envelope.next.get('patch');
 if(envelope.kind!=='object'||envelope.next.size!==2||!target||patch?.kind!=='array')throw Error('Use exactly target and patch fields; patch must be an array of operations.');
 if(patch.next.size>100)throw Error('Use at most 100 operations.');
 let compared=0;
 function numberKey(v:string){
  const [,minus,integer,fraction='',exponent='0']=/^(-?)(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i.exec(v)!;
  const digits=(integer+fraction).replace(/^0+/,'');
  if(!digits)return '0';
  if(exponent.replace(/^[+-]/,'').length>11)throw Error('Test supports number exponents up to 11 digits.');
  const significant=digits.replace(/0+$/,'');
  return minus+significant+'e'+(BigInt(exponent)-BigInt(fraction.length)+BigInt(digits.length-significant.length));
 }
 function equal(a:InspectedNode,b:InspectedNode):boolean{
  if(++compared>40000)throw Error('The equality check is too large. Reduce the patch.');
  if(a===b)return true;
  if(a.kind!==b.kind||a.next.size!==b.next.size)return false;
  if(a.kind==='number')return numberKey(String(a.value))===numberKey(String(b.value));
  if(a.value!==b.value)return false;
  return [...a.next].every(([k,x])=>{const y=b.next.get(k);return !!y&&equal(x,y);});
 }
 function index(k:string,count:number,addItem:boolean){
  if(k==='-'&&addItem)return count;
  if(!arrayPosition.test(k)||Number(k)>=(count+(addItem?1:0)))throw Error('No valid array position at that path.');
  return Number(k);
 }
 function lookup(node:InspectedNode,parts:string[]){
  let curr=node;
  for(const k of parts){
   const child=curr.kind==='array'?curr.next.get(String(index(k,curr.next.size,false))):curr.next.get(k);
   if(!child)throw Error('The operation refers to a missing path.');
   curr=child;
  }
  return curr;
 }
 function edit(node:InspectedNode,parts:string[],mode:'add'|'remove'|'replace',value?:InspectedNode,depth=0):InspectedNode{
  if(!parts.length){
   if(!value)throw Error('Removing the whole document is not supported in this preview.');
   return value;
  }
  if(depth>=96)throw Error('Use at most 96 pointer levels.');
  const [key,...rest]=parts;
  if(node.kind==='array'){
   const list=[...node.next.values()],pos=index(key,list.length,!rest.length&&mode==='add');
   if(rest.length)list[pos]=edit(list[pos],rest,mode,value,depth+1);
   else if(mode==='add')list.splice(pos,0,value!);
   else if(mode==='remove')list.splice(pos,1);
   else list[pos]=value!;
   return {kind:'array',next:new Map(list.map((v,i)=>[String(i),v]))};
  }
  if(node.kind!=='object')throw Error('The operation needs an object or array parent.');
  const next=new Map(node.next),existing=next.get(key);
  if(!existing&&(rest.length||mode!=='add'))throw Error('The operation refers to a missing path.');
  if(rest.length)next.set(key,edit(existing!,rest,mode,value,depth+1));
  else if(mode==='remove')next.delete(key);
  else next.set(key,value!);
  return {kind:'object',next};
 }
 function boundedDepth(node:InspectedNode,memo=new Map<InspectedNode,number>()):number{
  if(memo.has(node))return memo.get(node)!;
  let depth=0;
  for(const child of node.next.values())depth=Math.max(depth,1+boundedDepth(child,memo));
  if(depth>96)throw Error('The patched result exceeds 96 levels.');
  memo.set(node,depth);
  return depth;
 }
 let result=target;
 for(const [i,operation] of [...patch.next.values()].entries()){
  try{
   const op=operation.next.get('op'),path=operation.next.get('path');
   if(operation.kind!=='object'||op?.kind!=='string'||path?.kind!=='string')throw Error('Include string op and path fields.');
   const parts=pointerParts(String(path.value)),value=operation.next.get('value');
   switch(op.value){
    case 'add':case 'replace':
     if(!value)throw Error('This operation requires a value field.');
     result=edit(result,parts,op.value,value);
     break;
    case 'remove':
     result=edit(result,parts,'remove');
     break;
    case 'test':
     if(!value||!equal(lookup(result,parts),value))throw Error('The test did not match.');
     break;
    case 'move':case 'copy':{
     const from=operation.next.get('from');
     if(from?.kind!=='string')throw Error('This operation requires a string from field.');
     const fromParts=pointerParts(String(from.value)),moved=lookup(result,fromParts);
     if(op.value==='move'){
      if(parts.length>fromParts.length&&fromParts.every((key,j)=>parts[j]===key))throw Error('A value cannot be moved inside itself.');
      if(parts.length===fromParts.length&&fromParts.every((key,j)=>parts[j]===key))break;
      if(!parts.length){result=moved;break;}
      result=edit(result,fromParts,'remove');
     }
     result=edit(result,parts,'add',moved);
     break;
    }
    default:throw Error('Use add, remove, replace, move, copy or test.');
   }
   boundedDepth(result);
  }catch(e){throw Error('Operation '+(i+1)+': '+(e instanceof Error?e.message:'could not apply the operation.'));}
 }
 return displayJsonTree(result);
}
add('json-patch-preview','JSON Patch Preview','Developer','Preview up to 100 RFC 6902 operations in order (add, remove, replace, move, copy and test). Paste a JSON object with target and patch fields. Any invalid operation stops the preview; removing the whole document is not supported. No files or APIs are changed.','{"target":{"colors":["red","blue"]},"patch":[{"op":"test","path":"/colors/0","value":"red"},{"op":"add","path":"/colors/-","value":"green"}]}',previewJsonPatch,'JSON object containing target and patch');

export function jsonArrayShapeProfile(source:string){
 const root=inspectJsonTree(source);
 if(root.kind!=='array'||!root.next.size)throw Error('Enter a nonempty JSON array of objects.');
 const fields=new Map<string,{present:number;types:Record<string,number>}>();
 for(const [index,row] of root.next){
  if(row.kind!=='object')throw Error('Array record '+(Number(index)+1)+' is not an object.');
  for(const [name,node] of row.next){
   let counts=fields.get(name);
   if(!counts){
    if(fields.size>=150)throw Error('Use at most 150 distinct top-level field names.');
    if(name.length>160)throw Error('Use field names of at most 160 characters.');
    counts={present:0,types:{}};fields.set(name,counts);
   }
   counts.present++;counts.types[node.kind]=(counts.types[node.kind]??0)+1;
  }
 }
 return pretty({records:root.next.size,fields:[...fields].map(([field,counts])=>({field,present:counts.present,missing:root.next.size-counts.present,types:counts.types}))});
}
add('json-array-shape-profile','JSON Array Shape Profile','Developer','Profile top-level field presence and observed JSON types across an array of objects. Reports field names and counts, not values. Null is present and counted separately from missing. Does not infer a schema or inspect nested fields.','[{"id":1,"tag":null},{"id":2,"tag":"draft"},{"id":3}]',jsonArrayShapeProfile,'JSON array of objects');

function sqliteInClause(source:string){
 const lineEnd=source.indexOf('\n');
 if(lineEnd<0)throw Error('Enter Text or Integer on line one, then one value per line.');
 const mode=source.slice(0,lineEnd).replace(/\r$/u,'');
 if(mode!=='Text'&&mode!=='Integer')throw Error('Choose Text or Integer on the first line.');
 const values=source.slice(lineEnd+1).replace(/\r\n/g,'\n').split('\n');
 if(values.at(-1)==='')values.pop();
 if(!values.length||values.length>500)throw Error('Enter 1–500 values.');
 const out=values.map((value,i)=>{
  if(!value.length||value.length>1800||/[\x00-\x1F\x7F\uD800-\uDFFF]/u.test(value))
   throw Error('Value line '+(i+1)+' must be nonempty and up to 1,800 characters, with no controls or unpaired surrogates.');
  if(mode==='Text')return "'"+value.replace(/'/g,"''")+"'";
  if(!/^(?:0|-?[1-9]\d{0,18})$/u.test(value))throw Error('Value line '+(i+1)+' must be a whole integer without spaces, plus signs or leading zeros. Use Text for identifiers.');
  const parsed=BigInt(value);
  if(parsed<BigInt('-9223372036854775808')||parsed>BigInt('9223372036854775807'))throw Error('Integer on value line '+(i+1)+' is outside the SQLite signed 64-bit range.');
  return value;
 });
 const result='IN ('+out.join(', ')+')';
 if(result.length>400000)throw Error('The clause is too large. Use fewer values.');
 return result;
}
add('sqlite-in-clause-maker','SQLite IN Clause Maker','Developer','Turn up to 500 values into a SQLite IN clause. Put Text or Integer on line one, then one value per line. This emits text only; use bound parameters for dynamic application queries.','Text\n001\ncafé\nO’Reilly\nO\'Reilly',sqliteInClause,'Text or Integer on line one; values below');
function csvToSqliteInserts(source:string){
 const {settings:[table],csv}=tableParts(source,1);
 const identifier=/^[A-Za-z_][A-Za-z_0-9]{0,62}$/;
 if(!identifier.test(table)||/^sqlite_/i.test(table))throw Error('Use a simple SQLite table name, up to 63 ASCII letters, digits and underscores. It cannot start with a digit or sqlite_.');
 if(/[\u0000\ud800-\udfff]/u.test(csv))throw Error('The CSV contains a NUL or an invalid Unicode character.');
 const [headers,...rows]=strictDelimited(csv,',');
 if(headers.length>100||headers.some(h=>!identifier.test(h))||new Set(headers.map(h=>h.toLowerCase())).size!==headers.length)throw Error('Use up to 100 distinct, simple ASCII column names. SQLite names are case-insensitive.');
 if(!rows.length||rows.length>1000)throw Error('Enter between 1 and 1,000 data rows.');
 const prefix='INSERT INTO "'+table+'" ('+headers.map(h=>'"'+h+'"').join(', ')+') VALUES (';
 const inserts:string[]=[];
 let outputSize=0;
 for(const row of rows){
  const line=prefix+row.map(v=>"'"+v.replace(/'/g,"''")+"'").join(', ')+');';
  outputSize+=line.length+1;
  if(outputSize>600000)throw Error('The generated SQL is too large. Split your CSV into smaller batches.');
  inserts.push(line);
 }
 return inserts.join('\n')+'\n';
}
add('json-schema-generator','JSON Schema Generator','Developer','Infer a draft 2020-12 schema from sample JSON. Reports observed types and object keys without echoing sample values.','{"item":"test","quantity":2,"tags":["example"]}',inferDraftSchema,'Sample JSON');
add('json-pointer-flatten','JSON Pointer Flatten','Developer','Index every JSON value and container by its escaped JSON Pointer. Preserves empty containers and the spelling of numbers.','{"order":{"items":["tea",null]},"a/b":9007199254740993}',flattenPointerJson,'Nested JSON');
tableTool('csv-to-sqlite-inserts','CSV to SQLite INSERT','Generate reviewed SQLite INSERT statements for an existing table. Every CSV cell is a quoted text literal, including empty fields.',['SQLite table name'],"inventory\ncode,note\n001,Owner's copy",csvToSqliteInserts,'sql');

function repeatedWordPhrases(source:string){
 const rows=lines(source);
 if(rows.length>4000||rows.some(row=>row.length>1600))throw Error('Use at most 4,000 lines and 1,600 characters on each line.');
 const found=new Map<string,{phrase:string;count:number;firstLines:number[]}>();
 let wordsSeen=0;
 for(let i=0;i<rows.length;i++){
  const row=rows[i],words=[...row.matchAll(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’\-][\p{L}\p{N}][\p{L}\p{M}\p{N}]*)*/gu)];
  if((wordsSeen+=words.length)>20000)throw Error('Use at most 20,000 words.');
  for(let j=0;j<words.length;j++){
   const phrase:string[]=[];
   for(let k=j;k<Math.min(j+3,words.length);k++){
    const word=words[k];
    if(k>j&&!/^[ \t]+$/.test(row.slice(words[k-1].index+words[k-1][0].length,word.index)))break;
    phrase.push(word[0].normalize('NFC').toLowerCase().replace(/’/g,"'"));
    if(k===j)continue;
    const key=phrase.join(' ');
    const current=found.get(key);
    if(current){
     current.count++;
     if(current.firstLines.length<5)current.firstLines.push(i+1);
    }else found.set(key,{phrase:key,count:1,firstLines:[i+1]});
   }
  }
 }
 const repeated=[...found.values()].filter(x=>x.count>1).sort((a,b)=>b.count-a.count||(a.phrase<b.phrase?-1:1));
 return pretty({repeatedPhrases:repeated.length,phrases:repeated.slice(0,100),omitted:Math.max(0,repeated.length-100)});
}
function neutralQuotes(source:string){
 return source.replace(/[‘’“”]/g,q=>q==='‘'||q==='’'?"'":'"');
}
function markdownReferenceAudit(source:string){
 const definitions=new Map<string,number[]>(),uses=new Map<string,number[]>();
 const key=(label:string)=>label.trim().replace(/[ \t]+/g,' ').toLowerCase();
 function remember(target:Map<string,number[]>,label:string,line:number){
  const normalized=key(label);
  if(!normalized)return;
  const existing=target.get(normalized);
  if(existing){
   if(existing.at(-1)!==line)existing.push(line);
  }else target.set(normalized,[line]);
 }
 for(const {text,line} of plainMarkdownLines(source)){
  if(/^(?: {4}|\t| {0,3}>)/.test(text))continue;
  const def=text.match(/^ {0,3}\[([A-Za-z0-9][A-Za-z0-9_ .:\t-]{0,79})\]:[ \t]+(?:<[^<>\s]+>|[^<>\s]+)[ \t]*$/);
  if(def){remember(definitions,def[1],line);if(definitions.size+uses.size>600)throw Error('Use at most 600 distinct reference label entries.');continue;}
  // Avoid accepting malformed/multiline definition candidates as regular usages.
  if(/^ {0,3}\[[^\]]+\]:/.test(text))continue;
  for(const match of markdownWithoutInlineCode(text).matchAll(/(?<![!\\[])(?:\[[^\[\]\\<>]{1,160}\])\[([A-Za-z0-9][A-Za-z0-9_ .:\t-]{0,79})\]/g)){
   remember(uses,match[1],line);
  }
  if(definitions.size+uses.size>600)throw Error('Use at most 600 distinct reference label entries.');
 }
 const duplicateDefinitions=[...definitions].filter(([,entries])=>entries.length>1).map(([label,locations])=>({label,lines:locations}));
 const missingDefinitions=[...uses].filter(([label])=>!definitions.has(label)).map(([label,locations])=>({label,lines:locations}));
 // Only report actual matches. A definition can still be used with a shortcut the tool ignores.
 const explicitMatches=[...uses].filter(([label])=>definitions.has(label)).map(([label,locations])=>({label,referenceLines:locations,firstDefinitionLine:definitions.get(label)![0]}));
 return pretty({duplicateDefinitions,missingDefinitions,explicitMatches});
}
add('straighten-smart-quotes','Smart Quotes to Straight','Text','Replace four common curly quotation marks with straight quotes without changing dashes, prime symbols or other text.','“It’s ready,” she said.',neutralQuotes,'Text with curly quotes');
add('repeated-phrase-finder','Repeated Phrase Finder','Text','Find two- and three-word phrases used more than once on the same or different lines. Counts case-insensitively and does not cross punctuation or line breaks.','Draft review starts now.\nA draft review follows.',repeatedWordPhrases,'Text to check for repeated phrases');
add('markdown-reference-link-audit','Markdown Reference Link Audit','Text','Find missing definitions and duplicates for simple explicit Markdown reference links. Does not open link destinations.','Read [the guide][guide].\n\n[guide]: /docs/setup',markdownReferenceAudit,'Markdown with explicit references');
/** Three private operational reports with exact integer arithmetic. */
function operationRows(csv:string,header:string){
 const [keys,...rows]=strictDelimited(csv,',');
 if(keys.join(',')!==header||keys.length!==header.split(',').length||!rows.length||rows.length>1000)
  throw Error('Use 1–1,000 records and this exact CSV header: '+header+'.');
 return rows;
}
function operationDate(v:string){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||v<'1900-01-01')throw Error('Enter a valid calendar date from 1900 in YYYY-MM-DD form.');
 const time=Date.parse(v);
 if(!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==v)throw Error('Enter a valid calendar date from 1900 in YYYY-MM-DD form.');
 return time/86400000;
}
function operationMoney(value:string,allowZero=false){
 const match=/^(0|[1-9]\d{0,7})(?:\.(\d{1,2}))?$/.exec(value);
 if(!match)throw Error('Amounts need up to eight whole digits and at most two decimal places. Use one currency, without symbols or thousands separators.');
 const minor=Number(match[1])*100+Number((match[2]??'').padEnd(2,'0'));
 if(minor===0&&!allowZero)throw Error('Enter positive outstanding balances only.');
 return minor;
}
function operationAmount(minor:number){return Math.floor(minor/100)+'.'+String(minor%100).padStart(2,'0');}
function supplierDeliveryScorecard(csv:string){
 const group=new Map<string,{deliveries:number;onTime:number;late:number;totalLateDays:number;longestLateDays:number}>();
 for(const [supplier,promised,received] of operationRows(csv,'supplier,promised,received')){
  if(!supplier.trim()||supplier.length>80||/[\p{Cc}\p{Cf}]/u.test(supplier))throw Error('Each supplier needs a name of at most 80 characters without line breaks or control marks.');
  const days=operationDate(received)-operationDate(promised),row=group.get(supplier)??{deliveries:0,onTime:0,late:0,totalLateDays:0,longestLateDays:0};
  row.deliveries++;
  if(days>0){row.late++;row.totalLateDays+=days;row.longestLateDays=Math.max(row.longestLateDays,days);}
  else row.onTime++;
  group.set(supplier,row);
 }
 return pretty([...group].map(([supplier,row])=>({supplier,...row,onTimePercent:Math.round(row.onTime*10000/row.deliveries)/100})));
}
function invoiceAgingSnapshot(source:string){
 const {settings:[asOf],csv}=tableParts(source,1);
 const cutoff=operationDate(asOf);
 const buckets=['not overdue','1–30 days','31–60 days','61–90 days','91+ days'].map(bucket=>({bucket,invoices:0,total:0}));
 let total=0;
 for(const [due,balance] of operationRows(csv,'due,balance')){
  const age=cutoff-operationDate(due),amount=operationMoney(balance);
  const slot=buckets[age<=0?0:age<=30?1:age<=60?2:age<=90?3:4];
  slot.invoices++;slot.total+=amount;total+=amount;
 }
 return pretty({asOf,total:operationAmount(total),buckets:buckets.map(({bucket,invoices,total})=>({bucket,invoices,balance:operationAmount(total)}))});
}
function bestBulkPackCombination(source:string){
 const {settings:[targetRaw],csv}=tableParts(source,1);
 const qty=(s:string)=>{if(!/^[1-9]\d{0,4}$/.test(s))throw Error('Use whole quantities between 1 and 99,999.');return Number(s);};
 const target=qty(targetRaw),options=operationRows(csv,'units,cost');
 if(options.length!==2)throw Error('Enter exactly two pack options.');
 const [[a,ac],[b,bc]]=options.map(([units,cost])=>[qty(units),operationMoney(cost,true)]);
 let best:{aPacks:number;bPacks:number;units:number;total:number}|undefined;
 for(let x=0;x<=Math.ceil(target/a);x++){
  const y=Math.ceil(Math.max(0,target-x*a)/b),units=x*a+y*b,total=x*ac+y*bc;
  if(!best||total<best.total||(total===best.total&&(units<best.units||(units===best.units&&x+y<best.aPacks+best.bPacks))))
   best={aPacks:x,bPacks:y,units,total};
 }
 const {aPacks,bPacks,units,total}=best!;
 return pretty({target,aPacks,bPacks,units,surplus:units-target,total:operationAmount(total)});
}
tableTool('supplier-delivery-scorecard','Supplier Delivery Scorecard','Compare completed delivery promises with actual arrival dates by supplier; get on-time counts and late days.',[],'supplier,promised,received\nNorth,2026-06-10,2026-06-09\nNorth,2026-06-11,2026-06-14',supplierDeliveryScorecard,'json');
tableTool('invoice-aging-snapshot','Invoice Aging Snapshot','Group outstanding invoice balances by calendar days past their due date on a chosen date.',['Report date (YYYY-MM-DD)'],'2026-04-01\ndue,balance\n2026-04-01,125.50\n2026-03-02,74.50',invoiceAgingSnapshot,'json');
tableTool('pack-quantity-optimizer','Pack Quantity Optimizer','Find the least-cost mix of two purchasable pack sizes to cover a whole-unit target.',['Required quantity'],'13\nunits,cost\n8,11\n5,9',bestBulkPackCombination,'json');

function seededLineShuffle(source:string){
 const rows=lines(source);
 const seed=rows.shift()?.trim()??'';
 if(!/^[0-9]{1,10}$/.test(seed)||Number(seed)<1||Number(seed)>4294967295)throw Error('Use a whole-number seed from 1 to 4,294,967,295 on the first line.');
 const trailing=rows.at(-1)==='';
 if(trailing)rows.pop();
 if(rows.length<2||rows.length>5000||!rows.some(row=>row.trim()))throw Error('Enter 2 to 5,000 lines, including at least one nonblank line.');
 let state=Number(seed);
 for(let i=rows.length-1;i>0;i--){
  state^=state<<13;state^=state>>>17;state^=state<<5;
  const j=Math.floor((state>>>0)*(i+1)/4294967296);
  [rows[i],rows[j]]=[rows[j],rows[i]];
 }
 return rows.join('\n')+(trailing?'\n':'');
}
function markdownHeadingDepthAudit(source:string){
 const skips:{line:number;previous:number;current:number}[]=[];
 let headings=0,previous:number|undefined;
 for(const {text,line} of plainMarkdownLines(source)){
  const match=text.match(/^ {0,3}(#{1,6})[ \t]+(?!#+[ \t]*$)\S/);
  if(!match)continue;
  const current=match[1].length;
  if(previous!==undefined&&current>previous+1)skips.push({line,previous,current});
  previous=current;headings++;
 }
 if(!headings)throw Error('Enter Markdown with at least one nonempty # heading.');
 return pretty({headings,skips:skips.slice(0,150),omitted:Math.max(0,skips.length-150)});
}
function glossaryCoverage(source:string){
 const rows=lines(source);
 const split=rows.indexOf('---');
 if(split<1||split>40||!rows.slice(split+1).some(row=>row.trim()))throw Error('Enter 1 to 40 terms, a line containing only ---, then the text to check.');
 const normalize=(s:string)=>s.normalize('NFC').toLowerCase().normalize('NFC');
 const glossary=rows.slice(0,split).map(term=>normalize(term.trim()).replace(/[ \t]+/g,' '));
 if(glossary.some(term=>term.length>80||!/^[\p{L}\p{M}\p{N}]+(?:[ -][\p{L}\p{M}\p{N}]+)*$/u.test(term))||new Set(glossary).size!==glossary.length)throw Error('Use distinct terms of 1 to 80 characters: letters or numbers, optionally joined by spaces or hyphens.');
 const checks=glossary.map(term=>({term,count:0,lines:[] as number[],pattern:new RegExp('(?<![\\p{L}\\p{M}\\p{N}_])'+term.replace(/ /g,'[ \\t]+')+'(?![\\p{L}\\p{M}\\p{N}_])','gu')}));
 for(let index=split+1;index<rows.length;index++){
  const text=normalize(rows[index]);
  for(const entry of checks){
   entry.pattern.lastIndex=0;let found=0;
   while(entry.pattern.exec(text))found++;
   if(found&&entry.lines.length<20)entry.lines.push(index-split);
   entry.count+=found;
  }
 }
 return pretty({terms:checks.map(({term,count,lines})=>({term,count,lines})),missing:checks.filter(t=>!t.count).map(t=>t.term)});
}
add('shuffle-lines','Seeded Line Shuffle','Text','Reorder entire lines using a seed. Preserves duplicates and internal blank lines, standardizes line endings to LF, and is not for security or prize drawings.','1\nFern\nIvy\nMoss\nOak',seededLineShuffle,'Seed first, then one item per line');
add('markdown-heading-depth-audit','Markdown Heading Depth Audit','Text','Find downward jumps that skip a heading level in plain # headings. Ignores fences and comments, and does not check Setext headings or rendered accessibility.','# Quick start\n### Install',markdownHeadingDepthAudit,'Markdown to audit');
add('glossary-coverage','Glossary Coverage Checker','Text','Check a list of required terms against pasted text. Counts exact whole-word or same-line phrase matches regardless of case; it does not check spelling variants or meaning.','access code\nwelcome\n---\nYour access code is ready.',glossaryCoverage,'One term per line, then ---, then text');

const smallNumberWords=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
const tensNumberWords=['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
function amountGroupWords(n:number):string{
 if(n<20)return smallNumberWords[n];
 if(n<100)return tensNumberWords[Math.floor(n/10)]+(n%10?'-'+smallNumberWords[n%10]:'');
 return smallNumberWords[Math.floor(n/100)]+' hundred'+(n%100?' '+amountGroupWords(n%100):'');
}
function chequeAmountWords(source:string){
 const rows=lines(source.trim());
 const currency=rows[0]?.trim().toUpperCase();
 if(rows.length!==2||(currency!=='INR'&&currency!=='USD'))throw Error('Put INR or USD on line 1 and the amount on line 2.');
 const match=rows[1].trim().match(/^([0-9]{1,9})(?:\.([0-9]{1,2}))?$/);
 if(!match)throw Error('Enter a nonnegative amount with up to nine whole digits and at most two decimal places, without commas or a currency symbol.');
 const whole=Number(match[1]),minor=Number((match[2]??'').padEnd(2,'0'));
 const groups:readonly [number,string][]=currency==='INR'?[[10000000,'crore'],[100000,'lakh'],[1000,'thousand']]:[[1000000,'million'],[1000,'thousand']];
 const phrase=[];let rest=whole;
 for(const [size,label] of groups){
  const quotient=Math.floor(rest/size);
  if(quotient)phrase.push(amountGroupWords(quotient)+' '+label);
  rest%=size;
 }
 if(rest||!phrase.length)phrase.push(amountGroupWords(rest));
 const unit=currency==='INR'?(whole===1?'rupee':'rupees'):(whole===1?'dollar':'dollars');
 const sub=currency==='INR'?(minor===1?'paisa':'paise'):(minor===1?'cent':'cents');
 return (phrase.join(' ')+' '+unit+(minor?' and '+amountGroupWords(minor)+' '+sub:'')+' only').replace(/^[a-z]/,c=>c.toUpperCase());
}
function markdownOrderedLineDiff(source:string){
 const rows=lines(source);
 if(rows.at(-1)==='')rows.pop();
 const marker='---COMPARE---',split=rows.indexOf(marker);
 if(split<0||rows.indexOf(marker,split+1)!==-1||(split===0&&rows.length===1))throw Error('Use exactly one ---COMPARE--- separator line between the two documents, with content on at least one side.');
 const left=rows.slice(0,split),right=rows.slice(split+1);
 if(left.length>400||right.length>400)throw Error('Use at most 400 lines per document.');
 const stride=right.length+1,table=new Uint16Array((left.length+1)*stride);
 for(let i=left.length-1;i>=0;i--)for(let j=right.length-1;j>=0;j--){
  const here=i*stride+j;
  table[here]=left[i]===right[j]?1+table[here+stride+1]:Math.max(table[here+stride],table[here+1]);
 }
 const changes:{operation:'remove'|'add';line:number;text:string}[]=[];
 let i=0,j=0;
 while(i<left.length||j<right.length){
  if(i<left.length&&j<right.length&&left[i]===right[j]){i++;j++;}
  else if(i<left.length&&(j===right.length||table[(i+1)*stride+j]>=table[i*stride+j+1])){changes.push({operation:'remove',line:i+1,text:left[i]});i++;}
  else{changes.push({operation:'add',line:j+1,text:right[j]});j++;}
 }
 return pretty({unchanged:table[0],removed:left.length-table[0],added:right.length-table[0],changes});
}
function keywordPhraseMixer(source:string){
 const buckets:string[][]=[[]];
 for(const raw of lines(source.trim())){
  const phrase=raw.trim();
  if(!phrase)continue;
  if(phrase==='---'){buckets.push([]);if(buckets.length>3)throw Error('Use two or three phrase groups.');continue;}
  const bucket=buckets[buckets.length-1];
  if(phrase.length>48||/[\p{Cc}\p{Cf}]/u.test(phrase)||bucket.length>=8)throw Error('Use up to eight phrases per group, with up to 48 characters each and no control characters.');
  if(bucket.includes(phrase))throw Error('Use different phrases within a group. Matching is case-sensitive.');
  bucket.push(phrase);
 }
 if(buckets.length<2||buckets.some(b=>!b.length))throw Error('Enter two or three nonempty phrase groups separated by lines containing only ---.');
 const results=new Set<string>();
 for(const first of buckets[0])for(const second of buckets[1])for(const third of buckets[2]??['']){
  results.add(first+' '+second+(third?' '+third:''));
 }
 return [...results].join('\n');
}
add('cheque-amount-in-words','Amount in Words','Business','Write an INR or USD amount in English, including paise or cents. Uses crore/lakh for INR and million for USD. Check the required wording before using it on a cheque.','INR\n125000.50',chequeAmountWords,'Currency first, then the amount');
add('markdown-ordered-line-diff','Markdown Ordered Line Diff','Text','Compare two Markdown documents without rendering them. Retains repeated lines and detects order changes that an unordered list comparison misses.','# Setup\nOpen Notes.\n---COMPARE---\n# Setup\nOpen Settings.',markdownOrderedLineDiff,'Before, then ---COMPARE---, then after');
add('keyword-phrase-mixer','Keyword Phrase Mixer','Text','Combine one phrase from each of two or three groups in the same order. Generates plain wording options without fetching search data or suggesting rankings.','local\nprivate\n---\nphoto organizer\nimage organizer',keywordPhraseMixer,'Two or three phrase groups, separated by ---');

const historicalLatinStyleLetters=new Set('ℂℊℋℌℍℎℐℑℒℕℙℚℛℜℝℤℨℬℭℯℰℱℳℴ');
function plainStyledLatin(source:string){
 return Array.from(source,char=>{
  const cp=char.codePointAt(0)!;
  if((cp<0x1d400||cp>0x1d7ff)&&!historicalLatinStyleLetters.has(char))return char;
  const plain=char.normalize('NFKC');
  return /^[A-Za-z0-9]$/.test(plain)?plain:char;
 }).join('');
}
function englishReadingIndex(source:string){
 if(!/^[\p{Script=Latin}\p{M}\p{N}\p{P}\p{S}\s]+$/u.test(source)||source.length>40000)throw Error('Use up to 40,000 characters of English prose.');
 if(typeof Intl.Segmenter!=='function')throw Error('Use a current browser with sentence and word segmentation.');
 const sentences=new Intl.Segmenter('en',{granularity:'sentence'});
 const wordSegments=new Intl.Segmenter('en',{granularity:'word'});
 let wordCount=0,sentenceCount=0,characters=0;
 for(const {segment} of sentences.segment(source)){
  let sentenceWords=0;
  for(const {segment:word,isWordLike} of wordSegments.segment(segment)){
   if(!isWordLike)continue;
   const n=(word.match(/[\p{L}\p{N}]/gu)??[]).length;
   if(n){characters+=n;sentenceWords++;}
  }
  if(sentenceWords){wordCount+=sentenceWords;sentenceCount++;}
 }
 if(!wordCount)throw Error('Enter English prose with letters or numbers.');
 const round=(n:number)=>Number(n.toFixed(2));
 return pretty({characters,words:wordCount,sentences:sentenceCount,index:round(4.71*characters/wordCount+0.5*wordCount/sentenceCount-21.43),shortSample:wordCount<100});
}
type SafeHtmlMarkdownNode={tag:string;children:(SafeHtmlMarkdownNode|string)[]};
const supportedBlocks=new Set(['h1','h2','h3','h4','h5','h6','p','ul','ol']);
const supportedInline=new Set(['b','strong','i','em']);
function decodeBasicHtmlText(text:string){
 const entities:Record<string,string>={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};
 return text.replace(/&([A-Za-z][A-Za-z0-9]{0,20}|#[xX][0-9a-fA-F]{1,6}|#[0-9]{1,7});/g,(_,key:string)=>{
  if(Object.hasOwn(entities,key))return entities[key];
  const cp=key.startsWith('#')?(key[1]?.toLowerCase()==='x'?parseInt(key.slice(2),16):Number(key.slice(1))):NaN;
  if(!Number.isInteger(cp)||cp<32||(cp>=0x7f&&cp<=0x9f)||cp>0x10ffff||(cp>=0xd800&&cp<=0xdfff))throw Error('Use common entities or valid numbers for printable characters.');
  return String.fromCodePoint(cp);
 });
}
function htmlSnippetMarkdown(source:string){
 if(source.length>30000)throw Error('Use up to 30,000 HTML characters.');
 const root:SafeHtmlMarkdownNode={tag:'root',children:[]},stack=[root];
 for(const {0:token} of source.matchAll(/<[^<>]*>|[^<]+|</g)){
  const parent=stack[stack.length-1];
  if(!token.startsWith('<')){
   if(parent.tag==='root'||parent.tag==='ul'||parent.tag==='ol'){
    if(token.trim())throw Error('Put text inside a paragraph, heading, or list item.');
   }else parent.children.push(decodeBasicHtmlText(token));
   continue;
  }
  const match=token.match(/^<(\/?)([a-zA-Z][a-zA-Z0-9]*)[ \t]*>$/);
  if(!match)throw Error('Use simple HTML tags without attributes, comments, or declarations.');
  const tag=match[2].toLowerCase();
  if(match[1]){
   if(stack.length<2||parent.tag!==tag)throw Error('Close each tag in the order it was opened.');
   stack.pop();continue;
  }
  const isList=parent.tag==='ul'||parent.tag==='ol';
  if(!(parent.tag==='root'?supportedBlocks.has(tag):isList?tag==='li':!supportedInline.has(parent.tag)&&supportedInline.has(tag)))throw Error('Use simple headings, paragraphs and flat lists, with bold or italic inline text. Links and images are not supported.');
  const node={tag,children:[]};parent.children.push(node);stack.push(node);
  if(stack.length>12)throw Error('Use fewer than 12 levels of inline markup.');
 }
 if(stack.length!==1)throw Error('Close all open HTML tags before converting.');
 if(!root.children.length)throw Error('Enter at least one heading, paragraph or list.');
 function inline(node:SafeHtmlMarkdownNode):string{
  return node.children.map(child=>{
   if(typeof child==='string')return child.replace(/\s+/gu,' ').replace(/[\\*_#\x60[\]<>&|~]/g,'\\$&');
   const text=inline(child);
   if(!text.trim())return text;
   const mark=child.tag==='b'||child.tag==='strong'?'**':'_';
   return (text.startsWith(' ')?' ':'')+mark+text.trim()+mark+(text.endsWith(' ')?' ':'');
  }).join('').replace(/ {2,}/g,' ');
 }
 function paragraph(node:SafeHtmlMarkdownNode){
  return inline(node).trim().replace(/^([-+])(?= )/,'\\$1').replace(/^(\d{1,9})([.)])(?= )/,'$1\\$2').replace(/^-{3,}$/,'\\$&').replace(/^={2,}$/,'\\$&');
 }
 const blocks=(root.children as SafeHtmlMarkdownNode[]).map(node=>{
  if(node.tag==='ul'||node.tag==='ol')return (node.children as SafeHtmlMarkdownNode[]).map((item,i)=>(node.tag==='ul'?'- ':i+1+'. ')+paragraph(item)).join('\n');
  const content=paragraph(node);
  return node.tag==='p'?content:'#'.repeat(Number(node.tag[1]))+' '+content;
 }).filter(Boolean);
 if(!blocks.length)throw Error('No Markdown text to return.');
 return blocks.join('\n\n')+'\n';
}
add('styled-latin-to-plain','Fancy Latin Text to Plain','Text','Convert styled mathematical Latin letters and digits to ordinary ASCII while leaving other symbols, accents and scripts unchanged.','𝐇𝐞𝐥𝐥𝐨 𝟚𝟘𝟚𝟟 — café',plainStyledLatin,'Text with styled Latin letters or digits');
add('english-reading-index','English Reading Index','Text','Estimate the Automated Readability Index from English word length and sentence length. Reports segmentation counts and flags short samples; it does not judge writing quality.','Open the blue box. Check the lid.',englishReadingIndex,'English prose to measure');
add('html-snippet-to-markdown','Simple HTML to Markdown','Text','Convert a simple HTML snippet with headings, paragraphs, flat lists, bold and italic to Markdown. No rendering, links, images or attribute processing.','<h2>Setup</h2>\n<p>Press <strong>Start</strong>.</p>',htmlSnippetMarkdown,'HTML snippet to convert');

const newline = /\r\n?|\n/g;
function unwrapProse(input: string): string {
 const rows = input.replace(newline, '\n').split('\n');
 let hasText = false;
 const output: string[] = [];
 let paragraph: string[] = [];
 function flush() { if (paragraph.length) output.push(paragraph.join(' ')); paragraph = []; }
 for (const row of rows) {
  const content = row.replace(/^[ \t]+|[ \t]+$/g, '');
  if (!content) { flush(); output.push(''); }
  else {
   if (/^(?:[-+*]\s|\d+[.)]\s|#{1,6}\s|[>\x60~]|\|)/.test(content)) throw Error('Use plain prose without list markers, headings, block quotes, tables or code fences.');
   paragraph.push(content); hasText = true;
  }
 }
 if (!hasText) throw Error('Enter at least one line of plain prose.');
 flush();
 return output.join('\n');
}
function expandTextTabs(input: string): string {
 const normalized = input.replace(newline, '\n');
 const split = normalized.indexOf('\n');
 const stop = normalized.slice(0, split).trim();
 if (split === -1 || !/^(?:[2-9]|1[0-6])$/.test(stop)) throw Error('Enter a whole tab width from 2 to 16 on line one, then the text.');
 const body = normalized.slice(split + 1);
 if (!body.length) throw Error('Enter the text below the tab width.');
 if (/[^\x20-\x7e\t\n]/.test(body)) throw Error('Use plain ASCII text. Wide characters and combining marks are not supported.');
 const width = Number(stop);
 let col = 0, size = 0;
 const out: string[] = [];
 for (const char of body) {
  let chunk = char;
  if (char === '\n') col = 0;
  else if (char === '\t') {const spaces = width - col % width; chunk = ' '.repeat(spaces); col += spaces;}
  else col++;
  size += chunk.length;
  if (size > 300_000) throw Error('Expanded text exceeds 300,000 characters. Split the input and retry.');
  out.push(chunk);
 }
 return out.join('');
}
type Position = {line: number; column: number};
const closingFor: Record<string, string> = {'(': ')', '[': ']', '{': '}'};
const closings = new Set(Object.values(closingFor));
function auditTextBrackets(input: string): string {
 if (!input.trim()) throw Error('Enter text with brackets to check.');
 let line = 1, column = 1, matchedPairs = 0, bracketCount = 0;
 const openings: Array<Position & {expected: string}> = [];
 let issue: (Position & {kind: string; found?: string; expected?: string}) | null = null;
 for (const char of input.replace(newline, '\n')) {
  if (char === '\n') {line++; column = 1; continue;}
  const expected = closingFor[char];
  if (expected) {
   bracketCount++;
   if (openings.length >= 5_000) throw Error('Use fewer than 5,001 nested brackets.');
   openings.push({line, column, expected});
  } else if (closings.has(char)) {
   bracketCount++;
   const opening = openings.at(-1);
   if (!opening || opening.expected !== char) {
    issue = {line, column, kind: opening ? 'mismatched-closer' : 'unexpected-closer', found: char, ...(opening ? {expected: opening.expected} : {})};
    break;
   }
   openings.pop(); matchedPairs++;
  }
  column++;
 }
 const unclosed = openings.at(-1);
 if (!issue && unclosed) issue = {...unclosed, kind:'unclosed-opener'};
 if (!bracketCount) throw Error('Include at least one round, square or curly bracket.');
 return JSON.stringify({balanced: !issue, matchedPairs, issue}, null, 2);
}

add("unwrap-prose-paragraphs","Unwrap Prose Paragraphs","Text","Join copied soft line wraps inside plain prose while keeping blank-line paragraph gaps. Not designed for Markdown, poetry, tables or code.","Open the sample\nand check the total.\n\nWrite down the result\nfor tomorrow.",unwrapProse,"Wrapped plain prose");
add("text-tab-stop-expander","Text Tab Stop Expander","Text","Expand tabs to position-aware spaces for monospaced ASCII text. Set a 2–16 column width; column counts restart on each line.","4\nID\tName\n123\tGo",expandTextTabs,"Tab width on the first line, then ASCII text");
add("plain-text-bracket-audit","Plain Text Bracket Audit","Text","Check matching and nesting of round, square and curly brackets. Report the first issue and its position without including surrounding text.","outer([1,2)]",auditTextBrackets,"Plain text containing brackets");


const reviewLineEndings=(s:string)=>s.replace(/\r\n?/g,'\n');

function exactLineContext(raw:string){
 const lines=reviewLineEndings(raw).split('\n');
 const radiusText=lines.shift()??'',query=lines.shift()??'';
 if(!/^(?:[0-9]|1[0-9]|2[0-5])$/.test(radiusText)||!query.trim()||query.length>1000||!lines.some(row=>row.trim()))
  throw Error('Use a context count from 0 to 25 on line one, a nonblank search phrase on line two, and text below.');
 if(lines.length>12000)throw Error('Use at most 12,000 lines of text.');
 const radius=Number(radiusText),ranges:Array<[number,number]>=[],matches=new Set<number>();
 for(let i=0;i<lines.length;i++){
  if(!lines[i].includes(query))continue;
  matches.add(i);
  const start=Math.max(0,i-radius),end=Math.min(lines.length-1,i+radius);
  const previous=ranges.at(-1);
  if(previous&&start<=previous[1]+1)previous[1]=end;
  else ranges.push([start,end]);
 }
 if(!ranges.length)throw Error('No lines contain that exact phrase. Check capitals and spaces.');
 const width=String(lines.length).length;
 return ranges.map(([start,end])=>lines.slice(start,end+1).map((row,j)=>{
  const i=j+start;
  return String(i+1).padStart(width,' ')+(matches.has(i)?' > ':' | ')+row;
 }).join('\n')).join('\n...\n');
}

function plainSideBySide(raw:string){
 const rows=reviewLineEndings(raw).split('\n'),marker='===RIGHT===',split=rows.indexOf(marker);
 if(split<1||split===rows.length-1||rows.indexOf(marker,split+1)!==-1)throw Error('Use one line containing only ===RIGHT=== between two nonempty text blocks.');
 const left=rows.slice(0,split),right=rows.slice(split+1);
 if(right.at(-1)==='')right.pop();
 if(!left.some(s=>s.trim())||!right.some(s=>s.trim()))throw Error('Enter both a left and a right text block.');
 if(left.length>5000||right.length>5000)throw Error('Use at most 5,000 lines per side.');
 if([...left,...right].some(row=>/[^\x20-\x7e]/.test(row)||row.length>160))throw Error('Use ASCII without tabs and no more than 160 characters per line, so the columns stay aligned.');
 const width=left.reduce((n,row)=>Math.max(n,row.length),0);
 let chars=0;
 const result:string[]=[];
 for(let i=0;i<Math.max(left.length,right.length);i++){
  const line=(left[i]??'').padEnd(width)+' | '+(right[i]??'');
  chars+=line.length+1;
  if(chars>300000)throw Error('The combined layout is too long. Split the blocks and try again.');
  result.push(line);
 }
 return result.join('\n');
}

function markdownFootnoteAudit(raw:string){
 const rows=reviewLineEndings(raw).split('\n');
 if(!raw.trim()||rows.length>6000)throw Error('Use nonblank Markdown with at most 6,000 lines.');
 const label='[A-Za-z0-9_-]{1,40}',definition=new RegExp('^ {0,3}\\[\\^('+label+')\\]:');
 const refs=new Map<string,number[]>(),defs=new Map<string,number[]>();
 let fence:{symbol:string;length:number}|undefined,occurrences=0;
 function record(map:Map<string,number[]>,id:string,line:number){
  if(++occurrences>4000)throw Error('Use at most 4,000 footnote markers and definitions.');
  const list=map.get(id)??[];
  list.push(line);map.set(id,list);
 }
 for(let i=0;i<rows.length;i++){
  const row=rows[i],f=row.match(/^ {0,3}(\x60{3,}|~{3,})(.*)$/);
  if(fence){if(f&&f[1][0]===fence.symbol&&f[1].length>=fence.length&&!f[2].trim())fence=undefined;continue;}
  if(f){fence={symbol:f[1][0],length:f[1].length};continue;}
  if(/^(?: {4}|\t)/.test(row))continue;
  const def=definition.exec(row);
  if(def){record(defs,def[1],i+1);continue;}
  const re=new RegExp('\\\\.|(\x60+)|\\[\\^('+label+')\\]','g');
  const tokens=[...row.matchAll(re)];
  const next=new Map<number,number>(),byLength=new Map<number,number>();
  for(let j=tokens.length-1;j>=0;j--){
   const tick=tokens[j][1];
   if(!tick)continue;
   next.set(j,byLength.get(tick.length)??-1);byLength.set(tick.length,j);
  }
  for(let j=0;j<tokens.length;j++){
   const token=tokens[j];
   if(token[1]&&(next.get(j)??-1)>j){j=next.get(j)!;continue;}
   if(token[2])record(refs,token[2],i+1);
  }
 }
 if(!occurrences)throw Error('No simple footnote references or definitions found. Use labels made from letters, digits, underscores or hyphens.');
 const missing=[...refs].filter(([key])=>!defs.has(key)).map(([label,referenceLines])=>({label,referenceLines}));
 const unused=[...defs].filter(([key])=>!refs.has(key)).map(([label,definitionLines])=>({label,definitionLines}));
 const duplicate=[...defs].filter(([,locations])=>locations.length>1).map(([label,definitionLines])=>({label,definitionLines}));
 return JSON.stringify({referenceOccurrences:[...refs.values()].reduce((sum,v)=>sum+v.length,0),definedLabels:defs.size,missing,unused,duplicate},null,2);
}

add("exact-text-context","Exact Text Context","Text","Extract literal case-sensitive matches and a bounded number of surrounding lines, preserving source line numbers and merging overlapping windows.","1\nWARN\nStart\nWARN pump\nWARN valve\nNormal\nWARN bleed\nConfirm\nShutdown\nArchive",exactLineContext,"Context count on line one, exact phrase on line two, then text");
add("plain-text-side-by-side","Plain Text Side-by-Side","Text","Align two ASCII blocks in monospaced columns without matching, reordering, or interpreting their content.","NORTH\nEntry\n===RIGHT===\nSOUTH\nExit\nBay 3",plainSideBySide,"Left block, a line containing ===RIGHT===, then right block");
add("markdown-footnote-audit","Markdown Footnote Audit","Text","Find missing, unused and duplicate simple Markdown footnote labels without including surrounding prose or note bodies.","Report[^sample] and reply[^missing].\nAgain[^sample].\n\n[^sample]: First source.\n[^unused]: Older source.\n[^sample]: Second source.",markdownFootnoteAudit,"Markdown with simple footnotes to check");


function sourceLines(source:string){
 if(source.length>120000)throw Error('Use at most 120,000 characters.');
 const parts=source.replace(/\r\n?|\u2028|\u2029/g,'\n').split('\n');
 if(parts.length>5000)throw Error('Use at most 5,000 lines.');
 return parts;
}
export function extractLineRange(source:string){
 const parts=sourceLines(source),range=parts.shift()??'',m=/^([1-9][0-9]{0,3})-([1-9][0-9]{0,3})$/.exec(range.trim());
 if(!m)throw Error('Enter an inclusive range like 2-5 on the first line.');
 const first=Number(m[1]),last=Number(m[2]);
 if(first>last||last>parts.length)throw Error('Choose a range within the source lines.');
 return parts.slice(first-1,last).join('\n');
}
function readFence(line:string){return /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);}
function updateFence(line:string,current:string){
 const m=readFence(line);
 if(!m)return current;
 if(current)return m[1][0]===current[0]&&m[1].length>=current.length&&!m[2].trim()?'':current;
 return m[1][0]==='`'&&m[2].includes('`')?'':m[1];
}
export function reviewMarkdownTasks(source:string){
 let fence='';
 const complete:number[]=[],open:number[]=[];
 for(const [i,line] of sourceLines(source).entries()){
  const next=updateFence(line,fence);
  if(fence||next){fence=next;continue;}
  const m=/^(?:[-+*]|[0-9]{1,9}[.)])[ \t]+\[([ xX])\][ \t]+\S/.exec(line);
  if(m)(m[1]===' '?open:complete).push(i+1);
 }
 if(!open.length&&!complete.length)throw Error('No supported top-level tasks were found.');
 return JSON.stringify({open,complete,total:open.length+complete.length},null,2);
}
export function renumberOrderedBlocks(source:string){
 let fence='',nextNumber=0,lastDelimiter='',matched=false;
 const result=sourceLines(source).map(line=>{
  const next=updateFence(line,fence);
  if(fence||next){fence=next;nextNumber=0;return line;}
  const m=/^([0-9]{1,9})([.)])([ \t]+)(\S.*)$/.exec(line);
  if(!m){nextNumber=0;return line;}
  matched=true;
  if(!nextNumber||lastDelimiter!==m[2])nextNumber=1;
  lastDelimiter=m[2];
  return String(nextNumber++)+m[2]+m[3]+m[4];
 });
 if(!matched)throw Error('No supported top-level ordered items were found.');
 return result.join('\n');
}

add('extract-text-line-range','Text Line Range Extractor','Text','Extract an inclusive range of numbered source lines without rewriting the selected text. Blank lines count.','2-4\nWarmup\nWarning A\n\nRecovery\nNormal',extractLineRange,'Range on line one (like 2-5), then source text');
add('markdown-task-status-audit','Markdown Task Status Audit','Text','Find open and completed top-level Markdown checkbox items without including task wording in the JSON report.','Release review\n- [ ] Recheck export\n- [x] Publish tests',reviewMarkdownTasks,'Top-level Markdown tasks to audit');
add('renumber-text-ordered-blocks','Ordered Text List Renumber','Text','Restart numbering at 1 for each consecutive top-level list block. Keeps text, separators and fenced examples.','Packing supplies\n6. Tape\n4. Cartons\n4. Labels',renumberOrderedBlocks,'Plain text containing decimal ordered items');
// Batch 15: predictable, bounded text sharing and review.
export function maskTextLineRange(source:string){
 const lines=sourceLines(source),range=lines.shift()??'';
 const m=/^([1-9][0-9]{0,3})-([1-9][0-9]{0,3})$/.exec(range.trim());
 if(!m)throw Error('Enter an inclusive range like 2-5 on the first line.');
 const a=Number(m[1]),b=Number(m[2]);
 if(a>b||b>lines.length)throw Error('Choose a range within the source lines.');
 return lines.map((s,i)=>i+1>=a&&i+1<=b?'[REDACTED]':s).join('\n');
}
export function extractMarkdownFence(source:string){
 const lines=sourceLines(source),setting=(lines.shift()??'').trim();
 if(!/^[1-9][0-9]{0,2}$/.test(setting))throw Error('Enter the block number from 1 to 999 on the first line.');
 const wanted=Number(setting);
 let current='',blocks=0,collecting=false;
 const result:string[]=[];
 for(const line of lines){
  if(!current){
   current=updateFence(line,'');
   if(current){blocks++;collecting=blocks===wanted;}
  }else{
   const next=updateFence(line,current);
   if(!next&&collecting){if(!result.join('\n'))throw Error('The selected fenced block is empty.');return result.join('\n');}
   if(collecting)result.push(line);
   current=next;
  }
 }
 throw Error('That closed fenced block was not found. Indented code blocks are not counted.');
}
export function auditOutlineIndent(source:string){
 const lines=sourceLines(source);
 const step=(lines.shift()??'').trim();
 if(!/^[2-8]$/.test(step))throw Error('Enter a spaces-per-level setting from 2 to 8.');
 const size=Number(step),issues:{line:number;reason:string}[]=[];
 let previous=0, checked=0;
 for(const [i,s] of lines.entries()){
  if(!s.trim())continue;
  checked++;
  const indent=/^[ \t]*/.exec(s)![0];
  if(indent.includes('\t')){issues.push({line:i+1,reason:'tab-in-indent'});continue;}
  if(indent.length%size!==0){issues.push({line:i+1,reason:'not-a-whole-level'});continue;}
  const level=indent.length/size;
  if(level>previous+1||checked===1&&level>0)issues.push({line:i+1,reason:'skips-a-level'});
  previous=level;
 }
 if(!checked)throw Error('Paste an outline with at least one non-blank line.');
 return JSON.stringify({spacesPerLevel:size,checkedLines:checked,issues},null,2);
}
add('mask-text-line-range','Text Line Range Masker','Text','Replace whole lines in an inclusive range with a fixed redaction label. Keeps the other lines and their positions. Export a new plain-text copy; review it before sharing.','2-3\nPublic\nInternal\nPrivate\nReady',maskTextLineRange,'Range on line 1, then source text');
add('extract-markdown-fenced-block','Markdown Fenced Block Extractor','Text','Extract one closed Markdown fenced block by its position, without its fence or language tag. Keeps its content as plain text.','2\n~~~js\nconst a = 1\n~~~\n~~~text\nReady\n~~~',extractMarkdownFence,'Block number on line 1, then Markdown');
add('outline-indentation-audit','Outline Indentation Audit','Text','Find tab-indented lines, partial levels and jumps in a plain-text outline. Returns line numbers and reasons, not the outline wording.','2\nPlan\n  Review\n      Jump\n Next',auditOutlineIndent,'Spaces per level on line 1, then outline');

function b16AuditLines(source:string){
 const rows=source.replace(/\r\n?/g,'\n').split('\n');
 if(!source.trim()||rows.length>5000)throw Error('Paste nonblank text with at most 5,000 lines.');
 return rows;
}
function b16Markdown(source:string){
 let marker='',count=0;
 return b16AuditLines(source).flatMap((line,i)=>{
  const fence=/^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
  if(marker){
   if(fence&&fence[1][0]===marker&&fence[1].length>=count&&!fence[2].trim()){marker='';count=0;}
   return [];
  }
  if(fence){marker=fence[1][0];count=fence[1].length;return [];}
  return [{line,n:i+1}];
 });
}
export function markdownAltAudit(source:string){
 const missing:number[]=[];
 let images=0;
 for(const {line,n} of b16Markdown(source)){
  const plain=line.replace(/`[^`]*`/g,'');
  for(const m of plain.matchAll(/(?<![\\])!\[([^\[\]\\]*)\]\(([^()\s]+)\)/g)){
   images++;
   if(!m[1].trim())missing.push(n);
  }
 }
 return JSON.stringify({images,emptyAltCount:missing.length,lines:missing},null,2);
}
export function repeatedHeadingAudit(source:string){
 const groups=new Map<string,number[]>();
 let headings=0;
 for(const {line,n} of b16Markdown(source)){
  const match=/^ {0,3}#{1,6}[ \t]+(.+)$/.exec(line);
  if(!match)continue;
  const title=match[1].replace(/[ \t]+#+[ \t]*$/,'').trim().replace(/[ \t]+/g,' ').normalize('NFC').toLowerCase();
  if(!title)continue;
  headings++;
  const seen=groups.get(title);
  if(seen)seen.push(n);else groups.set(title,[n]);
 }
 return JSON.stringify({headings,repeatGroups:[...groups.values()].filter(g=>g.length>1)},null,2);
}
const b16DecimalDigit=/^\p{Nd}$/u;
export function decimalDigitSetAudit(source:string){
 const rows=b16AuditLines(source),sets=new Map<number,number[]>();
 let count=0;
 const cpCache=new Map<number,number>();
 for(const [i,row] of rows.entries())for(const ch of row){
  if(!b16DecimalDigit.test(ch))continue;
  count++;
  const cp=ch.codePointAt(0)!;
  let zero=cpCache.get(cp);
  if(zero===undefined){
   let first=cp;
   while(first>0&&b16DecimalDigit.test(String.fromCodePoint(first-1)))first--;
   zero=cp-(cp-first)%10;
   for(let k=0;k<10;k++)cpCache.set(zero+k,zero);
  }
  const seen=sets.get(zero);
  if(!seen)sets.set(zero,[i+1]);
  else if(seen.at(-1)!==i+1)seen.push(i+1);
 }
 const digitSets=[...sets].sort((a,b)=>a[0]-b[0]).map(([zero,positions])=>({zero:'U+'+zero.toString(16).toUpperCase().padStart(4,'0'),lines:positions}));
 return JSON.stringify({decimalDigits:count,mixedSets:digitSets.length>1,digitSets},null,2);
}

add('markdown-image-alt-audit','Markdown Image Alt Audit','Text','Count simple inline Markdown images and find empty alternative text. Does not judge descriptions or require alt text for decorative images. Reference links and HTML are not scanned.','![Logo](logo.png)\n![](chart.png)',markdownAltAudit,'Markdown with inline image syntax');
add('markdown-repeated-heading-audit','Markdown Repeated Heading Audit','Text','Group repeated hash-style headings by source line without exporting the heading words. Ignores fenced examples; different levels can match.','## Overview\n### Notes\n# OVERVIEW',repeatedHeadingAudit,'Markdown with hash-style headings');
add('decimal-digit-set-audit','Decimal Digit Set Audit','Text','Find which Unicode decimal digit sets occur in a draft and on which lines. Reports zero code points and line numbers rather than the original digits.','Price 123\nSample ౧౨౩',decimalDigitSetAudit,'Text with decimal digits');


const sectionHeading=/^ {0,3}(#{1,6})(?:[ \t]+\S|[ \t]*$)/;
function extractHeadingSection(source:string){
 const rows=sourceLines(source),pick=rows.shift()?.trim()??'';
 if(!/^[1-9][0-9]{0,3}$/.test(pick))throw Error('Enter a positive heading number on the first line.');
 const headings:{index:number;level:number}[]=[];
 let fence='';
 for(const [index,line] of rows.entries()){
  const next=updateFence(line,fence);
  if(fence||next){fence=next;continue;}
  const entry=sectionHeading.exec(line);
  if(entry)headings.push({index,level:entry[1].length});
 }
 const n=Number(pick),chosen=headings[n-1];
 if(!chosen)throw Error('Choose a number matching a supported hash-style heading.');
 const after=headings.slice(n).find(x=>x.level<=chosen.level);
 return rows.slice(chosen.index,after?.index).join('\n');
}
function auditTrailingWhitespace(source:string){
 const rows=sourceLines(source),spans:{line:number;spaces:number;tabs:number}[]=[];
 for(const [i,row] of rows.entries()){
  let j=row.length,spaces=0,tabs=0;
  while(j>0){const c=row[--j];if(c===' ')spaces++;else if(c==='\t')tabs++;else break;}
  if(spaces||tabs)spans.push({line:i+1,spaces,tabs});
 }
 return JSON.stringify({lines:rows.length,spans},null,2);
}
function auditMarkdownQuotes(source:string){
 const markers:{line:number;depth:number}[]=[];
 let maxDepth=0,fence='';
 for(const [i,row] of sourceLines(source).entries()){
  const next=updateFence(row,fence);
  if(fence||next){fence=next;continue;}
  let j=/^ {0,3}/.exec(row)![0].length,depth=0;
  while(row[j]==='>'){depth++;j++;if(row[j]===' '||row[j]==='\t')j++;}
  if(depth){markers.push({line:i+1,depth});maxDepth=Math.max(maxDepth,depth);}
 }
 return JSON.stringify({quotedLines:markers.length,maxDepth,markers},null,2);
}
add("markdown-section-extract","Markdown Section Extractor","Text","Extract the selected hash-style heading and all nested content until an equal or higher heading. Heading number counts only supported headings outside fences. Does not parse Setext or nested HTML.","2\n# Manual\n## Setup\nOpen the package.\n### Install\nPress Start.\n## Cleanup\nRemove packing.",extractHeadingSection,"Heading number on line 1, then Markdown");
add("trailing-whitespace-audit","Trailing Whitespace Audit","Text","Report where lines finish with ASCII spaces, tabs or both. The JSON report includes lengths and line numbers, not source text. Leaves the original unchanged.","alpha  \nbeta\ngamma ",auditTrailingWhitespace,"Text with possible spaces or tabs at ends of lines");
add("markdown-quote-depth-audit","Markdown Quote Depth Audit","Text","Count explicit quote markers on top-level Markdown source lines. Skips top-level fenced examples; does not infer lazy continuation or render Markdown. The report omits quoted wording.","Opening\n> Comment\n> > Earlier reply\nClosing",auditMarkdownQuotes,"Markdown with explicit block quote markers");


function b18LineEndingAudit(source:string){
 const kinds={LF:0,CRLF:0,CR:0};
 const spans:{ending:keyof typeof kinds;firstLine:number;lastLine:number}[]=[];
 let line=0,end=0;
 for(const m of source.matchAll(/\r\n|\r|\n/g)){
  if(++line>5000)throw Error('Use up to 5,000 line endings.');
  const ending=m[0]==='\r\n'?'CRLF':m[0]==='\r'?'CR':'LF';
  kinds[ending]++;
  const last=spans.at(-1);
  if(last?.ending===ending)last.lastLine=line;else spans.push({ending,firstLine:line,lastLine:line});
  end=m.index+m[0].length;
 }
 return JSON.stringify({counts:kinds,mixed:Object.values(kinds).filter(Boolean).length>1,finalLineHasEnding:source.length>0&&end===source.length,spans},null,2);
}
function b18LimitBlankRuns(source:string){
 const boundary=/\r\n|\r|\n/.exec(source);
 if(!boundary||!/^(?:0|[1-9]|10)$/.test(source.slice(0,boundary.index).trim()))throw Error('Enter a maximum from 0 to 10 on the first line.');
 const cap=Number(source.slice(0,boundary.index).trim()),body=source.slice(boundary.index+boundary[0].length);
 if(!body)throw Error('Enter text after the first line.');
 const result:string[]=[];
 let start=0,run=0,lines=0;
 const keep=(line:string,ending:string)=>{
  if(++lines>5000)throw Error('Use up to 5,000 lines.');
  if(/^[ \t]*$/.test(line)){if(++run>cap)return;}else run=0;
  result.push(line+ending);
 };
 for(const m of body.matchAll(/\r\n|\r|\n/g)){
  keep(body.slice(start,m.index),m[0]);start=m.index+m[0].length;
 }
 if(start<body.length)keep(body.slice(start),'');
 if(!result.length)throw Error('No lines remain at that setting.');
 return result.join('');
}
function b18AuditSetext(source:string){
 const rows=sourceLines(source),candidates:{textLine:number;underlineLine:number;level:number}[]=[];
 let fence='',comment=false;
 for(let i=0;i<rows.length;i++){
  const line=rows[i];
  if(fence){fence=updateFence(line,fence);continue;}
  if(comment||line.includes('<!--')){comment=!line.includes('-->');continue;}
  const next=updateFence(line,fence);
  if(fence||next){fence=next;continue;}
  if(i>0&&rows[i-1].trim()!=='')continue;
  if(!/^ {0,3}[\p{L}\p{N}]/u.test(line)||line.includes('<'))continue;
  const under=/^ {0,3}(=+|-+)[ \t]*$/.exec(rows[i+1]??'');
  if(under)candidates.push({textLine:i+1,underlineLine:i+2,level:under[1][0]==='='?1:2});
 }
 return JSON.stringify({candidates},null,2);
}
add('text-line-ending-audit','Text Line Ending Audit','Text','Count CRLF, LF and CR line endings in pasted or loaded text. Locate runs and detect an unterminated final line without exporting wording. A browser may normalize newlines on paste; open a UTF-8 file for exact source endings.','First\nSecond\nThird',b18LineEndingAudit,'Text to audit');
add('limit-blank-line-runs','Blank Line Run Limiter','Text','Keep at most the chosen number of consecutive blank lines; spaces and tabs alone are blank. Retains nonblank spacing and the exact endings received. Open a UTF-8 file for original endings; put the limit on line one.','1\nFirst\n\n\nSecond',b18LimitBlankRuns,'Blank line maximum on line 1, then text');
add('markdown-setext-candidate-audit','Markdown Underlined Heading Audit','Text','Locate likely top-level one-line Markdown headings using an equals or hyphen underline. Skips fenced examples and comments. Not a Markdown parser: list and multiline heading forms are not audited. Reports positions only.','Overview\n========\n\nSetup\n-----',b18AuditSetext,'Markdown with underlined headings');

function auditCsvDateOrder(source:string){
 const {settings:[header],csv}=tableParts(source,1);
 const {headers,rows}=boundedComparisonTable(csv);
 const positions=comparisonColumns(headers,header);
 if(positions.length!==1)throw Error('Choose exactly one date column.');
 const [i]=positions;
 if(!rows.length)throw Error('Provide at least one data record.');
 const blankRecords:number[]=[],invalidRecords:number[]=[],backwardSteps:{previous:number;current:number}[]=[];
 let validDates=0,previous:{value:string;record:number}|undefined;
 for(const [index,row] of rows.entries()){
  const record=index+1,value=row[i];
  if(!value.trim()){blankRecords.push(record);continue;}
  try{calendarDate(value);}catch{invalidRecords.push(record);continue;}
  validDates++;
  if(previous&&value<previous.value)backwardSteps.push({previous:previous.record,current:record});
  previous={value,record};
 }
 return pretty({records:rows.length,validDates,blankRecords,invalidRecords,backwardSteps});
}
tableTool('csv-date-order-audit','CSV Date Order Audit','Find records where a calendar date moves backward in the current CSV order. Valid YYYY-MM-DD dates may tie. Blank and invalid dates are listed separately and skipped in comparisons. The report shows data-record positions, not dates. Does not sort or edit the file.',['Date column header'],'date\ndate,event\n2028-02-29,check\n2028-02-28,stock',auditCsvDateOrder,'json');

function coalesceCsvColumns(source:string){
 const {settings:[priorities,label],csv}=tableParts(source,2);
 const {headers,rows}=boundedComparisonTable(csv);
 const indices=comparisonColumns(headers,priorities),output=label.trim();
 if(indices.length<2)throw Error('Choose at least two different source columns in priority order.');
 if(headers.length>=256)throw Error('Use no more than 255 columns before appending.');
 if(!output||output.length>128||headers.includes(output))throw Error('Enter a new column header of 1–128 characters.');
 return writeTable([...headers,output],rows.map(row=>[...row,indices.map(i=>row[i]).find(v=>v.trim())??'']));
}
tableTool('csv-coalesce-columns','CSV Coalesce Columns','Append the first nonblank value from a priority list of columns on each record. Keeps the original columns and exact selected text. Empty or whitespace-only cells are skipped; a literal zero counts. Import untrusted spreadsheet data as literal text.',['Source headers (priority order)','New column header'],'manual,default\nchoice\nid,manual,default\n001,,blue\n002,0,red',coalesceCsvColumns);

function renameJsonKey(source:string){
 const {settings:[oldKey,newKey],csv:body}=tableParts(source,2);
 if(!oldKey.trim()||!newKey.trim()||oldKey.length>128||newKey.length>128||oldKey===newKey)throw Error('Use distinct nonblank keys of 1–128 characters.');
 const root=inspectJsonTree(body);
 if(root.kind!=='array'&&root.kind!=='object')throw Error('Enter one JSON object or array.');
 let renamed=0;
 function visit(node:InspectedNode){
  if(node.kind==='object'&&node.next.has(oldKey)){
   if(node.next.has(newKey))throw Error('Rename stopped: an object already contains both keys.');
   node.next=new Map([...node.next].map(([name,child])=>[name===oldKey?newKey:name,child]));
   renamed++;
  }
  for(const child of node.next.values())visit(child);
 }
 visit(root);
 if(!renamed)throw Error('No object has the exact source key.');
 return displayJsonTree(root);
}
list.push({slug:'json-key-rename',title:'JSON Key Rename',category:'Data & spreadsheets',
 description:'Rename one exact object key throughout an object or array, including nested objects. Values and numeric digits are preserved while JSON is reformatted. If any object already has both keys, stop instead of overwriting. Nothing is written back to the source file.',
 label:'JSON object or array',sample:'old_id\nid\n{"old_id":9007199254740993,"child":{"old_id":-0}}',
 run:renameJsonKey,table:{settings:['Exact existing key','New key'],format:'json'}});


const b19FenceLanguageAliases=new Map(Object.entries({
 plaintext:'text',text:'text',txt:'text',javascript:'javascript',js:'javascript',typescript:'typescript',ts:'typescript',
 shell:'shell',sh:'shell',bash:'shell',python:'python',py:'python',sql:'sql',json:'json',yaml:'yaml',yml:'yaml',
 html:'html',xml:'xml',css:'css',markdown:'markdown',md:'markdown',rust:'rust',ruby:'ruby',go:'go',
 java:'java',c:'c',cpp:'cpp','c++':'cpp',csharp:'csharp','c#':'csharp',diff:'diff',ini:'ini',toml:'toml'
}));
function b19FenceLanguageAudit(source:string){
 const found:{openingLine:number;closingLine:number|null;language:string}[]=[];
 let fence='',comment=false;
 for(const [i,line] of sourceLines(source).entries()){
  if(fence){
   fence=updateFence(line,fence);
   if(!fence)found[found.length-1].closingLine=i+1;
   continue;
  }
  if(comment||line.includes('<!--')){comment=!line.includes('-->');continue;}
  fence=updateFence(line,'');
  if(!fence)continue;
  const token=readFence(line)?.[2].trim().split(/[ 	]+/)[0]?.toLowerCase()??'';
  found.push({openingLine:i+1,closingLine:null,language:token?b19FenceLanguageAliases.get(token)??'unrecognized':'missing'});
 }
 return JSON.stringify({fences:found},null,2);
}
function b19RepairSoftHyphens(source:string){
 return source.replace(/([\p{L}\p{M}])\u00AD(?:\r\n|\r|\n)?(?=\p{L})/gu,'$1');
}
function b19CollapseAdjacentParagraphs(source:string){
 const normalized=sourceLines(source).join('\n');
 let i=normalized.length-1;
 while(i>=0&&(normalized[i]==='\n'||normalized[i]===' '||normalized[i]==='\t'))i--;
 const boundary=normalized.indexOf('\n',i+1);
 const trailing=boundary<0?'':normalized.slice(boundary);
 const parts=normalized.slice(0,normalized.length-trailing.length).split(/(\n[ \t]*\n(?:[ \t]*\n)*)/);
 let previous:string|undefined,output='';
 for(let i=0;i<parts.length;i+=2){
  const paragraph=parts[i];
  if(i&&paragraph!==''&&paragraph===previous)continue;
  output+=(i?parts[i-1]:'')+paragraph;
  previous=paragraph||undefined;
 }
 return output+trailing;
}
add('markdown-fence-language-audit','Markdown Fence Language Audit','Text','Check language tags on top-level backtick or tilde fences, including missing tags and unclosed fences. Common aliases are normalized. Private custom tags and code are never included in the report.','~~~js\nx=1\n~~~\n\n~~~\njust text\n~~~',b19FenceLanguageAudit,'Markdown with top-level fenced blocks');
add('repair-discretionary-soft-hyphens','Discretionary Soft Hyphen Repair','Text','Remove explicit U+00AD soft hyphens inside words, joining over one marked line break if the next letter follows immediately. Keeps visible hyphens, indentation and unmarked wraps.','inter\u00AD\noperable, co\u00ADoperate, well-known',b19RepairSoftHyphens,'Text copied with explicit soft hyphens');
add('collapse-exact-adjacent-paragraphs','Collapse Repeated Adjacent Paragraphs','Text','Keep the first of consecutive exactly identical plain-text paragraphs separated by blank lines. Nonadjacent repetitions and spacing differences are retained. Line endings are standardized to LF.','Reminder\n\nReminder\n\nNext topic',b19CollapseAdjacentParagraphs,'Plain text with blank-line paragraph separators');

function csvDenseDecimalRanks(source:string){
 const {settings:[name,order],csv}=tableParts(source,2);
 const {headers,rows}=boundedComparisonTable(csv),[value]=comparisonColumns(headers,quoteCsv(name));
 const direction=order.trim().toLowerCase();
 if(direction!=='highest first'&&direction!=='lowest first')throw Error('Choose Highest first or Lowest first.');
 if(!rows.length||headers.length>=256||headers.includes('dense_rank'))throw Error('Use data records, no existing dense_rank header, and at most 255 original columns.');
 const parsed=rows.map((row,i)=>{
  const raw=row[value].trim();
  if(!raw)return null;
  const d=/^([+-]?)([0-9]{1,24})(?:\.([0-9]{1,12}))?$/u.exec(raw);
  if(!d)throw Error('Data record '+(i+1)+' needs a plain decimal with up to 24 whole and 12 fractional digits.');
  return BigInt((d[1]==='-'?'-':'')+d[2]+(d[3]??'').padEnd(12,'0'));
 });
 const numbers=[...new Set(parsed.filter((n):n is bigint=>n!==null))];
 if(!numbers.length)throw Error('Provide at least one nonblank decimal.');
 const directionSign=direction==='highest first'?-1:1;
 numbers.sort((a,b)=>a<b?-directionSign:a>b?directionSign:0);
 const ranks=new Map(numbers.map((n,i)=>[n,String(i+1)]));
 return writeTable([...headers,'dense_rank'],rows.map((r,i)=>[...r,parsed[i]===null?'':ranks.get(parsed[i]!)!]));
}
tableTool('csv-decimal-rank-column','CSV Decimal Rank Column','Add a dense rank column by exact decimal value while keeping the original CSV order. Equal values share one rank; blanks stay blank. Uses plain decimals, no exponent notation. Import untrusted output as literal text.',['Decimal column header','Rank order (Highest first or Lowest first)'],'score\nHighest first\nid,score\nA,1.00\nB,2.75\nC,1',csvDenseDecimalRanks);

function csvConsecutiveRunSummary(source:string){
 const {settings:[name],csv}=tableParts(source,1);
 const {headers,rows}=boundedComparisonTable(csv),[field]=comparisonColumns(headers,quoteCsv(name));
 if(!rows.length)throw Error('Provide at least one data record.');
 const runs:{start:number;end:number;records:number}[]=[];
 let first=0;
 for(let i=1;i<=rows.length;i++){
  if(i<rows.length&&rows[i][field]===rows[first][field])continue;
  runs.push({start:first+1,end:i,records:i-first});
  first=i;
 }
 return pretty({records:rows.length,runCount:runs.length,runs});
}
tableTool('csv-consecutive-run-summary','CSV Consecutive Run Summary','Group adjacent CSV records that share exactly the same selected cell. Reports each run’s inclusive data-record boundaries and length without exposing cell values. Blank and space-only values remain different; separated matches stay separate.',['Run column header'],'status\nid,status\n01,ready\n02,ready\n03,held\n04,ready',csvConsecutiveRunSummary,'json');

export function jsonKeyWhitespaceAudit(source:string){
 const root=inspectJsonTree(source);
 if(root.kind!=='object'&&root.kind!=='array')throw Error('Enter one JSON object or array.');
 let objects=0,keys=0;
 const issues:{object:number;key:number;side:string}[]=[];
 function visit(node:InspectedNode){
  if(node.kind==='object'){
   const object=++objects;
   let key=0;
   for(const name of node.next.keys()){
    key++;keys++;
    const leading=name!==name.trimStart(),trailing=name!==name.trimEnd();
    if(leading||trailing)issues.push({object,key,side:leading&&trailing?'both':leading?'start':'end'});
   }
  }
  for(const child of node.next.values())visit(child);
 }
 visit(root);
 return pretty({objects,keys,issues});
}
list.push({slug:'json-key-whitespace-audit',title:'JSON Key Whitespace Audit',category:'Data & spreadsheets',
 description:'Spot JSON object keys with whitespace at the beginning or end under JavaScript’s trim rule. The report shows object numbers in depth-first source order and each key’s position, not key names or values. Checks nested objects and arrays; does not modify keys.',
 label:'JSON object or array',sample:'{" id":"01","nested":{"status ":"held"},"valid name":2}',
 run:jsonKeyWhitespaceAudit,table:{settings:[],format:'json'}});



function b20FormatPipeTable(source:string){
 const rows=sourceLines(source);
 let start=0,end=rows.length;
 while(start<end&&!rows[start].trim())start++;
 while(end>start&&!rows[end-1].trim())end--;
 if(end-start<2||end-start>200)throw Error('Enter 2 to 200 rows from one Markdown pipe table.');
 const parsed=rows.slice(start,end).map(line=>{
  const raw=line.trim();
  if(raw[0]!=='|'||raw.at(-1)!=='|'||raw.includes('`'))throw Error('Use outer pipes on each row and no backtick-delimited code.');
  const cells:string[]=[];
  let text='';
  for(let i=1;i<raw.length;i++){
   const ch=raw[i];
   if(ch==='\\'&&i+1<raw.length){text+=ch+raw[++i];continue;}
   if(ch==='|'){cells.push(text.trim());text='';}else text+=ch;
  }
  if(text||cells.length<1||cells.length>20)throw Error('Use 1 to 20 complete table cells per row and escape literal pipes.');
  return cells;
 });
 const [header,alignment,...data]=parsed;
 if(header.some(c=>!c)||parsed.some(row=>row.length!==header.length)||alignment.some(c=>!/^:?-{3,}:?$/.test(c)))throw Error('Use a nonempty header, the same number of cells on every row, and a valid separator.');
 const width=header.map((h,i)=>Math.max(3+Number(alignment[i].startsWith(':'))+Number(alignment[i].endsWith(':')),[...h].length,...data.map(row=>[...row[i]].length)));
 const border=alignment.map((v,i)=>{
  const l=v.startsWith(':')?':':'',r=v.endsWith(':')?':':'';
  return l+'-'.repeat(width[i]-l.length-r.length)+r;
 });
 if((2+width.reduce((a,v)=>a+v+3,0))*parsed.length>250000)throw Error('The aligned table exceeds 250,000 characters.');
 return [header,border,...data].map(row=>'| '+row.map((v,i)=>v+' '.repeat(width[i]-[...v].length)).join(' | ')+' |').join('\n');
}
const b20AuditScriptTests=[
 ['Latin',/\p{Script=Latin}/u],['Greek',/\p{Script=Greek}/u],['Cyrillic',/\p{Script=Cyrillic}/u]
] as const;
function b20AuditSelectedScriptChanges(source:string){
 const transitions:{line:number;column:number;from:string;to:string}[]=[];
 let total=0;
 for(const [i,line] of sourceLines(source).entries()){
  let before='',column=0;
  for(const c of line){
   column++;
   if(/\p{M}/u.test(c))continue;
   const current=/\p{L}/u.test(c)?b20AuditScriptTests.find(([,script])=>script.test(c))?.[0]??'':'';
   if(before&&current&&before!==current){
    total++;
    if(transitions.length<1000)transitions.push({line:i+1,column,from:before,to:current});
   }
   before=current;
  }
 }
 return JSON.stringify({total,omitted:total-transitions.length,transitions},null,2);
}
function b20NormalizeUnorderedMarkers(source:string){
 const rows=sourceLines(source),marker=rows.shift()?.trim()??'';
 if(!['-','+','*'].includes(marker))throw Error('On the first line choose -, + or *.');
 if(!rows.some(x=>x.trim()))throw Error('Enter Markdown on the lines after the marker.');
 let fence='',comment=false;
 return rows.map(line=>{
  if(fence){fence=updateFence(line,fence);return line;}
  if(comment||line.includes('<!--')){comment=!line.includes('-->');return line;}
  fence=updateFence(line,'');
  if(fence||/^ {0,3}([-*])(?:[ \t]*\1){2,}[ \t]*$/.test(line))return line;
  return line.replace(/^( {0,3})[-+*](?=[ \t]+\S)/,'$1'+marker);
 }).join('\n');
}
add('format-markdown-pipe-table','Format Markdown Pipe Table','Text','Align one existing outer-pipe Markdown table in source using code-point widths. Preserves alignment colons and escaped pipes. Rejects ragged rows and inline code; does not render the table.','|Item|Units|\n|---|---:|\n|Pen|2|',b20FormatPipeTable,'One Markdown table with outer pipes');
add('audit-latin-greek-cyrillic-boundaries','Latin, Greek and Cyrillic Letter Boundary Audit','Text','Locate directly adjacent letters changing between Latin, Greek and Cyrillic. Combining marks are ignored between letters. Reports only line, column and script names; ordinary multilingual text may correctly trigger a result.','LatinAβ\nМир and hello',b20AuditSelectedScriptChanges,'Plain text to check');
add('normalize-markdown-unordered-markers','Normalize Markdown Bullet Markers','Text','Choose -, + or * on line one to change basic unordered list marker styles outside top-level code fences, comments and horizontal rules. Preserves indentation and wording. Does not parse nested Markdown blocks; line endings become LF.','-\n* First\n  + Second\n---',b20NormalizeUnorderedMarkers,'Chosen marker on line 1, then Markdown');

function csvDebitCreditBalance(source:string){
 const {settings:[debit,credit],csv}=tableParts(source,2),{headers,rows}=boundedComparisonTable(csv);
 const [d,c]=comparisonColumns(headers,[debit,credit].map(quoteCsv).join(','));
 if(!rows.length)throw Error('Provide at least one data record.');
 let debitTotal=BigInt(0),creditTotal=BigInt(0);
 const bothPositive:number[]=[];
 function amount(cell:string,row:number,side:string){
  const value=cell.trim();
  if(!value)return BigInt(0);
  const m=/^\+?([0-9]{1,24})(?:\.([0-9]{1,12}))?$/u.exec(value);
  if(!m)throw Error('Data record '+row+' has an invalid '+side+' amount. Use nonnegative plain decimals, up to 24 whole and 12 fractional digits.');
  return BigInt(m[1]+(m[2]??'').padEnd(12,'0'));
 }
 function render(n:bigint){
  const sign=n<BigInt(0)?'-':'',digits=(n<BigInt(0)?-n:n).toString().padStart(13,'0');
  const fraction=digits.slice(-12).replace(/0+$/,'');
  return sign+digits.slice(0,-12)+(fraction?'.'+fraction:'');
 }
 for(const [i,row] of rows.entries()){
  const dv=amount(row[d],i+1,'debit'),cv=amount(row[c],i+1,'credit');
  debitTotal+=dv;creditTotal+=cv;
  if(dv>BigInt(0)&&cv>BigInt(0))bothPositive.push(i+1);
 }
 const balance=debitTotal-creditTotal;
 return pretty({records:rows.length,totalDebit:render(debitTotal),totalCredit:render(creditTotal),debitMinusCredit:render(balance),balanced:balance===BigInt(0),bothPositiveRecords:bothPositive});
}
tableTool('csv-debit-credit-balance','CSV Debit and Credit Balance','Check whether two CSV amount columns balance using exact decimal arithmetic. Empty amounts are zero; negative amounts and currency marks are rejected. Lists rows where both sides are positive. It checks arithmetic, not accounts, currencies or bookkeeping validity.',['Debit column header','Credit column header'],'debit\ncredit\nentry,debit,credit\nA,1.10,\nB,,1.10',csvDebitCreditBalance,'json');

function csvApplyValueMap(source:string){
 const {settings:[name,raw],csv}=tableParts(source,2),{headers,rows}=boundedComparisonTable(csv),[field]=comparisonColumns(headers,quoteCsv(name));
 if(!raw.trim()||raw.length>512)throw Error('Use a JSON mapping list up to 512 characters.');
 let rules:unknown;
 try{rules=JSON.parse(raw);}catch{throw Error('Enter a JSON list of pairs of strings.');}
 if(!Array.isArray(rules)||!rules.length||rules.length>50)throw Error('Provide 1–50 mapping pairs.');
 const mapping=new Map<string,string>();
 for(const pair of rules){
  if(!Array.isArray(pair)||pair.length!==2||pair.some(v=>typeof v!=='string'||/[\u0000\ud800-\udfff]/u.test(v)))throw Error('Use pairs of two valid strings.');
  const [key,value]=pair as [string,string];
  if(mapping.has(key))throw Error('Each source value must appear only once in the mapping.');
  mapping.set(key,value);
 }
 return writeTable(headers,rows.map(row=>row.map((v,i)=>i===field?mapping.get(v)??v:v)));
}
tableTool('csv-value-map','CSV Value Map','Replace exact cell values in one CSV column using a JSON list of old/new string pairs. Applies each match once, preserves unmatched values and other columns, and distinguishes empty text from spaces. Import untrusted output as literal text.',['Column header','JSON list of old/new pairs'],'status\n[["Y","ready"],["N","hold"]]\nid,status\n001,Y\n002,N',csvApplyValueMap);

function jsonPruneNullFields(source:string){
 const root=inspectJsonTree(source);
 if(root.kind!=='object'&&root.kind!=='array')throw Error('Enter one JSON object or array.');
 function clean(node:InspectedNode){
  for(const [key,child] of node.next){
   if(node.kind==='object'&&child.kind==='null')node.next.delete(key);
   else clean(child);
  }
 }
 clean(root);
 return displayJsonTree(root);
}
list.push({slug:'json-prune-null-fields',title:'JSON Null Field Pruner',category:'Data & spreadsheets',
 description:'Remove explicit null-valued fields from all objects in a JSON object or array. Keeps null array slots, empty objects, false, zero and strings. Preserves numeric token digits while reformatting. Does not alter the source file.',
 label:'JSON object or array',sample:'{"note":null,"list":[null,{"label":null,"id":9007199254740993}],"enabled":false}',
 run:jsonPruneNullFields,table:{settings:[],format:'json'}});


function b22TextLines(raw:string){
 if(!raw.trim()||raw.length>100000)throw Error('Enter nonblank text of at most 100,000 characters.');
 const rows=raw.replace(/\r\n?/g,'\n').split('\n');
 if(rows.length>5000||rows.some(row=>row.length>2500))throw Error('Use at most 5,000 lines and 2,500 characters per line.');
 return rows;
}
function b22EmailQuoteText(raw:string){
 const rows=b22TextLines(raw), selected:string[]=[];
 for(const row of rows){
  if(!row.startsWith('>'))continue;
  // Peel one quote layer, not the whole nesting stack.
  selected.push(row.replace(/^>[ \t]?/,''));
 }
 if(!selected.some(line=>line.trim()))throw Error('No nonblank quoted lines found. Quoted lines must start with >.');
 return selected.join('\n');
}
function b22FrontMatterParts(raw:string){
 const rows=b22TextLines(raw);
 if(rows[0].replace(/^\uFEFF/,'')!=='---')throw Error('Start with a line containing only --- (an optional UTF-8 BOM is allowed).');
 const end=rows.findIndex((line,i)=>i>0&&(line==='---'||line==='...'));
 if(end<0)throw Error('Close the front matter with a line containing only --- or ...');
 return pretty({frontMatter:rows.slice(1,end).join('\n'),body:rows.slice(end+1).join('\n'),closingLine:end+1});
}
function b22OrderedLineAudit(raw:string){
 const rows=b22TextLines(raw), divider=rows.indexOf('===STEPS===');
 if(divider<1||divider===rows.length-1||rows.lastIndexOf('===STEPS===')!==divider)throw Error('Put the record first, then one ===STEPS=== line and at least one expected line.');
 const required=rows.slice(divider+1);if(required[required.length-1]==='')required.pop();
 if(required.length>150||!required.length||required.some(line=>!line.trim()))throw Error('Enter 1–150 nonblank expected lines after the divider.');
 let next=0;
 const matched:{step:number,line:number}[]=[];
 for(let i=0;i<divider&&next<required.length;i++){
  if(rows[i]===required[next]){matched.push({step:next+1,line:i+1});next++;}
 }
 return pretty({complete:next===required.length,required:required.length,matched,firstUnmatchedStep:next===required.length?null:next+1});
}
add('extract-email-quoted-lines','Extract Quoted Email Lines','Text','Copy only plain-text email lines that start with >. Removes one layer of quoting so nested replies stay recognizable. Keeps blank quoted lines and outputs LF. Does not open messages or parse forwarded headers.','Reply text\n> Previous message\n>\n>> Older reply',b22EmailQuoteText,'Paste the plain-text email or conversation');
add('markdown-front-matter-split','Markdown Front Matter Splitter','Text','Separate a Markdown file’s opening --- block from its body. Recognizes closing --- or ... and exports both parts as JSON without interpreting YAML, links, or HTML.','---\ntitle: Example\n---\n# Setup',b22FrontMatterParts,'Paste Markdown starting with a bare --- line');
add('ordered-text-step-audit','Ordered Text Step Audit','Text','Check whether expected whole lines appear in the correct order within a plain-text record. Unrelated lines may appear between matches. Compares exact case and spacing, and reports only positions.','Prepared\nDiagnostic note\nReviewed\nFiled\n===STEPS===\nPrepared\nReviewed\nFiled',b22OrderedLineAudit,'Paste a record, a line containing only ===STEPS===, then the expected lines');


function b21Lines(raw:string){
 if(!raw.trim()||raw.length>120000)throw Error('Enter 1–120,000 characters of nonblank text.');
 const lines=raw.replace(/\r\n?/g,'\n').replace(/\n$/,'').split('\n');
 if(lines.length>6000||lines.some(line=>line.length>3000))throw Error('Use at most 6,000 lines and 3,000 code units per line.');
 return lines;
}
function b21Interleave(raw:string){
 const rows=b21Lines(raw), splits=rows.flatMap((line,i)=>line==='---'?[i]:[]);
 if(splits.length!==1||!splits[0]||splits[0]===rows.length-1)throw Error('Separate two nonempty blocks with one line containing only ---.');
 const left=rows.slice(0,splits[0]),right=rows.slice(splits[0]+1),out:string[]=[];
 for(let i=0;i<Math.max(left.length,right.length);i++){if(i<left.length)out.push(left[i]);if(i<right.length)out.push(right[i]);}
 return out.join('\n');
}
function b21PunctuationRuns(raw:string){
 const rows=b21Lines(raw), matches:{line:number,column:number,mark:string,count:number}[]=[];
 let total=0;
 for(const [i,text] of rows.entries()){
  let column=1, last='', count=0;
  for(const ch of text+'\0'){
   if(ch===last&&'!?.,;:'.includes(ch)){count++; column++;continue;}
   if(count>=2){total++;if(matches.length<250)matches.push({line:i+1,column:column-count,mark:last,count});}
   last=ch;count='!?.,;:'.includes(ch)?1:0;column++;
  }
 }
 return pretty({total,omitted:total-matches.length,matches});
}
function b21MarkdownBreaks(raw:string){
 const rows=b21Lines(raw);const matches:{line:number,kind:string}[]=[];let total=0, fence:{char:string,len:number}|null=null;
 for(const [i,line] of rows.entries()){
  const mark=line.match(/^ {0,3}([~]{3,}|[\x60]{3,})(.*)$/);
  if(fence){if(mark&&mark[1][0]===fence.char&&mark[1].length>=fence.len&&!mark[2].trim())fence=null;continue;}
  if(mark){fence={char:mark[1][0],len:mark[1].length};continue;}
  if(!rows[i+1]?.trim()||!line.trim()||/^(?: {4}|\t| {0,3}[>#])/.test(line))continue;
  const kind=/ {2,}$/.test(line)?'trailing-spaces':/\\+$/.test(line)&&line.match(/\\+$/)![0].length%2?'backslash':'';
  if(kind){total++;if(matches.length<250)matches.push({line:i+1,kind});}
 }
 return pretty({total,omitted:total-matches.length,matches});
}
add('alternate-text-block-lines','Alternate Lines from Two Text Blocks','Text','Combine two vertical lists as alternating lines, starting with the first block. Separate them using a line containing only ---. Keeps empty entries in each block and appends an unmatched tail without padding. Outputs LF line endings.','Name one\nName two\n---\nValue one\nValue two',b21Interleave,'First list, a separator line (---), then second list');
add('ascii-punctuation-run-audit','Repeated Punctuation Audit','Text','Locate runs of the same ASCII punctuation mark (! ? . , ; :) that repeat two or more times. Use one-based Unicode code point columns and check intentional ellipses manually. The report omits surrounding text.','Looks good!!\nWait...',b21PunctuationRuns,'Paste the draft you want to check');
add('markdown-hard-break-audit','Markdown Hard Break Candidate Audit','Text','Find trailing spaces and unescaped terminal backslashes that may create visible line breaks. Skips simple fenced code blocks, quote or heading lines, indented code, final lines and blank transitions. It is a source-level audit, not a full Markdown renderer.','First line  \nSecond line\nThird line\\\nFourth line',b21MarkdownBreaks,'Paste Markdown source');



function csvExpandListCells(source:string){
 const {settings:[name,separator],csv}=tableParts(source,2),{headers,rows}=boundedComparisonTable(csv);
 const [field]=comparisonColumns(headers,quoteCsv(name));
 if(!separator.trim()||[...separator].length>16||/[\u0000\ud800-\udfff]/u.test(separator))throw Error('Enter a visible literal separator of at most 16 characters.');
 const output:string[][]=[];
 let chars=0;
 for(const row of rows){
  // Check both bounds before accumulating copies of a potentially long row.
  const stableWidth=row.reduce((n,v,i)=>n+(i===field?0:quoteCsv(v).length),row.length+1);
  for(const item of row[field].split(separator)){
   if(output.length>=10000||(chars+=stableWidth+quoteCsv(item).length)>400000)throw Error('The expanded table is too large. Use a smaller input.');
   output.push(row.map((v,i)=>i===field?item:v));
  }
 }
 return writeTable(headers,output);
}
tableTool('csv-expand-list-cells','CSV Expand List Cells','Split one CSV column on a literal separator into one record per item. Other fields are copied, exact item text and empty entries are kept, and row and item order are preserved. Separators inside a cell are always split; there is no secondary quoting syntax. Import untrusted output as literal text.',['List column header','Literal item separator'],'tags\n|\nid,tags\n001,red|blue\n002,green',csvExpandListCells);

function csvAppendGroupShare(source:string){
 const {settings:[group,value,label],csv}=tableParts(source,3),{headers,rows}=boundedComparisonTable(csv);
 const [g,v]=comparisonColumns(headers,[group,value].map(quoteCsv).join(','));
 if(!label.trim()||label.length>80||/[\u0000\ud800-\udfff]/u.test(label)||headers.includes(label))throw Error('Give the result column a new nonblank header of at most 80 characters.');
 const totals=new Map<string,bigint>();
 const zero=BigInt(0),one=BigInt(1),hundred=BigInt(100),factor=BigInt(10000),two=BigInt(2);
 const amounts=rows.map((row,i)=>{
  const amount=row[v];
  if(amount.trim()!==amount||!/^\d{1,24}(?:\.\d{1,6})?$/u.test(amount))throw Error('Data record '+(i+1)+' must use a nonnegative decimal with up to 24 whole and six fractional digits.');
  const [whole,fraction='']=amount.split('.');
  const exact=BigInt(whole+fraction.padEnd(6,'0'));
  totals.set(row[g],(totals.get(row[g])??zero)+exact);
  return exact;
 });
 const output=rows.map((row,i)=>{
  const total=totals.get(row[g])!;
  if(total===zero)throw Error('Data record '+(i+1)+' belongs to a group with a zero total; its share is undefined.');
  const scaled=amounts[i]*factor;
  const units=scaled/total+(scaled%total*two>=total?one:zero);
  const percentage=(units/hundred).toString()+'.'+(units%hundred).toString().padStart(2,'0');
  return [...row,percentage];
 });
 return writeTable([...headers,label],output);
}
tableTool('csv-group-share-column','CSV Group Share Column','Append each amount’s percentage of its exact group total. Accepts nonnegative plain decimals (up to six fractional digits), preserves row order and rounds each percentage half up to two places. Outputs percentage points without a percent sign. Rejects zero-total groups; rounded shares may not sum to 100.00. Import untrusted output as literal text.',['Grouping column header','Amount column header','New percentage header'],'team\nqty\nshare\nteam,qty\nA,1\nA,3\nB,5',csvAppendGroupShare);

function jsonZipArrays(source:string){
 const root=inspectJsonTree(source),left=root.next.get('left'),right=root.next.get('right');
 if(root.kind!=='object'||root.next.size!==2||left?.kind!=='array'||right?.kind!=='array')throw Error('Enter a JSON object with exactly two array fields: left and right.');
 if(left.next.size!==right.next.size)throw Error('Both arrays must have the same number of entries.');
 const items=new Map<string,InspectedNode>();
 for(const [key,item] of left.next)items.set(key,{kind:'array',next:new Map([['0',item],['1',right.next.get(key)!]])});
 return displayJsonTree({kind:'array',next:items});
}
list.push({slug:'json-zip-arrays',title:'JSON Zip Arrays',category:'Data & spreadsheets',
 description:'Pair entries of two equally sized JSON arrays by position. Export an array of two-item pairs. Nested values and numeric digits are retained. This does not match by key, broadcast a single value or pad a shorter array.',
 label:'JSON object with left and right arrays',sample:'{"left":["small","large"],"right":[12,18]}',
 run:jsonZipArrays,table:{settings:[],format:'json'}});



// These preflight tools have deliberately different outputs: isolate malformed
// records, rewrite one explicit date column, or replace selected JSON subtrees.
export function quarantineCsvWidthMismatches(source:string){
 const [headers,...rows]=strictDelimited(source,',',()=>{});
 if(headers.some(h=>!h.trim())||new Set(headers).size!==headers.length)throw Error('Use distinct nonblank headers.');
 if(!rows.length)throw Error('Add at least one data record.');
 const mismatches=rows.flatMap((fields,i)=>fields.length===headers.length?[]:[{record:i+2,fields}]);
 const result=pretty({expectedFields:headers.length,rowsScanned:rows.length,mismatches});
 if(result.length>450000)throw Error('The quarantine is too large. Use fewer source records.');
 return result;
}
tableTool('csv-width-mismatch-quarantine','CSV Width Mismatch Quarantine','Collect records with too few or too many fields into a JSON repair list, retaining their exact parsed cell text and one-based CSV record number (header is record 1). Quoted line breaks count as part of a field. Invalid quoting stops the run; no values are repaired or truncated. The report includes source cells, so review before sharing.',[],'id,label\n001,Ready\n002\n003,Held,extra',quarantineCsvWidthMismatches,'json');

function convertCsvDateToIso(source:string){
 const {settings:[name,order],csv}=tableParts(source,2),{headers,rows}=boundedComparisonTable(csv);
 const [index]=comparisonColumns(headers,quoteCsv(name));
 if(!rows.length)throw Error('Add at least one data record.');
 const dayFirst=order==='Day first',monthFirst=order==='Month first';
 if(!dayFirst&&!monthFirst)throw Error('Choose Day first or Month first for the whole column.');
 const date=/^([0-9]{1,2})([/-])([0-9]{1,2})\2([0-9]{4})$/u;
 return writeTable(headers,rows.map((fields,i)=>{
  const value=fields[index];
  if(value==='')return fields;
  const match=date.exec(value);
  const invalidDate=()=>Error('Data record '+(i+1)+' needs a valid '+(dayFirst?'day/month/year':'month/day/year')+' date or an empty cell.');
  if(!match)throw invalidDate();
  const normalized=match[4]+'-'+(dayFirst?match[3]:match[1]).padStart(2,'0')+'-'+(dayFirst?match[1]:match[3]).padStart(2,'0');
  try{calendarDate(normalized);}catch{throw invalidDate();}
  return fields.map((field,j)=>j===index?normalized:field);
 }));
}
tableTool('csv-date-column-to-iso','CSV Date Column to ISO','Rewrite one date column to YYYY-MM-DD. Choose day-first or month-first for every row; one- and two-digit days/months are accepted, with consistent slashes or hyphens within each cell and four-digit years. Exact empty cells stay blank. Rejects dates invalid for the selected order, time values and existing ISO values rather than guessing. Import untrusted output as literal text.', ['Date column header','Source date order'],'arrival\nDay first\nid,arrival\nA,29/2/2028\nB,3-4-2028',convertCsvDateToIso);

function maskJsonSelectedPaths(source:string){
 const {settings:[selection],csv}=tableParts(source,1);
 if(selection.length>512)throw Error('Use at most 512 characters in the JSON Pointer list.');
 let raw:unknown;
 try{raw=JSON.parse(selection);}catch{throw Error('Enter a JSON array of quoted pointers, such as ["/contact/email"].');}
 if(!Array.isArray(raw)||!raw.length||raw.length>25||!raw.every((p:unknown):p is string=>typeof p==='string'&&p.length>0))throw Error('Select 1–25 non-root JSON pointers.');
 const paths=new Set<string>(raw);
 if(paths.size!==raw.length)throw Error('Use each pointer only once.');
 for(const path of paths){
  for(let cut=path.lastIndexOf('/');cut>0;cut=path.lastIndexOf('/',cut-1)){
   if(paths.has(path.slice(0,cut)))throw Error('Do not choose overlapping parent and child pointers.');
  }
 }
 const root=inspectJsonTree(csv);
 if(root.kind!=='array'&&root.kind!=='object')throw Error('Enter one JSON object or array.');
 const masks:{container:InspectedNode;key:string}[]=[];
 for(const [position,path] of raw.entries()){
  const parts=pointerParts(path);
  const key=parts.pop()!;
  let container:InspectedNode|undefined=root;
  for(const part of parts)container=container?.next.get(part);
  if(!container?.next.has(key))throw Error('Pointer '+(position+1)+' does not exist. Nothing was masked.');
  masks.push({container,key});
 }
 for(const {container,key} of masks)container.next.set(key,{kind:'string',value:'[MASKED]',next:new Map()});
 return displayJsonTree(root);
}
list.push({slug:'json-selected-path-masker',title:'JSON Selected Path Masker',category:'Data & spreadsheets',
 description:'Replace only the selected JSON values or entire subtrees with the string [MASKED]. Uses exact JSON Pointers, preserves keys and array positions, and rejects missing, repeated or overlapping paths. It does not discover other sensitive fields; review the full copy before sharing.',
 label:'JSON object or array',sample:'["/profile/email"]\n{"profile":{"email":"example@example.test","region":"North"},"case":1}',
 run:maskJsonSelectedPaths,table:{settings:['Pointers as a JSON array'],format:'json'}});

list.push(
 {slug:'share-composer-link-maker',title:'Share Composer Link Maker',category:'SEO & websites',
 description:'Build copyable draft links for X and email with a public page and optional caption. Never opens a platform or posts for you. Do not use private or signed links.',
 label:'Public page URL, then an optional caption on a new line',sample:'https://events.example/workshop?day=2&room=C\nOpen lab & Q&A',run:shareComposerLinks},
 {slug:'canonical-map-review',title:'Canonical Map Review',category:'SEO & websites',
 description:'Check pasted source-to-canonical pairs for direct routes, extra hops, cycles and unlisted targets. Reports record numbers rather than repeating the URLs. Does not fetch the web.',
 label:'Source URL and declared canonical URL, separated by a tab',sample:'https://shop.example/old\thttps://shop.example/item\nhttps://shop.example/item\thttps://shop.example/item',run:auditCanonicalMap,table:{settings:[],format:'json'}},
 {slug:'hreflang-return-link-check',title:'Hreflang Return Link Check',category:'SEO & websites',
 description:'Check return links from pasted source URL, locale and target rows. Separates absent return links from targets that are not listed in your input. Does not crawl or predict indexing.',
 label:'Source URL, locale label and target URL, separated by tabs',sample:'https://docs.example/en\ten\thttps://docs.example/en\nhttps://docs.example/en\tte\thttps://docs.example/te\nhttps://docs.example/te\tte\thttps://docs.example/te\nhttps://docs.example/te\ten\thttps://docs.example/en',run:checkLocaleReturns,table:{settings:[],format:'json'}}
);
for(const entry of [
 {slug:'markdown-link-label-audit',title:'Markdown Link Label Audit',description:'Find empty labels and a short list of generic English labels in simple inline Markdown links. Reports line numbers without label text or links. Ignores recognized code fences, simple code spans and image syntax. Not a full Markdown parser or accessibility test.',label:'Markdown source',sample:'[Click here](/help) or read the [return policy](/returns).',settings:[],key:'auditMarkdownLinkLabels'},
 {slug:'sentence-length-audit',title:'Sentence Length Audit',description:'Find which sentences go past your word limit and the source line each starts on. Reports positions and counts, never the private text. Uses English sentence boundaries and counts Unicode words, not a readability grade.',label:'Prose to check',sample:'5\nPack the spare cable.\nPlease label each box before the driver arrives.',settings:['Word limit'],key:'auditSentenceLength'},
 {slug:'markdown-table-row-audit',title:'Markdown Table Row Audit',description:'Check multiple simple outer-pipe Markdown tables for blank headings and mismatched row widths. Supports escaped pipes and reports positions without cell text. Does not render, rewrite or interpret inline-code cells.',label:'Markdown source',sample:'| Stock | Note |\n| --- | --- |\n| 002 | Spare | Extra |',settings:[],key:'auditMarkdownTableRows'},
] as const)list.push({slug:entry.slug,title:entry.title,category:'Text',description:entry.description,label:entry.label,sample:entry.sample,
 run:async input=>(await import('./editorial-access-b24.ts'))[entry.key](input),table:{settings:[...entry.settings],format:'json'}});

// Batch 24: local export preparation, retaining exact source cell or JSON lexemes.
function redactCsvRowsByValue(source:string){
 const {settings:[matchHeader,matchValue,targetHeader],csv}=tableParts(source,3);
 const {headers,rows}=boundedComparisonTable(csv);
 const [match,target]=[headers.indexOf(matchHeader),headers.indexOf(targetHeader)];
 if(match<0||target<0)throw Error('Both column names must match the CSV header exactly.');
 if(!matchValue.trim()||matchValue.length>512)throw Error('Enter 1–512 characters for a nonblank match value.');
 let matched=0;
 const result=rows.map(row=>{
  if(row[match]!==matchValue)return row;
  const output=row.slice();
  output[target]='[MASKED]';matched++;return output;
 });
 if(!matched)throw Error('No rows match that exact value. A redacted copy was not created.');
 return writeTable(headers,result);
}
tableTool('csv-redact-rows-by-value','CSV Redact Rows by Value','Replace one column’s cells with [MASKED] only in rows that match a nonblank value exactly. Other cells and rows are retained, so review the entire CSV before sharing. This does not find other sensitive data.',['Column to check','Exact value to match','Column to redact'],'visibility\nexternal\nnote\nvisibility,note\nexternal,Private note\ninternal,Keep this',redactCsvRowsByValue);

function recoverValidJsonLines(source:string){
 const records=source.replace(/^\uFEFF/u,'').split(/\r\n|\n|\r/u);
 if(records.at(-1)==='')records.pop();
 if(records.length>5000)throw Error('Use at most 5,000 physical lines.');
 const kept:string[]=[];
 for(const [i,line] of records.entries()){
  // Keep original tokens, including large integers and literal escape sequences.
  if(line.length>16000)throw Error('Line '+(i+1)+' exceeds 16,000 characters. Split the source before running recovery.');
  if(!/[^ \t]/u.test(line))continue;
  try{JSON.parse(line);}catch{continue;}
  kept.push(line);
 }
 if(!kept.length)throw Error('No complete JSON values were found on individual lines.');
 return kept.join('\n')+'\n';
}
list.push({slug:'json-lines-recover-valid-records',title:'Recover Valid JSON Lines',category:'Data & spreadsheets',
 description:'Write a clean JSON Lines copy from complete values, skipping malformed and blank lines. Keeps the original valid line text and order, including exact number tokens; line endings become LF. Does not fix broken records, validate a schema, or recover multi-line JSON.',
 label:'JSON Lines source',sample:'{"id":1}\nnot JSON\n{"id":2}',run:recoverValidJsonLines,table:{settings:[],format:'jsonl'}});

function csvGroupValuesToJson(source:string){
 const {settings:[groupHeader,valueHeader],csv}=tableParts(source,2);
 const {headers,rows}=boundedComparisonTable(csv);
 const group=headers.indexOf(groupHeader),value=headers.indexOf(valueHeader);
 if(group<0||value<0||group===value)throw Error('Choose two different column names exactly as written in the CSV header.');
 if(!rows.length)throw Error('Add at least one data record.');
 const groups=new Map<string,string[]>();
 for(const row of rows){
  let values=groups.get(row[group]);
  if(!values){groups.set(row[group],values=[]);}
  values.push(row[value]);
 }
 // A list preserves first-seen group order even for integer-like or special names.
 const result=pretty([...groups].map(([group,values])=>({group,values})));
 if(result.length>400000)throw Error('The JSON output exceeds 400,000 characters. Use a smaller table.');
 return result;
}
tableTool('csv-group-values-to-json','CSV Group Values to JSON','Group one CSV column’s literal strings by an exact key in another column. Returns an ordered array of groups and their values, retaining source order, leading zeros, blanks and duplicates. Does not evaluate formulas or sum values.',['Grouping column','Value column'],'team\nitem\nteam,item\nOps,001\nDesign,032\nOps,009',csvGroupValuesToJson,'json');

// Review data shape and sensitive inputs without copying source values to reports.
function fixedWidthRecordAudit(source:string){
 const {settings:[spec],csv}=tableParts(source,1);
 const widths=spec.trim().split(/ +/u);
 if(widths.length>24||widths.some(width=>!/^(?:[1-9]\d?|[12]\d{2}|300)$/u.test(width)))
  throw Error('Enter 1–24 whole widths from 1 through 300, separated by spaces.');
 if(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/u.test(csv))throw Error('Remove non-printing control characters.');
 const records=csv.replace(/^\uFEFF/u,'').split(/\r\n|\r|\n/u);
 if(records.at(-1)==='')records.pop();
 if(!records.length||records.length>5000)throw Error('Enter 1–5,000 fixed-width records.');
 const expectedColumns=widths.reduce((sum,w)=>sum+Number(w),0);
 let totalIssues=0;
 const issues:{record:number;issue:string;columns?:number}[]=[];
 for(const [i,text] of records.entries()){
  const hasTabs=text.includes('\t'), columns=[...text].length;
  if(!hasTabs&&columns===expectedColumns)continue;
  totalIssues++;
  if(issues.length<100)issues.push(hasTabs?{record:i+1,issue:'Tab present'}:{record:i+1,issue:columns<expectedColumns?'Short':'Long',columns});
 }
 return pretty({expectedColumns,recordsScanned:records.length,totalIssues,issues,omitted:totalIssues-issues.length});
}
list.push({slug:'fixed-width-record-audit',title:'Fixed-Width Record Alignment Audit',category:'Data & spreadsheets',
 description:'Check record lengths against specified field widths before importing fixed-width text. Counts Unicode code points, not bytes or display columns. Reports tabs as separate issues without guessing how to expand them. Reports positions only; no source text.',
 label:'Fixed-width source text',sample:'3 2\n001OK\n002X\n003YES',
 run:fixedWidthRecordAudit,table:{settings:['Field widths separated by spaces'],format:'json'}});

function jsonPointerTypeAudit(source:string){
 const {settings:[contract],csv}=tableParts(source,1);
 if(contract.length>512)throw Error('Use at most 512 characters for the path/type rules.');
 let raw:unknown;
 try{raw=JSON.parse(contract);}catch{throw Error('Enter a JSON array of path/type pairs, such as [["/active","boolean"]].');}
 const types=new Set(['null','boolean','number','string','array','object']);
 const paths=new Set<string>();
 if(!Array.isArray(raw)||!raw.length||raw.length>20)throw Error('Enter 1–20 path/type rules.');
 const rules=raw.map((rule:unknown)=>{
  if(!Array.isArray(rule)||rule.length!==2||typeof rule[0]!=='string'||typeof rule[1]!=='string'||!types.has(rule[1]))
   throw Error('Each rule needs a pointer and one type: null, boolean, number, string, array or object.');
  const [path,expected]=rule as [string,string];
  if(paths.has(path))throw Error('Use each pointer only once.');
  paths.add(path);
  return {path,expected,parts:pointerParts(path)};
 });
 const root=inspectJsonTree(csv);
 const checks=rules.map(({path,expected,parts})=>{
  let node:InspectedNode|undefined=root;
  for(const part of parts)node=node?.next.get(part);
  const found=node?.kind??'missing';
  return {path,expected,found,status:found==='missing'?'Missing':found===expected?'Pass':'Wrong type'};
 });
 return pretty({checks,allPassed:checks.every(check=>check.status==='Pass')});
}
list.push({slug:'json-pointer-type-audit',title:'JSON Path Type Audit',category:'Data & spreadsheets',
 description:'Check whether declared JSON Pointer paths exist and have the expected JSON types, including nested objects and zero-based array indexes. Reports only the provided paths, found types and statuses, not source values. This is not a full JSON Schema validator.',
 label:'Source JSON',sample:'[["/items/0/sku","string"],["/active","boolean"]]\n{"items":[{"sku":"0001"}],"active":null}',
 run:jsonPointerTypeAudit,table:{settings:['Path and type pairs as JSON'],format:'json'}});

function csvEdgeWhitespaceReview(rows:string[][]){
 const issues:{record:number;column:number;leading:boolean;trailing:boolean}[]=[];
 let totalIssues=0;
 for(const [i,row] of rows.entries())for(const [j,cell] of row.entries()){
  const leading=/[ \t\u00a0]/u.test(cell.charAt(0)),trailing=/[ \t\u00a0]/u.test(cell.charAt(cell.length-1));
  if(!leading&&!trailing)continue;
  totalIssues++;
  if(issues.length<100)issues.push({record:i+2,column:j+1,leading,trailing});
 }
 return {rowsScanned:rows.length,totalIssues,issues,omitted:totalIssues-issues.length};
}
function csvCellEdgeWhitespaceAudit(source:string){
 const [, ...rows]=strictDelimited(source,',');
 if(!rows.length)throw Error('Add at least one data record after the header.');
 return pretty(csvEdgeWhitespaceReview(rows));
}
tableTool('csv-cell-edge-whitespace-audit','CSV Cell Edge Whitespace Audit','Find data cells with spaces, tabs or nonbreaking spaces at the start or end, without rewriting the CSV. Empty cells and unpadded cells do not count. Reports one-based record and column positions (header is record 1), never field values or header names. Quoted line breaks do not add records.',[],'id,label\n001," blue"\n002,"green "',
 csvCellEdgeWhitespaceAudit,'json');
add('css-bento-grid','Responsive Bento Grid Builder','Design','Arrange cards across desktop, tablet and phone grids. Preview each layout and download standalone HTML or CSS.',JSON.stringify(bentoSample),exportBento,'Sample layout settings');
add('css-type-scale','CSS Type Scale Generator','Design','Build a modular typography scale from a base size and ratio, preview the steps, and download pixel or rem CSS variables.',JSON.stringify(scaleSample),exportScale,'Sample scale settings');
add('code-to-image','Code to Image','Design','Render JavaScript, JSON or plain text into a PNG with basic highlighting. The code stays on your device and is never run.',JSON.stringify(codeSample),codeReport,'Sample code settings');
// Browser canvas exports for no-input image workflows.
add('typing-speed-test','Typing Speed Test','Text','Practice typing against a short timer. See words per minute and accuracy for a sample or your own passage.','{"passage":"Pack six red boxes.","response":"Pack six bed boxes.","ms":15000}',async input=>{const x=JSON.parse(input);return JSON.stringify((await import('./education-b24.ts')).typingScore(x.passage,x.response,x.ms),null,2);});
add('random-name-picker','Random Name Picker','Planning','Pick classroom volunteers or assign turns from a list without giving duplicates extra entries.','Asha\nDana\nMina\nAsha\nNoor',async input=>{const m=await import('./education-b24.ts'),names=m.volunteerNames(input);return names[m.uniformIndex(names.length)];});
add('credit-weighted-gpa','Credit-Weighted GPA Calculator','Calculators','Combine course grades or semester averages using their actual credit weights and your own scale.','{"limit":"10","rows":[{"credits":"4","points":"9"},{"credits":"3","points":"8"},{"credits":"2","points":"10"}]}',async input=>{const x=JSON.parse(input);return JSON.stringify((await import('./education-b24.ts')).creditWeightedGpa(x.rows,x.limit),null,2);});
add('placeholder-image-maker','Placeholder Image Maker','Design','Create an exact-size PNG with a solid background and an optional centered label. No source image is needed.','{"width":"640","height":"360","background":"#26334a","foreground":"#ffffff","label":"Product preview"}',async input=>JSON.stringify((await import('./raster-generator-b23.ts')).readRasterRecipe('placeholder-image-maker',input)));
add('seeded-noise-texture','Seeded Noise Texture','Design','Generate a repeatable grayscale or transparent PNG noise tile. Save the seed to recreate the same pixels.','{"width":"128","height":"128","seed":"42","strength":"48","mode":"Opaque gray"}',async input=>JSON.stringify((await import('./raster-generator-b23.ts')).readRasterRecipe('seeded-noise-texture',input)));
add('mesh-gradient-image','Mesh Gradient Image','Design','Blend independently placed color points into a soft PNG background. Control colors, positions and blending.','{"width":"640","height":"360","smoothness":"8","points":"0 12 #ef7589\\n95 20 #ffcd76\\n15 88 #674ad1\\n82 86 #4372d4"}',async input=>JSON.stringify((await import('./raster-generator-b23.ts')).readRasterRecipe('mesh-gradient-image',input)));

function csvGroupOccurrenceNumber(source:string){
 const {settings:[name,label],csv}=tableParts(source,2),{headers,rows}=boundedComparisonTable(csv);
 const idx=headers.indexOf(name);
 if(idx<0)throw Error('Match the group header exactly.');
 if(!label.trim()||label.length>80||headers.includes(label)||/[\p{Cc}]/u.test(label))throw Error('Enter a new output header of 1–80 characters without control characters.');
 if(!rows.length)throw Error('Add at least one data record.');
 const count=new Map<string,number>();
 return writeTable([...headers,label],rows.map(row=>{
  const seq=(count.get(row[idx])??0)+1;
  count.set(row[idx],seq);
  return [...row,String(seq)];
 }));
}
tableTool('csv-group-occurrence-number','CSV Group Occurrence Number','Append an independent occurrence number to each group without sorting records. Exact keys keep case, spaces and leading zeros; blank keys form their own group. Numbers follow input order, not rank or totals.',['Exact group header','New counter header'],'batch\noccurrence\nbatch,item\nA,pen\nB,pad\nA,clip',csvGroupOccurrenceNumber);

function csvSpreadsheetTextPrefix(source:string){
 const {settings:[names],csv}=tableParts(source,1),{headers,rows}=boundedComparisonTable(csv);
 const chosen=new Set(comparisonColumns(headers,names));
 if(!rows.length)throw Error('Add at least one data record.');
 function prefix(cell:string){
  const lead=cell.match(/^[\s\u200B-\u200D\u2060]*/u)?.[0]??'';
  const rest=cell.slice(lead.length).trimEnd();
  const symbol=rest[0]?.normalize('NFKC')??'';
  return /[\t\r\n]/u.test(lead)||(/^[=+@-]$/u.test(symbol)&&!/^[-+]\d+(?:\.\d+)?$/u.test(rest))?"'"+cell:cell;
 }
 return writeTable(headers,rows.map(row=>row.map((value,i)=>chosen.has(i)?prefix(value):value)));
}
tableTool('csv-prefix-formula-like-cells','Prefix Formula-Like CSV Cells','Add a literal apostrophe before formula-like entries or leading tabs and line breaks in selected data columns. Leave plain signed decimals and other columns untouched. Headers are not modified. Import as Text and check the spreadsheet; the prefix is not a universal protection or a safety guarantee.',['Exact headers (comma-separated)'],'comment\nid,comment\n001,=1+1\n002,plain',csvSpreadsheetTextPrefix);

function reverseJsonStringMap(source:string){
 const root=inspectJsonTree(source);
 if(root.kind!=='object'||!root.next.size)throw Error('Enter a nonempty flat JSON object.');
 if(root.next.size>1000)throw Error('Use at most 1,000 entries.');
 const entries=new Map<string,string>();
 for(const [key,entry] of root.next){
  if(entry.kind!=='string')throw Error('Every value must be a string. Nested objects, arrays and numbers are not supported.');
  const value=String(entry.value);
  if(entries.has(value))throw Error('Two entries have the same value. Remove repeated values before reversing the map.');
  entries.set(value,key);
 }
 return '{\n'+[...entries].map(([key,value])=>'  '+JSON.stringify(key)+': '+JSON.stringify(value)).join(',\n')+'\n}';
}
list.push({slug:'reverse-json-string-map',title:'Reverse JSON String Map',category:'Data & spreadsheets',
 description:'Swap the keys and string values in a flat JSON map. Reject repeated values and duplicate keys rather than overwriting a mapping. Keeps exact string spelling and source entry order; blank strings are allowed.',
 label:'Flat JSON string map',sample:'{"small":"S","large":"L"}',run:reverseJsonStringMap,table:{settings:[],format:'json'}});

for(const entry of [
 {slug:'thread-splitter',title:'Thread Splitter',description:'Split a plain-text draft into numbered parts without cutting words. Enter a custom grapheme budget; platform-specific counting is not applied and nothing is posted.',label:'Draft',sample:'18\nAlpha beta gamma delta',key:'splitThread',settings:['Character budget per part'],format:'txt'},
 {slug:'english-words-to-number',title:'English Words to Number',description:'Turn standard spelled-out cardinal numbers through trillions into exact digits, one per line. Supports signs, regular hyphens and fractional digits, but not currencies or arbitrary sentences.',label:'Number words',sample:'one hundred and five\nminus zero point zero five',key:'wordsToNumber',settings:[],format:'txt'},
 {slug:'markdown-pipe-table-to-csv',title:'Markdown Pipe Table to CSV',description:'Convert one simple outer-pipe Markdown table into a spreadsheet-ready CSV. Keeps literal escaped pipes, treats inline formatting as text, and rejects formula-like nonnumeric cells.',label:'Markdown table',sample:'| SKU | Label |\n| --- | --- |\n| 001 | North \\| East |',key:'markdownTableCsv',settings:[],format:'csv'}
] as const) list.push({slug:entry.slug,title:entry.title,description:entry.description,category:'Text',label:entry.label,sample:entry.sample,
 run:async input=>(await import('./text-practical-b25.ts'))[entry.key](input),table:{settings:[...entry.settings],format:entry.format}});

add('csv-split-by-group','Split CSV into Files by Column','Files','Split a CSV into separate files by exact values in one column. Preserve row order and headers; download a ZIP with a group index.','team\nid,team\n001,East\n002,West\n003,East',async input=>{
 const [header,body]=pairInput(input),{inspectSplitCsv,csvSplitByGroup}=await import('./data-b28.ts'),dataset=inspectSplitCsv(body);
 const {column,records,groups}=csvSplitByGroup(dataset,dataset.headers.indexOf(header));
 return JSON.stringify({column,records,groups},null,2);
},'First line: grouping column. Remaining lines: CSV');
add('event-countdown','Event Countdown','Dates & time','See time until or since a date with an explicit UTC offset. Use the device clock or compare with a fixed instant.','2026-12-12T12:00 Z 2026-12-12T11:58',async input=>(await import('./practical-b28.ts')).runPracticalB28('event-countdown',input));
add('world-clock','World Clock','Dates & time','Compare local dates and times in up to three cities. Uses the device clock and browser time-zone rules.','2026-01-15T18:45 Asia/Kolkata Asia/Kathmandu',async input=>(await import('./practical-b28.ts')).runPracticalB28('world-clock',input));
add('css-viewport-unit-calculator','CSS Viewport Unit Calculator','Design','Convert vw, vh, vmin or vmax to CSS pixels using a specified viewport size.','390 844 80 vw',async input=>(await import('./practical-b28.ts')).runPracticalB28('css-viewport-unit-calculator',input));
add('cron-expression-preview','Cron Expression Preview','Developer','Preview upcoming runs for a five-field Unix cron schedule in UTC without executing jobs.','30 9 * * 1-5', async input=>(await import('./practical-b27.ts')).cronPreview(input,'2026-12-11T18:00','3').join('\n'));
add('lap-stopwatch','Lap Stopwatch','Productivity','Measure active elapsed time plus individual lap splits and download the measurements.','3500 8000', async input=>(await import('./practical-b27.ts')).stopwatchLapSample(input));
add('css-spacing-scale','CSS Spacing Scale','Design','Build a spacing-token ladder from a base increment and multipliers. Preview the spacing and export CSS variables in rem.','4 16 0 1 2 3 4', async input=>{const [step,root,...values]=input.trim().split(/\s+/);const b=await import('./practical-b27.ts');return b.spacingCss(b.spacingScale(step??'',root??'',values.join(' ')));});
add('pomodoro-timer','Pomodoro Timer','Productivity','Run a local focus timer with short and long breaks. Set session lengths, pause without losing time, and start each new phase when ready.','{"focus":"25","short":"5","long":"15","rounds":"4"}',async input=>(await import('./pomodoro-b26.ts')).pomodoroSummary(input));
for(const entry of [
 {slug:'roman-numeral-converter',title:'Roman Numeral Converter',category:'Text',description:'Convert standard Roman numerals and decimal whole numbers from 1 to 3,999. Put one value per line. Lowercase is accepted and nonstandard spellings are flagged.',label:'Roman numerals or whole numbers, one per line',sample:'1994\nxcix\n3999',key:'convertRomanNumerals',format:'txt'},
 {slug:'semver-workbench',title:'SemVer Workbench',category:'Developer',description:'Order strict semantic versions, group equal-precedence builds and calculate possible next major, minor or patch numbers. No dependency-range checks or downloads from registries.',label:'Semantic versions, one per line',sample:'1.0.0\n1.0.0-rc.2\n1.0.0-rc.10',key:'semverWorkbench',format:'json'},
 {slug:'markdown-callout-audit',title:'Markdown Callout Audit',category:'Text',description:'Check simple GitHub-style Markdown callouts for nonstandard type spelling and missing quoted body lines. Skips top-level code fences and comments; the report leaves out quoted text.',label:'Markdown with callout markers',sample:'> [!WARNING]\n>\n\n> [!TIP]\n> Save a working copy first.',key:'markdownCalloutAudit',format:'json'}
] as const) list.push({slug:entry.slug,title:entry.title,description:entry.description,category:entry.category,label:entry.label,sample:entry.sample,
 run:async input=>(await import('./editorial-b27.ts'))[entry.key](input),table:{settings:[],format:entry.format}});

add('metronome','Online Metronome','Media','Hear evenly spaced clicks and see the current beat. Set a tempo from 30 to 260 BPM and accent the start of each bar.','{"bpm":"120","beats":"4"}',async input=>(await import('./interactive-b25.ts')).meterReport(input));
add('printable-folded-name-tents','Printable Folded Name Tents','Planning','Make single-sided PDF name tents with two readable faces, fold lines and cut outlines.','Amina\nDiego\nChloe',async input=>{const r=await (await import('./practical-b41.ts')).foldedNameTents(input,'A4');return JSON.stringify({count:r.count,pages:r.pages});});
add('seeded-group-divider','Seeded Group Divider','Planning','Divide your participant list into evenly populated groups using a repeatable seed.','Asha\nBela\nCato',async input=>JSON.stringify((await import('./practical-b41.ts')).seededGroups(input,'2','27')));
add('even-mounting-mark-planner','Even Mounting Mark Planner','Planning','Calculate evenly spaced positions along a span between independent start and end setbacks.','1000',async input=>JSON.stringify((await import('./practical-b41.ts')).mountingMarks(input,'70','130','5')));
add('printer-scale-margin-check-sheet','Printer Scale and Margin Check Sheet','Planning','Make a PDF with two 100 mm rulers and edge marks, then check scale and clipping on a printed sheet.','A4 portrait',async ()=>{const result=await (await import('./practical-b40.ts')).printerCheckSheet('A4','Portrait');return JSON.stringify({widthMm:result.width,heightMm:result.height,bytes:result.bytes.length});});
add('race-pace-checkpoint-planner','Race Pace Checkpoint Planner','Planning','Build cumulative time targets for a steady pace, including a shorter last segment.','5',async input=>JSON.stringify((await import('./practical-b40.ts')).raceCheckpoints(input,'1','0:27:30','km')));
add('bakers-formula-scaler','Baker’s Formula Scaler','Planning','Convert flour-relative ingredient percentages into grams that add up to your target batch weight.','Flour | 100\nWater | 70\nSalt | 2',async input=>JSON.stringify((await import('./practical-b40.ts')).bakersFormula(input,'860')));
add('round-robin-round-planner','Round-Robin Round Planner','Planning','Schedule every pair once and rotate a bye in odd groups. Download the round list for up to 24 participants.','Aster\nBirch\nCedar\nDahlia',async input=>JSON.stringify((await import('./practical-b39.ts')).roundRobin(input)));
add('linear-stock-cut-planner','Linear Stock Cut Planner','Planning','Group measured pieces on equal stock lengths with a per-cut allowance and track the remaining offcuts.','600 x 2\n395 x 2',async input=>JSON.stringify((await import('./practical-b39.ts')).stockCuts(input,'1000','2')));
add('two-rater-agreement-report','Two-Rater Agreement Report','Statistics','Compare two people’s independent category labels with raw agreement, label totals and unweighted Cohen’s kappa.','A | A\nA | B\nB | B',async input=>JSON.stringify((await import('./practical-b39.ts')).raterAgreement(input)));
add('fraction-strip-practice-sheet','Fraction Strip Practice Sheet','Education','Make equal-width fraction strips with a blank practice sheet and a separate shaded model key. Print both locally as PDFs.','1/2\n2/4',async input=>JSON.stringify((await import('./practical-b38.ts')).fractionSheet(input)));
add('printable-paired-term-matching-worksheet','Printable Paired-Term Matching Worksheet','Education','Turn your own unique pairs into a printable matching exercise with seeded choices and a separate answer key.','Rain | Water drops\nCloud | Floating droplets',async input=>JSON.stringify((await import('./practical-b38.ts')).matchingSheet(input,'42')));
add('printable-coordinate-graph-paper','Printable Coordinate Graph Paper','Education','Download vector graph paper with centered labeled axes and exact square spacing on A4 or US Letter.','5',async input=>JSON.stringify((await import('./practical-b38.ts')).coordinateGraph('A4',input,'5')));
add('cloze-worksheet-builder','Cloze Worksheet Builder','Education','Turn explicitly marked words into numbered blanks and download a separate answer key. Work locally with your original passage.','A [[wetland]] slows runoff.',async input=>(await import('./practical-b37.ts')).clozeWorksheet('Cloze worksheet',input).worksheet);
add('web-figure-alt-caption-builder','Web Figure Alt and Caption Builder','Developer','Write alternative text and a visible caption for an informative or decorative web image. Preview your optional local image and copy escaped figure markup.','A return slot at the entrance',async input=>(await import('./practical-b37.ts')).webFigure('informative','images/example.jpg',input,'').output);
add('multi-leg-clock-planner','Multi-leg Clock Planner','Planning','Add travel legs and breaks on one manually entered clock. Check arrival day, clock time, and minutes separately without looking up routes or schedules.','travel | First ride | 100',async input=>(await import('./practical-b37.ts')).multiLegClock('22:50',input).output);
add('grouped-header-html-table','Grouped-Header HTML Table Builder','Developer','Build a table with grouped columns, row headings and explicit header associations. Preview it and download or copy HTML.','Library visits',async input=>JSON.stringify((await import('./practical-b36.ts')).groupedHeaderTable(input,'Morning | Count\nAfternoon | Count','Mon | 3 | 5')));
add('weekly-availability-rota','Weekly Availability Rota','Planning','Cover selected days with one person per day while balancing assignments within availability and a limit per person.','Uma | Mon,Wed\nDev | Mon',async input=>(await import('./practical-b36.ts')).weeklyRota(input,'Mon,Wed','1').output);
add('printable-emergency-contact-card','Printable Emergency Contact Card','Planning','Make a print-ready contact card with your own labels, original text and numbers. Nothing is sent or stored.','Name | Test Contact',async input=>(await import('./practical-b36.ts')).emergencyContactCard('Emergency contact',input,'wallet','en').html);
add('offline-phrase-board','Offline Phrase Choice Board','Planning','Display a short set of phrases as big buttons and make a printable copy. Phrases are not sent or saved.','Yes\nNo',async input=>JSON.stringify((await import('./practical-b35.ts')).phraseBoard(input)));
add('multi-recipe-shopping-list','Multi-Recipe Shopping List','Planning','Combine ingredient amounts from several recipes, preserving each contribution and separating incompatible units.','Dish A | Tomato | 200 | g\nDish B | Tomato | 1/2 | kg',async input=>JSON.stringify((await import('./practical-b35.ts')).shoppingList(input)));
add('static-keyboard-focus-order','Static Keyboard Focus Order Triage','Developer','Estimate candidate Tab order in simple HTML markup without rendering it or making requests.','<button>Continue</button>',async input=>JSON.stringify((await import('./practical-b35.ts')).focusTriage(input)));
add('local-teleprompter','Local Teleprompter','Planning','Rehearse a script on this device with adjustable pace and an optional mirrored reading view.','Welcome to the show.',async input=>JSON.stringify((await import('./practical-b34.ts')).prompterPlan(input,'120')));
add('music-manuscript-pdf','Music Manuscript PDF','Creative','Print five-line music staves or six-line guitar TAB at true size on A4 or US Letter.','A4',async input=>JSON.stringify((await import('./practical-b34.ts')).staffPlan(input.trim(),'staff','8','2','1')));
add('youtube-embed-snippet','YouTube Embed Snippet Builder','Developer','Create inert HTML for a YouTube embed without loading the video here.','https://www.youtube.com/watch?v=AbCdEF_12-X',async input=>(await import('./practical-b34.ts')).embedSnippet(input,'Video','640','360','','',false));
add('dtmf-tone-generator','DTMF Tone Generator','Media','Turn a telephone keypad sequence into a playable, downloadable WAV with adjustable tone and gap lengths.','12# 120 70',async input=>{const parts=input.trim().split(/\s+/);if(parts.length!==3)throw Error('Enter a key sequence, tone length, and gap.');const result=(await import('./dtmf-tones.ts')).dtmfSettings(parts[0],parts[1],parts[2]);return result.sequence.length+' tones · '+result.duration+' ms';});
add('stereo-tone-pair','Stereo Tone Pair','Media','Generate independent left and right steady tones as one quiet stereo WAV.','{"left":"220","right":"224","seconds":"2"}',async input=>{const v=JSON.parse(input),m=await import('./media-b34.ts');return m.pairDifference(m.tonesSettings(v.left,v.right,v.seconds))+' Hz difference';});
add('frequency-sweep','Frequency Sweep Generator','Media','Play or download a quiet linear or logarithmic sound sweep as a mono WAV. No recording or uploads.','{"start":"200","end":"1200","duration":"4","curve":"Linear"}',async input=>(await import('./interactive-b25.ts')).sweepReport(input));
add('webcam-test','Webcam Test','Developer','Check your camera picture, actual resolution and reported frame rate without recording or uploading.','640 480 30',async input=>{const match=/^(\d+) +(\d+)(?: +(\d+(?:\.\d+)?))?$/.exec(input.trim());if(!match)throw Error('Enter video width, height and optional frame rate.');const result=(await import('./webcam-preview.ts')).describeCamera(Number(match[1]),Number(match[2]),match[3]?Number(match[3]):undefined);if(!result)throw Error('Use positive whole pixel dimensions up to 32768.');return result.resolution+' px · '+result.ratio+(result.rate?' · '+result.rate+' fps':'');});
add('keyboard-inspector','Keyboard Inspector','Developer','See the last key value, physical code, location and modifiers reported in a focused on-page test pad.','{"key":"A","code":"KeyA","location":0,"shiftKey":true}',async input=>(await import('./interactive-b25.ts')).keyReport(input));

function csvCrossTabValues(source:string){
 const {headers,rows,settings}=reviewCsv(source,3),[ri,ci,vi]=settings.map(h=>column(headers,h));
 if(new Set([ri,ci,vi]).size!==3)throw Error('Choose three different column headers.');
 const grid=new Map<string,Map<string,string>>(),columns=new Set<string>();
 for(const [i,record] of rows.entries()){
  const [r,c,v]=[record[ri],record[ci],record[vi]];
  if(!r.trim()||!c.trim())throw Error('Data record '+(i+1)+' needs both row and column labels.');
  if(c===headers[ri])throw Error('A column label equals the row header. Rename it before building the table.');
  const fields=grid.get(r)??new Map<string,string>();
  if(fields.has(c))throw Error('Data record '+(i+1)+' repeats a row and column pair. Resolve duplicates before building the table.');
  fields.set(c,v);grid.set(r,fields);columns.add(c);
  if(grid.size>250||columns.size>60||grid.size*columns.size>6000)throw Error('Use up to 250 row labels, 60 column labels and 6,000 output cells.');
 }
 const order=[...columns];
 return writeTable([headers[ri],...order],[...grid].map(([r,fields])=>[r,...order.map(c=>fields.get(c)??'')]));
}
tableTool('csv-values-to-cross-tab','CSV Values to Cross-Tab','Spread literal values from a row key, column key and value field into a matrix in first-seen order. Leaves missing intersections blank and rejects duplicate coordinates rather than summing or overwriting. Import text identifiers as text.',['Row label header','Column label header','Value header'],'rack\nslot\nitem\nrack,slot,item\nA,1,Pen\nA,2,Pad\nB,2,Clip',csvCrossTabValues);

function csvMergeResourceIntervals(source:string){
 const {headers,rows,settings}=reviewCsv(source,3),[key,a,b]=settings.map(h=>column(headers,h));
 if(new Set([key,a,b]).size!==3)throw Error('Choose different resource, start and end headers.');
 const groups=new Map<string,{from:number;to:number}[]>();
 for(const [i,r] of rows.entries()){
  const start=r[a],end=r[b];
  if(!r[key].trim()||![/^-?\d{1,12}$/u.test(start),/^-?\d{1,12}$/u.test(end)].every(Boolean)||Number(start)>=Number(end))throw Error('Data record '+(i+1)+' needs a resource label and increasing whole-number endpoints of up to 12 digits.');
  const items=groups.get(r[key])??[];items.push({from:Number(start),to:Number(end)});groups.set(r[key],items);
 }
 const output:string[][]=[];
 for(const [label,items] of groups){
  items.sort((l,r)=>l.from-r.from||l.to-r.to);
  let {from,to}=items[0];
  for(const item of items.slice(1)){
   if(item.from<=to)to=Math.max(to,item.to);
   else{output.push([label,String(from),String(to)]);({from,to}=item);}
  }
  output.push([label,String(from),String(to)]);
 }
 return writeTable([headers[key],headers[a],headers[b]],output);
}
tableTool('csv-merge-resource-intervals','CSV Merge Resource Intervals','Collapse overlapping or touching whole-number intervals into continuous coverage for each exact resource. Sorts each resource’s spans by start. Outputs only the three selected columns; notes and other fields are not merged.',['Resource header','Start header','End header'],'room\nstart\nend\nroom,start,end\nA,10,20\nA,17,25\nB,10,20',csvMergeResourceIntervals);

function csvNormalizeGroupedDecimals(source:string){
 const {headers,rows,settings:[name,style]}=reviewCsv(source,2),index=column(headers,name);
 const decimalComma=style==='Decimal comma',decimalPoint=style==='Decimal point';
 if(!decimalComma&&!decimalPoint)throw Error('Set the source style to Decimal comma or Decimal point.');
 const valid=decimalComma?/^([+-]?)(\d{1,18}|\d{1,3}(?:\.\d{3}){1,5})(?:,(\d{1,12}))?$/u:/^([+-]?)(\d{1,18}|\d{1,3}(?:,\d{3}){1,5})(?:\.(\d{1,12}))?$/u;
 return writeTable(headers,rows.map((r,i)=>{
  if(!r[index])return r;
  const value=valid.exec(r[index]);
  if(!value||/[\r\n]/u.test(r[index]))throw Error('Data record '+(i+1)+' does not match the selected decimal style. Check grouping, digit limits and spacing.');
  return r.map((cell,j)=>j!==index?cell:value[1]+value[2].replace(/[,.]/gu,'')+(value[3]===undefined?'':'.'+value[3]));
 }));
}
tableTool('csv-normalize-grouped-decimals','CSV Normalize Grouped Decimals','Remove thousands separators and use a dot for the decimal mark in one selected CSV column. Specify the input style; no automatic guessing, rounding or currency conversion. Keeps signs, leading and trailing digits and blank cells.',['Decimal header','Source decimal style'],'amount\nDecimal comma\nid,amount\n001,"1.024,50"\n002,"-12,00"',csvNormalizeGroupedDecimals);

add('duration-calculator','Duration Calculator','Dates & time','Add mixed time amounts and export the total as hours, minutes and seconds and ISO 8601. No calendar or time-zone assumptions.','1h 30m\n2:20:00',async input=>JSON.stringify((await import('./practical-b26.ts')).durationTotal(input),null,2));
add('css-frosted-glass','Frosted Glass CSS Generator','Design','Preview a translucent panel with adjustable backdrop blur and get CSS with an opaque fallback. No images or URLs required.','{"tint":"#ffffff","opacity":"25","blur":"12","radius":"20","fallback":"#f8fafc"}',async input=>(await import('./practical-b26.ts')).glassCss(JSON.parse(input)));
add('audio-noise-generator','Audio Noise Generator','Media','Preview or download a short seeded white or brown noise clip as a quiet mono PCM16 WAV. Everything stays here.','{"color":"White","seconds":"2","seed":"24"}',async input=>(await import('./practical-b26.ts')).noiseReport(JSON.parse(input)));

add('tiered-sales-commission','Tiered Sales Commission','Business','Calculate earnings and commission across flat or marginal sales tiers. No taxes or payroll deductions.','2450.50 300\n7.50',async input=>(await import('./practical-b29.ts')).runPracticalB29('tiered-sales-commission',input));
add('savings-goal-timeline','Savings Goal Timeline','Business','Estimate months to reach a savings target or the fixed contribution needed by a deadline, without interest.','months 25000 7250 2900',async input=>(await import('./practical-b29.ts')).runPracticalB29('savings-goal-timeline',input));
add('touch-target-spacing-check','Touch Target Spacing Check','Design','Compare target sizes and gaps between entered interface rectangles in CSS pixels. Does not certify compliance.','0 0 16 16\n19 0 32 32',async input=>(await import('./practical-b29.ts')).runPracticalB29('touch-target-spacing-check',input));
add('csv-stack-by-header','CSV Stack by Header','Data & spreadsheets','Append two CSVs by exact column names, even when their columns are reordered.',JSON.stringify(['SKU,count\n001,7\n002,5','count,SKU\n3,003']),async input=>(await import('./data-b29.ts')).runDataB29('csv-stack-by-header',input));
add('apply-unified-text-patch','Apply Unified Text Patch','Text','Apply a single unified diff to text with exact context and download a new copy.',JSON.stringify(['Draft\nGate A\nKeep a copy\n','--- before.txt\n+++ after.txt\n@@ -1,3 +1,3 @@\n Draft\n-Gate A\n+Gate B\n Keep a copy\n']),async input=>(await import('./data-b29.ts')).runDataB29('apply-unified-text-patch',input));
add('ini-to-json','INI to JSON','Developer','Convert simple INI settings to JSON. Keep section boundaries and literal strings.', 'name=Catalog\n[export]\nprefix=001\nenabled=false',async input=>(await import('./data-b29.ts')).runDataB29('ini-to-json',input));
add('dotenv-key-parity','Dotenv Key Parity','Developer','Compare assignment names across two dotenv files and find missing or duplicate names without exporting assigned values.',JSON.stringify(['API_URL=https://example.test\nFEATURE=true\nCACHE_TTL=30','FEATURE=false\nAPI_URL=https://other.test\nLOG_LEVEL=info']),async input=>(await import('./data-b30.ts')).runDataB30('dotenv-key-parity',input));
add('csv-group-carry-forward','Grouped CSV Carry-Forward','Data & spreadsheets','Fill blank cells with the preceding value within each contiguous run of identical CSV group keys.',JSON.stringify(['trip,location,check\n01,North,Open\n01,,Delay\n02,,Open\n02,West,Done\n02,,Close','trip','location']),async input=>(await import('./data-b30.ts')).runDataB30('csv-group-carry-forward',input));
add('csv-to-xml-records','CSV to XML Records','Data & spreadsheets','Export CSV rows as fixed UTF-8 XML records with escaped field values and literal column names.','Item ID,Shelf label\n001,"Lamp & shade"\n002,"Cable <5 m"',async input=>(await import('./data-b30.ts')).runDataB30('csv-to-xml-records',input));

add('css-button-state-builder','CSS Button State Builder','Design','Build solid or outline buttons with separate hover and keyboard focus CSS. Compare the entered colors and download the rules.',JSON.stringify({style:'solid',fore:'#ffffff',surface:'#ffffff',bg:'#124078',hover:'#0e315d',ring:'#111111',pad:'12',wide:'20',radius:'12'}),async input=>(await import('./practical-b30.ts')).buttonStates(JSON.parse(input)).css);
add('ad-campaign-metrics','Ad Campaign Metrics','Business','Compare cost per click, cost per thousand impressions and click-through from recorded counts and spend.',JSON.stringify({spend:'120.00',impressions:'8000',clicks:'160'}),async input=>JSON.stringify((await import('./practical-b30.ts')).adMetrics(JSON.parse(input)),null,2));
add('sampling-without-replacement','Sampling Without Replacement','Statistics','Find exact or cumulative probabilities when sampled items are not returned to the group.',JSON.stringify({population:'12',marked:'3',draws:'4',mode:'exact',target:'1'}),async input=>JSON.stringify((await import('./practical-b30.ts')).sampling(JSON.parse(input)),null,2));
add('css-container-query-builder','CSS Container Query Builder','Design','Build scoped grid column rules for one or two inline-size container breakpoints. Compare widths and download CSS.',JSON.stringify({start:'1',first:'480',after:'2',gap:'12'}),async input=>(await import('./practical-b31.ts')).layout31(JSON.parse(input)).css);
add('significant-figures-rounding','Significant Figures Rounding','Statistics','Round one decimal to a selected number of significant figures using exact decimal half-to-even ties.',JSON.stringify({number:'0.009995',places:'3'}),async input=>{const v=JSON.parse(input);return JSON.stringify((await import('./practical-b31.ts')).figures31(v.number,v.places),null,2);});
add('line-segment-intersection','2D Segment Intersection','Statistics','Find no intersection, an exact point, or a shared span between two finite line segments with integer endpoints.',JSON.stringify({ax:'0',ay:'0',bx:'4',by:'4',cx:'0',cy:'3',dx:'5',dy:'0'}),async input=>JSON.stringify((await import('./practical-b31.ts')).segment31(JSON.parse(input)),null,2));

add('csv-systematic-sample','CSV Systematic Sample','Data & spreadsheets','Select CSV data records at a fixed interval, beginning at a chosen 1-based record with an optional cap. Keeps the header and original cell text.',JSON.stringify(['checkpoint,reading\n001,12\n002,13\n003,15\n004,11\n005,14\n006,12\n007,19','2','3','']),async input=>(await import('./data-b31.ts')).runDataB31Registry('csv-systematic-sample',input));
add('jsonl-byte-batches','JSON Lines Byte-Bounded Batches','Data & spreadsheets','Split valid JSON Lines in source order into a ZIP of files under a chosen UTF-8 byte limit, including line endings.',JSON.stringify(['{"id":1}\n{"id":2}\n{"id":3}','18']),async input=>(await import('./data-b31.ts')).runDataB31Registry('jsonl-byte-batches',input));
add('markdown-footnote-renumber','Markdown Footnote Renumber','Text','Renumber simple Markdown footnotes in first-citation order without rendering code spans, fenced code or pasted content.','Check fit[^measure], then stock[^parts].\nRepeat the measurement[^measure].\n\n[^parts]: Shelf count.\n[^measure]: Drawing A, section 2.',async input=>(await import('./data-b31.ts')).runDataB31Registry('markdown-footnote-renumber',input));
add('json-three-way-merge','JSON Three-Way Merge','Developer','Combine nonconflicting edits from a base and two JSON snapshots without changing number tokens. Conflicts stop the merged download.',JSON.stringify(['{"build":9007199254740993,"display":{"theme":"light","zoom":100}}','{"build":9007199254740993,"display":{"theme":"dark","zoom":100}}','{"build":9007199254740993,"display":{"theme":"light","zoom":125}}']),async raw=>{const v=JSON.parse(raw);if(!Array.isArray(v)||v.length!==3||v.some(x=>typeof x!=='string'))throw Error('Enter three JSON source strings.');return (await import('./data-b32.ts')).mergeJsonBranches(v[0],v[1],v[2]).output;});
add('markdown-reference-to-inline','Markdown Reference Links to Inline','Text','Make explicit named HTTPS references self-contained in supported Markdown prose. Preserve fenced examples; destinations are never opened.','Open [Index][start] and [map][way].\n\n[start]: https://example.test/index\n[way]: https://example.test/map',async raw=>(await import('./data-b32.ts')).inlineMarkdownReferences(raw).output);
add('csv-repair-duplicate-headers','CSV Repair Duplicate Headers','Data & spreadsheets','Repair blank or colliding CSV header names while keeping the order and exact values of the data records.','Name,name,Name (2),\n001,Paris,"fragile, top",7',async raw=>(await import('./data-b32.ts')).repairCsvHeaders(raw).output);

add('css-keyframe-timeline','CSS Keyframe Timeline Builder','Design','Build scoped keyframes from editable numeric stops. Scrub locally or explicitly start the animation, then export CSS.','0,0,0,1\n30,1,0,1\n100,0,0,1',async raw=>(await import('./practical-b32.ts')).timelineB32(raw,'1000').css);
add('coordinate-polygon-measurements','Coordinate Polygon Measurements','Math','Measure an ordered simple polygon using integer coordinates. Area and centroid are exact; perimeter is approximate.','0,0\n6,0\n0,3',async raw=>JSON.stringify((await import('./practical-b32.ts')).polygonB32(raw),null,2));
add('translucent-text-contrast','Translucent Text Contrast Preview','Design','Composite a translucent sRGB foreground onto opaque backgrounds and compare the resulting pair contrast. Not a page compliance verdict.','#00000055 #ffffff',async raw=>{const [fg,a,b]=raw.trim().split(/\s+/);return JSON.stringify((await import('./practical-b32.ts')).contrastB32(fg,a,b??''),null,2);});
export const everydayTools:readonly Utility[]=list;
/** Tools added by generated families: listed and linked everywhere, but rendered live instead of prerendered. */
export const tailUtilitySlugs:ReadonlySet<string>=new Set(list.filter(tool=>tool.head===false).map(tool=>tool.slug));
add('csv-promote-record-to-header','CSV Promote Record to Header','Data & spreadsheets','Strip a CSV report preamble and make an explicitly chosen logical record its header. Preserves field contents and rejects mismatched data widths.',JSON.stringify(['Stock snapshot\nGenerated,fictional\nCode,Quantity,Notes\n0012,7,"blue, tall"\n','3']),async raw=>{const v=JSON.parse(raw);if(!Array.isArray(v)||v.length!==2||v.some(x=>typeof x!=='string'))throw Error('Enter CSV and a header record number.');return (await import('./data-b33.ts')).promoteCsvHeader(v[0],v[1]).output;});
add('markdown-heading-inventory-csv','Markdown Heading Inventory CSV','Text','Export simple Markdown headings with their level, source line and parent lines. Skips fenced examples, standalone comments and initial front matter.','# Handbook\nIntro\n## Set up\n### Access, credentials\n## Publish\n',async raw=>(await import('./data-b33.ts')).inventoryMarkdownHeadings(raw).output);
add('csv-weighted-mean-by-group','CSV Weighted Mean by Group','Data & spreadsheets','Compute a weighted mean for each CSV group with exact decimal arithmetic. Zero-weight groups keep a blank mean.',JSON.stringify(['Team,Score,Tickets\nCity,70,1\nCity,100,3\nRemote,80,0\nRemote,90,0\n','Team','Score','Tickets']),async raw=>{const v=JSON.parse(raw);if(!Array.isArray(v)||v.length!==4||v.some(x=>typeof x!=='string'))throw Error('Enter CSV and three exact header names.');return (await import('./data-b33.ts')).weightedByGroup(v[0],v[1],v[2],v[3]).output;});
add('critical-path-planner','Critical Path Planner','Planning','Find task dependencies that control completion time, and see earliest and latest times and slack.','A|2|-\nB|4|A\nC|3|A\nD|1|B,C',async s=>JSON.stringify((await import('./practical-b33.ts')).criticalPathB33(s),null,2));
add('boolean-truth-table','Boolean Truth Table','Math','Build a truth table for an expression with up to six variables, using NOT, AND, XOR and OR.','A XOR B',async s=>JSON.stringify((await import('./practical-b33.ts')).truthTableB33(s),null,2));
add('time-zone-availability-overlap','Time-Zone Availability Overlap','Dates & time','Find shared time between separately dated availability windows in supported time zones.','LA|America/Los_Angeles|2026-01-15T15:00|2026-01-15T18:00\nTokyo|Asia/Tokyo|2026-01-16T08:00|2026-01-16T11:00',async s=>JSON.stringify((await import('./practical-b33.ts')).zoneAvailabilityB33(s),null,2));

add('css-flex-layout-builder','CSS Flex Layout Builder','Design','Arrange one row or column, preview real CSS flex alignment and export the container rules.','row',async input=>(await import('./practical-b44.ts')).flexLayout(input,'nowrap','space-between','center','12').css);
add('calibrated-screen-ruler','Calibrated Screen Ruler','Design','Match an on-screen span to a known reference to estimate horizontal millimetres on the same display.','120',async input=>JSON.stringify((await import('./practical-b44.ts')).calibrateRuler('200','50',input)));
add('post-hook-fold-preview','Post Hook Fold Preview','Text','Compare the visible start of a private draft at two adjustable fold budgets without splitting combined characters.','New library hours',async input=>JSON.stringify((await import('./practical-b44.ts')).postFold(input,'11','40','2')));
add('word-bingo-call-and-check','Word Bingo Caller & Win Check','Planning','Call unique classroom game words and check rows, columns and diagonals on a card you already have.','Rain | Moss | Oak\nFern | * | Pine\nBee | Soil | Lily',async input=>JSON.stringify((await import('./practical-b43.ts')).bingoResult(input,'')));
add('reserved-seat-plan','Reserved Seat Plan','Planning','Assign a private roster to open seats after honoring blocked seats and named reservations.','Nina\nOmar | A3',async input=>JSON.stringify((await import('./practical-b43.ts')).seatPlan(input,'','3','4')));
add('css-role-token-kit','Light & Dark CSS Role Token Kit','Design','Compare semantic text and accent pairs in light and dark modes and download a CSS variable kit.','#ffffff #000000 #000000 #ffffff',async input=>(await import('./practical-b43.ts')).cssRoleTokens(input,'#101010 #eeeeee #002244 #ffffff').css);
add('printable-knockout-bracket','Printable Knockout Bracket','Planning','Build a writable single-elimination PDF bracket from 4, 8 or 16 ordered entrants.','Owls\nRobins\nOtters\nFoxes',async input=>{const r=await (await import('./practical-b42.ts')).knockoutBracket(input,'A4');return JSON.stringify({entrants:r.entrants,matches:r.matches});});
add('staggered-tile-dry-layout','Staggered Tile Dry-Layout','Planning','List edge cuts, complete pieces and joint offsets for a half- or third-module row pattern.','650',async input=>JSON.stringify((await import('./practical-b42.ts')).staggeredLayout(input,'300','10','2','Half module')));
add('fifo-service-desk-timeline','FIFO Service Desk Timeline','Planning','Sketch a first-in, first-out queue at identical desks using stated arrivals and service times.','Returns | 0 | 5\nBorrower | 2 | 4',async input=>JSON.stringify((await import('./practical-b42.ts')).serviceTimeline(input,'1')));


export const everydayCategories=[...new Set(list.map(t=>t.category))];
const utilityBySlug=new Map(list.map(tool=>[tool.slug,tool]));
const conversionCategories=new Set([...families.map(family=>family.category),'Temperature','Fuel economy']);
export function isConversionCategory(category:string){return conversionCategories.has(category);}
export function getEverydayTool(slug:string){return utilityBySlug.get(slug);}
export async function runEverydayTool(slug:string,input:string){const tool=getEverydayTool(slug);if(!tool)throw Error('Unknown utility.');if(input.length>200000)throw Error('Use up to 200,000 input characters.');return await tool.run(input);}

function searchText(value:string){
 return value.toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'').replace(/([a-z])met(er|re)(s?)(?=\b)/g,'$1metre$3').replace(/\bmet(er|re)(s?)\b/g,'metre$2').replace(/\blit(er|re)(s?)\b/g,'litre$2').replace(/[-–→]+/g,' ');
}
const utilitySearchIndex=list.map(tool=>({tool,haystack:searchText([tool.title,tool.description,tool.slug,tool.category,tool.label].join(' '))}));
export function searchEverydayTools(query:string,category='All'){
 const terms=searchText(query).trim().split(/\s+/).filter(Boolean);
 return utilitySearchIndex.filter(({tool,haystack})=>(category==='All'||tool.category===category)&&terms.every(term=>haystack.includes(term))&&!isRetiredToolPath('/utilities/'+tool.slug)).map(({tool})=>tool);
}
