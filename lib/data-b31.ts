import {parseReconcileCsv} from './csv-key-reconcile.ts';

export const dataB31Slugs=['csv-systematic-sample','jsonl-byte-batches','markdown-footnote-renumber'] as const;
export type DataB31Slug=(typeof dataB31Slugs)[number];
export const isDataB31=(value:string):value is DataB31Slug=>(dataB31Slugs as readonly string[]).includes(value);
const encoder=new TextEncoder();
const limits={ 'csv-systematic-sample':2097152,'jsonl-byte-batches':1048576,'markdown-footnote-renumber':262144 };
function cap(raw:string,tool:DataB31Slug){
 const max=limits[tool];
 if(raw.length>max||encoder.encode(raw).length>max)throw Error('Input exceeds '+max/1024+' KiB.');
 if(/\p{Surrogate}/u.test(raw))throw Error('Input contains an unpaired Unicode surrogate.');
 if(!raw.trim())throw Error('Enter or choose input first.');
}
export async function readDataB31(file:File,tool:DataB31Slug){
 if(file.size>limits[tool])throw Error('This file exceeds '+limits[tool]/1024+' KiB.');
 try{return new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());}
 catch{throw Error('Choose a valid UTF-8 text file.');}
}
function positive(raw:string,max:number,label:string){
 if(!/^[1-9]\d{0,6}$/.test(raw)||Number(raw)>max)throw Error('Enter '+label+' as a whole number from 1 to '+max+'.');
 return Number(raw);
}
const csvCell=(s:string)=>s===''||/["\r\n,]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;
export function csvSystematicSample(raw:string,first:string,gap:string,limit:string){
 cap(raw,'csv-systematic-sample');
 const start=positive(first,10000,'first record'),step=positive(gap,10000,'interval'),count=limit===''?10000:positive(limit,10000,'maximum rows');
 const {headers,rows}=parseReconcileCsv(raw);
 if(start>rows.length)throw Error('The first record is outside the CSV data rows.');
 const chosen=[headers];
 for(let i=start-1;i<rows.length&&chosen.length<=count;i+=step)chosen.push(rows[i]);
 return {output:chosen.map(row=>row.map(csvCell).join(',')).join('\n')+'\n',summary:(chosen.length-1)+' of '+rows.length+' data records selected; header kept.'};
}
export function jsonlByteBatches(raw:string,rawBudget:string){
 cap(raw,'jsonl-byte-batches');
 const budget=positive(rawBudget,1048576,'bytes per file');
 const rows=raw.replace(/^\uFEFF/,'').split(/\r\n|\r|\n/);
 if(rows.at(-1)==='')rows.pop();
 if(rows.length>10000)throw Error('Use at most 10,000 JSON Lines records.');
 const parts:{name:string;content:string;records:number;bytes:number;startRecord:number}[]=[];
 let lines:string[]=[],bytes=0,first=1;
 function flush(){
  if(!lines.length)return;
  if(parts.length>=64)throw Error('The records need more than 64 files. Raise the byte limit.');
  parts.push({name:'batch-'+String(parts.length+1).padStart(3,'0')+'.jsonl',content:lines.join(''),records:lines.length,bytes,startRecord:first});
  first+=lines.length;lines=[];bytes=0;
 }
 for(const [i,line] of rows.entries()){
  if(!line.trim())throw Error('Remove the blank record at line '+(i+1)+'.');
  try{JSON.parse(line);}catch{throw Error('Line '+(i+1)+' is not one valid JSON value.');}
  const n=encoder.encode(line).length+1;
  if(n>budget)throw Error('Line '+(i+1)+' needs '+n+' bytes including its newline. Raise the limit.');
  if(bytes+n>budget)flush();
  lines.push(line+'\n');bytes+=n;
 }
 flush();
 const manifest={byteLimit:budget,records:rows.length,files:parts.map(({name,records,bytes,startRecord})=>({file:name,records,bytes,startRecord}))};
 return {parts,manifest,output:JSON.stringify(manifest,null,2)+'\n',summary:rows.length+' records in '+parts.length+' files.'};
}
export async function jsonlBatchZip(batch:ReturnType<typeof jsonlByteBatches>){
 const entries=batch.parts.map(p=>({file:new File([p.content],p.name),name:p.name}));
 entries.push({file:new File([batch.output],'batches.json'),name:'batches.json'});
 const {createZip}=await import('./local-archive.ts');
 const zip=await createZip(entries);
 if(zip.size>1100000)throw Error('The ZIP exceeds the 1,100,000-byte limit.');
 return zip;
}
type Mark={line:number;from:number;to:number;label:string};
const marker=/^\[\^([a-zA-Z0-9_-]{1,40})\]/;
export function markdownFootnoteRenumber(raw:string){
 cap(raw,'markdown-footnote-renumber');
 // Keep original separators, including mixed CRLF/LF, and preserve fence contents byte-for-byte.
 const lines=raw.split(/(\r\n|\r|\n)/);
 if(lines.length>11999)throw Error('Use at most 6,000 physical lines.');
 const definitions=new Map<string,Mark>(),refs:Mark[]=[],order=new Map<string,number>();
 let fence:{symbol:string;length:number}|undefined, htmlComment=false,nestedBlock=false;
 for(let line=0;line<lines.length;line+=2){
  const row=lines[line],f=/^ {0,3}(`{3,}|~{3,})(.*)$/.exec(row);
  if(fence){if(f&&f[1][0]===fence.symbol&&f[1].length>=fence.length&&!f[2].trim())fence=undefined;continue;}
  if(htmlComment){
   // Refuse partial HTML/comment lines rather than reinterpret prose as literal Markdown.
   if(row.includes('-->')){if(!row.trimEnd().endsWith('-->'))throw Error('Use standalone HTML comment blocks.');htmlComment=false;}
   continue;
  }
  if(/^ {0,3}<!--/.test(row)){
   const close=row.indexOf('-->');
   if(close<0){htmlComment=true;continue;}
   if(row.slice(close+3).trim())throw Error('Use standalone HTML comment blocks.');
   continue;
  }
  if(f){if(f[1][0]==='`'&&f[2].includes('`'))throw Error('An ambiguous code fence begins at line '+(line/2+1)+'.');fence={symbol:f[1][0],length:f[1].length};continue;}
  if(!line&&/^\uFEFF?---[ \t]*$/.test(row))throw Error('Remove opening front matter before renumbering.');
  if(!row.trim())nestedBlock=false;else if(/^ {0,3}(?:>|[-*+][ \t]|\d+[.)][ \t])/.test(row))nestedBlock=true;
  const def=/^( {0,3})\[\^([a-zA-Z0-9_-]{1,40})\]:[ \t]*(\S.*)$/.exec(row);
  if(def){
   if(def[3].includes('[^'))throw Error('Use definition text without nested footnote markers.');
   if(definitions.has(def[2]))throw Error('A footnote is defined twice, at line '+(line/2+1)+'.');
   if(definitions.size>=1000)throw Error('Use at most 1,000 footnote definitions.');
   definitions.set(def[2],{line,from:def[1].length+2,to:def[1].length+2+def[2].length,label:def[2]});continue;
  }
  if(/^(?: {4}|\t)/.test(row)){
   if(row.includes('[^'))throw Error('Footnote-like markers in indented material are ambiguous. Use fenced code for examples.');
   continue;
  }
  // A whole source line can include code spans and escapes; other bracket or HTML markup
  // on a marker-bearing line is deliberately unsupported to avoid nested link semantics.
  const firstRef=refs.length;let sawBracket=false,sawAngle=false,openBrackets=0;
  for(let i=0;i<row.length;){
   if(row[i]==='\\'){const escaped=marker.exec(row.slice(i+1,i+46));i+=escaped?escaped[0].length+1:2;continue;}
   if(row[i]==='`'){
    let j=i;while(row[j]==='`')j++;
    const count=j-i;let close=-1;
    for(let k=j;k<row.length;){if(row[k]!=='`'){k++;continue;}let end=k;while(row[end]==='`')end++;if(end-k===count){close=end;break;}k=end;}
    if(close<0)throw Error('Close the inline code span on line '+(line/2+1)+' before renumbering.');
    i=close;continue;
   }
   if(row.startsWith('[^',i)){
    const m=marker.exec(row.slice(i,i+45));
    if(!m||row[i-1]==='!'||[':', '(', '['].includes(row[i+m[0].length]??''))throw Error('Unsupported footnote syntax at line '+(line/2+1)+'.');
    if(refs.length>=4000)throw Error('Use at most 4,000 references.');
    const label=m[1];refs.push({line,from:i+2,to:i+2+label.length,label});
    if(!order.has(label))order.set(label,order.size+1);
    i+=m[0].length;continue;
   }
   if(row[i]==='['){sawBracket=true;openBrackets++;}
   if(row[i]===']'){sawBracket=true;if(openBrackets>0)openBrackets--;}
   if(row[i]==='<'&&/[a-zA-Z!?/]/.test(row[i+1]??''))throw Error('Raw HTML is not supported outside code spans, fences and standalone comments.');
   if(row[i]==='<'||row[i]==='>')sawAngle=true;
   i++;
  }
  if(openBrackets)throw Error('Use bracketed material only on one line, outside footnotes.');
  if(refs.length>firstRef&&(sawBracket||sawAngle||nestedBlock))throw Error('Place footnote references in plain prose, outside links, lists, HTML and quotes.');
 }
 if(fence||htmlComment)throw Error('Close code fences and HTML comments before renumbering.');
 if(!refs.length)throw Error('No supported footnote references found.');
 for(const [label] of order)if(!definitions.has(label))throw Error('At least one footnote reference has no definition.');
 for(const label of definitions.keys())if(!order.has(label))throw Error('Remove uncited definitions before renumbering to avoid numeric label collisions.');
 const byLine=new Map<number,Mark[]>();
 for(const m of [...refs,...definitions.values()]){const list=byLine.get(m.line)??[];list.push(m);byLine.set(m.line,list);}
 for(const [line,marks] of byLine){
  const source=lines[line];let pos=0,next='';
  for(const m of marks){next+=source.slice(pos,m.from)+String(order.get(m.label));pos=m.to;}
  lines[line]=next+source.slice(pos);
 }
 return {output:lines.join(''),summary:order.size+' footnotes renumbered in first-citation order.'};
}
export function runDataB31Registry(slug:DataB31Slug,input:string){
 if(slug==='markdown-footnote-renumber')return markdownFootnoteRenumber(input).output;
 const args:unknown=JSON.parse(input);
 if(!Array.isArray(args)||args.length!==(slug==='csv-systematic-sample'?4:2)||!args.every(x=>typeof x==='string'))throw Error('Use the provided sample settings and source fields.');
 return slug==='csv-systematic-sample'?csvSystematicSample(args[0],args[1],args[2],args[3]).output:jsonlByteBatches(args[0],args[1]).output;
}
