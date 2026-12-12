const graphemes=new Intl.Segmenter(undefined,{granularity:'grapheme'});
const count=(s:string)=>Array.from(graphemes.segment(s)).length;

export function splitThread(raw:string){
 const line=raw.indexOf('\n'), limitText=raw.slice(0,line).trim();
 if(line<0||!/^\d{1,4}$/u.test(limitText)||+limitText<12||+limitText>1000)throw Error('Enter a whole character limit from 12 to 1000.');
 const body=raw.slice(line+1).replace(/\r\n?/gu,'\n').trim(),limit=+limitText;
 if(!body||body.length>16000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(body))throw Error('Enter a plain-text draft of 1–16,000 characters.');
 const tokens=body.split(/\n[ \t]*\n(?:[ \t]*\n)*/u).flatMap((para,i)=>para.trim().split(/\s+/u).filter(Boolean).map((word,j)=>({word,length:count(word),separator:i&&j===0?'\n\n':' '})));
 for(let digits=1;digits<=3;digits++){
  const parts:string[]=[];let current='',length=0;
  const prefixLength=()=>String(parts.length+1).length+digits+2;
  for(const token of tokens){
   if(current&&length+token.separator.length+token.length>limit-prefixLength()){
    parts.push(current);current='';length=0;
   }
   if(parts.length>=999)throw Error('This draft would need more than 999 parts. Increase the character limit.');
   if(token.length>limit-prefixLength())throw Error('A word is too long to fit with its part number. Increase the limit or shorten that word.');
   if(current){current+=token.separator;length+=token.separator.length;}
   current+=token.word;length+=token.length;
  }
  if(current)parts.push(current);
  if(String(parts.length).length===digits)return parts.map((part,i)=>(i+1)+'/'+parts.length+' '+part).join('\n\n');
 }
 throw Error('Could not number this draft. Try a longer character limit.');
}

const small='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const tens='twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const scales=new Map([['thousand',BigInt('1000')],['million',BigInt('1000000')],['billion',BigInt('1000000000')],['trillion',BigInt('1000000000000')]]);
const invalid=()=>Error('Use a standard English number such as one hundred and five, or minus zero point zero five.');
function under100(words:string[]){
 if(words.length===1){const i=small.indexOf(words[0]),t=tens.indexOf(words[0]);if(i>0)return i;if(t>=0)return (t+2)*10;}
 if(words.length===2){const t=tens.indexOf(words[0]),u=small.indexOf(words[1]);if(t>=0&&u>0&&u<10)return (t+2)*10+u;}
 throw invalid();
}
function group(words:string[]){
 if(words[1]!=='hundred')return under100(words);
 const i=small.indexOf(words[0]);if(i<1||i>9)throw invalid();
 const tail=words.slice(2);
 if(!tail.length)return i*100;
 return i*100+under100(tail[0]==='and'?tail.slice(1):tail);
}
function cardinal(source:string){
 if(!/^[a-z \t-]+$/u.test(source)||source.length>240)throw invalid();
 const words=source.replace(/([a-z]+)-([a-z]+)/gu,(_,a:string,b:string)=>{
  if(!tens.includes(a)||small.indexOf(b)<1||small.indexOf(b)>9)throw invalid();
  return a+' '+b;
 }).split(/[ \t]+/u);
 const negative=words[0]==='minus'||words[0]==='negative';
 if(negative)words.shift();
 const split=words.indexOf('point'),whole=split<0?words:words.slice(0,split),fraction=split<0?[]:words.slice(split+1);
 if(!whole.length||(split>=0&&(!fraction.length||fraction.length>18||fraction.some(x=>small.indexOf(x)<0||small.indexOf(x)>9))))throw invalid();
 let number=BigInt('0'),last=BigInt('1000000000000000'),current:string[]=[];
 if(whole.length!==1||whole[0]!=='zero'){
  for(const word of whole){
   const scale=scales.get(word);
   if(scale){
    if(scale>=last)throw invalid();
    number+=BigInt(group(current))*scale;last=scale;current=[];
   }else current.push(word);
  }
  if(current[0]==='and'&&number>BigInt('0'))number+=BigInt(under100(current.slice(1)));
  else if(current.length)number+=BigInt(group(current));
  else if(!number)throw invalid();
 }
 const decimals=fraction.map(x=>small.indexOf(x)).join('');
 return (negative&&(number!==BigInt('0')||/[1-9]/u.test(decimals))?'-':'')+number.toString()+(decimals?'.'+decimals:'');
}
export function wordsToNumber(source:string){
 const lines=source.trim().split(/\r\n?|\n/u);
 if(!source.trim()||source.length>30000||lines.length>100)throw Error('Enter 1–100 number lines, up to 30,000 characters.');
 return lines.map((x,i)=>{
  try{return cardinal(x.trim().toLowerCase());}
  catch{throw Error('Line '+(i+1)+': '+invalid().message);}
 }).join('\n');
}
function pipeCells(line:string){
 const row=line.trim();
 if(!row.startsWith('|')||!row.endsWith('|'))throw Error('Start and end each table line with a pipe (|).');
 const cells:string[]=[];let value='';
 for(let i=1;i<row.length;i++){
  const ch=row[i];
  if(ch==='\\'&&(row[i+1]==='|'||row[i+1]==='\\')){value+=row[++i];continue;}
  if(ch==='|'){cells.push(value.trim());value='';continue;}
  value+=ch;
 }
 if(row.at(-1)!=='|'||value.length||cells.length===0||cells.length>80)throw Error('Use 1–80 outer-pipe cells per line.');
 return cells;
}
export function markdownTableCsv(source:string){
 const lines=source.trim().split(/\r\n?|\n/u);
 if(source.length>60000||lines.length<3||lines.length>502||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(source))throw Error('Paste one outer-pipe table with a header, delimiter and 1–500 data rows.');
 const rows=lines.map(pipeCells),width=rows[0].length;
 if(rows[0].some(x=>!x)||rows[1].length!==width||rows[1].some(x=>!/^:?-{3,}:?$/u.test(x)))throw Error('Use non-empty header cells and a matching Markdown separator row.');
 const data=[rows[0],...rows.slice(2)];
 if(data.some(row=>row.length!==width))throw Error('Each data row must match the number of header cells.');
 if(data.some(row=>row.some(x=>/^[=+\-@]/u.test(x)&&!/^[+\-]?\d+(?:\.\d+)?$/u.test(x))))throw Error('A cell starts like a spreadsheet formula. Replace it with plain text before converting.');
 return data.map(row=>row.map(x=>/[",\r\n]/u.test(x)?'"'+x.replace(/"/gu,'""')+'"':x).join(',')).join('\r\n')+'\r\n';
}
