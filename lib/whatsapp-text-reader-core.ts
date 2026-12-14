export const MAX_CHAT_BYTES=8*1024*1024;
const MAX_MESSAGES=50_000, MAX_LINES=180_000, MAX_MESSAGE_BYTES=32*1024;
export type ChatDateOrder='DMY'|'MDY';
type Stamp={a:number;b:number;year:number;hour:number;minute:number;second:number;original:string};
type RawMessage={stamp:Stamp;firstLine:number;body:string};
export type ChatMessage={line:number;date:string;time:string;originalTimestamp:string;sender:string|null;body:string};
export type ChatSource={messages:RawMessage[];unparsedPrefix:string;format:'Android-like'|'iOS-like';dateChoices:ChatDateOrder[];ambiguous:boolean};
export type ChatFilter={query:string;sender:string|null;from:string;through:string};
const NUMERIC_STAMP=/^(\d{1,2})([/.-])(\d{1,2})\2(\d{4}|\d{2}),?[ \t\u00a0\u202f]+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:[ \t\u00a0\u202f]*([ap]\.?m\.?))?$/i;
function decodeStamp(original:string){
 const m=NUMERIC_STAMP.exec(original);
 if(!m)return null;
 const suffix=m[8]?.replaceAll('.','').toLowerCase();
 const hh=Number(m[5]),minute=Number(m[6]),second=Number(m[7]??0);
 const year=Number(m[4])+(m[4].length===2?2000:0);
 if(year<2000||year>2099||minute>59||second>59||(!suffix&&hh>23)||(suffix&&(hh<1||hh>12)))return null;
 const hour=suffix?hh%12+(suffix==='pm'?12:0):hh;
 return {a:Number(m[1]),b:Number(m[3]),year,hour,minute,second,original};
}
const pad=(n:number)=>String(n).padStart(2,'0');
function asDay(stamp:Stamp,order:ChatDateOrder){
 const day=order==='DMY'?stamp.a:stamp.b,month=order==='DMY'?stamp.b:stamp.a;
 if(month<1||month>12||day<1||day>31)return null;
 const date=new Date(Date.UTC(stamp.year,month-1,day));
 return date.getUTCDate()===day&&date.getUTCMonth()===month-1?stamp.year+'-'+pad(month)+'-'+pad(day):null;
}
const PREFIX=/^[\u200e\u200f\u202a-\u202e\u2066-\u2069]+/;
const LOOKS_DATED=/^\[?\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4},?[ \t\u00a0\u202f]+\d{1,2}:\d{2}/;
function header(line:string){
 const parseLine=line.replace(PREFIX,'');
 if(!LOOKS_DATED.test(parseLine))return null;
 const match=/^\[([^\]]{1,60})\][ \t\u00a0\u202f](.*)$/u.exec(parseLine);
 const android=!match?/^(.{1,60}?) - (.*)$/u.exec(parseLine):null;
 if(!match&&!android)return null;
 const shape=(match??android)!;
 const stamp=decodeStamp(shape[1]);
 if(!stamp)throw Error('A date-shaped line has an unsupported or invalid timestamp.');
 return {stamp,body:shape[2],format:match?'iOS-like' as const:'Android-like' as const};
}

export function parseChatArchive(bytes:Uint8Array):ChatSource{
 if(!bytes.length||bytes.length>MAX_CHAT_BYTES)throw Error('Choose a nonempty WhatsApp UTF-8 .txt export up to 8 MiB.');
 let source:string;
 try{source=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}
 catch{throw Error('This is not a readable UTF-8 text export. Extract the chat .txt file from its ZIP first.');}
 if(source.includes('\u0000')||source.startsWith('PK\u0003\u0004'))throw Error('Open the extracted chat .txt file, not the ZIP or a WhatsApp backup.');
 const encoder=new TextEncoder(), terminator=/\r\n|\n|\r/g;
 let format:ChatSource['format']|undefined, current:RawMessage|null=null;
 const messages:RawMessage[]=[],prefix:string[]=[];
 let prefixLen=0,cursor=0,number=0,currentBytes=0;
 while(cursor<source.length){
  const end=terminator.exec(source);
  const line=source.slice(cursor,end?.index??source.length);
  cursor=end?end.index+end[0].length:source.length;
  if(++number>MAX_LINES)throw Error('This reader can open at most 180,000 text lines.');

  let parsed:ReturnType<typeof header>;
  try{parsed=header(line);}
  catch{throw Error('Check the timestamp at source line '+number+'. No part of the archive was changed.');}
  if(parsed){
   if(format&&parsed.format!==format)throw Error('This text mixes bracketed and unbracketed timestamps. Open one original export at a time.');
   format=parsed.format;
   if(messages.length>=MAX_MESSAGES)throw Error('This reader can open up to 50,000 timestamped entries.');
   current={stamp:parsed.stamp,firstLine:number,body:parsed.body};
   currentBytes=encoder.encode(parsed.body).byteLength;
   messages.push(current);
  }else if(current){
   currentBytes+=encoder.encode(line).byteLength+1;
   current.body+='\n'+line;
  }else{
   prefixLen+=encoder.encode(line).byteLength+1;
   if(prefixLen>MAX_MESSAGE_BYTES)throw Error('Could not find a supported timestamp near the start of this text.');
   prefix.push(line);
  }
  if(current&&currentBytes>MAX_MESSAGE_BYTES)throw Error('A message exceeds the reader’s 32 KiB text limit.');
 }
 if(!messages.length||!format)throw Error('No supported WhatsApp timestamps found. Choose an exported .txt file, not pasted chat screenshots or a backup.');
 const dateChoices=(['DMY','MDY'] as const).filter(order=>messages.every(m=>asDay(m.stamp,order)!==null));
 if(!dateChoices.length)throw Error('No single valid day/month order fits the whole archive. Check the source date format.');
 return {messages,format,unparsedPrefix:prefix.join('\n'),dateChoices,ambiguous:dateChoices.length===2&&messages.some(({stamp})=>stamp.a!==stamp.b)};
}

export function readChatEntries(source:ChatSource,order?:ChatDateOrder):ChatMessage[]{
 const chosen=order??(source.ambiguous?null:source.dateChoices[0]);
 if(!chosen||!source.dateChoices.includes(chosen))throw Error('Choose day/month or month/day before interpreting this archive.');
 return source.messages.map(m=>{
  const sep=m.body.indexOf(': ');
  const leading=m.body.slice(0,sep);
  const sender=sep>0&&sep<=96&&!/\r|\n|[\u0000-\u001f]/.test(leading)?leading.replace(PREFIX,'').trim()||null:null;
  const {stamp}=m;
  return {line:m.firstLine,date:asDay(stamp,chosen)!,time:[stamp.hour,stamp.minute,stamp.second].map(pad).join(':'),
   originalTimestamp:stamp.original,sender,body:sender?m.body.slice(sep+2):m.body};
 });
}

export function filterChatEntries(rows:readonly ChatMessage[],filter:ChatFilter){
 const key=(s:string)=>s.normalize('NFKC').toLocaleLowerCase('en-US');
 if(filter.query.length>180)throw Error('Search with up to 180 characters.');
 const term=key(filter.query.trim());
 const valid=(v:string)=>/^\d{4}-\d{2}-\d{2}$/.test(v);
 if(filter.from&&!valid(filter.from)||filter.through&&!valid(filter.through)||filter.from&&filter.through&&filter.from>filter.through)throw Error('Choose a start date on or before the end date.');
 return rows.filter(row=>(!filter.from||row.date>=filter.from)&&(!filter.through||row.date<=filter.through)&&
  (filter.sender===null||row.sender===filter.sender)&&(!term||key(row.body).includes(term)||Boolean(row.sender&&key(row.sender).includes(term))));
}
