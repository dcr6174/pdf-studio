const pretty=(value:unknown)=>JSON.stringify(value,null,2);
function sourceLines(value:string){
 if(!value.trim()||value.length>80000)throw Error('Enter 1 to 80,000 characters to review.');
 const rows=value.replace(/\r\n?/g,'\n').split('\n');
 if(rows.length>3000||rows.some(row=>row.length>4000))throw Error('Use up to 3,000 lines, each up to 4,000 characters.');
 return rows;
}
function visibleMarkdown(rows:string[]){
 let fence:{character:string;count:number}|undefined;
 return rows.map(line=>{
  const marker=/^ {0,3}(`{3,}|~{3,})(.*)$/u.exec(line);
  if(fence){
   if(marker&&marker[1][0]===fence.character&&marker[1].length>=fence.count&&!marker[2].trim())fence=undefined;
   return '';
  }
  if(marker){fence={character:marker[1][0],count:marker[1].length};return '';}
  return /^(?: {4}|\t)/u.test(line)?'':line;
 });
}
const genericLabels=new Set(['click here','here','read more','learn more','more','link','this link','details']);
export function auditMarkdownLinkLabels(value:string){
 const rows=visibleMarkdown(sourceLines(value));
 const issues:{line:number;kind:string}[]=[];
 let links=0,totalIssues=0;
 for(const [i,line] of rows.entries()){
  const ignoredCode=line.replace(/(`+)[^`]*?\1/g,match=>' '.repeat(match.length));
  const link=/(!?)\[([^\[\]\\]{0,400})\]\(([^()\s]{1,1000})\)/gu;
  for(const match of ignoredCode.matchAll(link)){
   const prefix=line.slice(0,match.index);
   let backslashes=0;
   for(let at=prefix.length-1;prefix[at]==='\\';at--)backslashes++;
   if(match[1]||backslashes%2)continue;
   links++;
   const label=match[2].trim().replace(/\s+/g,' ').toLowerCase();
   const kind=label===''?'Empty label':genericLabels.has(label)?'Generic English label':null;
   if(!kind)continue;
   totalIssues++;
   if(issues.length<100)issues.push({line:i+1,kind});
  }
 }
 if(!links)throw Error('No simple inline Markdown links were found. Use links like [Download worksheet](/worksheet).');
 return pretty({linksChecked:links,totalIssues,issues,omitted:totalIssues-issues.length});
}
export function auditSentenceLength(value:string){
 const input=sourceLines(value);
 const setting=input.shift()?.trim()??'';
 if(!/^[1-9]\d{0,2}$/u.test(setting)||Number(setting)>200)throw Error('Use a whole word limit from 1 to 200.');
 const body=input.join('\n');
 const cutoff=Number(setting);
 let seen=0,totalIssues=0,line=1,previous=0;
 const issues:{sentence:number;line:number;words:number}[]=[];
 const prose=body.replace(/(?<!\n)\n(?!\n)/g,' ');
 for(const part of new Intl.Segmenter('en',{granularity:'sentence'}).segment(prose)){
  const first=part.index+(part.segment.search(/\S/u)>=0?part.segment.search(/\S/u):0);
  for(let i=previous;i<first;i++)if(body[i]==='\n')line++;
  previous=first;
  const words=part.segment.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’][\p{L}\p{N}][\p{L}\p{M}\p{N}]*)*/gu)?.length??0;
  if(!words)continue;
  seen++;
  if(words<=cutoff)continue;
  totalIssues++;
  if(issues.length<100)issues.push({sentence:seen,line,words});
 }
 if(!seen)throw Error('Enter prose below the word limit.');
 return pretty({wordLimit:cutoff,sentencesChecked:seen,totalIssues,issues,omitted:totalIssues-issues.length});
}
function pipeCells(line:string){
 const text=line.trim();
 if(!text.startsWith('|')||!text.endsWith('|')||text.length<2||text.includes('`'))return null;
 const cells:string[]=[];
 let cell='';
 for(let i=1;i<text.length;i++){
  const c=text[i];
  if(c==='\\'&&i+1<text.length){cell+=c+text[++i];continue;}
  if(c==='|'){cells.push(cell.trim());cell='';}
  else cell+=c;
 }
 return cell||cells.length<1||cells.length>30?null:cells;
}
export function auditMarkdownTableRows(value:string){
 const rows=visibleMarkdown(sourceLines(value));
 const issues:{table:number;line:number;kind:string;expected?:number;actual?:number}[]=[];
 let tables=0,rowsChecked=0,totalIssues=0;
 for(let i=1;i<rows.length;i++){
  const header=pipeCells(rows[i-1]),separator=pipeCells(rows[i]);
  if(!header||!separator||!separator.every(s=>/^:?-{3,}:?$/u.test(s)))continue;
  const table=++tables;
  const note=(line:number,kind:string,expected?:number,actual?:number)=>{
   totalIssues++;
   if(issues.length<100)issues.push(expected===undefined?{table,line,kind}:{table,line,kind,expected,actual});
  };
  if(header.some(x=>!x))note(i,'Blank heading cell');
  if(header.length!==separator.length)note(i+1,'Separator width',header.length,separator.length);
  let j=i+1;
  while(j<rows.length&&rows[j].trim().startsWith('|')){
   const next=pipeCells(rows[j+1]??'');
   if(pipeCells(rows[j])&&next?.every(x=>/^:?-{3,}:?$/u.test(x)))break;
   const cells=pipeCells(rows[j]);
   rowsChecked++;
   if(!cells)note(j+1,'Unsupported row');
   else if(cells.length!==header.length)note(j+1,'Data row width',header.length,cells.length);
   j++;
  }
  i=j-1;
 }
 if(!tables)throw Error('No basic outer-pipe table found. Include a heading and a separator such as | --- | --- |.');
 return pretty({tablesChecked:tables,dataRowsChecked:rowsChecked,totalIssues,issues,omitted:totalIssues-issues.length});
}
